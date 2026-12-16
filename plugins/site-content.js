// Fills index.html (and `virtual:site` for JS) from content/site.json, the file the CMS at /admin edits.
//
// In index.html:
//   {{ company.founded }}                 → the value, HTML-escaped ("[…]" placeholders get the muted .ph style)
//   <!--cms-if company.founded--> … <!--/cms-if-->   → dropped when that value is empty
//   <img data-cms-img="chain.background" …>          → src, srcset, width, height (+ object-position from `focus`)
//   <!--seo-head-->                       → canonical, Open Graph / Twitter tags and JSON-LD (see seoHead())
//   <!--build-year-->                     → the current year
//
// It also writes _headers (the security headers Cloudflare sends), robots.txt, sitemap.xml, the link-preview image and the PNG logo / touch icon. Anything that
// needs an absolute URL is left out until `seo.siteUrl` is set in the CMS.
//
// Images are uploaded to content/images/. Each one referenced from site.json is resized to WIDTHS and
// encoded as WebP under /media/c/, named by a hash of its bytes so a replaced photo gets a fresh URL.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { DIVISIONS } from "../src/division-copy.js";

const JSON_FILE = "content/site.json";
const IMAGE_DIR = "content/images";
const OUT = "media/c";
const WIDTHS = [900, 1600];
const QUALITY = 80;
const VIRTUAL = "virtual:site";
const RESOLVED = "\0" + VIRTUAL;

const NAME = "Blue Horizon";
// The hero photo is the link-preview image; the emblem sits on the same navy disc as .badge in styles.css.
const HERO = "public/media/hero-port-1671.webp";
const EMBLEM = "public/emblem.svg";
const OG = { w: 1200, h: 630 };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const get = (o, key) => key.split(".").reduce((v, k) => (v == null ? v : v[k]), o);
// A real value: set, and not a "[Year]"-style placeholder.
const real = (v) => (typeof v === "string" && v.trim() && !/^\[.*\]$/.test(v.trim()) ? v.trim() : undefined);
const hashOf = (...bufs) => bufs.reduce((h, b) => h.update(b), createHash("sha1")).digest("hex").slice(0, 8);

// The emblem on its navy disc, as a square PNG of `size` px (Google wants a raster logo, iOS a PNG icon).
// `square` fills the corners too: iOS shows transparent icon corners as black and rounds the square itself.
async function badge(root, size, square = false) {
  const disc = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><radialGradient id="g" cx="30%" cy="25%" r="70%"><stop offset="0" stop-color="#1d4f8f"/><stop offset="1" stop-color="#0b1f3a"/></radialGradient></defs>${square ? `<rect width="${size}" height="${size}" fill="url(#g)"/>` : `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="url(#g)"/>`}</svg>`,
  );
  const w = Math.round(size * 0.74);
  const mark = await sharp(readFileSync(path.join(root, EMBLEM)), { density: 72 * Math.ceil(w / 300) * 2 })
    .resize({ width: w, height: w, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const off = Math.round((size - w) / 2);
  return sharp(disc)
    .composite([{ input: mark, left: off, top: off + Math.round(size * 0.03) }])
    .png()
    .toBuffer();
}

// Security headers, in Cloudflare's _headers format. Inline scripts run only if their hash is in the policy, so
// the hashes are taken from the built page. A new third-party script, font, image or API host must be added here.
function headers(html, authOrigin) {
  const inline = [...html.replace(/\r\n/g, "\n").matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
  );
  const csp = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join("; ");
  const base = { "default-src": "'self'", "object-src": "'none'", "base-uri": "'none'", "form-action": "'self'", "frame-ancestors": "'none'" };
  const page = csp({
    ...base,
    "script-src": ["'self'", ...inline].join(" "),
    "style-src": "'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src": "'self' https://fonts.gstatic.com",
    "img-src": "'self' data:",
  });
  // Sveltia CMS: its code and locales come from unpkg, its fonts from jsDelivr, and it talks to the GitHub API
  // and to the login worker (to refresh an expired sign-in).
  const admin = csp({
    ...base,
    "script-src": "'self' https://unpkg.com",
    "style-src": "'self' 'unsafe-inline'",
    "font-src": "'self' https://cdn.jsdelivr.net",
    "img-src": "'self' blob: data: https://avatars.githubusercontent.com",
    "media-src": "'self' blob:",
    "frame-src": "blob:",
    "worker-src": "'self' blob:",
    "manifest-src": "'self' blob:",
    "connect-src": "'self' blob: data: https://unpkg.com https://api.github.com https://www.githubstatus.com " + authOrigin,
  });
  return `/*
  Content-Security-Policy: ${page}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()

/admin/*
  ! Content-Security-Policy
  Content-Security-Policy: ${admin}
`;
}

export default function siteContent() {
  let root;
  let cacheDir;
  let site = null; // site.json with each { image } object enriched with src/srcset/width/height
  const files = new Map(); // public URL → cached file on disk
  const done = new Map(); // content hash → processed image

  async function processImage(ref) {
    const name = path.basename(String(ref || ""));
    const file = path.join(root, IMAGE_DIR, name);
    if (!name || !existsSync(file)) throw new Error(`image "${ref}" not found in ${IMAGE_DIR}/`);
    const buf = readFileSync(file);
    const hash = createHash("sha1").update(buf).digest("hex").slice(0, 8);
    if (done.has(hash)) return done.get(hash);

    const meta = await sharp(buf).metadata();
    let [W, H] = [meta.width, meta.height];
    if (meta.orientation >= 5) [W, H] = [H, W]; // EXIF-rotated phone photos
    const stem = name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "img";
    const variants = [];
    for (const w of [...new Set(WIDTHS.map((w) => Math.min(w, W)))]) {
      const out = `${stem}-${hash}-${w}.webp`;
      const abs = path.join(cacheDir, out);
      if (!existsSync(abs)) await sharp(buf).rotate().resize({ width: w }).webp({ quality: QUALITY }).toFile(abs);
      const url = `/${OUT}/${out}`;
      files.set(url, abs);
      variants.push({ w, h: Math.round((w * H) / W), url });
    }
    const big = variants.at(-1);
    const img = {
      src: big.url,
      srcset: variants.map((v) => `${v.url} ${v.w}w`).join(", "),
      width: big.w,
      height: big.h,
    };
    done.set(hash, img);
    return img;
  }

  async function enrich(node) {
    if (!node || typeof node !== "object") return;
    if (typeof node.image === "string") Object.assign(node, await processImage(node.image));
    for (const v of Object.values(node)) await enrich(v);
  }

  // Link-preview image, schema logo and touch icon, made from the hero photo and the emblem.
  const brand = {};
  async function brandImages() {
    const hero = readFileSync(path.join(root, HERO));
    const emblem = readFileSync(path.join(root, EMBLEM));
    const h = hashOf(hero, emblem);
    const out = async (url, make) => {
      const abs = path.join(cacheDir, `${h}-${path.basename(url)}`);
      if (!existsSync(abs)) writeFileSync(abs, await make());
      files.set(url, abs);
      return url;
    };
    // Cropped from the left like the page hero (object-position 0% 55%), so all four panels stay in frame.
    brand.og = await out(`/${OUT}/og-${h}.jpg`, async () => {
      const b = Math.round(OG.h * 0.2);
      return sharp(hero)
        .resize({ width: OG.w, height: OG.h, fit: "cover", position: "left" })
        .composite([{ input: await badge(root, b), left: Math.round(b * 0.4), top: OG.h - Math.round(b * 1.4) }])
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer();
    });
    brand.logo = await out(`/${OUT}/logo-${h}.png`, () => badge(root, 512));
    await out("/apple-touch-icon.png", () => badge(root, 180, true));
  }

  async function load() {
    mkdirSync(cacheDir, { recursive: true });
    const data = JSON.parse(readFileSync(path.join(root, JSON_FILE), "utf8"));
    await enrich(data);
    site = data;
    await brandImages();
  }

  // "https://example.com/" → "https://example.com", or "" when unset or not a web address.
  function siteUrl() {
    const raw = real(site?.seo?.siteUrl) || "";
    try {
      const u = new URL(raw);
      return /^https?:$/.test(u.protocol) ? u.origin : "";
    } catch {
      return "";
    }
  }

  function jsonLd(url, title, description) {
    const c = site.company || {};
    const k = site.contact || {};
    const org = {
      "@type": "Organization",
      "@id": `${url}/#organization`,
      name: NAME,
      url: `${url}/`,
      logo: { "@type": "ImageObject", url: url + brand.logo, width: 512, height: 512 },
      image: url + brand.og,
      description,
      slogan: "From pit to port to market.",
      foundingDate: real(c.founded),
      email: real(k.email),
      telephone: real(k.phone),
      address: real(k.address) && { "@type": "PostalAddress", streetAddress: real(k.address) },
      areaServed: "Worldwide",
      knowsAbout: ["Mining", "Port infrastructure", "Jetty operations", "Dry bulk shipping", "Commodity trading"],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Divisions",
        itemListElement: Object.values(DIVISIONS).map((d) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: d.eye, description: `${d.title} ${d.text}`, serviceType: d.list },
        })),
      },
    };
    const graph = [
      org,
      { "@type": "WebSite", "@id": `${url}/#website`, url: `${url}/`, name: NAME, publisher: { "@id": org["@id"] }, inLanguage: "en" },
      {
        "@type": "WebPage",
        "@id": `${url}/#webpage`,
        url: `${url}/`,
        name: title,
        description,
        isPartOf: { "@id": `${url}/#website` },
        about: { "@id": org["@id"] },
        primaryImageOfPage: { "@type": "ImageObject", url: url + brand.og },
        inLanguage: "en",
      },
    ];
    // JSON.stringify drops undefined fields; "<" is escaped so the data can never close the <script>.
    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  }

  function seoHead(html) {
    const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1].trim() ?? NAME;
    const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
    const plain = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
    const url = siteUrl();
    const tags = [
      `<meta name="robots" content="index, follow, max-image-preview:large" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="${NAME}" />`,
      `<meta property="og:locale" content="en" />`,
      `<meta property="og:title" content="${title}" />`,
      `<meta property="og:description" content="${description}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${title}" />`,
      `<meta name="twitter:description" content="${description}" />`,
    ];
    if (url) {
      const img = url + brand.og;
      tags.push(
        `<link rel="canonical" href="${url}/" />`,
        `<meta property="og:url" content="${url}/" />`,
        `<meta property="og:image" content="${img}" />`,
        `<meta property="og:image:width" content="${OG.w}" />`,
        `<meta property="og:image:height" content="${OG.h}" />`,
        `<meta property="og:image:alt" content="${NAME}: a bulk carrier at a port at dawn, beside panels showing mining, a jetty, shipping and trade" />`,
        `<meta name="twitter:image" content="${img}" />`,
        `<script type="application/ld+json">${jsonLd(url, plain(title), plain(description))}</script>`,
      );
    }
    return tags.join("\n    ");
  }

  function robots() {
    const url = siteUrl();
    return `User-agent: *\nAllow: /\nDisallow: /admin/\n${url ? `\nSitemap: ${url}/sitemap.xml\n` : ""}`;
  }

  function sitemap() {
    const url = siteUrl();
    const day = new Date().toISOString().slice(0, 10);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${url}/</loc>\n    <lastmod>${day}</lastmod>\n  </url>\n</urlset>\n`;
  }

  function render(html) {
    const miss = (key) => {
      throw new Error(`index.html refers to "${key}", which is not in ${JSON_FILE}`);
    };
    html = html.replace(/<!--cms-if ([\w.]+)-->([\s\S]*?)<!--\/cms-if-->/g, (_, key, inner) => {
      const v = get(site, key);
      if (v === undefined) miss(key);
      return String(v).trim() ? inner : "";
    });
    html = html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
      const v = get(site, key);
      if (v === undefined || typeof v === "object") miss(key);
      const s = String(v).trim();
      return /^\[.*\]$/.test(s) ? `<span class="ph">${esc(s)}</span>` : esc(s);
    });
    html = html.replace(/data-cms-img="([\w.]+)"/g, (_, key) => {
      const img = get(site, key);
      if (!img?.src) miss(key);
      const pos = img.focus ? ` style="object-position: ${esc(img.focus)}"` : "";
      return `src="${img.src}" srcset="${img.srcset}" width="${img.width}" height="${img.height}"${pos}`;
    });
    html = html.replace("<!--seo-head-->", () => seoHead(html));
    html = html.replace(/<!--build-year-->/g, String(new Date().getFullYear()));
    return html;
  }

  return {
    name: "site-content",

    configResolved(config) {
      root = config.root;
      cacheDir = path.join(config.cacheDir, "site-images");
    },

    async buildStart() {
      await load();
    },

    resolveId(id) {
      if (id === VIRTUAL) return RESOLVED;
    },

    load(id) {
      if (id === RESOLVED) return `export default ${JSON.stringify(site)};`;
    },

    // "post": after Vite's own HTML asset handling, which would otherwise try to resolve /media/c/* as modules.
    transformIndexHtml: { order: "post", handler: render },

    generateBundle() {
      for (const [url, abs] of files) this.emitFile({ type: "asset", fileName: url.slice(1), source: readFileSync(abs) });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots() });
      if (siteUrl()) this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap() });
      else this.warn(`seo.siteUrl is empty in ${JSON_FILE}: no canonical URL, link-preview image, structured data or sitemap. Set "Website address" in /admin before going live.`);
    },

    // Last, so the page in the bundle is final.
    writeBundle(options, bundle) {
      const html = bundle["index.html"];
      if (!html) throw new Error("index.html is missing from the build, so _headers can't be written");
      const config = readFileSync(path.join(root, "public/admin/config.yml"), "utf8");
      const authOrigin = new URL(config.match(/^\s*base_url:\s*(\S+)/m)[1]).origin;
      writeFileSync(path.join(options.dir, "_headers"), headers(String(html.source), authOrigin));
    },

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url || "").split("?")[0];
        if (url === "/robots.txt") return res.setHeader("Content-Type", "text/plain"), res.end(robots());
        if (url === "/sitemap.xml" && siteUrl()) return res.setHeader("Content-Type", "application/xml"), res.end(sitemap());
        const abs = files.get(url);
        if (!abs) return next();
        const type = { ".jpg": "image/jpeg", ".png": "image/png" }[path.extname(abs)] || "image/webp";
        res.setHeader("Content-Type", type);
        res.end(readFileSync(abs));
      });
      const dir = path.join(root, "content");
      server.watcher.add(dir);
      const reload = async (file) => {
        if (!path.resolve(file).startsWith(path.resolve(dir))) return;
        try {
          await load();
        } catch (e) {
          server.config.logger.error(`[site-content] ${e.message}`);
          return;
        }
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("change", reload);
      server.watcher.on("add", reload);
    },
  };
}

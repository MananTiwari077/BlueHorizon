// Fills index.html (and `virtual:site` for JS) from content/site.json, the file the CMS at /admin edits.
//
// In index.html:
//   {{ company.founded }}                 → the value, HTML-escaped ("[…]" placeholders get the muted .ph style)
//   <!--cms-if company.founded--> … <!--/cms-if-->   → dropped when that value is empty
//   <img data-cms-img="chain.background" …>          → src, srcset, width, height (+ object-position from `focus`)
//
// Images are uploaded to content/images/. Each one referenced from site.json is resized to WIDTHS and
// encoded as WebP under /media/c/, named by a hash of its bytes so a replaced photo gets a fresh URL.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import sharp from "sharp";

const JSON_FILE = "content/site.json";
const IMAGE_DIR = "content/images";
const OUT = "media/c";
const WIDTHS = [900, 1600];
const QUALITY = 80;
const VIRTUAL = "virtual:site";
const RESOLVED = "\0" + VIRTUAL;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const get = (o, key) => key.split(".").reduce((v, k) => (v == null ? v : v[k]), o);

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

  async function load() {
    mkdirSync(cacheDir, { recursive: true });
    const data = JSON.parse(readFileSync(path.join(root, JSON_FILE), "utf8"));
    await enrich(data);
    site = data;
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
    },

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const abs = files.get((req.url || "").split("?")[0]);
        if (!abs) return next();
        res.setHeader("Content-Type", "image/webp");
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

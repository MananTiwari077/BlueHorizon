# Site editor (/admin)

The client edits the company details, contact details and photos at `https://<site>/admin`.
The editor is [Sveltia CMS](https://sveltiacms.app). There is no server or database:

1. The client clicks **Save** in the editor.
2. The editor commits `content/site.json` (and any new photo in `content/images/`) to the GitHub repo.
3. Cloudflare Pages sees the commit and rebuilds the site (about 1–2 minutes).
4. During the build, `plugins/site-content.js` fills `index.html` from `site.json`, resizes the photos and converts them to WebP.

## What is editable

| In the editor | On the site |
|---|---|
| Search and sharing: Website address | Google (canonical URL, sitemap, structured data) and link previews on WhatsApp, LinkedIn etc. |
| Company: Founded, Head office, Operating sites, Registration | "How we work" facts |
| Contact: Office address, Phone, Email, Working hours, background photo | Contact section |
| Division photos: Mining, Infrastructure, Shipping | The photo shown when a division is opened |
| Pit to market: section background, five stage photos | Pit to market section |

- **Empty text fields:** a field left empty hides its line on the site.
- **"Keep in view":** sets which part of a photo stays visible when the frame crops it.

**Not editable on purpose:** the hero photo and the four division panels cut from it. The scroll animation lines each panel crop up pixel-for-pixel with the hero photo (`data-crop` in `index.html`, `PHOTO` in `src/divisions.js`), so a new hero image needs new crops. That is a developer job.

## One-time setup

### 1. GitHub
1. Push this project to a GitHub repo. Ideally it lives in the client's account or organization, so the client owns it.
2. In `public/admin/config.yml`, set `backend.repo` to `owner/repo`, and `backend.branch` to the branch Cloudflare deploys (usually `main`).

### 2. Cloudflare Pages
1. Go to Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, and pick the repo.
2. Set the build command to `npm run build` and the output directory to `dist`.
3. Under environment variables, add `NODE_VERSION` = `22`.
4. Deploy. Every push to the branch, including saves from the editor, now redeploys.

### 3. The "Sign in with GitHub" button
GitHub login needs a small OAuth relay. Sveltia publishes one as a free Cloudflare Worker.

1. Deploy https://github.com/sveltia/sveltia-cms-auth to your Cloudflare account. Its README has a "Deploy to Cloudflare" button. Note the worker URL, e.g. `https://sveltia-cms-auth.<you>.workers.dev`.
2. On GitHub, go to **Settings → Developer settings → OAuth Apps → New OAuth App**:
   - Homepage URL: the site URL
   - Authorization callback URL: `<worker URL>/callback`
3. In the worker's settings, add these variables:
   - `GITHUB_CLIENT_ID`: from the OAuth app
   - `GITHUB_CLIENT_SECRET`: from the OAuth app; add it as a secret
   - `ALLOWED_DOMAINS`: the site's domain, e.g. `bluehorizon.com` (plus the `*.pages.dev` address while testing)
4. In `public/admin/config.yml`, set `backend.base_url` to the worker URL.

### 4. Give the client access
1. The client creates a free GitHub account.
2. Go to the repo → **Settings → Collaborators** → invite the client with **Write** access.
3. The client accepts the invite from their email.

Follow the worker's README if it differs from these steps; it is the source of truth.

## Security

The repo is public and anyone who can push to it can change the live site, so the GitHub accounts are the main thing to protect.

- **Two-factor login:** turn it on for every GitHub and Cloudflare account involved, including the client's.
- **Secrets:** `GITHUB_CLIENT_SECRET` belongs only in the Cloudflare Worker's settings, never in this repo. `config.yml` is public; the repo name and worker URL in it are not secrets.
- **`ALLOWED_DOMAINS`:** always set it on the worker, or any site can use your login relay. Remove the `*.pages.dev` address after testing.
- **Photos and text:** everything saved in the editor is public on GitHub, and stays in the history after it is deleted.
- **GitHub settings:** under **Settings → Code security**, turn on secret scanning with push protection, and Dependabot alerts. Add a ruleset on `main` that blocks force pushes and deletion. Do not require pull requests on `main`: the editor saves straight to it.
- **Security headers:** the build writes `dist/_headers`, which Cloudflare Pages applies. The Content-Security-Policy blocks any script, font, image or API host it does not list. To add one (analytics, a map, a form service), edit `headers()` in `plugins/site-content.js`. Other hosts ignore this file and need the same headers set their own way.

### Updating the editor

`public/admin/index.html` loads one fixed version of Sveltia CMS and checks its hash, so a tampered release can't reach the client's GitHub login. To update, pick a version that has been out for a week or so, then:

1. Run this in Git Bash, with the new version number: `curl -sL https://unpkg.com/@sveltia/cms@VERSION/dist/sveltia-cms.js | openssl dgst -sha384 -binary | openssl base64 -A`
2. Put the version in the script's `src`, and `sha384-` followed by the output in `integrity`.
3. Open /admin and check that it loads and saves.

## SEO and going live

The build writes the search and sharing tags from the page title, description and `site.json`. There is nothing to maintain, but a few steps are needed once:

1. **Set the website address:** in /admin, go to **Search and sharing**, enter the domain (e.g. `https://www.bluehorizon.com`) and save. Until it is set, the build leaves out the canonical URL, link-preview image, structured data and `sitemap.xml`, and warns in the build log.
2. **Fill in the real details:** structured data (Organization) includes Founded, Office address, Phone and Email, but only when they are real values. `[…]` placeholders are skipped.
3. **Google Search Console:** add the domain as a **Domain** property. Verify it with the DNS TXT record Google gives you, added in Cloudflare → DNS.
4. **Submit the sitemap:** in Search Console → Sitemaps, submit `sitemap.xml`. Then use **URL Inspection → Request indexing** on the home page.
5. **Check it:** run the home page through the [Rich Results Test](https://search.google.com/test/rich-results) and the [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) to check the link preview.

The build emits these files:

| File | What it holds |
|---|---|
| `_headers` | Security headers for Cloudflare Pages |
| `robots.txt` | Allows all pages except `/admin/`, and gives the sitemap URL |
| `sitemap.xml` | The home page |
| `/media/c/og-*.jpg` | The 1200×630 link-preview image, made from the hero photo |
| `/media/c/logo-*.png` | The logo used in structured data |
| `apple-touch-icon.png` | The icon used when the site is saved to an iPhone home screen |

## Trying it locally

1. Run `npm run dev`.
2. Open `http://localhost:5173/admin/index.html` in Chrome or Edge.
3. Click **Work with Local Repository**, then pick this project folder.

Edits are written straight to `content/`. The dev server reloads the page with the new content and photos.

## For developers

- **New editable fields:** add the field to `content/site.json` and to the matching `fields:` in `public/admin/config.yml`. Then use it in `index.html` with one of these:
  - `{{ key.path }}`: the value as text
  - `<!--cms-if key.path-->…<!--/cms-if-->`: hidden when the value is empty
  - `<img data-cms-img="key.path" sizes="…">`: for an object with an `image` (and optional `focus`); do not add `src`/`width`/`height`
- **Using values in JS:** `import site from "virtual:site"` (see `src/chain.js`).
- **Missing references fail the build:** if `index.html` names a key that isn't in `site.json`, or `site.json` names a photo that isn't in `content/images/`, the build fails with a message, so a broken site never goes live.

---

# Client guide: updating your website

**To change your details or photos:**

1. Go to **yoursite.com/admin**.
2. Click **Sign in with GitHub**. The first time, GitHub asks you to approve. After that it remembers you.
3. Open **Website → Website details**.
4. Change what you need:
   - **Text** (founding year, address, phone…): type the new value. Leave a field empty to hide that line from the website.
   - **Photos:** click the photo, then **Replace**, and choose a file from your computer or phone. Wide (landscape) photos at least 1600 pixels across look best. Large photos are shrunk automatically.
   - **Keep in view:** if the important part of a photo gets cut off, choose which part to keep (e.g. *Bottom* or *Left*).
5. Click **Save**.
6. Wait 1–2 minutes, then refresh your website. Your changes are live.

Every change is saved with its date, so any mistake can be undone. Ask your developer.

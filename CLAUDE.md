# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page marketing site for Blue Horizon (shipping, infra, mining, commodities). It is built with Vite, Tailwind CSS v4 (via `@tailwindcss/vite`) and vanilla JS, and uses `motion` for small animations. There is no framework, router, backend or test suite.

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # production build to dist/
npm run preview   # serve the built dist/
npm run deploy    # build, then publish to Cloudflare Workers (wrangler.jsonc); goes live immediately
```

No lint or test scripts are configured.

## Site architecture

- `index.html` holds all markup and content: header, the `#scene` wrapper (hero `#home` + divisions stage, with a `#divisions` anchor), sections `#chain`, `#about`, `#contact`, and the footer. The brand emblem is an inline SVG `<symbol id="emblem">` at the top of `<body>`. It was drawn for a dark ground, so it is always shown inside a navy `.badge` disc. Shared line icons (`#i-arrow`, `#i-mine`, …) are symbols there too. The favicon is `public/emblem.svg`.
- `src/main.js` imports `styles.css` and calls one `init*()` per feature module (`smooth`, `header`, `hero`, `divisions`, `chain`, `enquiry`, `reveal`, `sections`, `buttons`). Each module looks up its DOM by id or `data-*` hooks and returns early if they are missing.
- **Client-editable content** (company facts, contact details, division/chain/contact photos) lives in `content/site.json` + `content/images/`, edited by the client through Sveltia CMS at `/admin` (`public/admin/config.yml`). `plugins/site-content.js` fills `index.html` at build time (`{{ key }}`, `<!--cms-if key-->…<!--/cms-if-->`, `<img data-cms-img="key">`), resizes photos to WebP under `/media/c/`, and exposes the data to JS as `virtual:site`. Never hard-code those values or image paths in `index.html`/JS; see `ADMIN.md`. The hero photo and its panel crops are deliberately not editable. The same plugin replaces `<!--seo-head-->` in `index.html` with the canonical URL, Open Graph/Twitter tags and JSON-LD (Organization, with the divisions from `src/division-copy.js` as Services). It also emits `_headers` (security headers for Cloudflare; the CSP lists every allowed host and hashes the inline script, so add new third-party hosts in `headers()` and never use inline `on*=` handlers), `robots.txt`, `sitemap.xml`, the link-preview image and the PNG logo/touch icon. Anything that needs an absolute URL waits for `seo.siteUrl` in `site.json`. OG/Twitter tags reuse the `<title>` and meta description, so edit those in `index.html` only.
- Copy follows `Blue Horizon (Copy).md`. Some content is duplicated between the HTML and JS. The division text lives in `DIVISIONS` in `src/division-copy.js` (imported as `D` by `src/divisions.js` and used in the JSON-LD), and the pit-to-market stage text lives in the `C` array in `src/chain.js` (stage photos come from `site.chain.stages`). Each is also rendered statically in `index.html` as the initial state. When you edit copy, keep both in sync.
- Division accent colours are Tailwind theme tokens (`--color-ship/infra/mine/comm`). JS sets them on a container as `--acc` (tabs and steps use `--c`), and markup reads them with `bg-(--acc)` or `text-(--acc)`.
- Every animation uses `motion` and is skipped or made instant under `prefers-reduced-motion`. An inline script in `<head>` adds `html.js` only when motion is allowed, and only then are `[data-intro]`/`[data-reveal]` start states hidden. Keep that behaviour in new code.

### Styling (`src/styles.css`)

- Light, editorial look: cream ground, navy `ink`, bronze accent, font Plus Jakarta Sans. Tokens live in `@theme`, the `wrap` container is an `@utility`, and shared/complex pieces (`.btn`, `.eyebrow`, `.h2`, hero, `.tab`, `.step`, `.field`) are in `@layer components`. Sections are otherwise styled with Tailwind utilities inline.
- Slanted parallelogram frames (the hero photo's panels, division image, chain image, company image) are the recurring motif.

### Hero (`src/hero.js`)

The background is `From Pit to Port.png` (the design reference) with its baked-in text removed, encoded as `public/media/hero-port-{1671,960}.webp`. The live copy, nav and caption line sit where the reference had them. The image is anchored left (`object-position: 0% 55%`) so narrower screens crop the right edge rather than pushing the panels under the copy. `hero.js` runs only the staged intro and the timed walk along the Mining → Commodities caption. `setWalk()` lets the scene pause the walk.

### Hero → divisions scene (`src/divisions.js`)

The four slanted panels in the hero photo double as the Divisions section:

- **Crops:** each panel is cropped from the source PNG into `public/media/panels/*.webp`. Each `.dpanel` button carries its crop box (`data-crop`, in source px) and its slant inside the crop (`--tl` / `--br`, in %).
- **Fly mode (≥64rem landscape, motion allowed):** `#scene` is 420vh with a sticky `.scene-pin`. The first 160vh of pinned scroll drive the hero → row timeline (`prog`), the next 60vh hold the centred row still, and the last 100vh are the hand-off to `#chain` (`leave()`). JS places each crop exactly over its baked twin, using the same cover/object-position maths as the hero `<img>` (`PHOTO` in `divisions.js`; keep it in sync with the CSS). Scrolling fades the hero out and flies the crops into a centred row. The heading and captions fade in via `--r` / `--cr`, and the row holds from p≈0.65. The crops are hidden until the hero intro settles (`data-ready`).
- **Click to focus:** clicking a panel animates it to the left (morphing to the card clip and crossfading to the sharp `/media/divisions/*-1600.webp` photo) and fills `#div-detail` from the `D` map. The other three shrink into the detail panel's `[data-slot]` boxes as thumbnails. "All divisions" or Esc returns to the row. Commodities has no photo, so it keeps its own slant.
- **Flow mode** (phones, portrait, reduced motion, no JS) is a plain section: a grid of the crops, and on tap the open panel goes beside (or above) the details with thumbnails after them.
- **Nav highlighting:** the pinned hero is excluded. `.nav-mark[data-nav]` spans in the scene stand in for Home/Divisions.
- **Hand-off:** in fly mode `#chain` has `margin-top: -100vh` and `z-index: 3`, so it slides up over the still-pinned stage. JS eases its slanted top edge flat (`--k`), and shrinks and dims the stage underneath (`--dim`).
- **Anchor:** the `#divisions` anchor sits where the row has settled. Its CSS `top` is tied to the 160vh timeline and the 0.62 hold point. The `.nav-mark` heights in fly mode end where `#chain` takes over.

### Smooth scroll and split headings (`src/smooth.js`, `src/split.js`)

- **Lenis** gives the page inertial wheel scrolling (touch stays native; off for reduced motion). It also handles `#` anchor links with the 84px header offset. Use `scrollToEl()` instead of `scrollIntoView()` so programmatic scrolls glide with it. Scrollable boxes inside the page (`#f-out`, the textarea) carry `data-lenis-prevent`.
- **Masked lines:** `split()` wraps each word of a `.h2` in `.w > span` (the `.w` clips). `lines()` groups the words by rendered line and sets `--l`. Section headings rise line by line in `reveal.js` (`mask()`). The Divisions heading is scrubbed by `--r` in fly mode, and the hero `h1` lines slip up out of their masks as the hero scrolls away.

### Section entrances (`src/reveal.js`, `src/sections.js`)

- **Reveal types:** `[data-reveal]` takes a value that picks the entrance:
  - empty: rise, with the `.h2` lifting out of a mask;
  - `stagger`: children cascade;
  - `card`: the block lifts in, then its children;
  - `wipe`: a slanted clip opens, and `data-slant` keeps a frame's own slant;
  - `line`: the `.draw` accent draws in;
  - `chain`: the stage track draws and the nodes pop in.
- **Start states:** any part that animates after a delay is hidden up front, so nothing flashes in first.
- **Seams:** `[data-seam]` sections (`#about`, `#contact`) overlap the previous section by `--seam` and enter with their top edge tilted at the panel angle. `sections.js` levels it (`--k`) and draws a bronze edge line.
- **Stacking:** `[data-stack]` sections (`#chain`, `#about`, `#contact`) are `position: sticky` with `top: min(0px, 100svh - var(--h))`, so each scrolls to its bottom, then holds while the next rides over it (the footer last). `sections.js` sets `--h` from a ResizeObserver.
- **Reduced motion:** all of it applies only under `html.js`, so with reduced motion the sections stack normally.

### Button hovers (`src/buttons.js` + the "hover animations" block in `styles.css`)

- **Pill buttons** (`.btn`, `.divs-back`): on hover a fill sweeps in from the left and the arrow loops out and back. The CSS is gated by `(hover: hover)`.
- **Text links** (`.link-quiet`, nav, footer): an underline draws in.
- **`buttons.js`** adds a magnetic lean toward the cursor (fine pointers only) and a spring squash on press, via motion's `hover()` and `press()`. Stage nodes dip on press. All of it is skipped for reduced motion.

## Hero video source (`video/ship-climb/`)

The hero clip is a separate [HyperFrames](https://hyperframes.heygen.com) project with its own `package.json`, `CLAUDE.md` and `AGENTS.md`. Read its `CLAUDE.md`, and invoke the `/hyperframes` skills, before editing it. The clip is one GLSL fragment shader, a pure function of time: a top-down camera climbs over a container ship, then cloud ends at `#f1f5f9`, which matches the page `--color-cloud`. It runs 4 s at 1920×1080: the ship climb is 0–2.25 s, and the cloud phase, authored over 2.25–5.04 s, is time-warped into 2.25–4 s by `src(t)` in the composition.

```bash
cd video/ship-climb
npm run check     # lint/validate the composition
npm run render    # writes renders/ (gitignored)
```

The current design no longer uses this clip. Its encodes (`public/media/ship-*.mp4`, `ship-poster.jpg`) are still in `public/`, but nothing references them.

## Reference files (not part of the build)

- `designReference.md` is the spec for the earlier scroll-scrubbed video hero, which this design replaced.
- `Blue Horizon (Copy) (1).html` and `Blue Horizon (Copy).md` are an earlier dark-navy version of the site. They are the source of the current copy and section structure, not the current visual design.

## Project skills

`.claude/skills/` contains `tailwind-4-docs`, for Tailwind v4 syntax and gotchas (the project uses v4 CSS-first config, with no `tailwind.config.js`), and `web-design-guidelines`, for UI and accessibility reviews.

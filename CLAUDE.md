# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page marketing site for Blue Horizon (shipping, infra, mining, commodities). It is built with Vite, Tailwind CSS v4 (via `@tailwindcss/vite`) and vanilla JS, and uses `motion` for small animations. There is no framework, router, backend or test suite.

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # production build to dist/
npm run preview   # serve the built dist/
```

No lint or test scripts are configured.

## Site architecture

- `index.html` holds all markup and content: header, hero track, sections `#divisions`, `#chain`, `#about`, `#contact`, and the footer. The brand emblem is an inline SVG `<symbol id="emblem">` at the top of `<body>`. Other places use it via `<use href="#emblem">`, and the favicon is `public/emblem.svg`.
- `src/main.js` imports `styles.css` and calls one `init*()` per feature module. Each module looks up its DOM by id or `data-*` hooks and returns early if they are missing.
- Some content is duplicated between the HTML and JS. The division text lives in the `D` map in `src/divisions.js`, and the pit-to-market stage text lives in the `C` array in `src/chain.js`. Each is also rendered statically in `index.html` as the initial state. The hero `.feat` blocks repeat the chain copy. When you edit copy, keep every copy in sync.
- Division accent colours are Tailwind theme tokens (`--color-ship/infra/mine/comm`). JS sets them on a container as `--acc`, and markup reads them with `bg-(--acc)` or `text-(--acc)`.
- Every animation is skipped or made instant under `prefers-reduced-motion`. Keep that behaviour in new code.

### Styling (`src/styles.css`)

- Design tokens (colours, `--font-display` Exo 2 and `--font-ui` Public Sans) live in `@theme`. The custom `wrap` container is defined with `@utility`. Shared classes (`.btn`, `.eyebrow`, `.display`, `.field`, …) are in `@layer components`.
- Sections are styled mostly with Tailwind utilities inline in `index.html`. The hero (`.track`, `.scene`, `.content`, `.intro`, `.feat`, `.close`) is plain CSS, because it is laid out in design units: `--u = min(100vh/800, 100vw/716)`, with vertical positions written as `N/8 vh`. Portrait and narrow screens (≤609px or portrait orientation) switch to `--u = min(100vw/390, 1.6px)` and a single column.

### Scroll-scrubbed hero (`src/hero-scrub.js`)

The hero is the most delicate part. It follows the "Scroll → clip mapping" spec in `designReference.md`:

- A sticky `<video>` is **never played, looped or faded**. It is only scrubbed through `currentTime`. The page picks `data-src-hd` or `data-src-sd` (≤900px or Save-Data).
- JS sets the track height: `end = lastBlock.bottom + 0.75vh`, with the last block marked `[data-last]`. A two-part mapping with a knee puts clip progress 0–0.57 (the ship climb, up to the cloud start at 2.25 s) while text is on screen and 0.57–1 for the cloud takeover. Seeking is smoothed with a 0.22 lerp.
- `?rec=1` turns on recorder mode. It exposes `window.__recTime(video, t)` so a frame-by-frame capture of the page is deterministic.
- `src/nav.js` switches the header `data-tone` from dark to light as the `.close` section approaches, which is when the clip is mostly cloud.

## Hero video source (`video/ship-climb/`)

The hero clip is a separate [HyperFrames](https://hyperframes.heygen.com) project with its own `package.json`, `CLAUDE.md` and `AGENTS.md`. Read its `CLAUDE.md`, and invoke the `/hyperframes` skills, before editing it. The clip is one GLSL fragment shader, a pure function of time: a top-down camera climbs over a container ship, then cloud ends at `#f1f5f9`, which matches the page `--color-cloud`. It runs 4 s at 1920×1080: the ship climb is 0–2.25 s, and the cloud phase, authored over 2.25–5.04 s, is time-warped into 2.25–4 s by `src(t)` in the composition.

```bash
cd video/ship-climb
npm run check     # lint/validate the composition
npm run render    # writes renders/ (gitignored)
```

The site uses encoded copies of the render in `public/media/` (`ship-1080.mp4`, `ship-720.mp4`, `ship-poster.jpg`). If the clip's length changes, check the 4 s fallback `duration` in `hero-scrub.js`. The design reference expects the clip to be encoded with a keyframe every few frames so it seeks instantly.

## Reference files (not part of the build)

- `designReference.md` is the original spec for the scroll hero. It describes a train and a testimonial section. The site adapts it to a ship and replaces the testimonials with the `.close` tagline section and the following sections, but the scale system and scroll mapping are followed as written.
- `Blue Horizon (Copy) (1).html` and `Blue Horizon (Copy).md` are an earlier dark-navy version of the site. They are the source of the current copy and section structure, not the current visual design.

## Project skills

`.claude/skills/` contains `tailwind-4-docs`, for Tailwind v4 syntax and gotchas (the project uses v4 CSS-first config, with no `tailwind.config.js`), and `web-design-guidelines`, for UI and accessibility reviews.

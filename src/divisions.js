import { animate, inView, scroll, stagger } from "motion";
import { setWalk } from "./hero.js";
import { scrollToEl } from "./smooth.js";
import { lines, split } from "./split.js";
import { mask } from "./reveal.js";

const D = {
  mining: {
    c: "--color-mine",
    eye: "Mining",
    title: "Ore extracted safely and to grade.",
    text: "Our mining arm runs open-pit operations from drilling through to dispatch. We plan each bench carefully, sample every lot and restore the land we work.",
    list: ["Open-pit excavation and haulage", "Crushing, screening and grading", "Sampling and quality control", "Mine planning and land restoration"],
  },
  infra: {
    c: "--color-infra",
    eye: "Infrastructure",
    title: "The jetties, yards and roads that keep cargo moving.",
    text: "Our infrastructure arm builds and operates the assets between the mine and the ship. A well-run jetty turns vessels around faster and cuts waiting costs for everyone.",
    list: ["Jetty and berth operations", "Stockyards, conveyors and loading equipment", "Haul roads and site development", "Heavy machinery and maintenance"],
  },
  shipping: {
    c: "--color-ship",
    eye: "Shipping",
    title: "Cargo moved by sea, on schedule.",
    text: "Our shipping arm carries dry bulk cargo between ports and coastal jetties. We plan the voyage, handle the paperwork and keep you informed from loading to discharge.",
    list: ["Dry bulk coastal and ocean transport", "Barge and transhipment operations", "Vessel chartering and voyage planning", "Port agency and cargo documentation"],
  },
  commodities: {
    c: "--color-comm",
    eye: "Commodities",
    title: "Bulk materials sourced, stocked and supplied.",
    text: "Our commodities arm connects producers with buyers. Because we control the mining, handling and shipping, we can commit to quantity, quality and delivery dates.",
    list: ["Sourcing and supply of bulk minerals", "Stockpile and inventory management", "Quality inspection and certification", "Domestic and export sales contracts"],
  },
};

// The hero photo and how it is fitted (matches .hero-bg img: cover, object-position 0% 55%).
const PHOTO = { w: 1671, h: 941, px: 0, py: 0.55 };
const CARD = "polygon(14% 0%, 100% 0%, 86% 100%, 0% 100%)";
const ease = [0.16, 1, 0.3, 1];
const clamp = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
// Gentler than inOut (peak speed ~1.6× linear rather than 3×), so the flight never lurches mid-way.
const glide = (t) => (1 - Math.cos(Math.PI * t)) / 2;
const tf = (r) => `translate(${r.x.toFixed(2)}px, ${r.y.toFixed(2)}px) scale(${r.s.toFixed(4)})`;

export function initDivisions() {
  const scene = document.getElementById("scene");
  const divs = document.querySelector("[data-divs]");
  const detail = document.getElementById("div-detail");
  if (!scene || !divs || !detail) return;

  const pin = scene.querySelector(".scene-pin");
  const hero = document.getElementById("home");
  const head = divs.querySelector(".divs-head");
  const anchor = document.getElementById("divisions");
  const slots = [...detail.querySelectorAll("[data-slot]")];
  const heroLayers = ["hero-bg", "hero-veil", "hero-copy", "hero-foot"].map((c) => hero.querySelector(`.${c}`));
  const heroLines = [...hero.querySelectorAll("h1 .ln > span")];
  const title = head.querySelector(".h2");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 64rem) and (orientation: landscape)");
  const $ = (id) => document.getElementById(id);

  const P = [...divs.querySelectorAll(".dpanel")].map((el) => {
    const [x, y, w, h] = el.dataset.crop.split(" ").map(Number);
    const tl = parseFloat(el.style.getPropertyValue("--tl"));
    const br = parseFloat(el.style.getPropertyValue("--br"));
    // Inset a hair so the white gap and sky around each panel never travel with it.
    const clip = `polygon(${tl + 0.8}% 0.8%, 99.2% 0.8%, ${br - 0.8}% 100%, 0.8% 100%)`;
    // Only panels with a sharp photo widen to the card shape; the map keeps its own slant.
    const card = el.querySelector(".dp-photo") ? CARD : clip;
    return { el, k: el.dataset.k, x, y, w, h, clip, card, cut: el.querySelector(".dp-clip") };
  });

  let fly = false;
  let prog = 0;
  let focus = null;
  let busy = false;
  let W = 0, H = 0, padL = 0;

  /* ---------- geometry (fly mode) ---------- */

  // Each panel's box is sized to its row size, so the row is scale 1 and the hero/focus/thumb
  // states are a translate + scale of that box.
  function layout() {
    lines(title); // tags each word with its line (--l) for the scrubbed rise in fly mode
    W = innerWidth;
    H = innerHeight;
    padL = head.getBoundingClientRect().left;

    const k = Math.max(W / PHOTO.w, H / PHOTO.h);
    const ox = (W - PHOTO.w * k) * PHOTO.px;
    const oy = (H - PHOTO.h * k) * PHOTO.py;

    const headBottom = head.offsetTop + head.offsetHeight;
    const gap = Math.max(22, W * 0.016);
    let rh = Math.min(H * 0.46, H - headBottom - 140);
    const place = (rh) => {
      let x = 0;
      return P.map((p, i) => {
        const bw = (p.w / p.h) * rh;
        const tl = (parseFloat(p.clip.slice(8)) / 100) * bw;
        if (i) x += gap - tl;
        const r = { x, bw };
        x += bw * 0.992;
        return r;
      });
    };
    let row = place(rh);
    let span = row[3].x + row[3].bw;
    if (span > W * 0.86) {
      rh *= (W * 0.86) / span;
      row = place(rh);
      span = row[3].x + row[3].bw;
    }
    const left = (W - span) / 2;
    const top = headBottom + Math.max(28, (H - headBottom - rh - 96) / 2);

    P.forEach((p, i) => {
      p.bw = row[i].bw;
      p.bh = rh;
      p.el.style.width = `${p.bw}px`;
      p.el.style.height = `${rh}px`;
      p.row = { x: left + row[i].x, y: top, s: 1 };
      p.hero = { x: ox + p.x * k, y: oy + p.y * k, s: (p.w * k) / p.bw };
    });
  }

  // Focus box on the left, thumbnails in the slots under the detail text.
  function targets() {
    const box = pin.getBoundingClientRect();
    const others = P.filter((p) => p.k !== focus);
    const out = new Map();
    const f = P.find((p) => p.k === focus);
    const fh = Math.min(H * 0.68, (W * 0.5 - 56 - padL) / (f.bw / f.bh));
    out.set(f, { x: padL, y: Math.max(96, (H - fh) / 2 + 28), s: fh / f.bh });
    others.forEach((p, i) => {
      const r = slots[i].querySelector(".slot-box").getBoundingClientRect();
      const s = r.height / p.bh;
      out.set(p, { x: r.left - box.left + (r.width - p.bw * s) / 2, y: r.top - box.top, s });
    });
    return out;
  }

  /* ---------- scroll: hero out, panels to the row ---------- */

  function frame(p) {
    if (!fly) return;
    const a = clamp(p / 0.1);
    const lift = -120 * a;
    heroLayers.forEach((el, i) => {
      if (!el) return;
      el.style.opacity = String(1 - (i < 2 ? a : clamp(p / 0.14)));
      el.style.translate = `0 ${i < 2 ? lift : -160 * clamp(p / 0.14)}px`;
    });
    // The headline's lines slip up out of their masks as the hero leaves, top line first.
    heroLines.forEach((el, i) => (el.style.translate = `0 ${(-110 * inOut(clamp(p / 0.09 - i * 0.25))).toFixed(1)}%`));
    setWalk(p < 0.04);
    if (p > 0.001) scene.dataset.ready = "";

    const r = clamp((p - 0.45) / 0.2);
    divs.style.setProperty("--r", r.toFixed(3));
    P.forEach((q, i) => q.el.style.setProperty("--cr", clamp(r * 1.6 - i * 0.15).toFixed(3)));

    if (focus && !busy && p < 0.56) return close();
    if (focus || busy) return;
    P.forEach((q, i) => {
      // A slight left-to-right stagger; the last panel still lands by p≈0.55, before the hold.
      const t = glide(clamp((p - 0.03 - i * 0.02) / 0.46));
      // The hero rect rides up with the fading photo so the crop stays on its baked twin.
      q.el.style.transform = tf({ x: lerp(q.hero.x, q.row.x, t), y: lerp(q.hero.y + lift, q.row.y, t), s: lerp(q.hero.s, q.row.s, t) });
    });
  }

  // Hand-off to "Pit to market": the stage sinks back and dims while the navy section rises over
  // it, its slanted top edge (the panels' angle) straightening as it lands.
  const chain = document.getElementById("chain");
  function leave(t) {
    if (!fly) return;
    const e = 1 - (1 - t) ** 3;
    divs.style.transform = t ? `translateY(${(-70 * e).toFixed(1)}px) scale(${(1 - 0.08 * e).toFixed(4)})` : "";
    pin.style.setProperty("--dim", (0.55 * e).toFixed(3));
    chain?.style.setProperty("--k", (1 - e).toFixed(3));
  }

  /* ---------- focus ---------- */

  function render(k) {
    const d = D[k];
    detail.style.setProperty("--acc", `var(${d.c})`);
    $("d-eye").textContent = d.eye;
    $("d-title").textContent = d.title;
    $("d-text").textContent = d.text;
    $("d-list").replaceChildren(...d.list.map((x) => Object.assign(document.createElement("li"), { textContent: x })));
    P.filter((p) => p.k !== k).forEach((p, i) => (slots[i].querySelector(".slot-name").textContent = D[p.k].eye));
  }

  function mark() {
    P.forEach((p) => {
      p.el.classList.toggle("is-focus", p.k === focus);
      p.el.classList.toggle("is-thumb", !!focus && p.k !== focus);
      p.el.setAttribute("aria-expanded", p.k === focus);
    });
    if (focus) divs.dataset.focus = focus;
    else delete divs.dataset.focus;
  }

  function move(p, to, clip, quick) {
    const from = p.el.style.transform;
    const fromClip = p.cut.style.clipPath || clip;
    p.el.style.transform = tf(to);
    p.cut.style.clipPath = clip;
    if (quick) return Promise.resolve();
    return Promise.all([
      animate(p.el, { transform: [from, tf(to)] }, { duration: 0.95, ease }),
      animate(p.cut, { clipPath: [fromClip, clip] }, { duration: 0.95, ease }),
    ]);
  }

  function open(k) {
    if (!D[k] || busy) return;
    // From the hero, travel to the row first; the flight plays on the way.
    if (fly && prog < 0.58) {
      scrollToEl(anchor, still.matches);
      return setTimeout(() => open(k), 950);
    }
    const was = focus;
    focus = k;
    render(k);
    mark();
    const quick = still.matches;
    if (fly) {
      busy = true;
      const to = targets();
      Promise.all(P.map((p) => move(p, to.get(p), p.card, quick))).then(() => (busy = false));
      if (!quick) {
        animate(detail.children, { opacity: [0, 1], x: [36, 0] }, { duration: 0.8, ease, delay: stagger(0.05, { startDelay: was ? 0.1 : 0.3 }) });
        const ph = P.find((p) => p.k === k).el.querySelector(".dp-photo");
        if (ph) animate(ph, { scale: [1.08, 1] }, { duration: 1.2, ease });
      }
    } else {
      const el = P.find((p) => p.k === k).el;
      scrollToEl(el, quick);
      if (!quick) animate(detail, { opacity: [0, 1], y: [20, 0] }, { duration: 0.6, ease });
    }
  }

  function close() {
    if (!focus) return;
    const back = P.find((p) => p.k === focus).el;
    focus = null;
    mark();
    if (fly) {
      busy = true;
      Promise.all(P.map((p) => move(p, p.row, p.clip, still.matches))).then(() => {
        busy = false;
        frame(prog);
      });
    }
    back.focus({ preventScroll: true });
  }

  P.forEach((p) => p.el.addEventListener("click", () => p.k !== focus && open(p.k)));
  detail.querySelector("[data-back]").addEventListener("click", close);
  addEventListener("keydown", (e) => e.key === "Escape" && close());

  /* ---------- mode ---------- */

  function setMode() {
    fly = wide.matches && !still.matches;
    scene.dataset.mode = fly ? "fly" : "flow";
    if (fly) {
      scene.prepend(anchor);
      layout();
      if (focus) {
        const to = targets();
        P.forEach((p) => move(p, to.get(p), p.card, true));
      } else P.forEach((p) => (p.cut.style.clipPath = p.clip));
      frame(prog);
    } else {
      divs.prepend(anchor);
      P.forEach((p) => {
        p.el.style.cssText = p.el.style.cssText.replace(/(width|height|transform):[^;]+;?/g, "");
        p.cut.style.clipPath = "";
      });
      heroLayers.forEach((el) => el && (el.style.opacity = el.style.translate = ""));
      heroLines.forEach((el) => (el.style.translate = ""));
      divs.style.transform = "";
      pin.style.removeProperty("--dim");
      chain?.style.removeProperty("--k");
      setWalk(true);
    }
  }

  // The pinned scroll is 320vh: the first 160vh drive the hero → row timeline (prog 0–1), the next
  // 60vh hold the centred row still, and the last 100vh are the hand-off while #chain slides up
  // over the pinned stage (leave 0–1). Keep in sync with .scene[data-mode="fly"] in styles.css.
  function apply(run, p) {
    prog = fly ? clamp(run / (innerHeight * 1.6)) : p;
    frame(prog);
    leave(fly ? clamp((run - innerHeight * 2.2) / innerHeight) : 0);
  }

  // In fly mode the timeline follows the scroll position with a short damped lag, so the flight
  // glides between wheel ticks and touch flicks instead of stepping with each one.
  let goal = -1, run = 0, raf = 0, last = 0;
  function follow(now) {
    if (!fly) return (raf = 0);
    const dt = Math.min(64, now - last);
    last = now;
    run += (goal - run) * (1 - Math.exp(-dt / 90));
    if (Math.abs(goal - run) < 0.4) run = goal;
    apply(run);
    raf = run === goal ? 0 : requestAnimationFrame(follow);
  }

  scroll((p) => {
    const to = p * (scene.offsetHeight - innerHeight);
    const first = goal < 0;
    goal = to;
    if (!fly || first) {
      cancelAnimationFrame(raf);
      raf = 0;
      run = to;
      return apply(to, p);
    }
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(follow);
    }
  }, { target: scene, offset: ["start start", "end end"] });

  setMode();
  // Flow mode has no scroll timeline, so the heading rises line by line as it comes into view.
  if (!still.matches) {
    const words = split(title);
    if (!fly) words.forEach((w) => (w.style.transform = "translateY(110%)"));
    inView(head, () => (fly ? words.forEach((w) => (w.style.transform = "")) : mask(title, 0)), { amount: 0.4 });
  }
  wide.addEventListener("change", setMode);
  still.addEventListener("change", setMode);
  addEventListener("resize", () => fly && setMode());
  // Reveal the crops over their baked twins once the hero photo has settled from its intro.
  setTimeout(() => (scene.dataset.ready = ""), still.matches ? 0 : 2900);

  const h = location.hash.slice(1);
  if (D[h] || h === "divisions") {
    scrollToEl(anchor, true);
    if (D[h]) requestAnimationFrame(() => open(h));
  }
}

import { animate, stagger } from "motion";

const ease = [0.16, 1, 0.3, 1];

// Hero: staged intro and a slow walk along the Mining → Commodities caption. The scroll-out is
// driven by the divisions scene (src/divisions.js).
export function initHero() {
  const hero = document.getElementById("home");
  if (!hero) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const labels = [...hero.querySelectorAll("[data-chain] li")];
  const segs = [...hero.querySelectorAll("[data-chain] .seg")];

  intro(hero, segs);
  walk(hero, labels, segs);
}

function intro(hero, segs) {
  const q = (s) => hero.querySelector(s);
  animate(document.getElementById("top"), { opacity: [0, 1], y: [-18, 0] }, { duration: 1, ease, delay: 0.15 });
  animate(q("[data-hero-img]"), { scale: [1.12, 1], opacity: [0.4, 1] }, { duration: 2.8, ease });
  animate(q(".eyebrow"), { opacity: [0, 1], x: [-14, 0] }, { duration: 0.9, ease, delay: 0.3 });
  animate(hero.querySelectorAll("h1 .ln > span"), { y: ["105%", "0%"] }, { duration: 1.2, ease, delay: stagger(0.13, { startDelay: 0.4 }) });
  animate(hero.querySelectorAll(".hero-copy > [data-intro]:not(.eyebrow)"), { opacity: [0, 1], y: [22, 0] }, { duration: 1, ease, delay: stagger(0.12, { startDelay: 0.75 }) });
  animate(segs, { scaleX: [0, 1] }, { duration: 0.9, ease, delay: stagger(0.15, { startDelay: 1.2 }) });
  animate(q(".scroll-cue"), { opacity: [0, 1], y: [10, 0] }, { duration: 0.9, ease, delay: 1.5 });
}

let walkOn = true;
let rewalk = () => {};

// The divisions scene pauses the caption walk once the hero starts scrolling away.
export function setWalk(on) {
  if (on === walkOn) return;
  walkOn = on;
  rewalk();
}

function walk(hero, labels, segs) {
  if (!labels.length) return;
  let i = -1, timer = 0, visible = true;

  const step = () => {
    const prev = i;
    i = (i + 1) % labels.length;
    labels.forEach((l, k) => l.classList.toggle("is-on", k === i));
    // A glint runs along the line just travelled.
    if (prev >= 0 && segs[prev] && i === prev + 1) {
      animate(segs[prev].firstElementChild, { x: ["-100%", "100%"] }, { duration: 1.1, ease: "easeInOut" });
    }
  };
  const run = () => {
    clearInterval(timer);
    if (visible && walkOn && !document.hidden) timer = setInterval(step, 3200);
  };
  rewalk = run;

  setTimeout(() => {
    step();
    run();
  }, 2000);

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
  }).observe(hero);
  document.addEventListener("visibilitychange", run);
}

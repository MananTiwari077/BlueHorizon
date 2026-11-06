import { animate, inView, scroll, stagger } from "motion";
import { lines } from "./split.js";

const ease = [0.16, 1, 0.3, 1];

// Blocks marked [data-reveal] animate in once as they enter. The value picks the treatment:
//   ""       rise and fade (headings inside get a masked lift)
//   stagger  children rise one after another
//   card     the block lifts in, then its children cascade
//   wipe     a slanted clip wipes open left → right (data-slant keeps the frame's own slant, in %)
//   line     rise, then the .draw accent draws across
//   chain    the stage track draws, nodes pop in, labels follow
// [data-parallax] photos drift inside their frames. Everything is skipped for reduced motion
// (the start state is only hidden under html.js).
const kinds = {
  "": (el, delay) => {
    animate(el, { opacity: [0, 1], y: [36, 0] }, { duration: 1, ease, delay });
    mask(el, delay + 0.1);
  },

  stagger: (el, delay) => {
    hide(el.children);
    el.style.opacity = "1";
    animate([...el.children], { opacity: [0, 1], y: [28, 0] }, { duration: 0.9, ease, delay: stagger(0.08, { startDelay: delay }) });
    mask(el, delay + 0.08);
  },

  card: (el, delay) => {
    animate(el, { opacity: [0, 1], y: [70, 0], scale: [0.96, 1] }, { duration: 1.1, ease, delay });
    animate([...el.children], { opacity: [0, 1], y: [18, 0] }, { duration: 0.8, ease, delay: stagger(0.07, { startDelay: delay + 0.3 }) });
  },

  wipe: (el, delay) => {
    const s = +el.dataset.slant || 0;
    el.style.clipPath = `polygon(${s}% 0%, ${s}% 0%, 0% 100%, 0% 100%)`;
    el.style.opacity = "1";
    animate(
      el,
      { clipPath: [`polygon(${s}% 0%, ${s}% 0%, 0% 100%, 0% 100%)`, `polygon(${s}% 0%, 100% 0%, 100% 100%, 0% 100%)`] },
      { duration: 1.3, ease, delay },
    ).then(() => (el.style.clipPath = ""));
    const img = el.querySelector("img");
    if (img) animate(img, { scale: [1.25, 1] }, { duration: 1.8, ease, delay });
  },

  line: (el, delay) => {
    animate(el, { opacity: [0, 1], y: [36, 0] }, { duration: 1, ease, delay });
    const d = el.querySelector(".draw");
    if (d) animate(d, { scaleX: [0, 1] }, { duration: 0.9, ease, delay: delay + 0.35 });
  },

  chain: (el, delay) => {
    const tracks = el.querySelectorAll(":scope > [aria-hidden]");
    tracks[0].style.transform = "scaleX(0)";
    tracks[1].style.transform = "scaleY(0)";
    hide(el.querySelectorAll(".node, .step > span:last-child"));
    el.style.opacity = "1";
    animate(tracks[0], { transform: ["scaleX(0)", "scaleX(1)"] }, { duration: 1.4, ease, delay });
    animate(tracks[1], { transform: ["scaleY(0)", "scaleY(1)"] }, { duration: 1.4, ease, delay });
    const nodes = [...el.querySelectorAll(".node")];
    animate(nodes, { opacity: [0, 1], scale: [0.4, 1] }, { duration: 0.8, ease, delay: stagger(0.12, { startDelay: delay + 0.2 }) }).then(() =>
      // hand the transform back to CSS so the selected node keeps its scale
      nodes.forEach((n) => (n.style.transform = "")),
    );
    animate(el.querySelectorAll(".step > span:last-child"), { opacity: [0, 1], y: [16, 0] }, { duration: 0.8, ease, delay: stagger(0.12, { startDelay: delay + 0.35 }) });
  },
};

// Pin start states before a block shows, so delayed parts never flash in first.
const hide = (els) => [...els].forEach((e) => (e.style.opacity = "0"));

// Section headings rise out of a mask line by line (each word clips its own glyphs).
export function mask(el, delay) {
  const h = el.matches(".h2") ? el : el.querySelector(".h2");
  if (!h) return;
  lines(h).forEach((ws, i) => animate(ws, { y: ["110%", "0%"] }, { duration: 1.2, ease, delay: delay + i * 0.12 }));
}

export function initReveal() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  inView(
    "[data-reveal]",
    (el) => {
      // Siblings that enter together cascade instead of landing at once.
      const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute("data-reveal"));
      const delay = Math.max(0, sibs.indexOf(el)) * 0.09;
      (kinds[el.dataset.reveal] || kinds[""])(el, delay);
    },
    { amount: 0.2 },
  );

  document.querySelectorAll("[data-parallax]").forEach((img) => {
    scroll(animate(img, { y: ["0%", "-15%"] }, { ease: "linear" }), { target: img.parentElement, offset: ["start end", "end start"] });
  });
}

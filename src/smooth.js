import Lenis from "lenis";

// Header height; matches html { scroll-padding-top } in styles.css.
const OFFSET = -84;

let lenis = null;

// Inertial smooth scrolling for the whole page. Wheel input eases toward its target, so the
// scroll-linked scene and section stacking glide instead of stepping. Touch keeps native scrolling.
// Skipped for reduced motion. Anchor links go through Lenis so they glide too.
export function initSmooth() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, autoRaf: true, anchors: { offset: OFFSET } });
}

// Scroll an element to the top of the viewport (below the header). Falls back to native.
export function scrollToEl(el, instant = false) {
  if (lenis) lenis.scrollTo(el, { offset: OFFSET, immediate: instant, duration: 1.4 });
  else el.scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "start" });
}

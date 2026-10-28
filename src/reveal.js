import { animate, inView } from "motion";

// Section heads and rows rise in once as they enter. Skipped entirely for reduced motion.
export function initReveal() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const els = document.querySelectorAll("[data-reveal]");
  els.forEach((el) => (el.style.opacity = "0"));
  inView(
    els,
    (el) => {
      animate(el, { opacity: [0, 1], y: [24, 0] }, { duration: 0.7, ease: [0.22, 1, 0.36, 1] });
    },
    { amount: 0.25 },
  );
}

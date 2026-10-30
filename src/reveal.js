import { animate, inView, scroll } from "motion";

const ease = [0.16, 1, 0.3, 1];

// Section blocks rise in once as they enter, and [data-parallax] photos drift inside their frames.
// Skipped entirely for reduced motion (the start state is only hidden under html.js).
export function initReveal() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  inView(
    "[data-reveal]",
    (el) => {
      // Siblings that enter together cascade instead of landing at once.
      const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute("data-reveal"));
      const delay = Math.max(0, sibs.indexOf(el)) * 0.09;
      animate(el, { opacity: [0, 1], y: [36, 0] }, { duration: 1, ease, delay });
    },
    { amount: 0.2 },
  );

  document.querySelectorAll("[data-parallax]").forEach((img) => {
    scroll(animate(img, { y: ["0%", "-15%"] }, { ease: "linear" }), { target: img.parentElement, offset: ["start end", "end start"] });
  });
}

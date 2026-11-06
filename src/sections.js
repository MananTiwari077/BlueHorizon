import { scroll } from "motion";

const out = (t) => 1 - (1 - t) ** 3;

// Section seams: each [data-seam] section rides up over the previous one with its top edge
// tilted (the hero panels' angle) and levels it as it scrolls in. A thin bronze line traces the
// edge while it is tilted. Skipped for reduced motion (the CSS only applies under html.js).
export function initSections() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // [data-stack] sections stick once scrolled to their bottom (the CSS reads --h for that).
  const ro = new ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) target.style.setProperty("--h", `${borderBoxSize[0].blockSize}px`);
  });
  document.querySelectorAll("[data-stack]").forEach((sec) => ro.observe(sec));

  document.querySelectorAll("[data-seam]").forEach((sec) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "seam-edge");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<line x1="0" y1="100" x2="100" y2="0" />';
    sec.prepend(svg);
    const line = svg.firstChild;

    scroll(
      (p) => {
        const k = 1 - out(p);
        sec.style.setProperty("--k", k.toFixed(3));
        line.setAttribute("y1", (100 * k).toFixed(2));
      },
      { target: sec, offset: ["start end", "start 0.25"] },
    );
  });
}

import { animate, hover, press } from "motion";

const spring = { type: "spring", stiffness: 320, damping: 18, mass: 0.6 };

// Buttons lean toward the cursor while hovered (fine pointers only) and squash on press.
// The fill sweep and arrow loop are plain CSS (styles.css, "hover animations").
export function initButtons() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pills = document.querySelectorAll(".btn, .divs-back, #menu-btn");

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    hover(pills, (el) => {
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        const dy = (e.clientY - r.top) / r.height - 0.5;
        animate(el, { x: dx * 10, y: dy * 8 }, spring);
      };
      el.addEventListener("pointermove", move);
      return () => {
        el.removeEventListener("pointermove", move);
        animate(el, { x: 0, y: 0 }, spring);
      };
    });
  }

  press(pills, (el) => {
    animate(el, { scale: 0.95 }, spring);
    return () => animate(el, { scale: 1 }, spring);
  });

  // Stage buttons: the node dips under the press.
  press(".step", (el) => {
    const node = el.querySelector(".node");
    animate(node, { scale: 0.9 }, spring);
    return () => animate(node, { scale: 1 }, spring).then(() => (node.style.transform = ""));
  });
}

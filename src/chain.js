import { animate } from "motion";
import site from "virtual:site";

// [division chip, accent token, text, stage key in content/site.json (its photo and focus are edited in the CMS), photo alt]
const C = [
  ["Mining", "--color-mine", "Ore is drilled, excavated and graded at the mine. Each lot is sampled so its quality is known before it moves.", "extract", "Ore being excavated at an open-pit mine"],
  ["Infra", "--color-infra", "Trucks carry the ore along our haul roads to the stockyard, where it is stacked by grade and kept ready for the next vessel.", "haul", "Ore hauled to the stockyard and stacked by grade"],
  ["Infra", "--color-infra", "At the jetty, conveyors and loaders move cargo from the stockpile into the barge or ship. Tonnage is measured as it loads.", "load", "Cargo loaded onto a vessel at the jetty"],
  ["Shipping", "--color-ship", "The vessel sails with its documents in order. We track the voyage and tell the buyer when to expect arrival.", "sail", "A bulk carrier at sea"],
  ["Commodities", "--color-comm", "Cargo is discharged, inspected against the contract and handed to the buyer. Payment and paperwork are closed out.", "deliver", "Cargo discharged and handed over to the buyer"],
];
const ease = [0.16, 1, 0.3, 1];

export function initChain() {
  const steps = [...document.querySelectorAll(".step")];
  const out = document.getElementById("chain-out");
  if (!out || !steps.length) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const fillH = document.querySelector("[data-fill]");
  const fillV = document.querySelector("[data-fill-v]");
  const img = document.getElementById("c-img");
  const $ = (id) => document.getElementById(id);

  const setFill = (i) => {
    const p = i / (C.length - 1);
    const opts = { duration: still.matches ? 0 : 0.9, ease };
    if (fillH) animate(fillH, { scaleX: p }, opts);
    if (fillV) animate(fillV, { scaleY: p }, opts);
  };
  if (fillH) fillH.style.transform = "scaleX(0)";
  if (fillV) fillV.style.transform = "scaleY(0)";

  steps.forEach((s) =>
    s.addEventListener("click", () => {
      const i = +s.dataset.i;
      const [chip, color, text, key, alt] = C[i];
      const photo = site.chain.stages[key];
      steps.forEach((x, k) => {
        x.setAttribute("aria-pressed", x === s);
        x.classList.toggle("done", k < i);
      });
      setFill(i);
      out.style.setProperty("--acc", `var(${color})`);
      $("c-num").textContent = String(i + 1).padStart(2, "0");
      $("c-chip").textContent = chip;
      $("c-text").textContent = text;
      img.srcset = photo.srcset;
      img.src = photo.src;
      img.alt = alt;
      img.style.objectPosition = photo.focus || "";
      if (still.matches) return;
      animate(img, { opacity: [0, 1], scale: [1.12, 1] }, { duration: 1, ease });
      animate([$("c-num"), $("c-chip"), $("c-text")], { opacity: [0, 1], x: [-14, 0] }, { duration: 0.6, ease, delay: (k) => k * 0.06 });
    }),
  );
}

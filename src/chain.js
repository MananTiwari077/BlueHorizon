import { animate } from "motion";

const C = [
  ["Mining", "--color-mine", "Ore is drilled, excavated and graded at the mine. Each lot is sampled so its quality is known before it moves."],
  ["Infra", "--color-infra", "Trucks carry the ore along our haul roads to the stockyard, where it is stacked by grade and kept ready for the next vessel."],
  ["Infra", "--color-infra", "At the jetty, conveyors and loaders move cargo from the stockpile into the barge or ship. Tonnage is measured as it loads."],
  ["Shipping", "--color-ship", "The vessel sails with its documents in order. We track the voyage and tell the buyer when to expect arrival."],
  ["Commodities", "--color-comm", "Cargo is discharged, inspected against the contract and handed to the buyer. Payment and paperwork are closed out."],
];

export function initChain() {
  const steps = [...document.querySelectorAll(".step")];
  const out = document.getElementById("chain-out");
  if (!out) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  steps.forEach((s) =>
    s.addEventListener("click", () => {
      const [chip, color, text] = C[+s.dataset.i];
      steps.forEach((x) => x.setAttribute("aria-pressed", x === s));
      out.style.setProperty("--acc", `var(${color})`);
      document.getElementById("c-chip").textContent = chip;
      document.getElementById("c-text").textContent = text;
      if (!still.matches) animate(out, { opacity: [0.4, 1], x: [-6, 0] }, { duration: 0.3, ease: "easeOut" });
    }),
  );
}

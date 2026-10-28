import { animate } from "motion";

const D = {
  shipping: {
    c: "--color-ship",
    eye: "Shipping",
    title: "Cargo moved by sea, on schedule.",
    text: "Our shipping arm carries dry bulk cargo between ports and coastal jetties. We plan the voyage, handle the paperwork and keep you informed from loading to discharge.",
    list: ["Dry bulk coastal and ocean transport", "Barge and transhipment operations", "Vessel chartering and voyage planning", "Port agency and cargo documentation"],
  },
  infra: {
    c: "--color-infra",
    eye: "Infra",
    title: "The jetties, yards and roads that keep cargo moving.",
    text: "Our infrastructure arm builds and operates the assets between the mine and the ship. A well-run jetty turns vessels around faster and cuts waiting costs for everyone.",
    list: ["Jetty and berth operations", "Stockyards, conveyors and loading equipment", "Haul roads and site development", "Heavy machinery and maintenance"],
  },
  mining: {
    c: "--color-mine",
    eye: "Mining",
    title: "Ore extracted safely and to grade.",
    text: "Our mining arm runs open-pit operations from drilling through to dispatch. We plan each bench carefully, sample every lot and restore the land we work.",
    list: ["Open-pit excavation and haulage", "Crushing, screening and grading", "Sampling and quality control", "Mine planning and land restoration"],
  },
  commodities: {
    c: "--color-comm",
    eye: "Commodities",
    title: "Bulk materials sourced, stocked and supplied.",
    text: "Our commodities arm connects producers with buyers. Because we control the mining, handling and shipping, we can commit to quantity, quality and delivery dates.",
    list: ["Sourcing and supply of bulk minerals", "Stockpile and inventory management", "Quality inspection and certification", "Domestic and export sales contracts"],
  },
};
const order = Object.keys(D);

export function initDivisions() {
  const tabs = [...document.querySelectorAll('[role="tab"][data-k]')];
  const stage = document.getElementById("stage");
  const detail = document.getElementById("detail");
  if (!stage || !tabs.length) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (id) => document.getElementById(id);

  function show(k, focus) {
    const d = D[k];
    if (!d) return;
    tabs.forEach((t) => {
      const on = t.dataset.k === k;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    stage.querySelectorAll(".scene-art img").forEach((s) => s.classList.toggle("show", s.dataset.k === k));
    stage.style.setProperty("--acc", `var(${d.c})`);
    stage.setAttribute("aria-labelledby", `t-${k}`);
    $("d-num").textContent = String(order.indexOf(k) + 1).padStart(2, "0");
    $("d-eye").textContent = d.eye;
    $("d-title").textContent = d.title;
    $("d-text").textContent = d.text;
    $("d-list").replaceChildren(...d.list.map((x) => Object.assign(document.createElement("li"), { textContent: x })));
    if (!still.matches) animate(detail, { opacity: [0, 1], y: [8, 0] }, { duration: 0.35, ease: [0.22, 1, 0.36, 1] });
  }

  tabs.forEach((t) => {
    t.addEventListener("click", () => show(t.dataset.k));
    t.addEventListener("keydown", (e) => {
      const i = order.indexOf(t.dataset.k);
      const next = { ArrowRight: i + 1, ArrowLeft: i + 3, Home: 0, End: 3 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      show(order[next % 4], true);
    });
  });

  const h = location.hash.slice(1);
  if (D[h]) {
    show(h);
    document.getElementById("divisions").scrollIntoView();
  }
}

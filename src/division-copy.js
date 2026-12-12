// Division copy, shared by the page (src/divisions.js) and the build (plugins/site-content.js puts it in the
// JSON-LD, so search engines see all four divisions, not only the one rendered in index.html).
// The Mining entry is also rendered statically in index.html: keep the two in sync.
export const DIVISIONS = {
  mining: {
    c: "--color-mine",
    eye: "Mining",
    title: "Ore extracted safely and to grade.",
    text: "Our mining arm runs open-pit operations from drilling through to dispatch. We plan each bench carefully, sample every lot and restore the land we work.",
    list: ["Open-pit excavation and haulage", "Crushing, screening and grading", "Sampling and quality control", "Mine planning and land restoration"],
  },
  infra: {
    c: "--color-infra",
    eye: "Infrastructure",
    title: "The jetties, yards and roads that keep cargo moving.",
    text: "Our infrastructure arm builds and operates the assets between the mine and the ship. A well-run jetty turns vessels around faster and cuts waiting costs for everyone.",
    list: ["Jetty and berth operations", "Stockyards, conveyors and loading equipment", "Haul roads and site development", "Heavy machinery and maintenance"],
  },
  shipping: {
    c: "--color-ship",
    eye: "Shipping",
    title: "Cargo moved by sea, on schedule.",
    text: "Our shipping arm carries dry bulk cargo between ports and coastal jetties. We plan the voyage, handle the paperwork and keep you informed from loading to discharge.",
    list: ["Dry bulk coastal and ocean transport", "Barge and transhipment operations", "Vessel chartering and voyage planning", "Port agency and cargo documentation"],
  },
  commodities: {
    c: "--color-comm",
    eye: "Commodities",
    title: "Bulk materials sourced, stocked and supplied.",
    text: "Our commodities arm connects producers with buyers. Because we control the mining, handling and shipping, we can commit to quantity, quality and delivery dates.",
    list: ["Sourcing and supply of bulk minerals", "Stockpile and inventory management", "Quality inspection and certification", "Domestic and export sales contracts"],
  },
};

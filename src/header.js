// Header: solid once the page scrolls, the current section marked in the nav, and the phone menu.
export function initHeader() {
  const header = document.getElementById("top");
  if (!header) return;

  const set = () => (header.dataset.scrolled = String(scrollY > 24));
  addEventListener("scroll", set, { passive: true });
  set();

  const btn = document.getElementById("menu-btn");
  const menu = document.getElementById("menu");
  if (btn && menu) {
    const open = (on) => {
      btn.setAttribute("aria-expanded", on);
      menu.dataset.open = on;
      if (on) header.dataset.scrolled = "true";
      else set();
    };
    btn.addEventListener("click", () => open(btn.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (e) => e.target.closest("a") && open(false));
    addEventListener("keydown", (e) => e.key === "Escape" && open(false));
  }

  if (!("IntersectionObserver" in window)) return;
  const links = [...document.querySelectorAll('nav[aria-label="Main"] a')];
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const id = e.target.dataset.nav || e.target.id;
        links.forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === `#${id}` ? "true" : "false"));
      }),
    { rootMargin: "-45% 0px -50% 0px" },
  );
  // The hero sits in the pinned scene, so the scene's own [data-nav] markers stand in for it.
  document.querySelectorAll("main section[id], [data-nav]").forEach((s) => s.closest(".scene-pin") || io.observe(s));
}

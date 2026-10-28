// Header tone (dark over the ship, light once the page is out of the clouds) and the active nav link.
export function initNav() {
  const header = document.getElementById("top");
  const close = document.querySelector(".close");
  const links = [...document.querySelectorAll('nav[aria-label="Main"] a')];
  if (!header) return;

  const tone = () => {
    // Flip once the closing section is coming up: by then the frame is almost all cloud.
    const light = close ? close.getBoundingClientRect().top <= innerHeight * 0.9 : scrollY > innerHeight;
    header.dataset.tone = light ? "light" : "dark";
  };
  addEventListener("scroll", tone, { passive: true });
  addEventListener("resize", tone);
  tone();

  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === `#${e.target.id}` ? "true" : "false"));
      });
    },
    { rootMargin: "-40% 0px -55% 0px" },
  );
  document.querySelectorAll("section[id]").forEach((s) => io.observe(s));
}

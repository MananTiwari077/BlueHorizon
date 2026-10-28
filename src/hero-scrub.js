// Scroll → clip time for the hero pull-up. Follows designReference.md "Scroll → clip mapping".
// The video is never played, looped or faded: it is only scrubbed through currentTime.
const clamp = (x) => Math.min(1, Math.max(0, x));

export function initHero() {
  const track = document.querySelector(".track");
  const video = track?.querySelector("video");
  const last = track?.querySelector("[data-last]");
  if (!track || !video || !last) return;

  const small = matchMedia("(max-width: 900px)").matches || navigator.connection?.saveData;
  video.src = small ? video.dataset.srcSd : video.dataset.srcHd;

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let duration = 5.04;
  let top = 0;
  let end = 1;
  let knee = 0.5;
  let cur = 0;
  let target = 0;

  function measure() {
    const vh = innerHeight;
    top = track.getBoundingClientRect().top + scrollY;
    const lastBottom = last.getBoundingClientRect().bottom + scrollY - top;
    end = lastBottom + 0.75 * vh;
    knee = lastBottom / end;
    track.style.height = `${end + vh}px`;
  }

  function clipTimeAt(y) {
    const p = clamp((y - top) / end);
    const q = p < knee ? (p / knee) * 0.46 : 0.46 + ((p - knee) / (1 - knee)) * 0.54;
    return q * (duration - 1 / 48);
  }

  function seek() {
    if (video.readyState < 1 || video.seeking) return;
    if (Math.abs(video.currentTime - cur) > 1 / 60) video.currentTime = cur;
  }

  function frame() {
    target = clipTimeAt(scrollY);
    cur = still.matches ? target : cur + (target - cur) * 0.22;
    if (Math.abs(target - cur) < 1e-4) cur = target;
    seek();
    requestAnimationFrame(frame);
  }

  video.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(video.duration)) duration = video.duration;
    seek();
  });
  video.addEventListener("seeked", seek);

  // iOS Safari only paints seeked frames after the element has been activated once.
  const unlock = () => {
    const p = video.play();
    if (p) p.then(() => video.pause()).catch(() => {});
    else video.pause();
  };
  addEventListener("touchstart", unlock, { once: true, passive: true });

  measure();
  addEventListener("resize", measure);
  document.fonts?.ready.then(measure);
  addEventListener("load", measure);
  requestAnimationFrame(frame);

  // Recorder mode (?rec=1): a 6.5 s Web Animation drives the progress so a frame-by-frame
  // recorder can call window.__recTime(video, t) and get a deterministic page and clip time.
  if (new URLSearchParams(location.search).has("rec")) {
    const probe = document.createElement("i");
    probe.style.cssText = "position:fixed;width:0;height:0;opacity:0";
    document.body.append(probe);
    const anim = probe.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.03, easing: "cubic-bezier(.45,.05,.55,.95)" },
        { opacity: 1, offset: 0.94 },
        { opacity: 1, offset: 1 },
      ],
      { duration: 6500, fill: "both" },
    );
    anim.pause();
    window.__recTime = (v, t) => {
      anim.currentTime = t * 1000;
      const s = parseFloat(getComputedStyle(probe).opacity) || 0;
      const y = top + s * (end + 0.9 * innerHeight);
      document.documentElement.style.scrollBehavior = "auto";
      scrollTo(0, y);
      const time = clipTimeAt(y);
      cur = target = time;
      if (v) v.currentTime = time;
      return time;
    };
  }
}

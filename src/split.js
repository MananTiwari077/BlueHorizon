// Split a heading into masked words so its lines can rise out of view one after another.
// Each word becomes <span class="w"><span>word</span></span> (the outer span clips); nested
// spans such as the bronze accent keep their colour. The heading keeps its text as aria-label.
export function split(h) {
  if (h.dataset.split) return [...h.querySelectorAll(".w > span")];
  h.dataset.split = "";
  h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());

  const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((t) => {
    const frag = document.createDocumentFragment();
    t.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) return frag.append(" ");
      const w = document.createElement("span");
      w.className = "w";
      w.setAttribute("aria-hidden", "true");
      w.append(Object.assign(document.createElement("span"), { textContent: part }));
      frag.append(w);
    });
    t.replaceWith(frag);
  });
  return [...h.querySelectorAll(".w > span")];
}

// Group a split heading's words by rendered line and tag each word with its line (--l).
export function lines(h) {
  const groups = [];
  let top = null;
  split(h).forEach((s) => {
    const y = s.parentElement.offsetTop;
    if (top === null || Math.abs(y - top) > 4) groups.push([]), (top = y);
    s.parentElement.style.setProperty("--l", groups.length - 1);
    groups.at(-1).push(s);
  });
  return groups;
}

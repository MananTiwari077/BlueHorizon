export function initEnquiry() {
  const f = document.getElementById("enq");
  const out = document.getElementById("f-out");
  const hint = document.getElementById("f-hint");
  if (!f) return;
  const v = (id) => document.getElementById(id).value.trim();

  function build() {
    out.textContent =
      `Enquiry for Blue Horizon – ${v("f-div")}\n` +
      `From: ${v("f-name") || "[your name]"}${v("f-co") ? ", " + v("f-co") : ""}\n\n` +
      (v("f-msg") || "[your message]");
  }
  f.addEventListener("input", build);
  build();

  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const done = () => (hint.textContent = "Copied. Paste it into an email or WhatsApp message to us.");
    const fail = () => {
      const r = document.createRange();
      r.selectNodeContents(out);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      hint.textContent = "Text selected. Copy it with your device’s copy command.";
    };
    try {
      navigator.clipboard.writeText(out.textContent).then(done, fail);
    } catch {
      fail();
    }
  });
}

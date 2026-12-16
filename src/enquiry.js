// Copies el's text. If the browser refuses, selects it instead so the visitor can copy it. Resolves to whether it was copied.
async function copy(el) {
  try {
    await navigator.clipboard.writeText(el.textContent.trim());
    return true;
  } catch {
    const r = document.createRange();
    r.selectNodeContents(el);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    return false;
  }
}

function initEmailCopy() {
  const email = document.getElementById("c-email");
  const btn = document.getElementById("c-email-copy");
  const status = document.getElementById("c-email-status");
  if (!email || !btn) return;
  // When the address needs two lines, break it after the "@". The <wbr> is not part of the copied text.
  const at = email.textContent.indexOf("@");
  if (at > 0) email.firstChild.splitText(at + 1).before(document.createElement("wbr"));
  const icon = btn.querySelector("use");
  const label = btn.querySelector("span");
  let timer;
  btn.hidden = false;
  btn.addEventListener("click", async () => {
    const ok = await copy(email);
    label.textContent = ok ? "Copied" : "Selected";
    icon.setAttribute("href", ok ? "#i-check" : "#i-copy");
    status.textContent = ok ? "Email address copied." : "Email address selected. Copy it with your device’s copy command.";
    clearTimeout(timer);
    timer = setTimeout(() => {
      label.textContent = "Copy";
      icon.setAttribute("href", "#i-copy");
      status.textContent = "";
    }, 2500);
  });
}

export function initEnquiry() {
  initEmailCopy();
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

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    hint.textContent = (await copy(out))
      ? "Copied. Paste it into an email or WhatsApp message to us."
      : "Text selected. Copy it with your device’s copy command.";
  });
}

// Required acknowledgement before Build or Export (Darren 2026-12-13: "Layered, with a must-tick").
// Stands apart from builder.js and app.js on purpose: a capture-phase click listener stops the Build and Export
// buttons (data-build="start" / "export") until the user ticks the box once, then replays the click.
// Bump ACK_VERSION when the disclaimer wording changes so everyone has to tick again.
const ACK_VERSION = "2026-12-13";
const ACK_KEY = "biathlon-fit-disclaimer-ack";
const GATED = new Set(["start", "export"]);

export const acknowledged = () => {
  try { return localStorage.getItem(ACK_KEY) === ACK_VERSION; } catch { return false; }
};

const TEXT = `
  <p><strong>This stock design is for academic study and research only. It is not a product.</strong></p>
  <ul>
    <li>It has not been tested, certified or approved for use on a real rifle.</li>
    <li>A printed stock can crack, break or come loose. That could injure you or someone near you, and damage your
      action, barrel and sights (a biathlon barrelled action costs around US$6,000).</li>
    <li>If you print, fit or shoot it anyway, you do so entirely at your own risk.</li>
    <li>The design, files and every estimate (fit, strength, weight, balance) come with no warranty of any kind, and
      the authors accept no liability for injury, loss or damage.</li>
    <li>Have a qualified gunsmith inspect any stock before it goes on a rifle.</li>
  </ul>
  <p class="disc-small">Plain-language notice, not legal advice. <a href="licences.html#disclaimer" target="_blank" rel="noopener">Full disclaimer</a></p>`;

function ensureDialog() {
  let d = document.getElementById("disclaimer-dialog");
  if (d) return d;
  const style = document.createElement("style");
  style.textContent = `
    #disclaimer-dialog { width: min(560px, 94vw); border: 0; border-radius: 14px; padding: 22px 22px 18px;
      box-shadow: 0 30px 80px rgba(0,0,0,.35); color: var(--ink); }
    #disclaimer-dialog::backdrop { background: rgba(15, 23, 42, .6); }
    #disclaimer-dialog h2 { margin: 0 0 8px; font-size: 19px; color: var(--err); }
    #disclaimer-dialog ul { padding-left: 20px; margin: 8px 0; } #disclaimer-dialog li { margin: 5px 0; }
    #disclaimer-dialog .disc-small { font-size: 13px; color: var(--muted); }
    #disclaimer-dialog label { display: flex; gap: 10px; align-items: flex-start; margin: 14px 0; padding: 12px;
      background: var(--err-soft); border-radius: 10px; font-weight: 600; cursor: pointer; }
    #disclaimer-dialog input[type=checkbox] { width: 20px; height: 20px; margin-top: 2px; flex: none; }
    #disclaimer-dialog .row { display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }`;
  document.head.appendChild(style);
  d = document.createElement("dialog");
  d.id = "disclaimer-dialog";
  d.setAttribute("aria-labelledby", "disclaimer-title");
  d.innerHTML = `<form method="dialog">
    <h2 id="disclaimer-title">Before you build: academic use only</h2>
    ${TEXT}
    <label><input type="checkbox" id="disclaimer-tick" required>
      I understand this design is for academic purposes only, that any real use is at my own risk, and that there is
      no warranty.</label>
    <div class="row">
      <button type="submit" class="btn" value="cancel" formnovalidate>Cancel</button>
      <button type="submit" class="btn primary" value="ok" id="disclaimer-ok" disabled>Continue</button>
    </div></form>`;
  document.body.appendChild(d);
  const tick = d.querySelector("#disclaimer-tick");
  tick.addEventListener("change", () => { d.querySelector("#disclaimer-ok").disabled = !tick.checked; });
  return d;
}

function ask() {
  const d = ensureDialog();
  d.querySelector("#disclaimer-tick").checked = false;
  d.querySelector("#disclaimer-ok").disabled = true;
  d.returnValue = "";
  return new Promise((resolve) => {
    d.addEventListener("close", () => resolve(d.returnValue === "ok" && d.querySelector("#disclaimer-tick").checked),
      { once: true });
    d.showModal();
  });
}

let replay = false;
document.addEventListener("click", async (e) => {
  if (replay) { replay = false; return; }
  const b = e.target.closest?.("button[data-build]");
  if (!b || !GATED.has(b.dataset.build) || acknowledged()) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!(await ask())) return;
  try { localStorage.setItem(ACK_KEY, ACK_VERSION); } catch { /* private mode: ask again next time */ }
  if (b.isConnected && !b.disabled) { replay = true; b.click(); }
}, true);

// "Build my stock": talks to the stock builder service on the stock maker's Mac (print-design
// designs/biathlon-stock/b123d/builder_service.py, http://127.0.0.1:3940). The panel shows only when that
// service answers, so clients filling in the form never see it.
//
// v1.6 (the installed Mac app, print-design packaging/macos): the panel also shows the design's supported fit
// range (GET /range), the build's 8 rendered views, the advisory FEA strength summary and an Export button that
// copies the print files to the export drive only when pressed, and only for a build whose design checks pass.
import { MEASUREMENTS } from "./definitions.js";
export const BUILDER = "http://127.0.0.1:3940";
export const VIEWER = "http://127.0.0.1:3939/viewer";
const JOB_KEY = "biathlon-fit-builder-job";

const STEP_LABEL = {
  update: "Getting the latest design",
  build: "Building every part",
  invariants: "Checking the design rules",
  print_export: "Writing the print files",
  overhangs: "Checking overhangs",
  slivers: "Checking for thin walls",
  clashes: "Checking for clashes",
  thin_spots: "Marking thin spots for review",
  render: "Rendering the stock",
  fea: "Checking strength (FEA)",
};
const VIEW_LABEL = { left: "Left", right: "Right", top: "Top", bottom: "Bottom", front: "Front", back: "Back",
  iso_left: "Iso left", iso_right: "Iso right" };

async function call(path, opts = {}, ms = 0) {
  const ctl = new AbortController();
  const t = ms ? setTimeout(() => ctl.abort(), ms) : null;
  try {
    const r = await fetch(`${BUILDER}${path}`, { ...opts, signal: ctl.signal });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body.error || `builder answered ${r.status}`);
    return body;
  } finally {
    if (t) clearTimeout(t);
  }
}

export async function fetchRange() {
  try { return await call("/range", {}, 120000); } catch { return null; }
}

export const imageURL = (job, file) => `${BUILDER}/jobs/${job}/image/${encodeURIComponent(file)}`;

export async function probe() {
  try { return await call("/health", {}, 1500); } catch { return null; }
}

export async function startBuild(doc) {
  const { job } = await call("/build", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(doc) });
  localStorage.setItem(JOB_KEY, job);
  return job;
}

export const lastJob = () => localStorage.getItem(JOB_KEY);
export const forgetJob = () => localStorage.removeItem(JOB_KEY);
export const jobStatus = (job) => call(`/jobs/${job}`);
export const command = (job, cmd) => call(`/jobs/${job}/${cmd}`, { method: "POST" });

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// The design's supported range, with this athlete's value marked in or out. `values` = {id: number}.
export function rangeHTML(range, values = {}) {
  if (!range) return `<p class="hint">Working out the supported fit range…</p>`;
  if (!range.available) return "";
  const rows = Object.entries(range.measurements || {}).map(([id, r]) => {
    const def = MEASUREMENTS.find((m) => m.id === id);
    const v = values[id];
    const has = typeof v === "number" && !Number.isNaN(v);
    const inside = r && has && v >= r.min && v <= r.max;
    const mark = !has ? "" : inside ? `<span class="in">${v} ✓</span>` : `<span class="out">${v} outside</span>`;
    return `<tr><td>${esc(def ? `${def.letter} · ${def.name}` : r?.name || id)}</td>
      <td>${r ? `${r.min} to ${r.max} ${esc(r.unit)}` : "no value fits"}</td><td>${mark}</td></tr>`;
  }).join("");
  return `<details class="build-range"${Object.values(values).length ? " open" : ""}><summary>Supported fit range</summary>
    <table class="build-table"><thead><tr><th>Measurement</th><th>This design takes</th><th>Yours</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <p class="hint">Each range holds the other measurements at the reference athlete's; the builder checks your full set before it builds.</p></details>`;
}

export function rendersHTML(st) {
  if (!st.renders?.length) return "";
  return `<h4>Proposed design</h4><div class="build-renders">${st.renders.map((r) => `
    <figure><a href="${imageURL(st.job, r.file)}" target="_blank" rel="noopener"><img src="${imageURL(st.job, r.file)}" alt="Stock, ${esc(VIEW_LABEL[r.view] || r.view)} view" loading="lazy"></a>
    <figcaption>${esc(VIEW_LABEL[r.view] || r.view)}</figcaption></figure>`).join("")}</div>`;
}

export function feaHTML(fea) {
  if (!fea) return "";
  if (!fea.ran) return `<h4>Strength check (advisory)</h4><p class="hint">${esc(fea.error || "Not run.")}</p>`;
  const rows = fea.cases.map((c) => `<tr><td>${esc(c.case.replace(/_/g, " "))}</td><td>${esc(c.part.replace(/_/g, " "))}</td>
    <td>${c.safety_factor}</td><td>${c.pass ? '<span class="in">pass</span>' : '<span class="out">below</span>'}</td></tr>`).join("");
  return `<h4>Strength check (advisory)</h4>
    <table class="build-table"><thead><tr><th>Load case</th><th>Part</th><th>Safety factor</th><th>≥ ${fea.gate}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">${fea.pass ? "Every load case keeps the safety factor." : "A load case is below the safety factor: check the FEA report in the build folder before printing."}
    Loads are estimates (${esc(fea.material || "")}); this check advises and does not block the export.</p>`;
}

// The panel for a builder status (null = no build yet). `ready` = the record is complete enough to build.
// extra: { range (GET /range or null), values ({id: number}) }.
export function panelHTML(st, ready, busyCmd = null, extra = {}) {
  const head = `<h3>Build my stock</h3>`;
  const range = rangeHTML(extra.range, extra.values);
  const buildBtn = (label) => `<button type="button" class="btn primary" data-build="start" ${ready ? "" : "disabled"}>${label}</button>`;
  if (!st) {
    return `${head}<p class="hint">The stock builder is running on this Mac. It builds the stock from these measurements, checks it, writes the print files, renders it and checks its strength (about 15 minutes).</p>
      ${range}
      <div class="row-actions">${buildBtn("Build my stock")}</div>
      ${ready ? "" : '<p class="hint">Fix the items above to build.</p>'}`;
  }
  if (st.state === "queued" || st.state === "running") {
    const label = st.state === "queued" ? (st.queued_behind ? `Waiting for ${st.queued_behind} other build${st.queued_behind > 1 ? "s" : ""}` : "Starting")
      : STEP_LABEL[st.step] || "Working";
    return `${head}<p>${esc(label)}…${st.serial ? ` <span class="hint">Stock ${esc(st.serial)}</span>` : ""}</p>
      <div class="build-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${st.progress || 0}">
        <span style="width:${Math.max(3, st.progress || 0)}%"></span></div>
      <p class="hint">${st.progress || 0}% · you can leave this page open or come back to it.</p>`;
  }
  const problems = (st.problems || []).length
    ? `<ul class="build-problems">${st.problems.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : "";
  if (st.refused) {
    return `${head}<div class="callout err"><strong>These measurements are outside what this stock design takes, so nothing was built.</strong>${problems}</div>
      ${range}
      <div class="row-actions">${buildBtn("Build again")}</div>`;
  }
  if (st.state === "failed" && !st.folder) {
    return `${head}<div class="callout err"><strong>The build didn't finish.</strong>${problems}</div>
      <div class="row-actions">${buildBtn("Try again")}</div>`;
  }
  const dis = (c) => (busyCmd ? "disabled" : "") + (busyCmd === c ? ' aria-busy="true"' : "");
  const exportTitle = st.ok ? "Copy the print files, renders and BUILD.md to the export drive" : "Only a build that passes every design check can be exported";
  return `${head}
    <div class="callout ${st.ok ? "ok" : "err"}"><strong>${st.ok ? "All design checks pass." : "Design checks failed: don't print this one."}</strong>
      Stock ${esc(st.serial)}${st.athlete ? ` for ${esc(st.athlete)}` : ""}${st.reused ? " (built before from the same measurements)" : ""}.${problems}</div>
    ${rendersHTML(st)}
    ${feaHTML(st.fea)}
    <div class="row-actions">
      <button type="button" class="btn primary" data-build="export" ${st.ok ? dis("export") : "disabled"} title="${exportTitle}">${busyCmd === "export" ? "Exporting…" : "Export for printing"}</button>
      <a class="btn" href="${VIEWER}" target="_blank" rel="noopener">Open the 3D viewer</a>
      <button type="button" class="btn" data-build="open" ${dis("open")}>Open folder</button>
      ${buildBtn("Build again")}
    </div>
    <p class="hint">${st.ok ? "Export runs only when you press it." : "Export stays off until the design checks pass."} Print files and BUILD.md are in ${esc(st.folder || "")}.</p>`;
}

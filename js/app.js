import { STEPS, MEASUREMENTS, CLIENT_FIELDS, RIFLE_FIELDS, PHOTO_SLOTS, GROUPS, APP_VERSION, SCHEMA_VERSION } from "./definitions.js";
import { BY_ID, emptyDraft, checkValue, crossChecks, report, buildExport, exportFileName, draftFromExport } from "./model.js";
const ASKED = MEASUREMENTS.filter((m) => !m.derivedFrom);   // S follows T and is not asked
import { loadDraft, saveDraft, clearDraft } from "./store.js";
import * as B from "./builder.js";
import { PARTS_GROUPS, PARTS_TOOLS, PARTS_REUSED, PARTS_CHECKED } from "./parts.js";

// Purchase-parts ticks live on this device only; they are not part of the fitting file.
const GOT_KEY = "biathlon-fit-parts-got";
const gotParts = () => { try { return JSON.parse(localStorage.getItem(GOT_KEY)) || {}; } catch { return {}; } };

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const unitLabel = (u) => (u === "deg" ? "°" : u === "count" ? "" : u);

let draft = emptyDraft();
let saveTimer = null;
let installEvt = null;

// ------------------------------------------------------------------ persistence
function touch() {
  draft.updated_at = new Date().toISOString();
  clearTimeout(saveTimer);
  setSaveState("saving");
  saveTimer = setTimeout(async () => setSaveState((await saveDraft(draft)) ? "saved" : "error"), 350);
}
function setSaveState(s) {
  const el = $("#save-state");
  if (!el) return;
  el.dataset.state = s;
  el.textContent = s === "saving" ? "Saving…" : s === "error" ? "Could not save on this device" : "Saved on this device";
}

// ------------------------------------------------------------------ progress
function stepStatus(step) {
  if (step.kind === "client") {
    const req = CLIENT_FIELDS.filter((f) => f.required);
    const done = req.filter((f) => String(draft.client[f.key] ?? "").trim()).length;
    return done === req.length ? "done" : done ? "partial" : "todo";
  }
  if (step.kind === "measure") {
    const done = step.ids.filter((id) => draft.measurements[id] !== undefined && draft.measurements[id] !== "" || draft.skipped[id]).length;
    const err = step.ids.some((id) => checkValue(BY_ID[id], draft.measurements[id]).level === "error");
    return err ? "error" : done === step.ids.length ? "done" : done ? "partial" : "todo";
  }
  if (step.kind === "rifle") return String(draft.rifle.make_model ?? "").trim() ? "done" : "todo";
  if (step.kind === "photos") return Object.keys(draft.photos).length ? "done" : "todo";
  if (step.kind === "parts") {
    const got = gotParts(), ids = PARTS_GROUPS.flatMap((g) => g.items.map((x) => x.id));
    const n = ids.filter((id) => got[id]).length;
    return n === ids.length ? "done" : n ? "partial" : "todo";
  }
  return "todo";
}

function measuredCount() {
  return ASKED.filter((m) => (draft.measurements[m.id] ?? "") !== "" || draft.skipped[m.id]).length;
}

// ------------------------------------------------------------------ render
function render() {
  const i = draft.step;
  const step = STEPS[i];
  document.title = `${step.title} · Biathlon stock fitting`;
  $("#steps").innerHTML = STEPS.map((s, k) => `
    <li><button type="button" class="step-link ${k === i ? "current" : ""}" data-goto="${k}" data-status="${k === 0 ? "" : stepStatus(s)}" ${k === i ? 'aria-current="step"' : ""}>
      <span class="dot">${k === 0 ? "" : k}</span><span class="lbl">${esc(s.title)}</span></button></li>`).join("");
  const pct = Math.round((measuredCount() / ASKED.length) * 100);
  $("#progress-bar").style.width = `${pct}%`;
  $("#progress-text").textContent = `${measuredCount()} of ${ASKED.length} measurements`;
  $("#mobile-step").textContent = i === 0 ? "Getting started" : `Step ${i} of ${STEPS.length - 1} · ${step.title}`;

  const view = $("#view");
  view.innerHTML = VIEWS[step.kind](step);
  view.dataset.kind = step.kind;
  $("#nav-back").hidden = i === 0;
  const next = $("#nav-next");
  next.hidden = i === STEPS.length - 1;
  const upcoming = STEPS[i + 1]?.kind;
  next.textContent = i === 0 ? (draft.updated_at ? "Continue" : "Start fitting") : upcoming === "review" ? "Review" : upcoming === "parts" ? "Purchase parts" : "Next";
  $("#footer-nav").hidden = false;
  if (step.kind === "measure") for (const id of step.ids) updateMsg(id);
  if (step.kind === "review") builderShow();
}

// ------------------------------------------------------------------ stock builder (stock maker's Mac only)
const builder = { up: false, st: null, busy: null, timer: null, range: null };
async function builderShow() {
  if (!builder.up) builder.up = !!(await B.probe());
  if (!builder.up) return;
  if (!builder.range) B.fetchRange().then((r) => { builder.range = r || { available: false }; builderPaint(); });
  if (!builder.st && B.lastJob()) builder.st = await B.jobStatus(B.lastJob()).catch(() => (B.forgetJob(), null));
  builderPaint();
  builderPoll();
}
function builderPaint() {
  const el = $("#builder");
  if (!el) return;
  el.hidden = false;
  const values = {};
  for (const [id, m] of Object.entries(buildExport(draft, { includePhotos: false }).measurements || {}))
    if (typeof m?.value === "number") values[id] = m.value;
  el.innerHTML = B.panelHTML(builder.st, report(draft).ready, builder.busy, { range: builder.range, values });
}
function builderPoll() {
  clearTimeout(builder.timer);
  const st = builder.st;
  if (!st || !["queued", "running"].includes(st.state)) return;
  builder.timer = setTimeout(async () => {
    try { builder.st = await B.jobStatus(st.job); } catch (e) { toast(`Builder: ${e.message}`); }
    builderPaint();
    builderPoll();
  }, 2000);
}
async function builderAct(act) {
  try {
    if (act === "start") {
      const job = await B.startBuild(buildExport(draft, { includePhotos: false }));
      builder.st = { job, state: "queued", progress: 0 };
      builderPaint();
      return builderPoll();
    }
    if (act === "export" && !confirm("Export this build's print files, renders and BUILD.md to the export drive now?")) return;
    builder.busy = act;
    builderPaint();
    const r = await B.command(builder.st.job, act);
    if (act === "export") toast(`Exported to ${r.exported}`);
  } catch (e) {
    toast(`Builder: ${e.message}`);
  } finally {
    builder.busy = null;
    builderPaint();
  }
}

function figureBlock(step) {
  if (!step.figs?.length) return "";
  return `<aside class="figs">${step.figs.map(([src, cap]) => `
    <figure class="fig"><button type="button" class="fig-zoom" data-zoom="img/${src}" aria-label="Enlarge drawing: ${esc(cap)}">
      <img src="img/${src}" alt="${esc(cap)}, measurements marked with lettered badges" loading="lazy"></button>
      <figcaption>${esc(cap)}<span class="zoom-hint">Tap to enlarge</span></figcaption></figure>`).join("")}
    <p class="fig-note">Drawings are not to scale. Measure your shooting side only.</p></aside>`;
}

function drivesTag(m) {
  return m.drives ? `<p class="drives">${esc(m.drives)}</p>` : "";
}

// "?" next to a measurement's name: the longer how-to, what it shapes and the stock picture, in a dialog.
function helpBtn(m) {
  return m.more ? ` <button type="button" class="qmark" data-help="${m.id}" aria-label="More about ${esc(m.name)}">?</button>` : "";
}

// Picture of the stock area this measurement shapes (orange), beside the generic drawing.
function stockThumb(m) {
  return m.stock ? `<button type="button" class="stock-thumb" data-zoom="img/stock/${m.stock}" aria-label="Enlarge: ${esc(m.stockCap ?? "")}">
      <img src="img/stock/${m.stock}" alt="${esc(m.stockCap ?? "")}, shown in orange" loading="lazy"></button>` : "";
}

function openHelp(id) {
  const m = BY_ID[id];
  const u = unitLabel(m.unit);
  $("#info-title").textContent = `${m.letter ?? m.id} · ${m.name}`;
  $("#info-body").innerHTML = `<p>${esc(m.more)}</p>
    ${m.drives ? `<p class="drives"><span class="drives-tag">Shapes your stock</span> ${esc(m.drives)}</p>` : ""}
    ${m.stock ? `<figure class="info-fig"><img src="img/stock/${m.stock}" alt="${esc(m.stockCap ?? "")}"><figcaption>${esc(m.stockCap ?? "")} in orange.</figcaption></figure>` : ""}
    ${m.typical ? `<p class="typ">Typical ${m.typical[0]}–${m.typical[1]} ${u}.</p>` : ""}
    ${m.builds ? `<p class="typ">The stock can be built for ${m.builds[0]}–${m.builds[1]} ${u}.</p>` : ""}`;
  $("#info").showModal();
}

function measureField(id) {
  const m = BY_ID[id];
  const v = draft.measurements[id] ?? "";
  const skipped = !!draft.skipped[id];
  if (m.options) {
    return `<div class="mfield" id="f-${id}">
      <span class="badge">${m.letter ?? id}</span>
      <div class="mtext"><div class="mhead"><label class="mname" id="l-${id}">${esc(m.name)}</label>${helpBtn(m)}</div>${drivesTag(m)}<p class="how">${esc(m.how)}</p>${stockThumb(m)}</div>
      <div class="seg" role="radiogroup" aria-labelledby="l-${id}">
        ${m.options.map((o) => `<button type="button" role="radio" aria-checked="${v === o}" class="seg-btn ${v === o ? "on" : ""}" data-side="${id}" data-val="${o}">${o === "L" ? "Left" : "Right"}</button>`).join("")}
      </div>
      <p class="msg" id="msg-${id}" aria-live="polite"></p></div>`;
  }
  const u = unitLabel(m.unit);
  return `<div class="mfield ${skipped ? "skipped" : ""}" id="f-${id}">
    <span class="badge">${m.letter ?? id}</span>
    <div class="mtext"><div class="mhead"><label class="mname" for="in-${id}">${esc(m.name)}</label>${helpBtn(m)}</div>${drivesTag(m)}<p class="how">${esc(m.how)}</p>${stockThumb(m)}</div>
    <div class="inwrap">
      <div class="unit-input"><input id="in-${id}" data-m="${id}" type="text" inputmode="${m.signed ? "text" : "decimal"}" autocomplete="off"
        value="${esc(v)}" ${skipped ? "disabled" : ""} aria-describedby="msg-${id}" placeholder="—"><span class="unit">${u}</span></div>
      <label class="skip"><input type="checkbox" data-skip="${id}" ${skipped ? "checked" : ""}> Can't measure</label>
    </div>
    <p class="msg" id="msg-${id}" aria-live="polite"></p></div>`;
}

function updateMsg(id) {
  const el = $(`#msg-${id}`);
  if (!el) return;
  const f = $(`#f-${id}`);
  if (draft.skipped[id]) { el.textContent = "Marked as unknown. Add a photo if you can; we'll take it from there."; f.dataset.level = "info"; return; }
  const r = checkValue(BY_ID[id], draft.measurements[id]);
  let msg = r.msg ?? "", level = r.level;
  if (level === "ok") {
    const cc = crossChecks(draft).find((c) => c.ids.includes(id) && c.ids.every((x) => $(`#f-${x}`)));
    if (cc) { msg = cc.msg; level = "warn"; }
  }
  el.textContent = msg;
  f.dataset.level = level;
}

function field(f, val, scope) {
  const id = `${scope}-${f.key}`;
  if (f.type === "choice") {
    return `<div class="field"><span class="flabel" id="${id}-l">${esc(f.label)}</span>
      <div class="seg wrap" role="radiogroup" aria-labelledby="${id}-l">${f.options.map(([k, lbl]) =>
        `<button type="button" role="radio" aria-checked="${val === k}" class="seg-btn ${val === k ? "on" : ""}" data-choice="${scope}.${f.key}" data-val="${k}">${esc(lbl)}</button>`).join("")}</div>
      ${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ""}</div>`;
  }
  const isNum = f.type === "number";
  const input = `<input id="${id}" data-field="${scope}.${f.key}" type="${isNum ? "text" : f.type}" ${isNum ? 'inputmode="decimal"' : ""}
    value="${esc(val ?? "")}" placeholder="${esc(f.placeholder ?? "")}" ${f.autocomplete ? `autocomplete="${f.autocomplete}"` : ""} ${f.required ? "required" : ""}>`;
  return `<div class="field"><label class="flabel" for="${id}">${esc(f.label)}${f.required ? ' <span class="req" aria-hidden="true">*</span>' : ""}</label>
    ${isNum && f.unit !== "count" ? `<div class="unit-input">${input}<span class="unit">${esc(f.unit)}</span></div>` : input}
    ${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ""}<p class="msg" id="msg-${id}" aria-live="polite"></p></div>`;
}

const VIEWS = {
  welcome() {
    const resume = draft.updated_at ? `<div class="callout">
      <strong>Welcome back.</strong> Your answers from ${new Date(draft.updated_at).toLocaleString()} are saved on this device.
      <button type="button" class="link" data-act="reset">Start over instead</button></div>` : "";
    return `<section class="welcome">
      <div class="hero">
        <p class="eyebrow">Made-to-measure biathlon stock</p>
        <h1>Your fitting, step by step</h1>
        <p class="lead">This guide collects everything we need to shape a stock around your body and your rifle. It takes about 10 minutes with a helper. Each measurement has a letter, and the drawings show exactly where to take it.</p>
        ${resume}
      </div>
      <div class="cards3">
        <div class="mini"><h3>You will need</h3><ul><li>Tape measure and a 30 cm ruler</li><li>A helper and a phone camera</li><li>A mirror, and a few tubes or dowels about 30–48 mm across (for D)</li><li>Your current rifle, set up as you shoot it</li></ul></div>
        <div class="mini"><h3>How to measure</h3><ul><li>Wear light race clothing</li><li>Measure your shooting side only</li><li>Take each one twice and enter the average</li><li>Everything is in millimetres</li></ul></div>
        <div class="mini"><h3>Your data</h3><ul><li>Answers are saved on this device as you go</li><li>Works offline once loaded</li><li>At the end you download one file and send it to your stock maker</li><li>Not sure of a value? Mark it “Can't measure”</li></ul></div>
      </div>
      <div class="row-actions">
        <label class="btn ghost file-btn">Open a saved fitting file<input type="file" accept="application/json,.json" data-act="import" hidden></label>
        <button type="button" class="btn ghost" data-act="defaults" title="Fills every step with a made-up 180 cm left-handed shooter, for testing">Load defaults</button>
        ${installEvt ? '<button type="button" class="btn ghost" data-act="install">Install on this device</button>' : ""}
      </div></section>`;
  },
  client(step) {
    return `<header class="vh"><p class="eyebrow">Step 1</p><h2>${esc(step.title)}</h2><p class="intro">So we can match your measurements to your order and get back to you.</p></header>
      <div class="form-grid">${CLIENT_FIELDS.map((f) => field(f, draft.client[f.key] ?? (f.key === "date_measured" ? "" : ""), "client")).join("")}</div>`;
  },
  measure(step) {
    const n = STEPS.indexOf(step);
    return `<header class="vh"><p class="eyebrow">Step ${n} · ${BY_ID[step.ids[0]].letter}${step.ids.length > 1 ? ` to ${BY_ID[step.ids.at(-1)].letter}` : ""}</p><h2>${esc(step.title)}</h2>
      <p class="intro">${esc(step.intro ?? "")}</p></header>
      <div class="measure-layout">${figureBlock(step)}<div class="mlist">${step.ids.map(measureField).join("")}</div></div>`;
  },
  rifle(step) {
    const n = STEPS.indexOf(step);
    return `<header class="vh"><p class="eyebrow">Step ${n}</p><h2>${esc(step.title)}</h2><p class="intro">So the new stock fits your action, barrel and accessories.</p></header>
      <div class="form-grid">${RIFLE_FIELDS.filter((f) => !f.showIf || f.showIf(draft.rifle)).map((f) => field(f, draft.rifle[f.key], "rifle")).join("")}</div>`;
  },
  photos(step) {
    const n = STEPS.indexOf(step);
    return `<header class="vh"><p class="eyebrow">Step ${n}</p><h2>${esc(step.title)}</h2>
      <p class="intro">Photos let us check anything you couldn't measure. The harness clip and sling clip matter most: please include a ruler in frame. Photos are resized and stored in your fitting file.</p></header>
      <div class="photo-grid">${PHOTO_SLOTS.map((s) => {
        const p = draft.photos[s.key];
        return `<div class="photo ${p ? "has" : ""}">
          ${p ? `<img src="${p.dataUrl}" alt="${esc(s.label)}">` : `<div class="ph-empty" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 7h3l2-2.5h6L17 7h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></div>`}
          <div class="ph-meta"><strong>${esc(s.label)}</strong><span>${esc(s.hint)}</span></div>
          <div class="ph-actions"><label class="btn small ${p ? "ghost" : ""}">${p ? "Replace" : "Add photo"}<input type="file" accept="image/*" data-photo="${s.key}" hidden></label>
          ${p ? `<button type="button" class="btn small ghost" data-rmphoto="${s.key}">Remove</button>` : ""}</div></div>`;
      }).join("")}</div>
      <div class="field notes"><label class="flabel" for="notes">Anything else we should know?</label>
        <textarea id="notes" data-field="notes" rows="4" placeholder="Injuries, comfort issues with your current stock, colour or finish wishes.">${esc(draft.notes)}</textarea></div>`;
  },
  review(step) {
    const r = report(draft);
    const n = STEPS.indexOf(step);
    const issue = (list, cls, title) => list.length ? `<div class="issues ${cls}"><h3>${title}</h3><ul>${list.map((x) =>
      `<li><button type="button" class="link" data-jump="${x.where}:${x.key}">${esc(x.msg ?? x.label)}</button></li>`).join("")}</ul></div>` : "";
    const missingMeasures = r.missing.filter((x) => x.where === "measure");
    const missingOther = r.missing.filter((x) => x.where !== "measure");
    const groups = Object.entries(GROUPS).map(([g, title]) => {
      const rows = MEASUREMENTS.filter((m) => m.group === g && !m.derivedFrom).map((m) => {
        const v = draft.measurements[m.id];
        const lvl = draft.skipped[m.id] ? "info" : checkValue(m, v).level;
        const shown = draft.skipped[m.id] ? "Unknown" : v === undefined || v === "" ? "—" : m.options ? (v === "L" ? "Left" : "Right") : `${v} ${unitLabel(m.unit)}`;
        return `<tr data-level="${lvl}"><td><span class="badge sm">${m.letter ?? m.id}</span></td><td>${esc(m.name)}${m.drives ? ' <span class="drives-tag sm" title="Shapes your stock">fit</span>' : ""}</td><td class="val">${esc(shown)}</td></tr>`;
      }).join("");
      return rows ? `<div class="rgroup"><h4>${esc(title)}</h4><table>${rows}</table></div>` : "";
    }).join("");
    return `<header class="vh"><p class="eyebrow">Step ${n}</p><h2>${esc(step.title)}</h2>
      <p class="intro">Check your answers, confirm, then download your fitting file and send it to your stock maker.</p></header>
      ${r.errors.length || r.warnings.length || r.missing.length ? "" : '<div class="callout ok"><strong>Everything looks complete.</strong> Thank you.</div>'}
      ${issue(r.errors, "err", "Please fix")}
      ${issue(missingOther, "err", "Still needed")}
      ${issue(r.warnings, "warn", "Please double-check")}
      ${issue(missingMeasures, "info", `Not yet measured (${missingMeasures.length})`)}
      <div class="callout mark"><strong>Marking on your stock</strong>
        <div class="mark-preview"><span>${esc((draft.client.name || "Your name").toUpperCase())}</span>
        <span>${esc((draft.client.club_nation || "Club").toUpperCase())} · serial added when the stock is built</span></div>
        <p class="hint">Debossed on the spare-magazine side, from your details. Change them in step 1.</p></div>
      <div class="review-grid">${groups}</div>
      <div class="signoff">
        <label class="check"><input type="checkbox" data-consent ${draft.consent ? "checked" : ""}> I confirm these measurements are mine and were taken as described.</label>
        <div class="field"><label class="flabel" for="signed">Your name</label><input id="signed" data-field="signed_name" type="text" value="${esc(draft.signed_name)}" autocomplete="name"></div>
        <div class="row-actions">
          <button type="button" class="btn primary" data-act="download" ${r.ready && draft.consent && draft.signed_name.trim() ? "" : "disabled"}>Download fitting file</button>
          ${navigator.canShare ? `<button type="button" class="btn" data-act="share" ${r.ready && draft.consent && draft.signed_name.trim() ? "" : "disabled"}>Share…</button>` : ""}
          <button type="button" class="btn ghost" data-act="reset">Start a new fitting</button>
        </div>
        <section class="builder" id="builder" hidden aria-live="polite"></section>
        <p class="hint" id="dl-hint">${r.ready ? (draft.consent && draft.signed_name.trim() ? "One JSON file, ready to email to your stock maker." : "Tick the box and type your name to download.") : "Fix the items above to download."}</p>
      </div>`;
  },
};

VIEWS.parts = (step) => {
  const n = STEPS.indexOf(step), got = gotParts();
  const link = (url, label) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : esc(label);
  const groups = PARTS_GROUPS.map((g) => `<section class="parts-group">
      <h3>${esc(g.title)} <span class="where">${esc(g.where)}</span></h3>
      <p class="hint">${esc(g.note)}</p>
      <div class="parts-scroll"><table class="parts-table">
        <thead><tr><th class="got"><span class="sr-only">Got it</span></th><th>Part</th><th>Per stock</th><th>Used for</th><th>Buy</th></tr></thead>
        <tbody>${g.items.map((x) => `<tr class="${got[x.id] ? "is-got" : ""}">
          <td class="got"><input type="checkbox" data-got="${x.id}" ${got[x.id] ? "checked" : ""} aria-label="Got ${esc(x.part)} ${esc(x.size)}"></td>
          <td><strong>${esc(x.part)}</strong><span class="size">${esc(x.size)}</span>${x.warn ? `<span class="pwarn">${esc(x.warn)}</span>` : ""}</td>
          <td class="need">${esc(x.need)}</td>
          <td>${esc(x.use)}</td>
          <td>${link(x.url, x.buy)}${x.alt ? `<br>${link(x.alt.url, x.alt.label)}` : ""}</td></tr>`).join("")}</tbody>
      </table></div>
      ${g.total ? `<p class="parts-total">${esc(g.total)}</p>` : ""}</section>`).join("");
  return `<header class="vh"><p class="eyebrow">Step ${n}</p><h2>${esc(step.title)}</h2>
      <p class="intro">Everything to buy for one stock, apart from the printed parts. Tick each one off as you get it (saved on this device).
      Parts list as of ${esc(PARTS_CHECKED)}.</p></header>
      <div class="callout"><strong>Prices.</strong> Amazon.ca prices are not checked; pick the listed variant on the page. Filament prices are the Bambu Lab sale prices seen on ${esc(PARTS_CHECKED)}.</div>
      ${groups}
      <div class="cards3 parts-extra">
        <div class="mini"><h3>Tools</h3><ul>${PARTS_TOOLS.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
        <div class="mini"><h3>Moved over from your rifle</h3><ul>${PARTS_REUSED.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
        <div class="mini"><h3>Printing it</h3><ul><li>No suitable printer? <a href="print-services.html">Online printing services</a></li></ul></div>
      </div>`;
};

// ------------------------------------------------------------------ navigation
function go(i) {
  draft.step = Math.max(0, Math.min(STEPS.length - 1, i));
  touch();
  render();
  $("#main").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

function jumpTo(where, key) {
  let idx = STEPS.findIndex((s) => (where === "measure" ? s.kind === "measure" && s.ids.includes(key) : s.kind === where));
  if (idx < 0) return;
  go(idx);
  const el = where === "measure" ? $(`#in-${key}`) ?? $(`#f-${key} .seg-btn`) : $(`#${where}-${key}`);
  setTimeout(() => el?.focus(), 50);
}

// ------------------------------------------------------------------ photos
async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
    const max = 1600, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(img, 0, 0, w, h);
    return { dataUrl: c.toDataURL("image/jpeg", 0.82), name: file.name, type: "image/jpeg", width: w, height: h };
  } finally { URL.revokeObjectURL(url); }
}

// ------------------------------------------------------------------ export
function exportBlob() {
  const doc = buildExport(draft);
  return { blob: new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" }), name: exportFileName(draft) };
}
function download() {
  const { blob, name } = exportBlob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`Saved ${name}`);
}
async function share() {
  const { blob, name } = exportBlob();
  const file = new File([blob], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Biathlon stock fitting" }); } catch { /* cancelled */ }
  } else download();
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3500);
}

// ------------------------------------------------------------------ events
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.m) {
    const id = t.dataset.m;
    draft.measurements[id] = t.value.trim().replace(",", ".").replace("−", "-");
    updateMsg(id);
    for (const c of crossChecks(draft)) if (c.ids.includes(id)) c.ids.forEach(updateMsg);
    for (const s of STEPS) if (s.kind === "measure" && s.ids.includes(id)) s.ids.forEach(updateMsg);
    touch(); refreshNav();
  } else if (t.dataset.field) {
    const [scope, key] = t.dataset.field.split(".");
    if (key) draft[scope][key] = t.value; else draft[scope] = t.value;
    if (scope === "rifle") {
      const f = RIFLE_FIELDS.find((x) => x.key === key);
      if (f?.type === "number") {
        draft.rifle[key] = t.value.trim().replace(",", ".");
        const r = checkValue(f, draft.rifle[key]);
        const m = $(`#msg-rifle-${key}`); m.textContent = r.msg ?? ""; m.closest(".field").dataset.level = r.level;
      }
    }
    if (scope === "signed_name") refreshReviewButtons();
    touch(); refreshNav();
  }
});

document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.dataset.skip) {
    const id = t.dataset.skip;
    if (t.checked) { draft.skipped[id] = true; delete draft.measurements[id]; } else delete draft.skipped[id];
    touch(); render();
  } else if (t.dataset.photo) {
    const file = t.files?.[0];
    if (!file) return;
    try { draft.photos[t.dataset.photo] = await readPhoto(file); touch(); render(); }
    catch { toast("That photo could not be read. Try a JPEG or PNG."); }
  } else if (t.dataset.act === "import") {
    const file = t.files?.[0];
    if (!file) return;
    try {
      const d = draftFromExport(JSON.parse(await file.text()));
      d.step = 1; draft = d; touch(); render(); toast("Fitting file loaded.");
    } catch (err) { toast(err.message || "Could not read that file."); }
  } else if (t.dataset.got) {
    const got = gotParts();
    if (t.checked) got[t.dataset.got] = true; else delete got[t.dataset.got];
    try { localStorage.setItem(GOT_KEY, JSON.stringify(got)); } catch {}
    t.closest("tr")?.classList.toggle("is-got", t.checked);
    refreshNav();
  } else if (t.hasAttribute("data-consent")) {
    draft.consent = t.checked; touch(); refreshReviewButtons();
  }
});

// Test record: a made-up 180 cm left-handed adult male inside the builder's fit range (samples/README.md).
const DEFAULTS_URL = "samples/default-180cm-left.json";
async function loadDefaults() {
  if (draft.updated_at && !confirm("Replace what is entered on this device with the default test measurements?")) return;
  try {
    const res = await fetch(DEFAULTS_URL);
    if (!res.ok) throw new Error();
    const d = draftFromExport(await res.json());
    d.step = 1; draft = d; touch(); render(); toast("Default test measurements loaded (180 cm, left-handed).");
  } catch { toast("Could not load the default measurements."); }
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button, [data-goto]");
  if (!b) return;
  if (b.dataset.goto !== undefined) return go(Number(b.dataset.goto));
  if (b.dataset.side) { draft.measurements[b.dataset.side] = b.dataset.val; touch(); render(); return; }
  if (b.dataset.choice) {
    const [scope, key] = b.dataset.choice.split(".");
    draft[scope][key] = draft[scope][key] === b.dataset.val ? undefined : b.dataset.val;
    touch(); render(); return;
  }
  if (b.dataset.rmphoto) { delete draft.photos[b.dataset.rmphoto]; touch(); render(); return; }
  if (b.dataset.zoom) return openZoom(b.dataset.zoom, b.querySelector("img")?.alt);
  if (b.dataset.help) return openHelp(b.dataset.help);
  if (b.dataset.jump) { const [w, k] = b.dataset.jump.split(":"); return jumpTo(w, k); }
  if (b.dataset.build) return builderAct(b.dataset.build);
  switch (b.dataset.act) {
    case "download": return download();
    case "share": return share();
    case "install": installEvt?.prompt(); installEvt = null; return;
    case "defaults": return loadDefaults();
    case "reset":
      if (confirm("Start a new fitting? Everything entered on this device will be cleared.")) {
        await clearDraft(); draft = emptyDraft(); render();
      }
      return;
  }
  if (b.id === "nav-next") go(draft.step + 1);
  if (b.id === "nav-back") go(draft.step - 1);
  if (b.id === "zoom-close") $("#zoom").close();
  if (b.id === "info-close") $("#info").close();
});

function refreshNav() {
  const i = draft.step;
  for (const el of document.querySelectorAll(".step-link")) {
    const k = Number(el.dataset.goto);
    if (k) el.dataset.status = stepStatus(STEPS[k]);
  }
  $("#progress-bar").style.width = `${Math.round((measuredCount() / ASKED.length) * 100)}%`;
  $("#progress-text").textContent = `${measuredCount()} of ${ASKED.length} measurements`;
  if (STEPS[i].kind === "rifle") {
    // re-render only when a conditional field toggles
  }
}
function refreshReviewButtons() {
  if (STEPS[draft.step].kind !== "review") return;
  const ok = report(draft).ready && draft.consent && draft.signed_name.trim();
  document.querySelectorAll('[data-act="download"],[data-act="share"]').forEach((x) => (x.disabled = !ok));
  const h = $("#dl-hint");
  if (h && report(draft).ready) h.textContent = ok ? "One JSON file, ready to email to your stock maker." : "Tick the box and type your name to download.";
}

function openZoom(src, alt) {
  const d = $("#zoom");
  $("#zoom-img").src = src; $("#zoom-img").alt = alt ?? "";
  d.showModal();
}
$("#zoom").addEventListener("click", (e) => { if (e.target.id === "zoom") e.currentTarget.close(); });
$("#info").addEventListener("click", (e) => { if (e.target.id === "info") e.currentTarget.close(); });

document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.matches("input[data-m], input[data-field]") && !e.target.matches("textarea")) {
    const inputs = [...document.querySelectorAll("#view input[type=text]:not(:disabled), #view input[type=email], #view input[type=tel], #view input[type=date]")];
    const k = inputs.indexOf(e.target);
    if (k >= 0 && k < inputs.length - 1) { e.preventDefault(); inputs[k + 1].focus(); }
    else if (!["review", "parts"].includes(STEPS[draft.step].kind)) { e.preventDefault(); go(draft.step + 1); }
  }
});

// ------------------------------------------------------------------ PWA
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (draft.step === 0) render(); });
function netState() { document.body.classList.toggle("offline", !navigator.onLine); }
window.addEventListener("online", netState); window.addEventListener("offline", netState);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then((reg) => {
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w?.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) toast("An update is ready. It will load next time you open the app.");
      });
    });
  }).catch(() => {});
}

// ------------------------------------------------------------------ boot
(async () => {
  const saved = await loadDraft();
  if (saved) draft = Object.assign(emptyDraft(), saved);
  if (!draft.client.date_measured) draft.client.date_measured = new Date().toISOString().slice(0, 10);
  $("#version").textContent = `App ${APP_VERSION} · data format v${SCHEMA_VERSION}`;
  netState();
  render();
  setSaveState("saved");
})();

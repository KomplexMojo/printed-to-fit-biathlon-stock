// Validation and export. Pure functions, no DOM, so they can be tested in Node.
import {
  MEASUREMENTS, RIFLE_FIELDS, CLIENT_FIELDS, PHOTO_SLOTS, CROSS_CHECKS, CAD_PARAMETERS,
  IBU_CONSTRAINTS, COORDINATE_FRAME, MARKING, GROUPS, SCHEMA_ID, SCHEMA_VERSION, APP_VERSION,
} from "./definitions.js";
import { SCHEMA_URL } from "./config.js";

export const BY_ID = Object.fromEntries(MEASUREMENTS.map((m) => [m.id, m]));

export function emptyDraft() {
  return {
    client: {}, measurements: {}, skipped: {}, rifle: {}, photos: {}, notes: "",
    consent: false, signed_name: "", updated_at: null, step: 0,
  };
}

// Check one numeric value against a definition with typical / limits / builds.
// Returns { level: "ok" | "warn" | "error", msg }.
export function checkValue(def, value) {
  if (value === null || value === undefined || value === "") return { level: "empty" };
  if (def.options) return def.options.includes(value) ? { level: "ok" } : { level: "error", msg: "Choose one." };
  const v = Number(value);
  if (!Number.isFinite(v)) return { level: "error", msg: "Enter a number." };
  const unit = def.unit === "deg" ? "°" : def.unit === "count" ? "" : ` ${def.unit}`;
  if (def.limits && (v < def.limits[0] || v > def.limits[1])) {
    const cm = def.unit === "mm" && v * 10 >= def.limits[0] && v * 10 <= def.limits[1];
    return { level: "error", msg: cm ? `This looks like centimetres. Please enter millimetres (${v * 10} mm?).`
      : `That doesn't look right: we accept ${def.limits[0]}–${def.limits[1]}${unit}. Please re-measure.` };
  }
  if (def.builds && (v < def.builds[0] || v > def.builds[1])) {
    return { level: "warn", msg: `The stock can be built for ${def.builds[0]}–${def.builds[1]}${unit} and yours is outside that. Check it; if it is right, talk to your stock maker.` };
  }
  if (def.typical && (v < def.typical[0] || v > def.typical[1])) {
    return { level: "warn", msg: `Unusual value; typical is ${def.typical[0]}–${def.typical[1]}${unit}. Please double-check.` };
  }
  return { level: "ok" };
}

export function numericValues(draft) {
  const out = {};
  for (const m of MEASUREMENTS) {
    const raw = draft.measurements[m.id];
    if (raw === undefined || raw === null || raw === "") continue;
    out[m.id] = m.options ? raw : Number(raw);
  }
  for (const m of MEASUREMENTS) if (m.derivedFrom && out[m.id] === undefined && out[m.derivedFrom] !== undefined) out[m.id] = out[m.derivedFrom];
  return out;
}

export function crossChecks(draft) {
  const v = numericValues(draft);
  const res = [];
  for (const c of CROSS_CHECKS) {
    if (c.ids.every((id) => typeof v[id] === "number" && Number.isFinite(v[id])) && c.test(v)) res.push(c);
  }
  return res;
}

// Whole-draft report used by the review step.
export function report(draft) {
  const errors = [], warnings = [], missing = [];
  for (const f of CLIENT_FIELDS) {
    if (f.required && !String(draft.client[f.key] ?? "").trim()) missing.push({ where: "client", key: f.key, label: f.label });
  }
  if (draft.client.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.client.email))
    errors.push({ where: "client", key: "email", msg: "Email address looks incomplete." });
  for (const m of MEASUREMENTS) {
    const r = checkValue(m, draft.measurements[m.id]);
    if (m.derivedFrom) continue;
    if (r.level === "empty") { if (!draft.skipped[m.id]) missing.push({ where: "measure", key: m.id, label: `${m.letter ?? m.id} · ${m.name}` }); }
    else if (r.level === "error") errors.push({ where: "measure", key: m.id, msg: `${m.letter ?? m.id} · ${m.name}: ${r.msg}` });
    else if (r.level === "warn") warnings.push({ where: "measure", key: m.id, msg: `${m.letter ?? m.id} · ${m.name}: ${r.msg}` });
  }
  for (const f of RIFLE_FIELDS) {
    if (f.type !== "number") continue;
    const r = checkValue(f, draft.rifle[f.key]);
    if (r.level === "error") errors.push({ where: "rifle", key: f.key, msg: `${f.label}: ${r.msg}` });
    else if (r.level === "warn") warnings.push({ where: "rifle", key: f.key, msg: `${f.label}: ${r.msg}` });
  }
  if (!String(draft.rifle.make_model ?? "").trim()) missing.push({ where: "rifle", key: "make_model", label: "Rifle make and model" });
  for (const m of MEASUREMENTS) {
    if (!m.drives) continue;
    const v = draft.measurements[m.id];
    if (v === undefined || v === null || v === "")
      warnings.push({ where: "measure", key: m.id, msg: `${m.letter ?? m.id} · ${m.name} shapes your stock (${m.drives.replace(/\.$/, "").toLowerCase()}). Please measure it if you can.` });
  }
  for (const c of crossChecks(draft)) warnings.push({ where: "measure", key: c.ids[0], msg: c.msg });
  const w = Number(draft.rifle.weight_kg);
  if (draft.rifle.weight_kg !== undefined && draft.rifle.weight_kg !== "" && Number.isFinite(w) && w < 3.5)
    warnings.push({ where: "rifle", key: "weight_kg", msg: "Rifle is under the IBU 3.5 kg minimum today. Tell your stock maker: the finished rifle has to reach it." });
  return { errors, warnings, missing, ready: errors.length === 0 && !missing.some((x) => x.where !== "measure") };
}

const clean = (v) => (v === undefined || v === "" ? null : v);

// Build the versioned, self-describing export. `photos` holds data URLs (JPEG) when attached.
export function buildExport(draft, { now = new Date(), includePhotos = true } = {}) {
  const num = numericValues(draft);
  const rifle = {};
  for (const f of RIFLE_FIELDS) {
    const raw = draft.rifle[f.key];
    rifle[f.key] = f.type === "number" ? (raw === undefined || raw === "" ? null : Number(raw)) : clean(raw);
  }
  const measurements = {};
  for (const m of MEASUREMENTS) {
    const has = num[m.id] !== undefined;
    const chk = checkValue(m, draft.measurements[m.id]);
    measurements[m.id] = {
      ...(m.letter ? { letter: m.letter } : {}),
      name: m.name,
      group: m.group,
      unit: m.unit,
      value: has ? num[m.id] : null,
      status: m.derivedFrom ? (has ? "derived" : "missing") : has ? "measured" : draft.skipped[m.id] ? "unknown" : "missing",
      ...(m.derivedFrom ? { derived_from: m.derivedFrom } : {}),
      how_measured: m.how,
      ...(m.options ? { options: m.options } : { typical_range: m.typical, accepted_range: m.limits }),
      ...(chk.level === "warn" && (num[m.id] < m.typical[0] || num[m.id] > m.typical[1]) ? { flag: "outside_typical_range" } : {}),
      drives_design: !!m.drives,
      ...(m.drives ? { drives: m.drives } : {}),
    };
  }
  const cad = {};
  for (const p of CAD_PARAMETERS) {
    let value = null;
    try { value = p.compute(num, rifle); } catch { value = null; }
    if (typeof value === "number" && !Number.isFinite(value)) value = null;
    cad[p.param] = {
      value, unit: p.unit, method: p.method, sources: p.sources,
      ...(p.formula ? { formula: p.formula } : {}),
      ...(p.ibu ? { ibu_constraint: p.ibu } : {}),
      ...(p.note ? { note: p.note } : {}),
      ...(p.fusion ? { fusion: p.fusion } : {}),
    };
  }
  const shooting = num.T ?? null, eye = num.S ?? null;
  const photos = [];
  for (const s of PHOTO_SLOTS) {
    const p = draft.photos[s.key];
    if (!p) continue;
    photos.push({ slot: s.key, label: s.label, file_name: p.name ?? null, mime_type: p.type ?? "image/jpeg",
      width_px: p.width ?? null, height_px: p.height ?? null, ...(includePhotos ? { data_url: p.dataUrl } : {}) });
  }
  return {
    $schema: SCHEMA_URL,
    schema: { id: SCHEMA_ID, version: SCHEMA_VERSION },
    document: {
      title: "Biathlon stock fit record",
      purpose: "Body, hand, head, position and rifle measurements for a made-to-measure 3D-printed biathlon stock. Feeds the parametric CAD model.",
      created_at: now.toISOString(),
      generator: { app: "biathlon-fit-pwa", version: APP_VERSION },
      cad_target: { repository: "print-design", design: "designs/biathlon-stock/b123d", parameter_table: "stock_params.py REGISTRY + design_params.py DEMO_PARAMS", loader: "builder_service.py" },
    },
    units: { length: "mm", angle: "deg", mass: "kg", side: "L | R (shooter's left / right)" },
    coordinate_frame: COORDINATE_FRAME,
    client: Object.fromEntries(CLIENT_FIELDS.map((f) => [f.key, clean(draft.client[f.key]?.trim?.() ?? draft.client[f.key])])),
    athlete: {
      shooting_hand: shooting,
      aiming_eye: eye,
      cross_dominant: shooting && eye ? shooting !== eye : null,
      stock_handedness: shooting ? (shooting === "L" ? "left" : "right") : null,
    },
    marking: {
      athlete_name: clean(draft.client.name?.trim?.()),
      athlete_club: clean(draft.client.club_nation?.trim?.()),
      serial: null,
      serial_note: MARKING.serial_note,
    },
    measurement_groups: GROUPS,
    measurements,
    rifle,
    cad_parameters: cad,
    ibu_constraints: IBU_CONSTRAINTS,
    validation: (() => { const r = report(draft); return {
      errors: r.errors.map((e) => e.msg), warnings: r.warnings.map((e) => e.msg),
      unknown: MEASUREMENTS.filter((m) => num[m.id] === undefined && draft.skipped[m.id]).map((m) => m.id),
      missing: MEASUREMENTS.filter((m) => num[m.id] === undefined && !draft.skipped[m.id] && !m.derivedFrom).map((m) => m.id),
    }; })(),
    photos,
    notes: clean(draft.notes?.trim?.()),
    sign_off: { confirmed: !!draft.consent, name: clean(draft.signed_name?.trim?.()), date: now.toISOString().slice(0, 10) },
  };
}

export function exportFileName(draft, now = new Date()) {
  const n = (draft.client.name || "client").normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "client";
  return `biathlon-fit-${n}-${now.toISOString().slice(0, 10)}.json`;
}

// Turn an exported JSON back into a draft (resume / edit).
export function draftFromExport(doc) {
  if (!doc || doc.schema?.id !== SCHEMA_ID) throw new Error("This file is not a biathlon fit record.");
  const major = Number(String(doc.schema.version).split(".")[0]);
  if (major !== Number(SCHEMA_VERSION.split(".")[0])) throw new Error(`Unsupported schema version ${doc.schema.version}.`);
  const d = emptyDraft();
  for (const [k, v] of Object.entries(doc.client ?? {})) if (v != null) d.client[k] = v;
  for (const [id, m] of Object.entries(doc.measurements ?? {})) {
    if (m.status === "derived") continue;
    if (m.value != null) d.measurements[id] = String(m.value);
    else if (m.status === "unknown") d.skipped[id] = true;
  }
  for (const [k, v] of Object.entries(doc.rifle ?? {})) if (v != null) d.rifle[k] = typeof v === "number" ? String(v) : v;
  for (const p of doc.photos ?? []) if (p.data_url) d.photos[p.slot] = { dataUrl: p.data_url, name: p.file_name, type: p.mime_type, width: p.width_px, height: p.height_px };
  d.notes = doc.notes ?? "";
  return d;
}

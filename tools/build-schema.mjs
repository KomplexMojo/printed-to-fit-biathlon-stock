// Generates schema/biathlon-stock-fit.v1.schema.json from js/definitions.js, so the schema can
// never drift from the form. Run: node tools/build-schema.mjs
import { writeFileSync } from "node:fs";
import { MEASUREMENTS, RIFLE_FIELDS, CLIENT_FIELDS, PHOTO_SLOTS, CAD_PARAMETERS, GROUPS, SCHEMA_ID, SCHEMA_VERSION } from "../js/definitions.js";
import { SCHEMA_URL } from "../js/config.js";

const major = SCHEMA_VERSION.split(".")[0];
const nullable = (t) => ({ type: [t, "null"] });

const measurement = (m) => ({
  type: "object",
  title: `${m.id} · ${m.name}`,
  description: m.how,
  required: ["name", "group", "unit", "value", "status"],
  properties: {
    letter: m.letter ? { const: m.letter } : { type: "string" },
    name: { const: m.name },
    group: { const: m.group },
    unit: { const: m.unit },
    value: m.options ? { enum: [...m.options, null] } : { type: ["number", "null"], minimum: m.limits[0], maximum: m.limits[1] },
    status: { enum: ["measured", "derived", "unknown", "missing"], description: "derived = not asked, copied from derived_from; unknown = client could not measure it; missing = left blank" },
    derived_from: { type: "string" },
    how_measured: { type: "string" },
    options: { type: "array", items: { type: "string" } },
    typical_range: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
    accepted_range: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
    flag: { enum: ["outside_typical_range"] },
    drives_design: { type: "boolean" }, drives: { type: "string" },
  },
});

// Switches taken from a rifle-details choice (sling_type, standing_block_type, butt_type) allow that choice's keys.
const rifleEnum = (p) => {
  if (p.method !== "rifle") return null;
  const f = RIFLE_FIELDS.find((x) => `rifle.${x.key}` === p.sources[0]);
  return f?.options ? { enum: [...f.options.map(([k]) => k), null] } : null;
};

const rifleProp = (f) => {
  if (f.type === "number") return { ...nullable("number"), title: f.label, ...(f.unit ? { description: `Unit: ${f.unit}` } : {}), minimum: f.limits[0], maximum: f.limits[1] };
  if (f.type === "choice") return { enum: [...f.options.map(([k]) => k), null], title: f.label, description: f.options.map(([k, l]) => `${k} = ${l}`).join("; ") };
  return { ...nullable("string"), title: f.label };
};

const schema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: SCHEMA_URL,
  title: "Biathlon stock fit record",
  description: "Client measurements for a made-to-measure 3D-printed biathlon stock, exported by the fitting app. Lengths in mm, angles in degrees, mass in kg. Measurement keys are the original form ids; `letter` is the letter shown to the client (A to J, no I). cad_parameters keys match the print-design Fusion model (designs/biathlon-stock/fusion, stock_params.py / DEMO_PARAMS); only athlete-fitted parameters are listed. measurements[*].drives_design marks the letters that shape the stock.",
  type: "object",
  required: ["schema", "document", "units", "coordinate_frame", "client", "athlete", "measurements", "rifle", "cad_parameters", "validation", "sign_off"],
  properties: {
    $schema: { type: "string" },
    schema: { type: "object", required: ["id", "version"], properties: { id: { const: SCHEMA_ID }, version: { type: "string", pattern: `^${major}\\.\\d+\\.\\d+$` } } },
    document: { type: "object", required: ["created_at", "generator"], properties: { created_at: { type: "string", format: "date-time" } } },
    units: { type: "object", properties: { length: { const: "mm" }, angle: { const: "deg" }, mass: { const: "kg" } } },
    coordinate_frame: { type: "object", properties: { x: { type: "string" }, y: { type: "string" }, z: { type: "string" } } },
    client: {
      type: "object",
      required: CLIENT_FIELDS.filter((f) => f.required).map((f) => f.key),
      properties: Object.fromEntries(CLIENT_FIELDS.map((f) => [f.key, { ...nullable("string"), title: f.label, ...(f.type === "date" ? { description: "YYYY-MM-DD" } : {}) }])),
    },
    athlete: {
      type: "object",
      properties: {
        shooting_hand: { enum: ["L", "R", null], description: "Measurement T" },
        aiming_eye: { enum: ["L", "R", null], description: "Measurement S" },
        cross_dominant: { type: ["boolean", "null"] },
        stock_handedness: { enum: ["left", "right", null], description: "Drives Fusion face_side" },
      },
    },
    marking: {
      type: "object",
      description: "Text debossed on the stock. serial is assigned by the CAD build (hash of the configuration).",
      properties: { athlete_name: nullable("string"), athlete_club: nullable("string"), serial: nullable("string"), serial_note: { type: "string" } },
    },
    measurement_groups: { type: "object", properties: Object.fromEntries(Object.entries(GROUPS).map(([k, v]) => [k, { const: v }])) },
    measurements: {
      type: "object",
      additionalProperties: false,
      required: MEASUREMENTS.map((m) => m.id),
      properties: Object.fromEntries(MEASUREMENTS.map((m) => [m.id, measurement(m)])),
    },
    rifle: { type: "object", properties: Object.fromEntries(RIFLE_FIELDS.map((f) => [f.key, rifleProp(f)])) },
    cad_parameters: {
      type: "object",
      description: "Values ready for the CAD model. method: direct = measurement as given; derived = formula of measurements; rifle = from rifle details; design_input = the measurements feed the parameter but the rule is a design decision, so value is null.",
      additionalProperties: false,
      properties: Object.fromEntries(CAD_PARAMETERS.map((p) => [p.param, {
        type: "object",
        title: p.param,
        description: [p.note, p.formula && `Formula: ${p.formula}`].filter(Boolean).join(" "),
        required: ["value", "unit", "method", "sources"],
        properties: {
          value: p.unit ? { type: ["number", "null"] } : rifleEnum(p) ?? { enum: ["left", "right", null] },
          unit: { const: p.unit },
          method: { const: p.method },
          sources: { type: "array", items: { type: "string" } },
          formula: { type: "string" }, note: { type: "string" }, ibu_constraint: { type: "string" },
          fusion: { type: "string", description: "Fusion user parameter it feeds" },
        },
      }])),
    },
    ibu_constraints: { type: "array", items: { type: "object", required: ["id", "rule", "text"] } },
    validation: {
      type: "object",
      properties: {
        errors: { type: "array", items: { type: "string" } }, warnings: { type: "array", items: { type: "string" } },
        unknown: { type: "array", items: { type: "string" } }, missing: { type: "array", items: { type: "string" } },
      },
    },
    photos: {
      type: "array",
      items: {
        type: "object", required: ["slot"],
        properties: {
          slot: { enum: PHOTO_SLOTS.map((s) => s.key) }, label: { type: "string" }, file_name: nullable("string"),
          mime_type: { type: "string" }, width_px: nullable("integer"), height_px: nullable("integer"),
          data_url: { type: "string", pattern: "^data:image/" },
        },
      },
    },
    notes: nullable("string"),
    sign_off: { type: "object", required: ["confirmed"], properties: { confirmed: { type: "boolean" }, name: nullable("string"), date: { type: "string" } } },
  },
};

writeFileSync(new URL(`../schema/${SCHEMA_ID}.v${major}.schema.json`, import.meta.url), JSON.stringify(schema, null, 2) + "\n");
console.log(`wrote schema/${SCHEMA_ID}.v${major}.schema.json`);

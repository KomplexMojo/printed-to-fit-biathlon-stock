import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { emptyDraft, checkValue, report, buildExport, draftFromExport, BY_ID } from "../js/model.js";
import { MEASUREMENTS } from "../js/definitions.js";

const schema = JSON.parse(readFileSync(new URL("../schema/biathlon-stock-fit.v1.schema.json", import.meta.url)));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);

function sample() {
  const d = emptyDraft();
  Object.assign(d.client, { name: "Test Athlete", email: "athlete@example.com", date_measured: "2026-11-23" });
  const mid = (m) => (m.options ? "L" : String(Math.round((m.typical[0] + m.typical[1]) / 2)));
  for (const m of MEASUREMENTS) d.measurements[m.id] = mid(m);
  Object.assign(d.measurements, { F: "190", G: "108", H: "55", J: "85", K: "205", A: "1780", B: "330", C: "270", D: "360", AJ: "160", AG: "390", AC: "60", AD: "125", AF: "150", E: "15" });
  Object.assign(d.rifle, { make_model: "Anschütz 1827 F Fortner", spare_mag_count: "4", barrel_diameter_action_mm: "22", weight_kg: "3.9" });
  d.consent = true; d.signed_name = "Test Athlete";
  return d;
}

test("range checks: ok, warning, error, cm hint", () => {
  assert.equal(checkValue(BY_ID.AA, "335").level, "ok");
  assert.equal(checkValue(BY_ID.AA, "400").level, "warn");
  assert.equal(checkValue(BY_ID.AA, "abc").level, "error");
  const cm = checkValue(BY_ID.AA, "35");
  assert.equal(cm.level, "error");
  assert.match(cm.msg, /centimetres/);
  assert.equal(checkValue(BY_ID.S, "L").level, "ok");
});

test("complete sample is ready and validates against the schema", () => {
  const d = sample();
  const r = report(d);
  assert.deepEqual(r.errors, []);
  assert.ok(r.ready);
  const doc = buildExport(d, { now: new Date("2026-11-23T12:00:00Z") });
  assert.ok(validate(doc), JSON.stringify(validate.errors, null, 2));
  assert.equal(doc.cad_parameters.handedness.value, "left");
  assert.equal(doc.cad_parameters.bolt_side.value, "left");
  assert.equal(doc.cad_parameters.lop.value, Number(d.measurements.AA));
  assert.equal(doc.cad_parameters.harness_rear_position, undefined);  // AI dropped (v1.9): rear harness is fixed in CAD
  assert.equal(doc.cad_parameters.grip_length, undefined);          // fixed 100 mm in CAD (v1.4)
  assert.equal(doc.cad_parameters.prone_hand_length.value, Number(d.measurements.J));
  assert.equal(doc.cad_parameters.grip_swell.value, 5.4);
  assert.equal(doc.cad_parameters.grip_circumference.value, Math.round(Math.PI * Number(d.measurements.M) * 10) / 10);
  assert.equal(doc.cad_parameters.mag_side.value, "left");          // default: shooting-hand side, away from the cheek
  assert.equal(doc.cad_parameters.hook_drop, undefined);            // locked in CAD, no longer exported
  assert.equal(doc.measurements.AA.drives_design, true);
  assert.equal(doc.marking.athlete_name, "Test Athlete");
  assert.equal(doc.marking.serial, null);
  assert.equal(doc.measurements.AA.letter, "F");
  assert.equal(doc.measurements.T.letter, "A");
  assert.deepEqual(Object.keys(doc.measurements).sort(), ["AA", "AG", "AH", "G", "J", "M", "P", "S", "T"]);
  assert.equal(doc.athlete.cross_dominant, false);
});

test("empty draft still exports a schema-valid record with nulls", () => {
  const d = emptyDraft();
  Object.assign(d.client, { name: "X", email: "x@y.z", date_measured: "2026-11-23" });
  const doc = buildExport(d);
  assert.ok(validate(doc), JSON.stringify(validate.errors, null, 2));
  assert.equal(doc.measurements.AA.status, "missing");
  assert.equal(doc.cad_parameters.lop.value, null);
});

test("skipped values export as unknown", () => {
  const d = sample(); delete d.measurements.P; d.skipped.P = true;
  const doc = buildExport(d);
  assert.equal(doc.measurements.P.status, "unknown");
  assert.equal(doc.cad_parameters.lop.value, Number(d.measurements.AA));
  assert.deepEqual(doc.validation.unknown, ["P"]);
});

test("round trip: export -> draft -> export", () => {
  const d = sample();
  const doc = buildExport(d, { now: new Date("2026-11-23T12:00:00Z") });
  const back = draftFromExport(JSON.parse(JSON.stringify(doc)));
  back.consent = true; back.signed_name = "Test Athlete";
  const doc2 = buildExport(back, { now: new Date("2026-11-23T12:00:00Z") });
  assert.deepEqual(doc2.measurements, doc.measurements);
  assert.deepEqual(doc2.cad_parameters, doc.cad_parameters);
});



test("mag side can be chosen; missing fit letters warn", () => {
  const d = sample(); d.measurements.T = "R";
  assert.equal(buildExport(d).cad_parameters.mag_side.value, "right");
  assert.equal(buildExport(d).cad_parameters.bolt_side.value, "right");
  delete d.measurements.AG;
  const r = report(d);
  assert.ok(r.warnings.some((w) => /^G · .*shapes your stock/.test(w.msg)));
  assert.ok(r.ready);
});

test("aiming eye follows the shooting side", () => {
  const d = sample(); delete d.measurements.S; d.measurements.T = "R";
  const doc = buildExport(d);
  assert.equal(doc.measurements.S.value, "R");
  assert.equal(doc.measurements.S.status, "derived");
  assert.equal(doc.athlete.cross_dominant, false);
  assert.equal(doc.cad_parameters.handedness.value, "right");
  assert.ok(!report(d).missing.some((x) => x.key === "S"));
  const back = draftFromExport(JSON.parse(JSON.stringify(doc)));
  assert.equal(back.measurements.S, undefined);
});

test("sling type goes to cad_parameters and validates", () => {
  const d = sample();
  assert.equal(buildExport(d).cad_parameters.sling_type.value, null);
  d.rifle.sling_type = "anschutz";
  const doc = buildExport(d, { includePhotos: false });
  assert.equal(doc.cad_parameters.sling_type.value, "anschutz");
  assert.equal(doc.cad_parameters.sling_type.fusion, "sling_type");
  assert.ok(validate(doc), JSON.stringify(validate.errors));
});

test("standing block type goes to cad_parameters and validates", () => {
  const d = sample();
  assert.equal(buildExport(d).cad_parameters.standing_block_type.value, null);   // null = CAD default (palm saddle)
  d.rifle.standing_block_type = "slab";
  const doc = buildExport(d, { includePhotos: false });
  assert.equal(doc.cad_parameters.standing_block_type.value, "slab");
  assert.equal(doc.cad_parameters.standing_block_type.fusion, "standing_block_type");
  assert.ok(validate(doc), JSON.stringify(validate.errors));
  d.rifle.standing_block_type = "fist_knob";
  assert.ok(!validate(buildExport(d, { includePhotos: false })));
});

test("butt type goes to cad_parameters and validates", () => {
  const d = sample();
  assert.equal(buildExport(d).cad_parameters.butt_type.value, null);   // null = CAD default (swept fork)
  d.rifle.butt_type = "skeleton";
  const doc = buildExport(d, { includePhotos: false });
  assert.equal(doc.cad_parameters.butt_type.value, "skeleton");
  assert.ok(validate(doc), JSON.stringify(validate.errors));
  d.rifle.butt_type = "thumbhole";
  assert.ok(!validate(buildExport(d, { includePhotos: false })));
});

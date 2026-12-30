// The stock puts its REAR stop face at AG, so every place the client or CAD reads must say so.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEASUREMENTS, CAD_PARAMETERS } from "../js/definitions.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const AG = MEASUREMENTS.find((m) => m.id === "AG");

test("text says to measure to the hand stop's rear face", () => {
  assert.match(AG.how, /rear face of the hand stop/);
  assert.match(AG.more, /rear face/);
  assert.match(CAD_PARAMETERS.find((p) => p.param === "handstop_position").note, /hand stop's rear face/);
});

test("schema and default record say rear face", () => {
  const schema = JSON.parse(read("schema/biathlon-stock-fit.v1.schema.json"));
  assert.equal(schema.properties.measurements.properties.AG.description, AG.how);
  const doc = JSON.parse(read("samples/default-180cm-left.json"));
  assert.equal(doc.measurements.AG.how_measured, AG.how);
  assert.match(doc.cad_parameters.handstop_position.note, /rear face/);
  for (const f of ["schema/biathlon-stock-fit.v1.schema.json", "samples/default-180cm-left.json"]) assert.doesNotMatch(read(f), /front face|hand-stop face/);
});

test("figure: dimension G ends at the drawn hand stop's rear (trigger-side) face", () => {
  const svg = read("img/fig7-rifle.svg");
  // The rifle is drawn in a group with x_screen = 0.74 * x_model + 395; the hand stop is the block spanning model x 318 to 336.
  assert.match(svg, /M 322 -80 L 332 -80 Q 336 -80/);
  const rear = 0.74 * 318 + 395;
  const [, end] = svg.match(/<line x1="395\.0" y1="291\.0" x2="([\d.]+)" y2="291\.0"/);
  assert.ok(Math.abs(Number(end) - rear) < 0.1, `G ends at ${end}, rear face is ${rear}`);
  const ext = svg.match(new RegExp(`<line x1="${end}" y1="[\\d.]+" x2="${end}" y2="297\\.0"`));
  assert.ok(ext, "extension line at the rear face");
  assert.match(svg, />hand-stop rear face</);
});

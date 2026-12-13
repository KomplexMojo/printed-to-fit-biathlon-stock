import { test } from "node:test";
import assert from "node:assert/strict";
import { panelHTML, rangeHTML, feaHTML, imageURL, BUILDER } from "../js/builder.js";

const RANGE = { available: true, measurements: { AA: { name: "length of pull", min: 290, max: 395, unit: "mm" }, P: null } };
const DONE = {
  job: "abc1234567", state: "done", ok: true, serial: "R66-X", folder: "/b/R66-X",
  renders: ["left", "right", "top", "bottom", "front", "back", "iso_left", "iso_right"].map((v) => ({ view: v, file: `stock_${v}.png` })),
  fea: { ran: true, advisory: true, material: "PAHT-CF", gate: 2, pass: false,
    cases: [{ case: "harness_hang", part: "main_body", safety_factor: 1.4, pass: false }, { case: "recoil", part: "rear_stock", safety_factor: 5.1, pass: true }] },
};

test("range: the athlete's value is marked in or out, a measurement no value fits is said", () => {
  const h = rangeHTML(RANGE, { AA: 335 });
  assert.match(h, /290 to 395 mm/);
  assert.match(h, /335 ✓/);
  assert.match(rangeHTML(RANGE, { AA: 410 }), /410 outside/);
  assert.match(h, /no value fits/);
  assert.equal(rangeHTML({ available: false }), "");
});

test("done build: 8 renders from the builder, FEA table is advisory, Export enabled only when checks pass", () => {
  const h = panelHTML(DONE, true, null, { range: RANGE, values: {} });
  assert.equal((h.match(/<img /g) || []).length, 8);
  assert.ok(h.includes(imageURL("abc1234567", "stock_iso_left.png")) && imageURL("j", "x.png").startsWith(BUILDER));
  assert.match(h, /harness hang/);
  assert.match(h, /does not block the export/);
  assert.match(h, /data-build="export" (?!disabled)/);
  const bad = panelHTML({ ...DONE, ok: false }, true);
  assert.match(bad, /data-build="export" disabled/);
  assert.match(bad, /Export stays off until the design checks pass/);
  assert.match(panelHTML(DONE, true, "export"), /data-build="export" disabled aria-busy="true"/);
});

test("refused build says nothing was built and shows the range", () => {
  const h = panelHTML({ state: "failed", ok: false, refused: true, problems: ["AA length of pull 460 mm is outside"] }, true, null, { range: RANGE, values: { AA: 460 } });
  assert.match(h, /nothing was built/);
  assert.match(h, /460 outside/);
  assert.doesNotMatch(h, /data-build="export"/);
});

test("FEA that did not run says why", () => {
  assert.match(feaHTML({ ran: false, error: "The strength check did not run: ccx not found" }), /ccx not found/);
});

// The ranges the stock design can be built to (issue #3). Outside them the app warns; export stays allowed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyDraft, checkValue, report, buildExport, BY_ID } from "../js/model.js";

const BUILDS = { AA: [349, 369], AG: [345, 363], AH: [387, 411], J: [55, 85] };
const unbuildable = (id, v) => {
  const r = checkValue(BY_ID[id], String(v));
  return r.level === "warn" && /can be built/.test(r.msg);
};

for (const [id, [lo, hi]] of Object.entries(BUILDS)) {
  test(`${id}: warns just outside ${lo} to ${hi}, not at the limits`, () => {
    assert.ok(unbuildable(id, lo - 1));
    assert.ok(unbuildable(id, lo - 0.1));
    assert.ok(!unbuildable(id, lo));
    assert.ok(!unbuildable(id, hi));
    assert.ok(unbuildable(id, hi + 0.1));
    assert.ok(unbuildable(id, hi + 1));
    assert.match(checkValue(BY_ID[id], String(hi + 1)).msg, new RegExp(`${lo}–${hi} mm`));
  });
}

test("the typical and accepted checks still apply", () => {
  assert.match(checkValue(BY_ID.J, "60").msg, /Unusual value/);       // buildable, but unusual
  assert.equal(checkValue(BY_ID.AA, "359").level, "ok");
  const err = checkValue(BY_ID.AA, "500");
  assert.equal(err.level, "error");
  assert.doesNotMatch(err.msg, /we can build/);                       // the accepted range is wider than the build range
});

test("an unbuildable value is listed before export, and export stays allowed", () => {
  const d = emptyDraft();
  Object.assign(d.client, { name: "Test Athlete", email: "athlete@example.com", date_measured: "2026-11-23" });
  Object.assign(d.measurements, { T: "L", G: "108", J: "90", M: "38", P: "30", AA: "335", AG: "390", AH: "430" });
  d.rifle.make_model = "Test rifle";
  const r = report(d);
  assert.ok(r.ready);
  assert.deepEqual(r.warnings.filter((w) => /can be built/.test(w.msg)).map((w) => w.key).sort(), ["AA", "AG", "AH", "J"]);
  const doc = buildExport(d);
  assert.equal(doc.validation.warnings.filter((w) => /can be built/.test(w)).length, 4);
  // J 90 is unbuildable but typical: the record must not call it atypical.
  assert.equal(doc.measurements.J.flag, undefined);
  assert.equal(doc.measurements.AG.flag, undefined);                  // 390 is typical too
});

test("stale text is gone: teardrop window, ballast pockets, the removed Fusion loader", () => {
  for (const f of ["js/definitions.js", "js/model.js", "js/app.js", "schema/biathlon-stock-fit.v1.schema.json",
    "samples/default-180cm-left.json", "README.md", "index.html", "licences.html", "print-services.html"]) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(s, /teardrop|ballast|fusion_load_params|fusion_build_demo|biathlon-stock\/fusion|Fusion (model|user|face)/i, f);
  }
});

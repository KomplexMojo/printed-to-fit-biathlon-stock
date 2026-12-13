import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { draftFromExport, report } from "../js/model.js";

// samples/default-180cm-left.json: the test record loaded with "Open a saved fitting file".
test("default 180 cm left-handed record loads and is ready", () => {
  const doc = JSON.parse(readFileSync(new URL("../samples/default-180cm-left.json", import.meta.url)));
  const d = draftFromExport(doc);
  assert.equal(d.measurements.T, "L");
  const r = report(d);
  assert.deepEqual([r.errors, r.warnings, r.missing], [[], [], []]);
  assert.equal(r.ready, true);
});

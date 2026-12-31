import { test } from "node:test";
import assert from "node:assert/strict";
import { pickPort } from "../tools/serve-port.mjs";

const SITE = "/home/me/www/site/current";
const serve = (ports) => ({
  TCP: Object.fromEntries(Object.keys(ports).map((p) => [p, { HTTPS: true }])),
  Web: Object.fromEntries(Object.entries(ports).map(([p, h]) => [`box.example.ts.net:${p}`, { Handlers: { "/": h } }])),
});

test("takes the start port when it is open", () => {
  assert.deepEqual(pickPort({}, SITE, 8443), { port: 8443, isNew: true });
  assert.deepEqual(pickPort(serve({ 443: { Proxy: "http://127.0.0.1:3000" } }), SITE, 8443), { port: 8443, isNew: true });
});

test("climbs past ports held by other apps, listeners and foreground sessions", () => {
  const status = { ...serve({ 8443: { Path: "/home/me/www/other" } }), Foreground: { a: serve({ 8444: { Text: "x" } }) } };
  assert.deepEqual(pickPort(status, SITE, 8443, [8445]), { port: 8446, isNew: true });
});

test("keeps the port this site already has, even above open ones", () => {
  assert.deepEqual(pickPort(serve({ 8445: { Path: SITE } }), SITE, 8443, [8445]), { port: 8445, isNew: false });
  assert.deepEqual(pickPort(serve({ 8443: { Path: `${SITE}/` }, 8440: { Path: SITE } }), SITE, 8443), { port: 8443, isNew: false });
});

test("a raw forward holds its port too, and it gives up rather than wrap round", () => {
  assert.equal(pickPort({ TCP: { 8443: { TCPForward: "127.0.0.1:22" } } }, SITE, 8443).port, 8444);
  assert.throws(() => pickPort({}, SITE, 65535, [65535]), /no open port/);
  assert.throws(() => pickPort({}, SITE, NaN), /not a port/);
});

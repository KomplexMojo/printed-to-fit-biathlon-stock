// Offline check: load the app, let the service worker precache, go offline, reload, walk a step.
// Run: node test/offline.e2e.mjs http://localhost:8765/   (uses the installed Google Chrome)
import { chromium } from "playwright-core";
const url = process.argv[2] ?? "http://localhost:8765/";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(url);
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload();
await page.waitForFunction(() => navigator.serviceWorker.controller);
const cached = await page.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).length);
await ctx.setOffline(true);
await page.reload();
await page.click("#nav-next");
await page.fill("#client-name", "Offline Tester");
await page.click('[data-goto="4"]');
const figOk = await page.evaluate(async () => {
  const i = document.querySelector(".fig img");
  if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); });
  return i.naturalWidth > 0;
});
const offlineClass = await page.evaluate(() => document.body.classList.contains("offline"));
console.log(JSON.stringify({ cached, figOk, offlineClass, title: await page.title(), errors }));
await browser.close();
if (!cached || !figOk || errors.length) process.exit(1);

// Picks the HTTPS port for deploy.sh, so several apps can share one server.
//   tailscale serve status --json | node tools/serve-port.mjs <folder> <start-port> [ports in use, comma-separated]
// Prints "keep <port>" when <folder> is already served at the root of a port (a site's port is part of
// its address, so it stays), else "new <port>": the first open port from <start-port> up.
import { pathToFileURL } from "node:url";

export const PORT_TRIES = 20;

export function pickPort(status, folder, start, listening = []) {
  if (!Number.isInteger(start) || start < 1 || start > 65535) throw new Error(`not a port: ${start}`);
  const used = new Set(listening);
  const own = [];
  // Foreground sessions share the server's name, so their ports are taken too.
  for (const cfg of [status, ...Object.values(status.Foreground ?? {})]) {
    for (const port of Object.keys(cfg.TCP ?? {})) used.add(Number(port));
    for (const [host, web] of Object.entries(cfg.Web ?? {})) {
      const port = Number(host.slice(host.lastIndexOf(":") + 1));
      used.add(port);
      if (web.Handlers?.["/"]?.Path?.replace(/\/$/, "") === folder) own.push(port);
    }
  }
  if (own.length > 0) return { port: own.includes(start) ? start : Math.min(...own), isNew: false };
  for (let port = start; port < start + PORT_TRIES && port <= 65535; port++) {
    if (!used.has(port)) return { port, isNew: true };
  }
  throw new Error(`no open port from ${start} up (tried ${PORT_TRIES})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  const [folder, start, listening = ""] = process.argv.slice(2);
  // Output that is not JSON throws here: better no deploy than a port picked blind.
  const { port, isNew } = pickPort(JSON.parse(text) ?? {}, folder, Number(start), listening.split(",").filter(Boolean).map(Number));
  console.log(`${isNew ? "new" : "keep"} ${port}`);
}

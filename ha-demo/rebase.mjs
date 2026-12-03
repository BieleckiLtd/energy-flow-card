// Moves the built Home Assistant demo from the root of a domain to a subpath (GitHub Pages serves a project
// under /<repo>/). Its routes are hash routes (/#/lovelace/...), so only file paths need the prefix.
// Usage: node rebase.mjs <demo/dist> </energy-flow-card/app>
import { readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";

const [dir, rawPrefix] = process.argv.slice(2);
const prefix = rawPrefix.replace(/\/+$/, "");
if (!dir || !prefix.startsWith("/")) throw new Error("usage: node rebase.mjs <dir> </prefix>");

const TEXT = new Set([".html", ".js", ".mjs", ".json", ".css", ".webmanifest", ".txt"]);
// A quote, backtick, ( or = right before the path: string literals, CSS url(), srcset, HTML attributes
const DIRS = /(["'`(=])\/(static|assets|frontend_latest|frontend_es5)\//g;
const FILES = /(["'`(=])\/(sw-modern\.js|sw-legacy\.js|manifest\.json|energy-flow-card\.js|ef-sim\.js|embed\.js)\b/g;

// A service worker would cache this demo across deploys; this one removes itself.
const NO_WORKER = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',()=>self.registration.unregister());\n";

let files = 0, hits = 0;
const walk = async (d) => {
  for (const entry of await readdir(d, { withFileTypes: true })) {
    const p = join(d, entry.name);
    if (entry.isDirectory()) { await walk(p); continue; }
    if (/^sw-(modern|legacy)\.js$/.test(entry.name) && d === dir) { await writeFile(p, NO_WORKER); continue; }
    if (!TEXT.has(extname(p))) continue;
    const before = await readFile(p, "utf8");
    let n = 0;
    const after = before.replace(DIRS, (_, q, sub) => (n++, `${q}${prefix}/${sub}/`))
      .replace(FILES, (_, q, f) => (n++, `${q}${prefix}/${f}`));
    if (n) { await writeFile(p, after); files++; hits += n; }
  }
};
await walk(dir);
console.log(`rebased ${hits} paths in ${files} files onto ${prefix}`);
if (!hits) process.exit(1);

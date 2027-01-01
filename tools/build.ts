// node tools/build.ts [--store] [--test]   →   dist/personal, dist/store, dist/test or dist/test-store
// --trustpositif puts Komdigi's list in the store build too. Only after they say we may reuse it.
// --public drops "BETA" from the store name, for the public release.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { build } from "esbuild";

const store = process.argv.includes("--store");
const test = process.argv.includes("--test");
const blocklist = !store || process.argv.includes("--trustpositif");
const beta = store && !process.argv.includes("--public");
const out = `dist/${[test && "test", store && "store"].filter(Boolean).join("-") || "personal"}`;
const src = "extension/src";
const { version } = JSON.parse(readFileSync("package.json", "utf8"));

rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/data`, { recursive: true });
const common = { bundle: true, target: "chrome120", outdir: out, define: { __STORE__: String(store), __TEST__: String(test), __TRUSTPOSITIF__: String(blocklist) }, logLevel: "warning" as const, charset: "utf8" as const, minifySyntax: true };
await Promise.all([
  build({ ...common, format: "esm", entryPoints: { background: `${src}/background/background.ts`, popup: `${src}/popup/popup.ts`, warning: `${src}/pages/warning.ts`, onboarding: `${src}/pages/onboarding.ts`, settings: `${src}/pages/settings.ts` } }),
  build({ ...common, format: "iife", entryPoints: { content: `${src}/content/content.ts` } }),
]);

const html = (name: string, cls: string) => `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>JanganAsalKlik</title>
<link rel="stylesheet" href="style.css"></head><body class="${cls}"><div id="app"></div><script type="module" src="${name}.js"></script></body></html>
`;
writeFileSync(`${out}/popup.html`, html("popup", "popup"));
for (const p of ["warning", "onboarding", "settings"]) writeFileSync(`${out}/${p}.html`, html(p, "full"));
cpSync(`${src}/ui/style.css`, `${out}/style.css`);
cpSync("docs/privasi.html", `${out}/privasi.html`); // the same page the store listing links to
cpSync("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", `${out}/inter.woff2`);
cpSync("extension/icons", `${out}/icons`, { recursive: true });
cpSync("extension/data/official.json", `${out}/data/official.json`);
cpSync("extension/data/phishing", `${out}/data/phishing`, { recursive: true });
cpSync("extension/data/LICENSES.txt", `${out}/data/LICENSES.txt`);
if (blocklist && existsSync("extension/data/trustpositif/meta.json")) cpSync("extension/data/trustpositif", `${out}/data/trustpositif`, { recursive: true });
if (test) await import("../tests/fixture-data.ts").then((m) => writeFileSync(`${out}/data/test.json`, JSON.stringify(m.testData())));

const sites = ["http://*/*", "https://*/*"];
writeFileSync(`${out}/manifest.json`, JSON.stringify({
  manifest_version: 3, name: `JanganAsalKlik: Cek Situs Penipuan${beta ? " BETA" : ""}`, short_name: "JanganAsalKlik", version, minimum_chrome_version: "120",
  description: "Cek apakah sebuah situs punya tanda penipuan sebelum kamu bayar, login, atau membagikan data.",
  icons: { 16: "icons/logo-16.png", 32: "icons/logo-32.png", 48: "icons/logo-48.png", 128: "icons/logo-128.png" },
  action: { default_popup: "popup.html", default_icon: { 16: "icons/netral-16.png", 32: "icons/netral-32.png" } },
  background: { service_worker: "background.js", type: "module" },
  options_ui: { page: "settings.html", open_in_tab: true },
  permissions: ["storage", "scripting"],
  // The test build has access from the start because a test can't click Chrome's own permission question.
  ...(test ? { host_permissions: sites } : { optional_host_permissions: sites }),
}, null, 2));
console.log(`${out} ready (${version})`);

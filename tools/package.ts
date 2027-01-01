// Zips dist/store for the Chrome Web Store, with manifest.json at the top level. Run: npm run package
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync } from "node:fs";

const from = "dist/store";
const { name, version } = JSON.parse(readFileSync(`${from}/manifest.json`, "utf8"));
const zip = `dist/JanganAsalKlik-${version}${name.endsWith("BETA") ? "-BETA" : ""}.zip`;
rmSync(zip, { force: true });
// Windows has its own tar, which can write ZIP files. Git's tar, which may come first on the path, can't.
const tar = process.platform === "win32" ? `${process.env.SystemRoot}\\System32\\tar.exe` : "tar";
execFileSync(tar, ["-a", "-c", "-f", zip, "-C", from, ...readdirSync(from)]);
console.log(`${zip} ready`);

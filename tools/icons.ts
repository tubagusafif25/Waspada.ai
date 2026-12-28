// Draws the toolbar and store icons with the installed Chrome.
import { mkdirSync } from "node:fs";
import puppeteer from "puppeteer-core";
const S = "M12 3 19.5 6v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6L12 3Z", W = "M12 4 21 19.5H3L12 4ZM12 10v4.2M12 16.8v.2";
const kinds: Record<string, [bg: string, fg: string, path: string, border?: string]> = {
  logo: ["#1E2E4F", "#fff", S + "M8.7 12l2.3 2.3 4.3-4.5"], netral: ["#fff", "#1E2E4F", S, "#1E2E4F"], bahaya: ["#C8372D", "#fff", W],
  "hati-hati": ["#E9A923", "#192338", W], aman: ["#2F7D4F", "#fff", S + "M8.7 12l2.3 2.3 4.3-4.5"],
};
mkdirSync("extension/icons", { recursive: true });
const b = await puppeteer.launch({ channel: "chrome" });
const p = await b.newPage();
for (const [k, [bg, fg, d, border]] of Object.entries(kinds)) for (const n of k === "logo" ? [16, 32, 48, 128] : [16, 32]) {
  // The store wants 96px of artwork inside a 128px icon.
  const pad = n === 128 ? 16 : 0, a = n - 2 * pad;
  await p.setViewport({ width: n, height: n });
  await p.setContent(`<style>*{margin:0}svg{display:block}</style><svg width="${n}" height="${n}"><rect x="${pad + 0.5}" y="${pad + 0.5}" width="${a - 1}" height="${a - 1}" rx="${a * 0.22}" fill="${bg}" stroke="${border ?? bg}"/><g transform="translate(${pad + a * 0.12} ${pad + a * 0.12}) scale(${(a * 0.76) / 24})" fill="none" stroke="${fg}" stroke-width="${n <= 16 ? 2.6 : 2}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g></svg>`);
  await p.screenshot({ path: `extension/icons/${k}-${n}.png` as `${string}.png`, omitBackground: true });
}
await b.close();

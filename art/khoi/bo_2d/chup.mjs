// Dựng lại bộ hình 2D từ mô hình 3D. Chạy vite của client ở cổng 5200, rồi
//   node art/khoi/bo_2d/chup.mjs <thư mục khung> <mã> …
//   python art/khoi/bo_2d/goi.py <thư mục khung> assets/quan_khoi <mã> …
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
const [out, ...codes] = process.argv.slice(2);
const url = process.env.VITE_URL ?? "http://localhost:5200";
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const code of codes) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  await page.route(`${url}/chup-2d`, (r) => r.fulfill({ contentType: "text/html", body: "<!DOCTYPE html><body></body>" }));
  await page.goto(`${url}/chup-2d`);
  await page.addScriptTag({ type: "module", url: `${url}/@fs${fileURLToPath(new URL("./chup.ts", import.meta.url))}` });
  await page.waitForFunction(() => window.shoot, null, { timeout: 120000 });
  const frames = await page.evaluate((c) => window.shoot(c), code);
  mkdirSync(`${out}/${code}`, { recursive: true });
  const data = (s) => Buffer.from(s.slice(s.indexOf(",") + 1), "base64");
  for (const f of frames) for (const tone of ["white", "black", "grey"]) writeFileSync(`${out}/${code}/${f.name}.${tone}.png`, data(f[tone]));
  writeFileSync(`${out}/${code}/neo.json`, JSON.stringify(Object.fromEntries(frames.map((f) => [f.name, [f.x, f.y]]))));
  console.log(code, frames.length);
  await page.close();
}
await browser.close();

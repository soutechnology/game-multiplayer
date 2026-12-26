// Chép hình và chữ của game vào màn mở đầu của app, để không phải giữ hai bản trong kho.
import { cpSync, mkdirSync } from "node:fs";
const at = (path) => new URL(path, import.meta.url);
const files = {
  "bia.webp": "../assets/hinh/bia.webp",
  "nut.webp": "../assets/ui/ui_nut@2x.webp",
  "nut_phu.webp": "../assets/ui/ui_nut_phu@2x.webp",
  "chu.woff2": "node_modules/@fontsource/paytone-one/files/paytone-one-latin-400-normal.woff2",
  "chu-viet.woff2": "node_modules/@fontsource/paytone-one/files/paytone-one-vietnamese-400-normal.woff2",
};
mkdirSync(at("www/lay-tu-game/"), { recursive: true });
for (const [name, from] of Object.entries(files)) cpSync(at(from), at(`www/lay-tu-game/${name}`));

// Scene photos: masters/*.png -> public/scenes/<name>-<640|1280|1920>.<avif|webp>, cropped to 16:9.
// Usage: node scripts/scenes/encode.mjs [name ...]
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
const sharp = createRequire(createRequire(import.meta.url).resolve("next"))("sharp");
const dir = new URL("./masters/", import.meta.url).pathname;
const out = new URL("../../public/scenes/", import.meta.url).pathname;
const only = process.argv.slice(2);
for (const f of readdirSync(dir).filter((f) => f.endsWith(".png"))) {
  const name = f.slice(0, -4);
  if (only.length && !only.includes(name)) continue;
  for (const w of [640, 1280, 1920]) {
    const im = sharp(dir + f).resize(w, Math.round((w * 9) / 16), { fit: "cover" });
    await im.clone().avif({ quality: 52, effort: 6 }).toFile(`${out}${name}-${w}.avif`);
    await im.clone().webp({ quality: 76 }).toFile(`${out}${name}-${w}.webp`);
  }
  console.log(name);
}

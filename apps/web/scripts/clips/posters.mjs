// Posters: <source image> -> public/scenes/clip-<name>-<640|1280|1920>.<avif|webp>, 16:9.
// Usage: node scripts/clips/posters.mjs name=path.png ...
import { createRequire } from "node:module";
const sharp = createRequire(createRequire(import.meta.url).resolve("next"))("sharp");
const out = new URL("../../public/scenes/", import.meta.url).pathname;
for (const arg of process.argv.slice(2)) {
  const [name, file] = arg.split("=");
  for (const w of [640, 1280, 1920]) {
    const im = sharp(file).resize(w, Math.round((w * 9) / 16), { fit: "cover" });
    await im.clone().avif({ quality: 55, effort: 6 }).toFile(`${out}clip-${name}-${w}.avif`);
    await im.clone().webp({ quality: 78 }).toFile(`${out}clip-${name}-${w}.webp`);
  }
  console.log(name);
}

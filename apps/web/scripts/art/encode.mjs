#!/usr/bin/env node
/**
 * Turns approved PNGs into the files the site serves: public/art/{id}-{480,960,1440}.{avif,webp}.
 *   node encode.mjs [--only id,id] [--from DIR]   [--to DIR]   (reads DIR/{id}-{seed}.png, seed from prompts.json)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { grade } from "./grade.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../../..");
// sharp comes with Next.js; pnpm does not link it at the top level.
const store = join(root, "node_modules/.pnpm");
const found = readdirSync(store).find((d) => d.startsWith("sharp@"));
if (!found) throw new Error("sharp not found. Run pnpm install first.");
const sharp = createRequire(import.meta.url)(join(store, found, "node_modules/sharp"));

const conf = JSON.parse(readFileSync(join(here, "prompts.json"), "utf8"));
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const FROM = opt("from", process.env.ART_OUT ?? join(homedir(), "neuronaut-art"));
const OUT = opt("to", join(here, "../../public/art"));
mkdirSync(OUT, { recursive: true });

for (const id of opt("only")?.split(",") ?? Object.keys(conf.pictures)) {
  const src = join(FROM, `${id}-${conf.pictures[id].seed}.png`);
  if (!existsSync(src)) { console.error(`missing ${src}`); process.exitCode = 1; continue; }
  const { data, raw } = await grade(sharp, src);
  const sizes = [];
  for (const width of [480, 960, 1440]) {
    // sharp drops all metadata unless asked to keep it.
    const image = sharp(data, { raw }).resize(width, (width / 3) * 2, { kernel: "lanczos3" });
    if (width > conf.settings.width) image.sharpen({ sigma: 0.6 });
    for (const [type, options] of [["avif", { quality: 72, effort: 6 }], ["webp", { quality: 86, effort: 6 }]]) {
      const file = join(OUT, `${id}-${width}.${type}`);
      await image.clone()[type](options).toFile(file);
      sizes.push(`${width}.${type} ${Math.round(statSync(file).size / 1024)}K`);
    }
  }
  console.log(id, sizes.join("  "));
}

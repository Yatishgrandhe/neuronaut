// Draws the 1200x630 link-preview cards into public/og, from the site's own fonts and 3D pictures.
// Usage: start the site, then `node scripts/make-og.mjs http://localhost:3220`.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { allLessons, modules } from "@neuronaut/core";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "../public/og");
mkdirSync(OUT, { recursive: true });

const cards = [
  { name: "home", title: "How AI works, and how to use it without cheating", note: "Twelve free lessons for high schoolers", img: "/film/wide-480/298.webp", home: true },
  ...modules.map((m, i) => ({ name: m.id, title: m.title, note: `Unit ${i + 1}, ${m.lessons.length} free lessons`, img: `/art/${m.lessons[m.lessons.length - 1].id}-960.webp` })),
  ...allLessons.map((l) => ({ name: l.id, title: l.title, note: `Free lesson, ${l.minutes} minutes`, img: `/art/${l.id}-960.webp` })),
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
// A quiet page for the fonts; wait until React is done with it, or it draws over the card.
await page.goto(`${BASE}/sources`, { waitUntil: "networkidle" });
await page.waitForTimeout(6000);
await page.evaluate(() => {
  document.head.insertAdjacentHTML("beforeend", "<style>#og, #og * { transition: none !important; animation: none !important }</style>");
  document.body.insertAdjacentHTML("beforeend", `<div id="og" style="position:fixed;inset:0;z-index:2147483647;background:#121633;color:#fff;overflow:hidden">
    <img style="position:absolute;object-fit:cover">
    <div style="position:absolute;left:64px;top:56px;font:800 36px/1 var(--font-schibsted);letter-spacing:-.02em">neuronaut</div>
    <div style="position:absolute;left:64px;bottom:64px;width:560px">
      <div id="t" style="font-family:var(--v6-serif);font-weight:500;line-height:1.08;letter-spacing:-.02em;text-wrap:balance"></div>
      <div id="n" style="margin-top:24px;font:500 28px/1.3 var(--v6-sans);color:#c9cfdf"></div></div></div>`);
});
for (const c of cards) {
  await page.evaluate(async (c) => {
    const img = document.querySelector("#og img");
    // The picture fills the right side and fades into the midnight behind the words.
    Object.assign(img.style, c.home
      ? { left: "0", top: "-115px", width: "1200px", height: "675px" }
      : { left: "auto", right: "-100px", top: "0", width: "840px", height: "630px" });
    img.style.maskImage = c.home ? "linear-gradient(to top, transparent 4%, #000 34%)" : "linear-gradient(to right, transparent 2%, #000 38%)";
    img.src = c.img;
    const t = document.querySelector("#t");
    t.textContent = c.title;
    t.style.fontSize = c.home ? "54px" : c.title.length > 28 ? "60px" : "72px";
    t.parentElement.style.width = c.home ? "900px" : "560px";
    document.querySelector("#n").textContent = c.note;
    await img.decode();
    await document.fonts.ready;
  }, c);
  await page.screenshot({ path: join(OUT, `${c.name}.jpg`), type: "jpeg", quality: 82 });
}
await browser.close();
console.log(`wrote ${cards.length} cards`);

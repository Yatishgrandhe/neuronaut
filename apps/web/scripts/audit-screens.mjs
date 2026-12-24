// Every route at every screen size, one browser and one page at a time (low memory).
// Reports horizontal overflow, small touch targets, console errors, and saves screenshots.
// Usage: node scripts/audit-screens.mjs [--base URL] [--out DIR] [--routes /,/ask] [--sizes 390x844,1440x900] [--full]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "http://localhost:3220");
const OUT = path.resolve(arg("out", "screenshots/audit"));
const FULL = process.argv.includes("--full");
const ROUTES = arg("routes", "/,/start,/learn,/learn/foundations,/lesson/f1-what-is-ai,/practice,/practice/flashcards,/practice/match,/review,/dashboard,/ask,/train,/about,/how-we-built-it,/design-decisions,/sources,/privacy,/copyright-checklist,/work-log,/test-out/foundations").split(",");
const SIZES = arg("sizes", "320x568,360x740,390x844,844x390,768x1024,1024x768,1280x720,1440x900,1920x1080,2560x1440").split(",").map((s) => s.split("x").map(Number));

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
let bad = 0;
try {
  for (const [width, height] of SIZES) {
    const touch = width < 1024;
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" });
    await ctx.addInitScript(() => { try { sessionStorage.setItem("neuronaut.boot", "1"); } catch {} });
    for (const route of ROUTES) {
      const page = await ctx.newPage();
      const notes = [];
      page.on("console", (m) => { if (m.type() === "error") notes.push(`console: ${m.text().slice(0, 160)}`); });
      page.on("pageerror", (e) => notes.push(`error: ${String(e).slice(0, 160)}`));
      await page.goto(BASE + route, { waitUntil: "load" });
      await page.waitForTimeout(500);
      const r = await page.evaluate((touch) => {
        const vw = document.documentElement.clientWidth;
        const over = document.documentElement.scrollWidth - vw;
        const small = touch
          ? [...document.querySelectorAll("button,summary,input,select,textarea,[role=tab],a.btn")].filter((e) => {
              const b = e.getBoundingClientRect();
              return b.width > 1 && b.height > 1 && (b.width < 24 || b.height < 44) && getComputedStyle(e).visibility !== "hidden";
            }).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 30)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`)
          : [];
        return { over, small: [...new Set(small)].slice(0, 6) };
      }, touch);
      if (r.over > 0) notes.push(`overflow ${r.over}px`);
      if (r.small.length) notes.push(`small targets: ${r.small.join(" | ")}`);
      const name = `${route === "/" ? "home" : route.slice(1).replaceAll("/", "_")}-${width}x${height}.png`;
      await page.screenshot({ path: path.join(OUT, name), fullPage: FULL });
      if (notes.length) { bad++; console.log(`${width}x${height} ${route}\n  ${notes.join("\n  ")}`); }
      await page.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`${ROUTES.length * SIZES.length} screens checked, ${bad} with notes`);

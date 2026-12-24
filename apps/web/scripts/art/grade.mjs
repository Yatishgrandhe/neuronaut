/**
 * One colour grade for the whole set. The model lights the navy paper a little differently each time,
 * so the ground is re-coloured until its median is the site's midnight. Gold and orange paper stay as drawn; white
 * paper only loses the lavender tint it picks up from the navy.
 */
const GROUND = [20, 25, 57]; // midnight #121633, lifted slightly for the lit part of the table
const smooth = (x, lo, hi) => { const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
const median = (list) => list.sort((p, q) => p - q)[list.length >> 1];

export async function grade(sharp, src) {
  const { data, info } = await sharp(src).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const seen = [[], [], []];
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
    if (x > w * 0.12 && x < w * 0.88 && y > h * 0.12 && y < h * 0.9) continue; // the edges are always bare table
    const i = (y * w + x) * 3;
    for (let c = 0; c < 3; c++) seen[c].push(data[i + c]);
  }
  const light = (r, g, b) => 0.21 * r + 0.72 * g + 0.07 * b;
  const base = Math.max(1, light(...seen.map(median)));
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const dark = 1 - smooth(light(r, g, b), 28, 56); // deep shadow is nearly neutral, so hue alone is unreliable there
    const shade = light(r, g, b) / base;
    // Blue and about as dark as the table is ground. Brighter blue is paper in shade.
    const blue = Math.max(smooth((b - r) / Math.max(b, 1), 0.16, 0.36), dark * smooth(b - r, -4, 4)) * (1 - smooth(shade, 1.5, 2.1));
    if (blue < 1 && b > g) {
      // White paper picks up lavender from the navy around it: bring it back to mist.
      const cast = (b - g) * 0.55 * (1 - blue);
      data[i] = Math.max(0, r - cast * 0.35);
      data[i + 2] = b - cast;
    }
    if (!blue) continue;
    // Same light and shade, one hue: this also removes any violet drift.
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - blue) + Math.min(255, GROUND[c] * shade) * blue);
  }
  return { data, raw: { width: w, height: h, channels: 3 } };
}

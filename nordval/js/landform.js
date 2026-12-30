// Natural landform (before roads are carved in).
import { fbm, ridge, smooth, lerp, clamp, noise } from './util.js';
export const WORLD = 3072;
export const riverZ = x => 250 + 150 * Math.sin(x * .00125 + .4) + 40 * Math.sin(x * .0041);
export const riverW = x => 34 + 210 * Math.exp(-(((x - 120) / 420) ** 2)) + 10 * Math.sin(x * .006);
export function baseHeight(x, z) {
  const dr = Math.abs(z - riverZ(x)), w = riverW(x);
  const e = Math.max(Math.abs(x), Math.abs(z)) / WORLD, edge = smooth(.80, 1.0, e) * smooth(120, 620, dr);
  const north = smooth(-930, -1650, z) * smooth(-2150, -1250, x) * (1 - smooth(1250, 1950, x));
  const notch = 1 - .97 * smooth(-1880, -2080, z) * (Math.exp(-(((x + 760) / 210) ** 4)) + Math.exp(-(((x - 330) / 170) ** 4)));
  const south = smooth(300, 1200, z) * (1 - smooth(-900, -300, x)) * smooth(-2150, -1800, x);
  let h = 15 + 17 * fbm(x / 760 + 3.1, z / 760, 3) + 5.5 * fbm(x / 170, z / 170 + 8, 3);
  h += south * (16 + 34 * fbm(x / 420 + 9, z / 420, 3));
  const m = (north * .92 + edge) * notch; if (m > .001) h += m * (34 + 560 * ridge(x / 1500 + 2.3, z / 1500 + 5.1, 6)) * (1 - .0) ;
  h = Math.max(h, 5.5 + 1.2 * noise(x / 90, z / 90));
  if (dr < w + 150) { const bed = -2.2 - 6.5 * (1 - Math.min(1, (dr / w) ** 2)); h = lerp(bed, h, smooth(w - 8, w + 120, dr)); }
  return h;
}
/** 0..1 forest density */
export function forest(x, z, h) {
  const sw = smooth(-300, -1100, x) * smooth(200, 800, z), n = fbm(x / 430 + 40, z / 430 - 12, 3) * 1.9;
  let f = smooth(-.12, .34, n + sw * .75 - .06 + smooth(60, 160, h) * .5 - .28 * Math.exp(-(((x - 100) / 900) ** 2 + ((z + 300) / 520) ** 2)));
  f *= 1 - smooth(300, 400, h + 30 * n); return clamp(f, 0, 1);
}

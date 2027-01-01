// Natural landform (before roads are carved in).
import { fbm, ridge, smooth, lerp, clamp, noise } from './util.js';
export const WORLD = 4096;
// The valley with its ring road is the heart of the map. Around it: a fjord in the south, the open coast with its skerries in the east and a snowy plateau in the north-west.
/** fjord: centre line and half width; it starts at x = -2450 and opens into the sea */
export const fjordZ = x => 3130 + 80 * Math.sin(x * .0011 + 1) + 22 * Math.sin(x * .0047), fjordW = x => (205 + 45 * Math.sin(x * .0021 + 2)) * smooth(-2480, -1750, x) + smooth(1700, 2700, x) * 330;
/** 0 on land, rising to 1 out at sea */
const coastX = z => 2790 + 90 * Math.sin(z * .0019 + .6) + 46 * Math.sin(z * .0067 + 2);
const isles = (x, z) => fbm(x / 330 + 4.4, z / 330 - 2.7, 3) - .19 - .34 * smooth(1000, 1300, x - coastX(z)) + .34 * Math.exp(-(((x - 3030) / 95) ** 2 + ((z - 1180) / 95) ** 2));
/** metres to the nearest water (negative: in it) */
export const shore = (x, z) => Math.min(Math.abs(z - riverZ(x)) - riverW(x), x > -2480 ? Math.abs(z - fjordZ(x)) - fjordW(x) : 1e9, Math.max(coastX(z) - x, -260 + 900 * Math.max(0, isles(x, z))));
/** the high plateau, 0..1 */
export const vidda = (x, z) => smooth(-2390, -2960, x + 60 * noise(x / 300, z / 300)) * smooth(760, 60, z) * smooth(-4080, -3560, z) * smooth(-4090, -3800, x) + .0;
export const riverZ = x => 250 + 150 * Math.sin(x * .00125 + .4) + 40 * Math.sin(x * .0041);
export const riverW = x => 34 + 210 * Math.exp(-(((x - 120) / 420) ** 2)) + 10 * Math.sin(x * .006);
export function baseHeight(x, z) {
  const dr = Math.abs(z - riverZ(x)), w = riverW(x);
  const e = Math.max(Math.abs(x), Math.abs(z)) / WORLD, edge = smooth(.845, 1.0, e) * smooth(120, 620, dr) * smooth(2650, 1900, x), wall = smooth(3480, 3820, z + 60 * noise(x / 210, 3.3)) * smooth(2500, 1700, x);
  const north = smooth(-930, -1650, z) * smooth(-2150, -1250, x) * (1 - smooth(1250, 1950, x)) * (1 - .8 * smooth(-2900, -3600, z));
  const notch = 1 - .97 * smooth(-1880, -2080, z) * (Math.exp(-(((x + 760) / 210) ** 4)) + Math.exp(-(((x - 330) / 170) ** 4)));
  const south = smooth(300, 1200, z) * (1 - smooth(-900, -300, x)) * smooth(-2150, -1800, x);
  let h = 15 + 17 * fbm(x / 760 + 3.1, z / 760, 3) + 5.5 * fbm(x / 170, z / 170 + 8, 3);
  h += south * (16 + 34 * fbm(x / 420 + 9, z / 420, 3));
  const m = north * .92 * notch + edge + wall * .95; if (m > .001) h += m * (34 + 560 * ridge(x / 1500 + 2.3, z / 1500 + 5.1, 6)) * (1 - .0) ;
  h = Math.max(h, 5.5 + 1.2 * noise(x / 90, z / 90));
  const vd = vidda(x, z); if (vd > 0) h = lerp(h, 158 + 46 * fbm(x / 520 + 1.7, z / 520 + 6, 4) + 5 * fbm(x / 120, z / 120, 2) + edge * 260, vd);
  if (x > -2600 && z > 2500) { const df = Math.abs(z - fjordZ(x)), fw = fjordW(x); if (fw > 4 && df < fw + 190) h = lerp(-3 - 26 * (1 - Math.min(1, (df / fw) ** 2)), h, smooth(fw - 10, fw + (z > fjordZ(x) ? 150 : 90), df)); }
  const cx = x - coastX(z); if (cx > -260) { const k = isles(x, z), sea = k > 0 ? Math.min(k * 95, 9 + 26 * k) - 2.2 : Math.max(-3 + k * 60, -24); h = lerp(h, sea, smooth(-170, 40, cx)); }
  if (dr < w + 150) { const bed = -2.2 - 6.5 * (1 - Math.min(1, (dr / w) ** 2)); h = lerp(bed, h, smooth(w - 8, w + 120, dr)); }
  return h;
}
/** 0..1 forest density */
export function forest(x, z, h) {
  const sw = smooth(-300, -1100, x) * smooth(200, 800, z), n = fbm(x / 430 + 40, z / 430 - 12, 3) * 1.9;
  let f = smooth(-.12, .34, n + sw * .75 - .06 + smooth(60, 160, h) * .5 - .28 * Math.exp(-(((x - 100) / 900) ** 2 + ((z + 300) / 520) ** 2)));
  f *= 1 - smooth(300, 400, h + 30 * n); f *= 1 - .96 * smooth(.15, .6, vidda(x, z)); f *= 1 - .9 * smooth(-150, 40, x - coastX(z)); return clamp(f, 0, 1);
}

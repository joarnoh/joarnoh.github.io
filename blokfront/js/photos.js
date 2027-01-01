// Photo material: scanned surfaces and real skies from Poly Haven and ambientCG (CC0, free for any use). See CREDITS.md.
// on a phone only the surfaces with strong relief get their own relief picture: less to download
const FEEL = ['mud', 'old', 'dirt', 'ribs', 'brick', 'stone', 'plank'];
const SURF = ['dirt', 'mud', 'ground', 'old', 'plank', 'pine', 'ply', 'brick', 'stone', 'concrete', 'stucco', 'plaster', 'asphalt', 'sand', 'snow', 'tiles', 'metal', 'ribs', 'bark', 'burlap', 'lawn'], ROUGH = ['mud', 'old'], SKY = ['clear', 'wood', 'fire', 'winter', 'night'];
import { loadSoldier } from './operator.js';
export const photo = {}, skies = {}, gunPh = {};
const image = u => new Promise(ok => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
let job = null;
// everything at once and never fatal: what does not arrive is drawn by the game itself, as before. plain: phones on Low need no relief
export function loadPhotos(small, plain, tell) {
  return job ||= (async () => {
    const L = [], add = p => L.push(p.then(v => { tell?.(++n / L.length); return v; })); let n = 0;
    for (const k of SURF) add((async () => { const [m, r, g] = await Promise.all([image(`img/ph/${k}.webp`), plain || small && !FEEL.includes(k) ? null : image(`img/ph/${k}n.webp`), ROUGH.includes(k) ? image(`img/ph/${k}r.webp`) : null]); if (m) photo[k] = { m, n: r, r: g }; })());
    for (const k of ['ph', 'pn', 'wd']) add(image(`img/gun/${k}.webp`).then(i => { if (i) gunPh[k] = i; })); add(fetch('img/gun/studio.bin').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b?.byteLength === 131072) gunPh.studio = new Uint8Array(b); }).catch(() => null));
    add(loadSoldier(small)); for (const k of SKY) add((async () => { const [m, b] = await Promise.all([image(`img/sky/${k}${small && k !== 'night' ? '-s' : ''}.webp`), fetch(`img/sky/${k}.bin`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]); if (m && b?.byteLength === 131072) skies[k] = { m, b: new Uint8Array(b) }; })());
    await Promise.race([Promise.all(L), new Promise(r => setTimeout(r, 25000))]);
  })();
}

// Texture + model loading with a small cache.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { rng } from './util.js';
import { get, picture } from './net.js';
import { reliefTexture } from './relief.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const ct = (c, rep) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) t.repeat.set(...rep); return t; };

export async function loadTextures(progress, aniso) {
  const L = new T.TextureLoader(), out = { uWet: { value: 0 } }; let n = 0; const names = ['grass', 'dirt', 'dirt_n', 'cliff', 'cliff_n', 'noise', 'asphalt', 'asphalt_n', 'pine', 'ash', 'oak', 'bark_pine', 'bark_birch', 'rock_c', 'rock_n', 'tuft', 'water_n'];
  await Promise.all([...names.map(async k => { const t = await picture(L, `./tex/${k}.webp`); t.wrapS = t.wrapT = ['pine', 'ash', 'oak', 'tuft'].includes(k) ? T.ClampToEdgeWrapping : T.RepeatWrapping; if (!/_n$|noise/.test(k)) t.colorSpace = T.SRGBColorSpace; t.anisotropy = /grass|dirt|asphalt|cliff/.test(k) ? aniso : 4; out[k] = t; progress(++n / (names.length + 1)); }), get('./tex/rocks.json', 'json').then(j => { out.rocks = j; progress(++n / (names.length + 1)); })]);
  out.rock_n.flipY = out.rock_c.flipY = false; out.rock_n.needsUpdate = out.rock_c.needsUpdate = true;
  out.relief = reliefTexture(); const R = rng(8);
  out.planks = ct(cv(256, 256, (g) => { for (let i = 0; i < 16; i++) { const v = 205 + R() * 45; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i * 16, 256, 16); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, i * 16, 256, 1.6); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, i * 16 + 2, 256, 1); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(0,0,0,${R() * .10})`; g.fillRect(R() * 256, i * 16 + 2 + R() * 13, 20 + R() * 80, 1); } } }), [.42, .42]);
  out.tiles = ct(cv(256, 256, (g) => { g.fillStyle = '#999'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 190 + R() * 60, x = i * 32, y = j * 32; const l = g.createLinearGradient(x, 0, x + 32, 0); l.addColorStop(0, `rgb(${v * .55},${v * .55},${v * .55})`); l.addColorStop(.5, `rgb(${v},${v},${v})`); l.addColorStop(1, `rgb(${v * .7},${v * .7},${v * .7})`); g.fillStyle = l; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, y + 28, 32, 4); } }), [.42, .42]);
  out.clad = ct(cv(256, 256, (g) => { for (let j = 0; j < 8; j++) { const l = g.createLinearGradient(0, j * 32, 0, j * 32 + 32); l.addColorStop(0, '#6d6d6d'); l.addColorStop(.12, '#f2f2f2'); l.addColorStop(.85, '#d6d6d6'); l.addColorStop(1, '#5a5a5a'); g.fillStyle = l; g.fillRect(0, j * 32, 256, 32); } g.fillStyle = 'rgba(20,24,28,.92)'; for (let i = 0; i < 4; i++) g.fillRect(18 + i * 60, 98, 40, 26); }));
  out.signs = ct(cv(1024, 1024, (g) => {
    g.fillStyle = '#222'; g.fillRect(0, 0, 1024, 1024); const F = '"Saira Semi Condensed","Arial Narrow",Arial,sans-serif'; g.textBaseline = 'middle';
    g.fillStyle = '#16181a'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#e9ebea'; g.font = `700 84px ${F}`; g.textAlign = 'center'; g.fillText('NORDVAL MOTOR HOUSE', 512, 68, 980);
    const dir = (row, bg, txt, sub) => { const y = row * 128; g.fillStyle = bg; g.fillRect(0, y, 1024, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(9, y + 9, 1006, 110); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `600 66px ${F}`; g.fillText(txt, 150, y + 68, 640); g.textAlign = 'right'; g.fillText(sub, 980, y + 68, 200); g.beginPath(); g.moveTo(40, y + 64); g.lineTo(82, y + 30); g.lineTo(82, y + 52); g.lineTo(122, y + 52); g.lineTo(122, y + 76); g.lineTo(82, y + 76); g.lineTo(82, y + 98); g.fill(); };
    dir(1, '#1d5c38', 'Granskog Forest', '3,6'); dir(2, '#7a4a1e', 'Storfjell Pass', '5,4'); dir(3, '#1f4f86', 'Ring Highway', 'E6'); dir(5, '#1f4f86', 'Fjordvegen', '3,7'); dir(6, '#1f4f86', 'Kystvegen', '4,4'); dir(7, '#7a4a1e', 'Viddavegen', '5,4');
    for (const [x, s] of [[512, 1], [640, -1]]) { g.fillStyle = '#f0c419'; g.fillRect(x, 512, 128, 128); g.strokeStyle = '#111'; g.lineWidth = 24; g.lineJoin = 'miter'; g.beginPath(); if (s > 0) { g.moveTo(x + 46, 528); g.lineTo(x + 88, 576); g.lineTo(x + 46, 624); } else { g.moveTo(x + 82, 528); g.lineTo(x + 40, 576); g.lineTo(x + 82, 624); } g.stroke(); }
  }));
  out.turf = out.grass.clone(); out.turf.repeat.set(.34, .34); out.turf.needsUpdate = true;
  out.lupine = ct(cv(128, 256, (g, w, h) => { // wild lupine: leaves below, flower spike above
    g.lineCap = 'round'; for (let k = 0; k < 9; k++) { const a = (k / 8 - .5) * 2.5; g.strokeStyle = `rgb(${50 + k * 3},${92 + (k % 3) * 14},38)`; g.lineWidth = 5; const y = h - 18 - (k % 3) * 26; g.beginPath(); g.moveTo(64, h); g.lineTo(64 + Math.sin(a) * 14, y + 14); g.stroke(); for (let q = 0; q < 7; q++) { const b = a + (q / 6 - .5) * 2.2; g.lineWidth = 4.5; g.beginPath(); g.moveTo(64 + Math.sin(a) * 16, y + 12); g.lineTo(64 + Math.sin(a) * 16 + Math.sin(b) * 26, y + 12 - Math.cos(b) * 24); g.stroke(); } }
    g.strokeStyle = '#5b7a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 14); g.stroke(); for (let i = 0; i < 150; i++) { const t = i / 150, y = 150 - t * 140, r = (1 - t) ** .6 * 15 + 2; const v = R(); g.fillStyle = `rgb(${78 + v * 60},${58 + v * 40},${150 + v * 70})`; g.beginPath(); g.ellipse(64 + (R() - .5) * 2 * r, y + (R() - .5) * 6, 5.4 - t * 2.4, 4.2 - t * 1.6, 0, 0, 7); g.fill(); } })); out.lupine.wrapS = out.lupine.wrapT = T.ClampToEdgeWrapping;
  // a single fern frond and a sprig bundle of flowering heather
  out.fern = ct(cv(128, 256, (g, w, h) => { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const t = i / 26, y = h - 8 - t * (h - 22), L = Math.sin(Math.min(1, t * 1.25 + .16) * Math.PI) ** .8 * 56 + 3; for (const s of [-1, 1]) { const v = 96 + R() * 50 + t * 26; g.strokeStyle = `rgb(${v * .62 | 0},${v | 0},${v * .26 | 0})`; g.lineWidth = 6.2 * (1 - t * .55); g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * L * .55, y - 5, 64 + s * L, y - 14 - L * .16); g.stroke(); } } g.strokeStyle = '#6b7a35'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 12); g.stroke(); }));
  out.heather = ct(cv(256, 128, (g, w, h) => { g.lineCap = 'round'; for (let k = 0; k < 70; k++) { const x = 18 + R() * 220, a = (x - 128) / 128 * .5 + (R() - .5) * .3, L = 50 + R() * 62 * (1 - Math.abs(x - 128) / 170); const e = [x + Math.sin(a) * L, h - Math.cos(a) * L]; g.strokeStyle = `rgb(${62 + R() * 30},${66 + R() * 30},${30 + R() * 14})`; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x, h); g.lineTo(...e); g.stroke(); for (let q = 0; q < 16; q++) { const t = q / 16, u = .35 + t * .65, v = R(); g.fillStyle = t < .30 ? `rgb(${70 + v * 30},${88 + v * 30},40)` : `rgb(${128 + v * 58},${82 + v * 40},${118 + v * 52})`; g.beginPath(); g.arc(x + (e[0] - x) * u + (R() - .5) * 8, h + (e[1] - h) * u + (R() - .5) * 5, 3.3 - t * 1.2, 0, 7); g.fill(); } } }));
  for (const k of ['fern', 'heather']) out[k].wrapS = out[k].wrapT = T.ClampToEdgeWrapping;
  return out;
}

// WebAssembly decoder when allowed, otherwise the plain JavaScript one.
const loaderReady = (async () => { const l = new GLTFLoader(); let d = MeshoptDecoder; try { if (!d.supported) throw 0; await d.ready; } catch { d = { ...(await import('./meshopt_js.js')).MeshoptDecoder, supported: true, ready: Promise.resolve() }; } l.setMeshoptDecoder(d); return l; })(); const cache = new Map();
/** car models travel as base64 inside JSON so every host serves them */
async function loadModel(k) { const b = atob((await get(`./cars/${k}.json`, 'json')).glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return (await loaderReady).parseAsync(u.buffer, './'); }
export const loadCar = (id, light) => { const k = id + (light ? '_l' : ''); if (!cache.has(k)) cache.set(k, loadModel(k).catch(e => { cache.delete(k); throw e; })); return cache.get(k); };

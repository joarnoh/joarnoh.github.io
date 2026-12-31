// Voortgang en instellingen in localStorage (werkt ook als opslag geblokkeerd is, dan alleen deze sessie).
import { need, WEAPONS, OUTFITS, GUNSKINS, MODES, LEVELS, GEAR } from './config.js';
const KEY = 'blokfront.v1';
const base = {
  name: 'Player', xp: 0, level: 1, coins: 100, outfits: ['rekruut'], gunskins: ['staal'], outfit: 'rekruut', gunskin: 'staal', weapon: 'wesp', gear: 'flash', v: 1, layout: {}, att: {}, ret: { s: 'ring', c: '#ff1f1f' },
  stats: { matches: 0, wins: 0, kills: 0, deaths: 0, heads: 0 },
  last: { map: 'arena', mode: 'tdm', bots: 'normal', time: 5, mission: 1 }, raid: 1,
  set: { sens: 1, touch: 1, adsSens: .7, fov: 66, quality: 'auto', depth: true, cam: true, volume: .7, ambient: .5, invert: false, adsToggle: false, assist: true, autofire: false, fps: false, talk: true, cross: '#ffffff', weather: true, full: true, size: 1, alpha: 1, res: 1, gShadow: 'auto', gAA: 'auto', gPost: 'auto', gFx: 'auto', gView: 'auto', gTex: 'auto', cap: '0' },
};
const clone = o => JSON.parse(JSON.stringify(o));
function load() {
  const d = clone(base);
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') for (const k in d) if (typeof s[k] === typeof d[k]) d[k] = d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) ? { ...d[k], ...s[k] } : s[k];
  } catch { /* geen opslag */ }
  if (d.v < 2) { if (d.set.fov === 74) d.set.fov = 66; d.v = 2; } if (!GEAR[d.gear]) d.gear = 'flash';
  if (d.name === 'Speler') d.name = 'Player';
  if (!OUTFITS[d.outfit]) d.outfit = 'rekruut'; if (!GUNSKINS[d.gunskin]) d.gunskin = 'staal';
  if (!WEAPONS[d.weapon] || WEAPONS[d.weapon].side || WEAPONS[d.weapon].level > d.level) d.weapon = 'wesp';
  if (!MODES[d.last.mode]) d.last.mode = 'tdm'; if (!LEVELS[d.last.bots]) d.last.bots = 'normal'; if (!['arena', 'maze', 'tower', 'night', 'trench'].includes(d.last.map)) d.last.map = 'arena'; d.raid = Math.max(1, Math.min(11, d.raid | 0)); d.last.mission = Math.max(1, Math.min(10, d.raid, d.last.mission | 0));
  return d;
}
export const save = load();
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* geen opslag */ } }
export function reset() { const s = save.set; Object.assign(save, clone(base)); save.set = s; store(); }
export function addXP(n) { save.xp += Math.round(n); let up = 0; while (save.xp >= need(save.level)) { save.xp -= need(save.level); save.level++; up++; } if (up) save.coins += up * 50; store(); return up; }
export function buy(kind, id) {
  const all = kind === 'outfit' ? OUTFITS : GUNSKINS, own = save[kind + 's'];
  if (own.includes(id)) { save[kind] = id; store(); return 'equip'; }
  if (save.coins < all[id].price) return 'poor';
  save.coins -= all[id].price; own.push(id); save[kind] = id; store(); return 'bought';
}

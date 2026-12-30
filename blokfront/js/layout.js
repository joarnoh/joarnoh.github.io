// Touch controls: where every button sits, for wide and tall screens, and the editor to move and resize them.
import { save, store } from './save.js';
import * as snd from './audio.js';
const $ = id => document.getElementById(id);
// [side, distance of the middle to that side, distance to the bottom (or 't' to the top), size]
const WIDE = { fire: ['r', 116, 108, 86], ads: ['r', 112, 196, 62], jump: ['r', 38, 160, 58], crouch: ['r', 36, 52, 56], reload: ['r', 194, 142, 50], swap: ['r', 190, 72, 50], nade: ['r', 40, 226, 50], gear: ['r', 180, 208, 50], sprint: ['l', 48, 226, 54], leanL: ['l', 112, 226, 50], leanR: ['l', 172, 226, 50], air: ['l', 234, 226, 52], light: ['l', 292, 226, 48], mode: ['r', 252, 142, 46], pause: ['r', 34, 't34', 44], joy: ['l', 96, 100, 116] };
const TALL = { fire: ['r', 104, 172, 86], ads: ['r', 106, 262, 62], jump: ['r', 34, 222, 56], crouch: ['r', 34, 112, 54], reload: ['r', 180, 222, 50], swap: ['r', 176, 140, 50], nade: ['r', 34, 292, 50], gear: ['r', 176, 288, 50], sprint: ['l', 44, 262, 54], leanL: ['l', 40, 326, 50], leanR: ['l', 98, 326, 50], air: ['l', 158, 326, 52], light: ['l', 40, 386, 48], mode: ['r', 34, 352, 46], pause: ['r', 32, 't32', 42], joy: ['l', 86, 152, 116] };
export const KEYS = Object.keys(WIDE);
const kind = () => innerWidth / innerHeight >= 1.05 ? 'w' : 't';
let safe = null; const edges = () => { if (!safe) { const e = document.createElement('i'); e.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(e); const c = getComputedStyle(e); safe = { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 }; e.remove(); } return safe; };
// middle and size in pixels on this screen; always kept inside the picture
export function place(k) {
  const own = save.layout[kind()]?.[k], d = own || (kind() === 'w' ? WIDE : TALL)[k], S = edges(), W = innerWidth, H = innerHeight, low = kind() === 'w' ? Math.min(1, Math.max(.8, H / 375)) : Math.min(1, Math.max(.8, W / 375)), f = own ? 1 : low, s = Math.round(d[3] * (k === 'pause' ? 1 : f) * (k === 'joy' ? 1 : save.set.size || 1)), top = typeof d[2] === 'string';
  const x = d[0] === 'r' ? W - S.r - d[1] * f : S.l + d[1] * f, y = top ? S.t + +d[2].slice(1) : H - S.b - d[2] * f, m = s / 2 + 3; return { x: Math.min(W - m, Math.max(m, x)), y: Math.min(H - m, Math.max(m, y)), s };
}
const node = k => k === 'joy' ? $('joy') : document.querySelector(`#touch [data-t="${k}"]`);
function put(e, p) { e.style.left = p.x - p.s / 2 + 'px'; e.style.top = p.y - p.s / 2 + 'px'; e.style.width = e.style.height = p.s + 'px'; e.style.setProperty('--s', p.s / 56); }
export function apply() { safe = null; for (const k of KEYS) { const e = node(k); if (e) put(e, place(k)); } $('touch').style.setProperty('--al', save.set.alpha ?? 1); }

let pick = null, back = null; const pad = {};
const clash = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < (a.s + b.s) / 2 - 2;
function draw() { const P = Object.fromEntries(KEYS.map(k => [k, place(k)])); for (const k of KEYS) { put(pad[k], P[k]); pad[k].classList.toggle('sel', k === pick); pad[k].classList.toggle('bad', KEYS.some(o => o !== k && clash(P[k], P[o]))); } const n = KEYS.some(k => pad[k].classList.contains('bad')); $('editT').textContent = n ? 'Two buttons overlap. Move one of them a little.' : pick ? `${NAMES[pick]} selected. Drag to move, use the slider for its size.` : 'Drag a button to move it. Tap one to change its size.'; $('editS').disabled = !pick; if (pick) $('editS').value = P[pick].s / base(pick); }
const NAMES = { fire: 'Fire', ads: 'Aim', jump: 'Jump', crouch: 'Crouch', reload: 'Reload', swap: 'Switch weapon', nade: 'Frag grenade', gear: 'Equipment', sprint: 'Sprint', leanL: 'Peek left', leanR: 'Peek right', air: 'Airstrike', light: 'Flashlight', mode: 'Semi or auto', pause: 'Pause', joy: 'Joystick' };
const base = k => (kind() === 'w' ? WIDE : TALL)[k][3];
function keep(k, x, y, s) { const S = edges(), r = x > innerWidth / 2, t = k === 'pause' && y < innerHeight / 2; (save.layout[kind()] ||= {})[k] = [r ? 'r' : 'l', Math.round(r ? innerWidth - S.r - x : x - S.l), t ? 't' + Math.round(y - S.t) : Math.round(innerHeight - S.b - y), Math.round(s / (k === 'joy' ? 1 : save.set.size || 1))]; }
export function edit(done) {
  back = done; pick = null; const box = $('editPad'); box.replaceChildren(); for (const k of KEYS) { const e = node(k).cloneNode(true); e.removeAttribute('id'); e.querySelectorAll('[id]').forEach(q => q.removeAttribute('id')); e.dataset.k = k; e.classList.add('ctl'); box.append(e); pad[k] = e; } $('edit').hidden = false; draw();
}
export function initLayout() {
  apply(); let drag = null; const box = $('editPad');
  box.addEventListener('pointerdown', e => { const b = e.target.closest('.ctl'); if (!b) { pick = null; draw(); return; } e.preventDefault(); const k = b.dataset.k, p = place(k); pick = k; drag = { k, id: e.pointerId, dx: p.x - e.clientX, dy: p.y - e.clientY }; try { box.setPointerCapture(e.pointerId); } catch { /* pointer gone */ } draw(); });
  box.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const s = place(drag.k).s, m = s / 2 + 3; keep(drag.k, Math.min(innerWidth - m, Math.max(m, e.clientX + drag.dx)), Math.min(innerHeight - m, Math.max(m, e.clientY + drag.dy)), s); draw(); });
  const up = e => { if (drag?.id === e.pointerId) { drag = null; store(); apply(); } }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  for (const t of ['touchstart', 'touchmove']) box.addEventListener(t, e => e.preventDefault(), { passive: false });
  $('editS').oninput = () => { if (!pick) return; const p = place(pick); keep(pick, p.x, p.y, base(pick) * $('editS').value * (pick === 'joy' ? 1 : save.set.size || 1)); draw(); }; $('editS').onchange = () => { store(); apply(); };
  $('editR').onclick = () => { snd.play('ui'); delete save.layout[kind()]; pick = null; store(); apply(); draw(); };
  $('editD').onclick = () => { snd.play('ui'); $('edit').hidden = true; store(); apply(); back?.(); };
  addEventListener('resize', () => { apply(); if (!$('edit').hidden) draw(); });
}

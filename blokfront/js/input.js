// Toetsenbord, muis en touch komen hier samen in een toestand waar de game uit leest.
import { save } from './save.js';
import { place, initLayout, apply } from './layout.js';
const $ = id => document.getElementById(id);
export const input = { x: 0, z: 0, dx: 0, dy: 0, fire: false, ads: false, sprint: false, jump: false, lean: 0, score: false, touch: false, locked: false, queue: [] };
const keys = {}, want = { jump: false, sprint: false };
let edgeX = 0, edgeT = Infinity, lastPoll = 0;
let active = () => false, onPause = () => {}, canvas, joy = null, look = null, tSprint = false, tAds = false, tFire = null, tJump = false, tLean = 0, tx = 0, tz = 0, edge = false;
const press = a => input.queue.push(a);

export function setTouch(on) { input.touch = on; document.body.classList.toggle('touch', on); }
let raw = true;
// Browsers now and then report one huge mouse step that never happened. A step far out of line with the last ones waits
// for the next: if the hand really moves that way it still counts, otherwise it is thrown away.
const mouse = { v: 0, t: 0, held: null, skip: 0 };
export function calm(x, y, now) {
  const m = Math.hypot(x, y), gap = Math.min(50, Math.max(1, now - mouse.t)), h = mouse.held; mouse.t = now; mouse.held = null;
  if (now < mouse.skip) { mouse.v = 0; return [0, 0]; }
  if (h && now - h.t < 60 && m > h.m * .25 && (x * h.x + y * h.y) > .6 * m * h.m) { mouse.v = Math.max(m, h.m) / gap; return [x + h.x, y + h.y]; }
  if (m > 45 + mouse.v * gap * 4) { mouse.held = { x, y, m, t: now }; return [0, 0]; }
  mouse.v += (m / gap - mouse.v) * .3; return [x, y];
}
export function lock() {
  if (input.touch || !canvas.requestPointerLock) return;
  // straight from the mouse where the browser can: no acceleration and no jumps from the hidden pointer being put back
  const plain = () => { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* vrije muis */ } };
  if (!raw) { plain(); return; } try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(e => { if (e?.name === 'NotSupportedError') { raw = false; plain(); } }); } catch { raw = false; plain(); }
}
export function unlockMouse() { if (document.pointerLockElement) document.exitPointerLock(); }
export function clear() {
  for (const k in keys) keys[k] = false; Object.assign(input, { x: 0, z: 0, dx: 0, dy: 0, fire: false, jump: false, sprint: false, lean: 0, score: false }); input.queue.length = 0;
  if (!save.set.adsToggle) input.ads = false; tAds = false; tFire = null; tJump = false; tLean = 0; tx = tz = 0; joy = look = null; edge = false; tSprint = false; sync(); $('stick').style.transform = ''; $('joy').classList.remove('on'); apply();
}
// the game gets the keyboard back from menu fields and buttons
export function focus() { try { document.activeElement?.blur?.(); window.focus(); } catch { /* not allowed here */ } }
export const dropAds = () => { input.ads = false; tAds = false; sync(); };
function sync() { $('tAds').classList.toggle('on', tAds); $('tSprint').classList.toggle('on', tSprint || edge); $('tLeanL').classList.toggle('on', tLean < 0); $('tLeanR').classList.toggle('on', tLean > 0); }

export function init(cv, isActive, pause) {
  canvas = cv; active = isActive; onPause = pause;
  setTouch(matchMedia('(pointer:coarse)').matches || (!matchMedia('(any-pointer:fine)').matches && navigator.maxTouchPoints > 0));
  const map = { KeyR: 'reload', KeyC: 'crouch', KeyX: 'swap', Digit1: 'primary', Digit2: 'side', KeyG: 'nade', KeyF: 'gear', KeyE: 'use', KeyT: 'air', KeyL: 'light', KeyV: 'mode', Space: 'jump' };
  addEventListener('keydown', e => {
    if (e.target.matches?.('input,select') && !active()) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) onPause(); return; }
    if (!active()) return; if (input.touch && (map[e.code] || /^(Key[WASDQE]|Arrow|Shift)/.test(e.code))) { clear(); setTouch(false); }
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.ctrlKey && e.code === 'KeyS')) e.preventDefault();
    if (!keys[e.code] && map[e.code]) press(map[e.code]);
    keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  // going full screen can drop the mouse; take it again as soon as that is done
  const retry = () => setTimeout(() => { if (active() && !input.locked && !input.touch && document.hasFocus()) lock(); }, 260); let tries = 0;
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, retry); document.addEventListener('pointerlockerror', () => { if (tries++ < 3) retry(); });
  addEventListener('focus', () => { mouse.skip = performance.now() + 90; }); addEventListener('blur', () => { edgeX = 0; for (const k in keys) keys[k] = false; if (!input.touch) { input.fire = false; if (!save.set.adsToggle) input.ads = false; } });
  document.addEventListener('pointerlockchange', () => { const was = input.locked; input.locked = document.pointerLockElement === canvas; mouse.skip = performance.now() + 90; mouse.held = null; edgeX = 0; if (input.locked) { tries = 0; could = true; } if (was && !input.locked && active()) onPause(true); });
  let could = false, first = true, real = 0; document.documentElement.addEventListener('mouseleave', () => { edgeT = performance.now() + 450; }); document.documentElement.addEventListener('mouseenter', () => { edgeT = Infinity; mouse.skip = performance.now() + 30; });
  addEventListener('pointermove', e => { if (input.touch && e.pointerType === 'mouse' && active() && e.isTrusted && matchMedia('(any-hover:hover)').matches && ++real > 6) { real = 0; clear(); setTouch(false); } }, true);
  addEventListener('mousemove', e => {
    if (!active() || input.touch) return; if (first) { first = false; return; }
    edgeX = input.locked || could ? 0 : e.clientX <= 2 ? -1 : e.clientX >= innerWidth - 3 ? 1 : 0;
    const k = .0021 * save.set.sens, [mx, my] = calm(e.movementX || 0, e.movementY || 0, performance.now()); input.dx += Math.max(-400, Math.min(400, mx)) * k; input.dy += Math.max(-400, Math.min(400, my)) * k;
  });
  canvas.addEventListener('mousedown', e => {
    if (!active() || input.touch) return;
    if (!input.locked) lock();
    if (e.button === 0) input.fire = true; if (e.button === 2) input.ads = save.set.adsToggle ? !input.ads : true;
  });
  addEventListener('mouseup', e => { if (input.touch) return; if (e.button === 0) input.fire = false; if (e.button === 2 && !save.set.adsToggle) input.ads = false; });
  addEventListener('contextmenu', e => { if (active()) e.preventDefault(); });
  addEventListener('wheel', e => { if (active() && Math.abs(e.deltaY) > 3) { const n = performance.now(); if (n - (init.w || 0) > 220) { init.w = n; press('swap'); } } }, { passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !input.touch) setTouch(true); else if (e.pointerType === 'mouse' && input.touch && matchMedia('(any-pointer:fine)').matches) setTouch(false); }, true);
  $('man').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (active()) press('use'); });
  touch(); initLayout();
}

function touch() {
  const T = $('touch'), J = $('joy'), K = $('stick');
  const pt = new Map();
  const isBtn = t => t.closest?.('[data-t]');
  T.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && !input.touch) return;
    e.preventDefault(); try { T.setPointerCapture(e.pointerId); } catch { /* pointer al weg */ }
    const b = isBtn(e.target); let act = b?.dataset.t; const p = { x: e.clientX, y: e.clientY, act, b }; pt.set(e.pointerId, p);
    if (b) {
      b.classList.add('down');
      if (act === 'fire') { tFire = e.pointerId; look ??= e.pointerId; }
      else if (act === 'ads') { tAds = !tAds; look ??= e.pointerId; }
      else if (act === 'leanL' || act === 'leanR') { const k = act === 'leanL' ? -1 : 1; tLean = tLean === k ? 0 : k; if (tLean) tSprint = false; look ??= e.pointerId; }
      else if (act === 'jump') { tLean = 0; tJump = true; press('jump'); }
      else if (act === 'sprint') { tSprint = !tSprint; if (tSprint) tLean = 0; }
      else if (act === 'pause') { pt.delete(e.pointerId); b.classList.remove('down'); onPause(); return; }
      else press(act);
      sync(); return;
    }
    const jp = place('joy'), left = jp.x < innerWidth / 2; if ((left ? e.clientX < innerWidth * .42 : e.clientX > innerWidth * .58) && joy === null) { joy = e.pointerId; const r = jp.s / 2; p.R = r * .84; p.cx = Math.min(innerWidth - r - 8, Math.max(r + 8, e.clientX)); p.cy = Math.max(r + 8, Math.min(innerHeight - r - 8, e.clientY)); J.style.left = p.cx - r + 'px'; J.style.top = p.cy - r + 'px'; J.classList.add('on'); stick(p, e); }
    else if (look === null) look = e.pointerId;
  });
  const stick = (p, e) => { let x = e.clientX - p.cx, y = e.clientY - p.cy; const l = Math.hypot(x, y), R = p.R || 48, k = l > R ? R / l : 1; x *= k; y *= k; K.style.transform = `translate(${x}px,${y}px)`; const m = Math.min(1, l / R), dead = m < .16 ? 0 : 1; tx = x / R * dead; tz = y / R * dead; const was = edge; edge = l > R * 1.38 && y < -R * .6; if (was !== edge) { if (edge) tLean = 0; sync(); } };
  T.addEventListener('pointermove', e => {
    const p = pt.get(e.pointerId); if (!p) return; e.preventDefault();
    if (e.pointerId === joy) stick(p, e);
    else if (e.pointerId === look || p.act === 'fire') { const k = .0052 * save.set.touch, dx = e.clientX - p.x, dy = e.clientY - p.y, f = 1 + Math.min(1.1, Math.hypot(dx, dy) / 26); input.dx += dx * k * f; input.dy += dy * k * f * .85; }
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = e => { const p = pt.get(e.pointerId); if (!p) return; pt.delete(e.pointerId); p.b?.classList.remove('down'); if (p.act === 'fire') tFire = null; if (p.act === 'jump') tJump = false; if (look === e.pointerId) look = null; if (joy === e.pointerId) { joy = null; tx = tz = 0; edge = false; K.style.transform = ''; J.classList.remove('on'); apply(); if (tSprint) tSprint = false; sync(); } };
  T.addEventListener('pointerup', up); T.addEventListener('pointercancel', up);
  for (const ev of ['touchstart', 'touchmove']) T.addEventListener(ev, e => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
}

export function poll() {
  if (input.touch) { input.x = tx; input.z = tz; input.fire = tFire !== null; input.ads = tAds; input.jump = tJump; input.sprint = tSprint || edge; input.lean = tLean; return; }
  // no mouse capture in this browser: keep turning while the pointer rests against the edge of the window
  const now = performance.now(), dt = Math.min(.05, (now - lastPoll) / 1000); lastPoll = now; if (edgeX && !input.locked && now < edgeT) input.dx += edgeX * dt * 2.2 * save.set.sens;
  const k = c => keys[c] ? 1 : 0;
  input.x = (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft')); input.z = (k('KeyS') || k('ArrowDown')) - (k('KeyW') || k('ArrowUp'));
  input.jump = !!keys.Space; input.sprint = !!(keys.ShiftLeft || keys.ShiftRight); input.score = !!keys.Tab; input.lean = k('KeyE') - k('KeyQ');
}

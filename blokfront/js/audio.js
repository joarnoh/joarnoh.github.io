// All game audio. Gunfire, footsteps and handling are pre-mastered recordings (folder /sound); the scene adds distance, walls and rooms.
import { save } from './save.js';
import { SOUND, ONSET, SURFACES } from './soundmap.js';
let ac, out, amb, noise, ambOn = '', timer = 0, voices = 0, wet, wetGain, ownTail = null, duck;
const BUF = {}, OFF = {}, last = {};
export function unlock() {
  if (!ac) {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ac = new K(); const c = ac.createDynamicsCompressor(); c.threshold.value = -5; c.knee.value = 5; c.ratio.value = 4; c.attack.value = .004; c.release.value = .09; c.connect(ac.destination);
    out = ac.createGain(); out.connect(c); amb = ac.createGain(); duck = ac.createGain(); amb.connect(duck); duck.connect(c); volume();
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    room(); load(); if (ambOn) { const k = ambOn; ambOn = ''; ambient(k); }
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function suspend(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }
export function volume() { if (ac) { out.gain.value = save.set.volume; amb.gain.value = save.set.volume * save.set.ambient * .6; } }
export const loaded = () => Object.keys(BUF).length;

async function load() {
  await Promise.all(Object.keys(SOUND).map(async k => {
    try {
      const r = await fetch(new URL(`../sound/${k}.mp3`, import.meta.url)); if (!r.ok) return; const b = await ac.decodeAudioData(await r.arrayBuffer());
      const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .12) i++; OFF[k] = !ONSET[k] ? 0 : Math.max(-.02, Math.min(.12, i / b.sampleRate - ONSET[k])); BUF[k] = b; if (!ONSET[k]) bedStart(); // some browsers keep the padding of the mp3
    } catch { /* this group stays silent */ }
  }));
}
// inside a building: short, dense reflections of walls and a roof
function room() {
  const n = ac.sampleRate * .62 | 0, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; y += ((Math.random() * 2 - 1) - y) * Math.max(.12, .72 - t * 1.3); d[i] = y * Math.exp(-t * 11) * Math.min(1, t * 400); } for (const [t, v] of [[.0031 + c * .0012, .7], [.0083, .55], [.0127 + c * .002, .45], [.021, .3]]) { const q = t * ac.sampleRate | 0; for (let j = 0; j < 40; j++) d[q + j] += (Math.random() * 2 - 1) * v * (1 - j / 40); } }
  wet = ac.createConvolver(); wet.buffer = b; wetGain = ac.createGain(); wetGain.gain.value = 0; wet.connect(wetGain); wetGain.connect(out);
}
export function inside(k) { if (ac && Math.abs((inside.k ?? -1) - k) > .02) { inside.k = k; wetGain.gain.setTargetAtTime(k * .22, ac.currentTime, .12); } }

const pick = (k, n) => { let i; do i = Math.random() * n | 0; while (n > 1 && i === last[k]); return last[k] = i; };
function chain(vol, pan, o) {
  const g = ac.createGain(); g.gain.value = vol; let e = g;
  if (o?.low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.low; f.Q.value = .3; e.connect(f); e = f; }
  if (ac.createStereoPanner && pan) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); e.connect(p); e = p; }
  e.connect(out); if (o?.room) e.connect(wet); return g;
}
function clip(dst, t, file, at, { rate = 1, vol = 1, cut } = {}) {
  const b = BUF[file]; if (!b || !at) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(dst);
  s.start(t, Math.max(0, at[0] + OFF[file] - .002), (cut || at[1]) + .004); voices++; s.onended = () => { voices--; g.disconnect(); }; return g;
}
const kit = (d, t, k, o) => clip(d, t, 'kit', SOUND.kit[k], o);
function hiss(dst, t, dur, f, q, vol, type = 'bandpass', f2 = f, att = 0) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  if (att) { g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(vol, t + att); } else g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(g); g.connect(dst); s.start(t, Math.random()); s.stop(t + dur + .02); voices++; s.onended = () => voices--;
}
function tone(dst, t, dur, f, f2, vol, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + .02); }

const FAR = { smg: ['far', 0], rifle: ['far', 2], shotgun: ['far', 4], sniper: ['far', 6], pistol: ['far', 8], lmg: ['far2', 0], ump: ['far2', 2] }, LOUD = { smg: 1, rifle: .62, shotgun: 1.15, sniper: 1.2, pistol: .92, lmg: 1.08, ump: .9 };
const FX = {
  // own weapon: full recording; the echo of the previous round ducks under the next one, so automatic fire stays clear
  shot(d, t, k) { const f = 'shot-' + k; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(.35, t, .008); duck.gain.setTargetAtTime(1, t + .16, .3); // rain and wind step back for your own shots
    if (ownTail) { ownTail.gain.cancelScheduledValues(t); ownTail.gain.setTargetAtTime(ownTail.gain.value * .6, t + .01, .09); } ownTail = clip(d, t, f, SOUND[f][pick(f, 4)], { rate: .988 + Math.random() * .024, vol: LOUD[k] * (.93 + Math.random() * .07) }); },
  // somebody else's weapon: near and far recordings cross over with distance
  shotAt(d, t, k, o) { const f = 'shot-' + k, m = Math.max(0, Math.min(1, (o.dist - 9) / 26)), r = .975 + Math.random() * .05; if (m < .98) clip(d, t, f, SOUND[f][pick(f, 4)], { rate: r, vol: LOUD[k] * Math.cos(m * 1.571) }); if (m > .02) clip(d, t, FAR[k][0], SOUND[FAR[k][0]][FAR[k][1] + pick('far' + k, 2)], { rate: r, vol: LOUD[k] * 1.15 * Math.sin(m * 1.571) }); },
  // round passing close by: supersonic snap
  crack(d, t) { hiss(d, t, .012, 5200, .5, 1, 'highpass', 2600); hiss(d, t + .004, .09, 3200, .8, .22, 'bandpass', 900); },
  impact(d, t, k) { if (k === 'metal') { const f = 1900 + Math.random() * 1700; hiss(d, t, .02, 4200, .8, .7); for (const [q, v] of [[1, .2], [1.52, .13], [2.31, .08]]) tone(d, t, .11 + Math.random() * .1, f * q, f * q * .99, v); } else if (k === 'wood') { hiss(d, t, .035, 1300, .8, .9, 'bandpass', 500); tone(d, t, .06, 240, 130, .4, 'triangle'); hiss(d, t + .012, .04, 3600, 1, .22); } else if (k === 'mud' || k === 'sand' || k === 'gravel') { hiss(d, t, .07, 1700, .5, .7, 'lowpass', 300); hiss(d, t + .02, .16, 3000, .7, .12); } else { hiss(d, t, .025, 3000, .5, .9, 'bandpass', 1300); hiss(d, t + .015, .13, 4800, .7, .2, 'bandpass', 2300); if (Math.random() < .25) tone(d, t + .01, .28, 2700, 900, .05); } },
  flesh(d, t) { hiss(d, t, .05, 700, .6, .9, 'lowpass', 180); tone(d, t, .06, 130, 60, .6); },
  dry(d, t) { kit(d, t, 'dry', { vol: .7 }); },
  magout(d, t, k) { kit(d, t, 'magout', { rate: k || 1 }); }, magin(d, t, k) { kit(d, t, 'magin', { rate: k || 1 }); }, bolt(d, t, k) { kit(d, t, 'bolt', { rate: k || 1 }); }, tap(d, t) { kit(d, t, 'tap', { vol: .8 }); },
  cloth(d, t) { kit(d, t, 'cloth', { vol: .5, rate: .9 + Math.random() * .2 }); }, shellin(d, t) { kit(d, t, 'shell', { rate: .95 + Math.random() * .1 }); }, pump(d, t) { kit(d, t, 'pump'); },
  // empty case: dull on earth, grass, sand and snow; clear on stone, steel and boards
  cover(d, t) { clip(d, t, 'kit2', SOUND.kit2.cover, { vol: .9, rate: .95 + Math.random() * .1 }); }, belt(d, t) { clip(d, t, 'kit2', SOUND.kit2.belt, { vol: .85 }); },
  brass(d, t, k) { const soft = k === 'mud' || k === 'sand' || k === 'snow' || k === 'gravel', i = pick('case', 4); kit(d, t, (soft ? 'soft' : k === 'wood' ? 'wood' : 'case') + i, { vol: soft ? .1 : .16, rate: .94 + Math.random() * .14 }); },
  holster(d, t) { kit(d, t, 'cloth', { vol: .5 }); kit(d, t + .05, 'holster', { vol: .55, rate: .92 }); }, swap(d, t) { kit(d, t, 'holster', { vol: .9 }); kit(d, t + .16, 'dry', { vol: .35, rate: .8 }); },
  step(d, t, k, o) { const s = Math.max(0, SURFACES.indexOf(k)), i = pick('st' + s, 8); clip(d, t, 'steps', SOUND.steps[s * 8 + i], { rate: (.93 + Math.random() * .12) * (o?.run ? 1.03 : .97) }); },
  jump(d, t) { kit(d, t, 'cloth', { vol: .8, rate: 1.2 }); hiss(d, t, .1, 500, 1, .16, 'bandpass', 1100); },
  land(d, t, k) { const s = Math.max(0, SURFACES.indexOf(k)) * 8; clip(d, t, 'steps', SOUND.steps[s + 2], { rate: .8, vol: 1.3 }); clip(d, t + .035, 'steps', SOUND.steps[s + 5], { rate: .86, vol: 1 }); tone(d, t, .14, 95, 42, .7); kit(d, t + .02, 'cloth', { vol: .5 }); },
  slide(d, t, k) { hiss(d, t, .75, k === 'metal' ? 2600 : 1500, .7, .34, 'bandpass', 380, .04); hiss(d, t, .6, 420, .6, .4, 'lowpass', 120, .03); kit(d, t, 'cloth', { vol: .7 }); },
  hit(d, t) { hiss(d, t, .022, 3400, 2.2, .5); tone(d, t, .028, 1250, 900, .1, 'triangle'); },
  head(d, t) { hiss(d, t, .02, 5200, 2, .55); tone(d, t, .12, 2650, 2600, .1); tone(d, t, .09, 3980, 3900, .05); },
  kill(d, t) { hiss(d, t, .03, 2600, 1.4, .6); tone(d, t, .16, 170, 70, .5); tone(d, t + .02, .2, 1320, 1300, .05); },
  hurt(d, t) { hiss(d, t, .06, 900, .6, .8, 'lowpass', 200); tone(d, t, .16, 120, 55, .7); },
  die(d, t) { tone(d, t, .32, 88, 34, .9); hiss(d, t, .22, 700, .5, .6, 'lowpass', 120); kit(d, t + .16, 'cloth', { rate: .7 }); kit(d, t + .26, 'holster', { rate: .7, vol: .7 }); },
  heart(d, t) { tone(d, t, .12, 62, 40, .9); tone(d, t + .17, .12, 54, 36, .6); },
  boom(d, t) { clip(d, t, 'blast', SOUND.blast[pick('blast', 2)], { rate: .94 + Math.random() * .1, vol: 1.2 }); }, bang(d, t) { kit(d, t, 'bang', { vol: 1.1 }); }, hissing(d, t) { kit(d, t, 'hiss', { vol: .6 }); }, inject(d, t) { kit(d, t, 'inject', { vol: .9 }); },
  bounce(d, t) { kit(d, t, 'dry', { rate: .62 + Math.random() * .12, vol: .9 }); tone(d, t, .05, 420, 260, .16, 'triangle'); },
  pin(d, t) { kit(d, t, 'pin'); }, pick(d, t) { kit(d, t, 'cloth', { vol: .5 }); kit(d, t + .07, 'magin', { vol: .5, rate: 1.2 }); },
  ui(d, t) { hiss(d, t, .012, 2600, 3, .35); tone(d, t, .03, 520, 460, .07, 'triangle'); }, no(d, t) { tone(d, t, .1, 150, 120, .3, 'triangle'); hiss(d, t, .03, 700, 1, .2); },
  play(d, t) { kit(d, t, 'bolt', { rate: .92 }); tone(d, t, .6, 58, 40, .7); }, buy(d, t) { kit(d, t, 'tap'); tone(d, t + .04, .3, 660, 660, .05); tone(d, t + .1, .36, 990, 990, .05); },
  tick(d, t) { hiss(d, t, .02, 1900, 4, .5); tone(d, t, .06, 440, 430, .12, 'triangle'); }, go(d, t) { tone(d, t, .9, 74, 40, .8); tone(d, t, .4, 587, 587, .08, 'triangle'); hiss(d, t, .3, 900, .5, .2, 'lowpass', 200); },
  win(d, t) { for (const [f, o] of [[147, 0], [220, 0], [294, .02], [440, .28], [587, .28]]) { tone(d, t + o, 1.5, f, f, .09, 'triangle'); tone(d, t + o, 1.1, f * 1.004, f * 1.004, .05); } tone(d, t, .8, 73, 60, .5); }, lose(d, t) { for (const [f, o] of [[147, 0], [175, .02], [220, .02], [139, .5], [104, .5]]) tone(d, t + o, 1.5, f, f * .995, .08, 'triangle'); tone(d, t, 1, 65, 45, .5); },
  round(d, t) { for (const f of [196, 294, 392]) tone(d, t, .8, f, f, .06, 'triangle'); tone(d, t, .5, 80, 50, .6); },
  radio(d, t) { hiss(d, t, .05, 2200, 2, .35); hiss(d, t + .12, .03, 2600, 3, .25); },
  thunder(d, t) { hiss(d, t, 4.2, 260, .4, .9, 'lowpass', 50, .25); hiss(d, t + .6, 3, 150, .5, .8, 'lowpass', 45, .3); },
};
const KEEP = { shot: 1, hit: 1, head: 1, kill: 1, hurt: 1, boom: 1, die: 1, magin: 1, magout: 1, bolt: 1, step: 1 };
// o: {low: muffled by a wall, delay: seconds the sound travels, dist, run}
export function play(name, vol = 1, pan = 0, arg, o) { if (!ac || ac.state !== 'running' || vol < .012 || voices > (KEEP[name] ? 70 : 46)) return; const room = (inside.k || 0) > .05; FX[name](chain(vol, pan, room || o?.low ? { low: o?.low, room } : null), ac.currentTime + .001 + (o?.delay || 0), arg, o || {}); }
// flash grenade: everything goes dull for a while and a high tone remains
export function deafen(k) { if (!ac || k <= 0) return; const t = ac.currentTime, v = save.set.volume; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(v * (1 - .85 * k), t); out.gain.linearRampToValueAtTime(v, t + 1 + 3 * k); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 4300; g.gain.setValueAtTime(.05 * k * v, t); g.gain.exponentialRampToValueAtTime(.0004, t + 1.5 + 3 * k); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 5); }

// surroundings: recorded rain and wind that follow the weather, plus a soft bed per map; everything fades over, nothing jumps
let nodes = [], beds = null; const WX = { rain: 0, wind: 0 };
function bedStart() {
  if (!ac) return; beds ||= {};
  for (const k of ['rain', 'wind']) { if (beds[k] || !BUF[k]) continue; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), [a, l] = SOUND[k][0]; s.buffer = BUF[k]; s.loop = true; s.loopStart = a + .03; s.loopEnd = a + .03 + l; f.type = 'lowpass'; f.frequency.value = 16000; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(amb); s.start(0, a + .03 + Math.random() * l); beds[k] = { g, f }; }
}
// rain and wind strength (0 to 1) and how far you are under a roof
export function weather(rain, wind, roof) {
  if (!beds || !ac) return; const t = ac.currentTime; for (const [k, v] of [['rain', rain], ['wind', wind]]) { const b = beds[k]; if (!b) continue; b.g.gain.setTargetAtTime(v * (roof ? .5 : 1) * (k === 'rain' ? 1.05 : 1.3), t, .5); b.f.frequency.setTargetAtTime(roof ? 1100 : 15000, t, .22); } WX.rain = rain; WX.wind = wind;
}
export function ambient(kind) {
  if (kind === ambOn) return; ambOn = kind; const old = nodes; nodes = []; if (!ac) return; const t = ac.currentTime; for (const n of old) { n.g?.gain.setTargetAtTime(0, t, .5); try { n.s.stop(t + 2.5); } catch { /* already stopped */ } } if (!kind) return;
  const bed = (f, q, v, type, lf) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), m = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; g.gain.setTargetAtTime(v, t, .8); o.frequency.value = lf; m.gain.value = v * .4; o.connect(m); m.connect(g.gain); s.connect(b); b.connect(g); g.connect(amb); s.start(0, Math.random() * 2); o.start(); nodes.push({ s, g }, { s: o }); };
  if (kind === 'city') { bed(130, .5, .7, 'lowpass', .07); bed(700, .6, .05, 'bandpass', .13); } else if (kind === 'hum' || kind === 'snow') bed(95, 1, .3, 'lowpass', .21);
}
export function ambTick(dt) {
  if (!ac || ac.state !== 'running') return; timer -= dt; if (timer > 0) return; timer = 1.5 + Math.random() * 4; const t = ac.currentTime + .01, p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = Math.random() * 1.6 - .8; p.connect(amb);
  if (WX.rain > .2) { for (let i = 0; i < 7; i++) { const f = 900 + Math.random() * 1700; tone(p, t + Math.random() * 1.4, .05, f, f * 1.5, .05 + Math.random() * .05); } if (Math.random() < .03 * WX.rain) FX.thunder(p, t); }
  if (ambOn === 'city') { if (Math.random() > .55) { const f = 300 + Math.random() * 90; tone(p, t, .4, f, f, .025, 'triangle'); tone(p, t, .4, f * 1.26, f * 1.26, .02, 'triangle'); } else if (Math.random() > .5) hiss(p, t, 3.4, 300, .7, .32, 'bandpass', 520, 1.5); }
  if (ambOn === 'birds' || ambOn === 'rain' && WX.rain < .35) for (let i = 0, f = 2200 + Math.random() * 1400; i < 2 + Math.random() * 3; i++) tone(p, t + i * .13, .09, f, f * (Math.random() > .5 ? 1.3 : .8), .05);
}

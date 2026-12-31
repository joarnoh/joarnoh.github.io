// All game audio. Gunfire, footsteps and handling are pre-mastered recordings (folder /sound); the scene adds distance, walls and rooms.
import { save } from './save.js';
import { SOUND, ONSET, SURFACES } from './soundmap.js';
let ac, out, amb, ambOn = '', timer = 0, voices = 0, wet, wetGain, ownTail = null, duck;
const BUF = {}, OFF = {}, last = {};
export function unlock() {
  if (!ac) {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ac = new K(); const c = ac.createDynamicsCompressor(); c.threshold.value = -5; c.knee.value = 5; c.ratio.value = 4; c.attack.value = .004; c.release.value = .09; // the very first edge of a shot is faster than the compressor: round it off instead of letting it break up
    const soft = ac.createWaveShaper(), cv = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .29 * Math.tanh((a - .7) / .29)); }
    soft.curve = cv; const half = ac.createGain(); half.gain.value = .5; c.connect(half); half.connect(soft); soft.connect(ac.destination);
    out = ac.createGain(); out.connect(c); amb = ac.createGain(); duck = ac.createGain(); amb.connect(duck); duck.connect(c); volume();
    room(); load(); if (ambOn) { const k = ambOn; ambOn = ''; ambient(k); }
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function suspend(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }
export function volume() { if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(save.set.volume, t, .03); amb.gain.setTargetAtTime(save.set.volume * save.set.ambient * .6, t, .05); } // never in one jump: that clicks
export const loaded = () => Object.keys(BUF).length;

// On a phone recordings are unpacked at a rate that suits its speaker, and the background and the artillery only when a map uses them: well over half the memory
const PHONE = matchMedia('(pointer:coarse)').matches, LATE = { rain: ['rain'], wind: ['wind'], art: ['art', 'artfar', 'whis'], jet: ['jet'] }, busy = new Set();
const unpack = (d, k) => { if (!PHONE) return ac.decodeAudioData(d); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, r = /^(rain|wind|art|artfar|jet)$/.test(k) ? 24000 : 32000; try { return new O(1, 1, r).decodeAudioData(d); } catch { return ac.decodeAudioData(d); } };
export const need = g => { if (ac && PHONE && LATE[g]) load(LATE[g].filter(k => SOUND[k])); };
async function load(only) {
  const late = Object.values(LATE).flat(); await Promise.all((only || Object.keys(SOUND).filter(k => !PHONE || !late.includes(k))).map(async k => { if (BUF[k] || busy.has(k)) return; busy.add(k);
    try {
      const r = await fetch(new URL(`../sound/${k}.mp3`, import.meta.url)); if (!r.ok) return; const b = await unpack(await r.arrayBuffer(), k);
      const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .12) i++; OFF[k] = !ONSET[k] ? 0 : Math.max(-.02, Math.min(.12, i / b.sampleRate - ONSET[k])); BUF[k] = b; if (k === 'fx') walls(); if (!ONSET[k]) bedStart(); // some browsers keep the padding of the mp3
    } catch { /* this group stays silent */ }
  }));
}
// inside a building: the walls answer with the real ring-out that was recorded with the gunfire, slightly different left and right
function room() { wet = ac.createConvolver(); wetGain = ac.createGain(); wetGain.gain.value = 0; wet.connect(wetGain); wetGain.connect(out); }
function walls() {
  const b = BUF.fx, [a, l] = SOUND.fx.room[0], sr = b.sampleRate, d = b.getChannelData(0), p = Math.max(0, (a + OFF.fx) * sr | 0), n = l * sr * .94 | 0, r = ac.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const y = r.getChannelData(c), q = c ? 1.05 : 1; for (let i = 0; i < n; i++) { const x = i * q, k = x | 0, f = x - k; y[i] = (d[p + k] || 0) * (1 - f) + (d[p + k + 1] || 0) * f; } }
  wet.buffer = r;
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
// one of the recorded variants of a small sound, never the same one twice in a row, never at exactly the same speed
const fx = (d, t, k, { rate = 1, ...o } = {}) => { const v = SOUND.fx[k]; return clip(d, t, 'fx', v[pick('fx' + k, v.length)], { rate: rate * (.965 + Math.random() * .07), ...o }); };

const FAR = { smg: ['far', 0], rifle: ['far', 2], shotgun: ['far', 4], sniper: ['far', 6], pistol: ['far', 8], lmg: ['far2', 0], ump: ['far2', 2], battle: ['far2', 4], heavy: ['far2', 6], buzz: ['far2', 8] }, LOUD = { smg: .92, rifle: .96, battle: 1.08, shotgun: 1.14, sniper: 1.16, heavy: 1.28, pistol: .86, lmg: 1.02, ump: .88, buzz: .66 };
function hush(d, t, f, k, v) {
  const lp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), g = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2300; lp.Q.value = .5; pk.type = 'peaking'; pk.frequency.value = 780; pk.gain.value = 5; pk.Q.value = .8; g.gain.setValueAtTime(v * .62, t); g.gain.setTargetAtTime(0, t + .055, .045); lp.connect(pk); pk.connect(g); g.connect(d);
  clip(lp, t, f, SOUND[f][pick(f, 4)], { rate: .97 + Math.random() * .06, vol: LOUD[k], cut: .36 }); fx(d, t + .012, 'bolt', { vol: .34 * v, rate: 1.25, cut: .16 });
}
const FX = {
  // own weapon: full recording; the echo of the previous round ducks under the next one, so automatic fire stays clear
  shot(d, t, k, o) { const f = 'shot-' + k; if (o?.hush) { hush(d, t, f, k, 1); return; } duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(.35, t, .008); duck.gain.setTargetAtTime(1, t + .16, .3); // rain and wind step back for your own shots
    if (ownTail) { ownTail.gain.cancelScheduledValues(t); ownTail.gain.setTargetAtTime(ownTail.gain.value * .6, t + .01, .09); } ownTail = clip(d, t, f, SOUND[f][pick(f, 4)], { rate: .988 + Math.random() * .024, vol: LOUD[k] * (.93 + Math.random() * .07) }); },
  // somebody else's weapon: near and far recordings cross over with distance
  shotAt(d, t, k, o) { const f = 'shot-' + k; if (o.hush) { hush(d, t, f, k, .8); return; } const m = Math.max(0, Math.min(1, (o.dist - 9) / 26)), r = .975 + Math.random() * .05; if (m < .98) clip(d, t, f, SOUND[f][pick(f, 4)], { rate: r, vol: LOUD[k] * Math.cos(m * 1.571) }); if (m > .02) clip(d, t, FAR[k][0], SOUND[FAR[k][0]][FAR[k][1] + pick('far' + k, 2)], { rate: r, vol: LOUD[k] * 1.15 * Math.sin(m * 1.571) }); },
  // round passing close by: supersonic snap, then the air closing behind it
  crack(d, t) { fx(d, t, 'crack', { vol: .95 }); fx(d, t + .006, 'fly', { vol: .3, rate: 1.1 }); },
  impact(d, t, k) { const m = k === 'metal' ? 'metal' : k === 'wood' ? 'wood' : k === 'mud' || k === 'sand' || k === 'gravel' || k === 'snow' || k === 'water' ? 'mud' : 'stone'; fx(d, t, m, { vol: .85 }); },
  flesh(d, t) { fx(d, t, 'flesh', { vol: .95 }); },
  dry(d, t) { fx(d, t, 'dry', { vol: .6 }); },
  magout(d, t, k) { fx(d, t, 'magout', { rate: k || 1, vol: .8 }); }, magin(d, t, k) { fx(d, t, 'magin', { rate: k || 1, vol: .95 }); }, bolt(d, t, k) { fx(d, t, 'bolt', { rate: k || 1, vol: .95 }); }, tap(d, t) { fx(d, t, 'tap', { vol: .6 }); },
  cloth(d, t) { fx(d, t, 'cloth', { vol: .34 }); }, shellin(d, t) { fx(d, t, 'shellin', { vol: .8 }); }, pump(d, t) { fx(d, t, 'pump', { vol: .95 }); }, cover(d, t) { fx(d, t, 'cover', { vol: .85 }); }, belt(d, t) { fx(d, t, 'belt', { vol: .7 }); },
  // empty case: dull on earth, clear on stone, steel and boards; always soft
  brass(d, t, k) { const soft = k === 'mud' || k === 'sand' || k === 'snow' || k === 'gravel' || k === 'water'; fx(d, t, soft ? 'cases' : k === 'wood' ? 'casew' : 'case', { vol: soft ? .09 : .14 }); },
  holster(d, t) { fx(d, t, 'holster', { vol: .5 }); }, swap(d, t) { fx(d, t, 'holster', { vol: .5 }); fx(d, t + .2, 'dry', { vol: .26, rate: .85 }); },
  step(d, t, k, o) { const s = Math.max(0, SURFACES.indexOf(k)), i = pick('st' + s, 8); clip(d, t, 'steps', SOUND.steps[s * 8 + i], { rate: (.93 + Math.random() * .12) * (o?.run ? 1.03 : .97) }); },
  jump(d, t) { fx(d, t, 'jump', { vol: .42 }); },
  land(d, t, k) { const s = Math.max(0, SURFACES.indexOf(k)) * 8; clip(d, t, 'steps', SOUND.steps[s + 2], { rate: .84, vol: .8 }); clip(d, t + .035, 'steps', SOUND.steps[s + 5], { rate: .88, vol: .6 }); fx(d, t + .02, 'cloth', { vol: .3 }); },
  slide(d, t) { fx(d, t, 'slide', { vol: .6 }); fx(d, t, 'cloth', { vol: .3 }); },
  hit(d, t) { fx(d, t, 'hit', { vol: .5 }); }, head(d, t) { fx(d, t, 'head', { vol: .7 }); }, kill(d, t) { fx(d, t, 'kill', { vol: .8 }); },
  hurt(d, t) { fx(d, t, 'hurt', { vol: .95 }); }, die(d, t) { fx(d, t, 'die', { vol: 1 }); }, heart(d, t) { fx(d, t, 'heart', { vol: .9 }); },
  boom(d, t) { clip(d, t, 'blast', SOUND.blast[pick('blast', 2)], { rate: .94 + Math.random() * .1, vol: 1.2 }); fx(d, t + .16, 'mud', { vol: .5, rate: .6 }); fx(d, t + .29, 'mud', { vol: .32, rate: .8 }); }, bang(d, t) { fx(d, t, 'bang', { vol: 1.1 }); }, hissing(d, t) { fx(d, t, 'fizz', { vol: .4 }); }, inject(d, t) { fx(d, t, 'inject', { vol: .6 }); },
  bounce(d, t) { fx(d, t, 'bounce', { vol: .8 }); }, pin(d, t) { fx(d, t, 'pin', { vol: .6 }); }, pick(d, t) { fx(d, t, 'pick', { vol: .55 }); },
  // menu and match: parts of a rifle and shots far away
  ui(d, t) { fx(d, t, 'ui', { vol: .3 }); }, no(d, t) { fx(d, t, 'no', { vol: .5 }); }, play(d, t) { fx(d, t, 'start', { vol: .8 }); }, buy(d, t) { fx(d, t, 'buy', { vol: .55 }); },
  tick(d, t) { fx(d, t, 'tick', { vol: .5 }); }, go(d, t) { fx(d, t, 'go', { vol: .75 }); }, win(d, t) { fx(d, t, 'win', { vol: .8 }); }, lose(d, t) { fx(d, t, 'lose', { vol: .85 }); }, round(d, t) { fx(d, t, 'round', { vol: .75 }); },
  // shell bursts: close by the crack and the earth coming down, further off only the thud and the roll
  art(d, t, _, o) { const m = o?.dist || 0, k = Math.max(0, Math.min(1, (m - 25) / 85)), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 18000 * Math.exp(-m / 42)); f.connect(d); const rate = .92 + Math.random() * .16; if (k < 1) clip(f, t, 'art', SOUND.art[pick('art', 3)], { rate, vol: 1.15 * (1 - k * k) }); if (k > .02) clip(d, t, 'artfar', SOUND.artfar[pick('artfar', 4)], { rate, vol: 1.1 * Math.sqrt(k) }); },
  flak(d, t, _, o) { clip(d, t, 'artfar', SOUND.artfar[pick('artfar', 4)], { rate: 1.75 + Math.random() * .5, vol: .85, cut: 1.9 }); clip(d, t, 'art', SOUND.art[pick('art', 3)], { rate: 1.5, vol: .16, cut: .7 }); },
  artFar(d, t) { clip(d, t, 'artfar', SOUND.artfar[pick('artfar', 4)], { rate: .8 + Math.random() * .3, vol: 1 }); }, whis(d, t) { clip(d, t, 'whis', SOUND.whis[pick('whis', 3)], { rate: .96 + Math.random() * .1, vol: .5 }); },
  jet(d, t) { clip(d, t, 'jet', SOUND.jet[0], { vol: 1.15 }); },
  radio(d, t) { fx(d, t, 'radio', { vol: .3 }); }, thunder(d, t) { fx(d, t, 'thunder', { vol: .9, rate: .9 + Math.random() * .2 }); },
};
const KEEP = { shot: 1, shotAt: 1, hit: 1, head: 1, kill: 1, hurt: 1, boom: 1, art: 1, whis: 1, die: 1, magin: 1, magout: 1, bolt: 1, step: 1 };
// o: {low: muffled by a wall, delay: seconds the sound travels, dist, run}
export function play(name, vol = 1, pan = 0, arg, o) { if (!ac || ac.state !== 'running' || vol < .012 || voices > (KEEP[name] ? 70 : 46)) return; const room = (inside.k || 0) > .05; FX[name](chain(vol, pan, room || o?.low ? { low: o?.low, room } : null), ac.currentTime + .001 + (o?.delay || 0), arg, o || {}); }
// flash grenade: hearing is gone for a moment and slowly comes back
export function deafen(k) { if (!ac || k <= 0) return; const t = ac.currentTime, v = save.set.volume; for (const [n, q] of [[out, v], [amb, v * save.set.ambient * .6]]) { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(q, t); n.gain.setTargetAtTime(q * (1 - .92 * k), t + .05, .04); n.gain.setTargetAtTime(q, t + .5 + .9 * k, .5 + .7 * k); } }

// surroundings: recorded rain and wind that follow the weather, plus distant air per map; everything fades over, nothing jumps
let nodes = [], beds = null; const WX = { rain: 0, wind: 0 };
function bedStart() {
  if (!ac) return; beds ||= {};
  for (const k of ['rain', 'wind']) { if (beds[k] || !BUF[k]) continue; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), [a, l] = SOUND[k][0]; s.buffer = BUF[k]; s.loop = true; s.loopStart = a + .03; s.loopEnd = a + .03 + l; f.type = 'lowpass'; f.frequency.value = 16000; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(amb); s.start(0, a + .03 + Math.random() * l); beds[k] = { g, f }; }
  if (ambOn && !nodes.length) { const k = ambOn; ambOn = ''; ambient(k); }
}
// rain and wind strength (0 to 1) and how far you are under a roof
export function weather(rain, wind, roof) {
  if (!beds || !ac) return; if (rain > .02) need('rain'); const t = ac.currentTime; for (const [k, v] of [['rain', rain], ['wind', wind]]) { const b = beds[k]; if (!b) continue; b.g.gain.setTargetAtTime(v * (roof ? .5 : 1) * (k === 'rain' ? 1.05 : 1.3), t, .5); b.f.frequency.setTargetAtTime(roof ? 1100 : 15000, t, .22); } WX.rain = rain; WX.wind = wind;
}
// the open air of a place: the recorded wind, slow and far away
export function ambient(kind) { need('wind'); if (kind === 'rain' || kind === 'storm') need('rain');
  if (kind === ambOn) return; ambOn = kind; const old = nodes; nodes = []; if (!ac) return; const t = ac.currentTime; for (const n of old) { n.g.gain.setTargetAtTime(0, t, .5); try { n.s.stop(t + 2.5); } catch { /* already stopped */ } } if (!kind || !BUF.wind) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), [a, l] = SOUND.wind[0]; s.buffer = BUF.wind; s.loop = true; s.loopStart = a + .03; s.loopEnd = a + .03 + l; s.playbackRate.value = .55; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; g.gain.setTargetAtTime(.55, t, .8); s.connect(f); f.connect(g); g.connect(amb); s.start(0, a + .03 + Math.random() * l); nodes.push({ s, g });
}
export function ambTick(dt) {
  if (!ac || ac.state !== 'running' || !BUF.fx) return; timer -= dt; if (timer > 0) return; timer = 3 + Math.random() * 5;
  if (WX.rain > .2 && Math.random() < .035 * WX.rain) { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = Math.random() * 1.2 - .6; p.connect(amb); FX.thunder(p, ac.currentTime + .01); }
}

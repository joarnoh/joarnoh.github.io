// Gunfire and reloads use recorded samples (sound/guns.wav), layered with live synthesis; everything else is synthesised.
import { save } from './save.js';
let ac, out, amb, noise, ambOn = '', timer = 0, voices = 0;
export function unlock() {
  if (!ac) {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ac = new K(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.connect(ac.destination);
    out = ac.createGain(); out.connect(c); amb = ac.createGain(); amb.connect(c); volume();
    room(); samples(); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (ambOn) { const k = ambOn; ambOn = ''; ambient(k); }
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function suspend(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }
export function volume() { if (ac) { out.gain.value = save.set.volume; amb.gain.value = save.set.volume * save.set.ambient * .5; } }
function chain(vol, pan) { const g = ac.createGain(); g.gain.value = vol; if (ac.createStereoPanner && pan) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); return g; }
function hiss(dst, t, dur, f, q, vol, type = 'bandpass', f2 = f) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(g); g.connect(dst); s.start(t, Math.random()); s.stop(t + dur + .02); voices++; s.onended = () => voices--;
}
function tone(dst, t, dur, f, f2, vol, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + .02); }
// each weapon: crack (supersonic snap), body, thump, mechanics and an outdoor tail through a reverb
const GUN = { smg: { crack: .75, cf: 5200, body: 1500, len: .11, thump: 150, tv: .7, tail: .32, act: 2900 }, rifle: { quiet: true, crack: .16, cf: 2600, body: 720, len: .1, thump: 105, tv: .55, tail: .12, act: 2300 }, shotgun: { crack: .8, cf: 3000, body: 820, len: .24, thump: 78, tv: 1.15, tail: .6, act: 0 }, sniper: { crack: 1.15, cf: 6200, body: 1050, len: .26, thump: 64, tv: 1.2, tail: .85, act: 0 }, pistol: { crack: .62, cf: 4600, body: 1700, len: .085, thump: 185, tv: .5, tail: .22, act: 3400 } };
let wet, drive, S = null, lastShot = 0, stepN = 0;
const CUT = {"step": [[2.564, 0.2], [2.789, 0.2], [3.0139, 0.2], [3.2389, 0.2], [3.4638, 0.2], [3.6888, 0.2], [3.9137, 0.2], [4.1386, 0.2], [4.3636, 0.2], [4.5885, 0.2], [4.8135, 0.2], [5.0384, 0.2]], "shot": [[0.0, 0.09], [0.12, 0.09], [0.24, 0.09], [0.36, 0.09], [0.48, 0.09], [0.6, 0.09], [0.72, 0.09], [0.84, 0.09]], "tail": [[0.96, 0.747]], "magout": [[1.737, 0.125]], "magin": [[1.892, 0.182]], "bolt": [[2.104, 0.355]], "slap": [[2.489, 0.045]]};
async function samples() { try { const r = await fetch(new URL('../sound/guns.wav', import.meta.url)); if (!r.ok) return; S = await ac.decodeAudioData(await r.arrayBuffer()); } catch { /* the synthesised versions stay in use */ } }
function sample(dst, t, name, { rate = 1, vol = 1, low = 0, n = 0 } = {}) { const [a, d] = CUT[name][n % CUT[name].length], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = S; s.playbackRate.value = rate; g.gain.value = vol; if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; s.connect(f); f.connect(g); } else s.connect(g); g.connect(dst); s.start(t, a, d); voices++; s.onended = () => voices--; return g; }
const TAKE = { smg: [1, 1, 0], rifle: [.86, .8, 1700], shotgun: [.6, 1.15, 0], sniper: [.52, 1.2, 0], pistol: [1.2, .8, 0] };
function room() { // echo of an open yard: a few early slaps and a dark fading tail
  const n = ac.sampleRate * 1.7 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, k = .5 * Math.exp(-t * 7.5) + .28 * Math.exp(-t * 2.7); y += ((Math.random() * 2 - 1) - y) * Math.max(.06, .55 - t * .6); d[i] = y * k * Math.min(1, t * 90); } for (const [t, v] of [[.021 + c * .006, .5], [.047, .4], [.083 + c * .011, .32], [.139, .22]]) for (let j = 0; j < 260; j++) d[(t * ac.sampleRate | 0) + j] += (Math.random() * 2 - 1) * v * (1 - j / 260); }
  wet = ac.createConvolver(); wet.buffer = b; const g = ac.createGain(); g.gain.value = .9; wet.connect(g); g.connect(out); drive = new Float32Array(1024).map((_, i) => Math.tanh((i / 512 - 1) * 2.6));
}
const FX = {
  shot(d, t, k) {
    if (S) { // recorded shot, never the same one twice in a row, with sub thump and echo underneath
      const G = GUN[k], [rate, vol, low] = TAKE[k], far = d.gain.value < .25, j = .97 + Math.random() * .06; lastShot = (lastShot + 1 + (Math.random() * 6 | 0)) % 8; const g = sample(d, t, 'shot', { rate: rate * j, vol: vol * .95, low: far ? 1500 : low, n: lastShot }), send = ac.createGain(); send.gain.value = G.tail * 1.1 * d.gain.value * (far ? 1.8 : 1); g.connect(send); send.connect(wet);
      if (k === 'shotgun' || k === 'sniper') { sample(d, t + .012, 'tail', { rate: rate * 1.15 * j, vol: .7 }); sample(d, t, 'shot', { rate: 1.05, vol: .5, n: lastShot + 3 }); } tone(d, t, G.len * 1.1, G.thump * 1.8 * j, G.thump * .4, G.tv * .75, 'sine'); if (G.act && !far) hiss(d, t + .045, .025, G.act * j, 6, .14); return;
    }
    const G = GUN[k], j = .94 + Math.random() * .12, far = d.gain.value < .25, sh = ac.createWaveShaper(), g = ac.createGain(); sh.curve = drive; g.gain.value = G.quiet ? .8 : 1; sh.connect(g); g.connect(d); const send = ac.createGain(); send.gain.value = G.tail * d.gain.value * (far ? 1.7 : 1); g.connect(send); send.connect(wet);
    if (!far) { hiss(sh, t, .012, G.cf * j, .4, G.crack * 1.3, 'highpass', G.cf * .7); hiss(sh, t, .045, G.cf * .62 * j, .7, G.crack); }
    hiss(sh, t + .001, G.len, G.body * j, .55, .95, 'lowpass', G.body * .16); hiss(sh, t + .004, G.len * .6, G.body * .55 * j, 1.1, .7, 'bandpass', G.body * .3); tone(sh, t, G.len * .9, G.thump * 1.9 * j, G.thump * .42, G.tv, 'sine'); tone(sh, t, .03, G.thump * 4.5, G.thump, G.tv * .5, 'triangle');
    if (G.act && !far) { hiss(d, t + .028, .022, G.act * j, 5, .3); hiss(d, t + .052, .028, G.act * .7 * j, 6, .26); }
  },
  dry(d, t) { if (S) { sample(d, t, 'magout', { rate: 1.5, vol: .7 }); return; } hiss(d, t, .03, 3200, 3, .3); },
  magout(d, t, k) { if (S) { sample(d, t, 'magout', { rate: k || 1, vol: .9 }); hiss(d, t + .06, .12, 1400, 1.6, .16, 'bandpass', 700); return; } hiss(d, t, .018, 3300, 5, .5); tone(d, t, .03, 520, 300, .14, 'square'); hiss(d, t + .035, .13, 1500, 1.6, .3, 'bandpass', 700); tone(d, t + .05, .06, 190, 120, .16, 'triangle') },
  magin(d, t, k) { if (S) { sample(d, t - 0, 'magin', { rate: k || 1 }); tone(d, t + .01, .07, 200, 90, .25, 'triangle'); return; } hiss(d, t, .06, 1100, 1.6, .3, 'bandpass', 1900); hiss(d, t + .055, .03, 2500, 4, .75); tone(d, t + .055, .07, 230, 95, .4, 'triangle'); hiss(d, t + .075, .02, 4200, 6, .4) },
  bolt(d, t, k) { if (S) { sample(d, t, 'bolt', { rate: k || 1 }); return; } hiss(d, t, .07, 1500, 2.4, .5, 'bandpass', 2700); hiss(d, t + .068, .016, 3600, 5, .5); hiss(d, t + .15, .03, 2000, 3, .85); tone(d, t + .15, .06, 270, 110, .36, 'triangle'); hiss(d, t + .165, .06, 5200, 9, .12) },
  tap(d, t) { if (S) { sample(d, t, 'slap', { rate: .8, vol: .7 }); tone(d, t, .06, 170, 80, .25, 'triangle'); return; } tone(d, t, .06, 180, 80, .4, 'triangle'); hiss(d, t, .03, 1300, 1.6, .4); },
  cloth(d, t) { hiss(d, t, .16, 900, .8, .16, 'bandpass', 1700); hiss(d, t + .17, .12, 1500, .8, .1, 'bandpass', 700); },
  shellin(d, t) { if (S) { sample(d, t, 'magin', { rate: 1.35, vol: .7 }); return; } hiss(d, t, .05, 1600, 2, .4, 'bandpass', 900); hiss(d, t + .06, .02, 3000, 6, .6); tone(d, t + .06, .05, 240, 130, .3, 'triangle'); },
  pump(d, t) { if (S) { sample(d, t, 'bolt', { rate: .84 }); return; } hiss(d, t, .07, 1100, 2, .7, 'bandpass', 1700); tone(d, t + .05, .05, 200, 110, .4, 'triangle'); hiss(d, t + .15, .06, 1700, 2.4, .8, 'bandpass', 1000); tone(d, t + .2, .06, 230, 90, .45, 'triangle'); },
  brass(d, t) { for (const [o, f, v] of [[0, 4700, .1], [.07 + Math.random() * .05, 5300, .06], [.16 + Math.random() * .05, 4400, .035]]) { const k = .9 + Math.random() * .25; tone(d, t + o, .09, f * k, f * k * .985, v); tone(d, t + o, .05, f * 1.62 * k, f * 1.6 * k, v * .5); } },
  swap(d, t) { hiss(d, t, .09, 900, 1, .22, 'bandpass', 2200); hiss(d, t + .12, .03, 2400, 4, .24); },
  step(d, t, k) { if (S) { stepN = (stepN + 1 + (Math.random() * 4 | 0)) % CUT.step.length; sample(d, t, 'step', { rate: .94 + Math.random() * .12, vol: 1.5, n: stepN }); return; } const f = { sand: 520, stone: 900, metal: 1500, plastic: 700 }[k] || 800; hiss(d, t, k === 'sand' ? .11 : .06, f, 1.1, .3, 'bandpass', f * .5); tone(d, t, .05, 105, 60, .2); if (k === 'metal') tone(d, t, .1, 610, 590, .02, 'triangle'); },
  jump(d, t) { hiss(d, t, .12, 500, 1, .22, 'bandpass', 1300); tone(d, t, .1, 150, 260, .08); },
  land(d, t) { tone(d, t, .12, 120, 50, .4); hiss(d, t, .08, 500, 1, .25); },
  slide(d, t) { hiss(d, t, .55, 1400, .8, .32, 'bandpass', 420); },
  hit(d, t) { tone(d, t, .05, 1500, 1100, .22, 'square'); },
  head(d, t) { tone(d, t, .07, 2300, 1700, .24, 'square'); tone(d, t + .03, .1, 3000, 2600, .1); },
  kill(d, t) { tone(d, t, .09, 520, 500, .22, 'square'); tone(d, t + .08, .16, 780, 760, .24, 'square'); },
  hurt(d, t) { tone(d, t, .12, 170, 80, .45, 'triangle'); hiss(d, t, .07, 700, 1, .3); },
  die(d, t) { tone(d, t, .6, 220, 50, .4, 'sawtooth'); hiss(d, t, .4, 800, .7, .3, 'lowpass', 120); },
  boom(d, t) { const w = ac.createGain(); w.gain.value = d.gain.value; w.connect(wet); for (const q of [d, w]) { hiss(q, t, .9, 1300, .4, 1.2, 'lowpass', 60); } hiss(d, t, .05, 3600, .6, 1); tone(d, t, .8, 88, 24, 1.3); tone(d, t, .12, 240, 50, .8, 'triangle') },
  bounce(d, t) { tone(d, t, .05, 900, 500, .16, 'triangle'); hiss(d, t, .03, 2400, 3, .16); },
  pin(d, t) { hiss(d, t, .03, 4000, 5, .3); tone(d, t + .04, .08, 2100, 2000, .06); },
  pick(d, t) { hiss(d, t, .05, 1500, 3, .3); tone(d, t + .05, .08, 620, 900, .14, 'square'); },
  ui(d, t) { tone(d, t, .05, 620, 720, .13, 'square'); },
  play(d, t) { [392, 523, 784].forEach((f, i) => tone(d, t + i * .07, .16, f, f, .14, 'square')); },
  buy(d, t) { [660, 880, 1320].forEach((f, i) => tone(d, t + i * .06, .14, f, f, .13, 'square')); },
  no(d, t) { tone(d, t, .14, 220, 170, .18, 'square'); },
  tick(d, t) { tone(d, t, .07, 700, 700, .18, 'square'); },
  go(d, t) { tone(d, t, .3, 1050, 1050, .2, 'square'); },
  win(d, t) { [523, 659, 784, 1047].forEach((f, i) => tone(d, t + i * .13, .34, f, f, .17, 'square')); },
  lose(d, t) { [440, 370, 311, 262].forEach((f, i) => tone(d, t + i * .17, .34, f, f, .15, 'triangle')); },
};
export function play(name, vol = 1, pan = 0, arg) { if (!ac || ac.state !== 'running' || vol < .015 || voices > 58) return; FX[name](chain(vol, pan), ac.currentTime + .001, arg); }
let nodes = [];
export function ambient(kind) {
  if (kind === ambOn) return; ambOn = kind; nodes.forEach(n => { try { n.stop(); } catch { /* al gestopt */ } }); nodes = []; if (!ac || !kind) return;
  const bed = (f, q, v, type, lf) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), m = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = v; o.frequency.value = lf; m.gain.value = v * .5; o.connect(m); m.connect(g.gain); s.connect(b); b.connect(g); g.connect(amb); s.start(); o.start(); nodes.push(s, o); };
  if (kind === 'wind') { bed(420, .8, .42, 'bandpass', .11); bed(1300, 2.5, .07, 'bandpass', .19); }
  else if (kind === 'city') { bed(150, .5, .8, 'lowpass', .07); bed(700, .6, .06, 'bandpass', .13); }
  else if (kind === 'hum') { bed(110, 1, .7, 'lowpass', .3); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 58; g.gain.value = .13; o.connect(g); g.connect(amb); o.start(); nodes.push(o); }
  else bed(600, .5, .1, 'bandpass', .1);
}
export function ambTick(dt) {
  if (!ac || ac.state !== 'running') return; timer -= dt; if (timer > 0) return; timer = 1.5 + Math.random() * 4; const t = ac.currentTime + .01;
  if (ambOn === 'birds') for (let i = 0, f = 2200 + Math.random() * 1400; i < 2 + Math.random() * 3; i++) tone(amb, t + i * .13, .09, f, f * (Math.random() > .5 ? 1.3 : .8), .1);
  if (ambOn === 'city' && Math.random() > .5) { const f = 300 + Math.random() * 90; tone(amb, t, .3, f, f, .05, 'square'); tone(amb, t, .3, f * 1.26, f * 1.26, .04, 'square'); }
  if (ambOn === 'hum' && Math.random() > .5) tone(amb, t, .12, 980, 980, .06, 'square');
}

// Samen spelen met een uitnodigingscode. Iedereen stuurt zijn eigen speler; de host doet de bots, tijd en stand.
// Alles gaat via "aanwezigheid" (laatste stand telt). Losse gebeurtenissen reizen mee met een volgnummer.
import { hushed } from './parts.js';
import { WEAPONS, MODES, LEVELS, OUTFITS, GUNSKINS, BOT_NAMES, PRIMARIES, SIZE, USE } from './config.js';
import { cfgOf, rosterOf } from './raid.js';
import { MAP_IDS } from './maps.js';
import { draw } from './climate.js';
import { save } from './save.js';
const IDS = [...MAP_IDS, 'house'];
const W = Object.keys(WEAPONS), K = Object.keys(USE), ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = 10, DELAY = 125, R2 = v => Math.round(v * 100) / 100;
const has = (o, k, d) => typeof k === 'string' && Object.hasOwn(o, k) ? k : d, num = (v, a = -1e4, b = 1e4) => { v = +v; return v >= a && v <= b ? v : 0; };
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]/g, '').trim().slice(0, 14) || 'Player';
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname); export const PUBLIC = location.hostname.endsWith('.github.io'); // the open website has its own server for rooms and accounts
const HOME = 'https://breachyard.jh-studio.workers.dev'; export const SERVER = PUBLIC ? HOME : LOCAL ? new URLSearchParams(location.search).get('srv') || '' : '';
// the line to the server is opened while you are still in the menu, so a room appears at once
if (PUBLIC) { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = HOME; l.crossOrigin = 'anonymous'; document.head.append(l); }
export const codeOf = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

// verbinding: de live kamer van Claude, of (alleen lokaal testen) tabbladen onderling
async function connect(code) {
  const wait = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('timeout')), ms))]);
  if (!PUBLIC && !LOCAL) for (let i = 0; i < 40 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 150)); // the connection can arrive a little after the page
  if (window.claude?.use) {
    const room = await wait(window.claude.use('room'), 15000); if (!room) throw new Error('geen toegang');
    const r = await wait(room.join('bf-' + code.toLowerCase()), 14000); return { set: p => r.presence(p).catch(() => {}), peers: f => r.onPeers(c => f(c.peers, c.updated, c.joined), () => f(null)), leave: () => r.leave().catch(() => {}) };
  }
  if (SERVER) return socket(code, wait); if (!LOCAL) throw new Error('geen toegang');
  const bc = new BroadcastChannel('bf-' + code), id = Math.random().toString(36).slice(2, 10), all = new Map([[id, { peer: id, sameTab: true, presence: {} }]]); let cb = () => {}, mine = {};
  bc.onmessage = ({ data: d }) => { if (d.bye) all.delete(d.id); else { const n = !all.has(d.id), p = { peer: d.id, sameTab: false, presence: d.p }; all.set(d.id, p); if (n) bc.postMessage({ id, p: mine }); cb([...all.values()], [p], n ? [p] : []); return; } cb([...all.values()], [], []); };
  return { set: p => { mine = { ...mine }; for (const k in p) if (p[k] === null) delete mine[k]; else mine[k] = p[k]; all.get(id).presence = mine; bc.postMessage({ id, p: mine }); cb([...all.values()], [], []); }, peers: f => { cb = f; setTimeout(() => f([...all.values()], [], []), 0); }, leave: () => { bc.postMessage({ id, bye: 1 }); bc.close(); } };
}

// The website: one line to the room on our own server. A short break is mended without anyone noticing.
async function socket(code, wait) {
  let key; try { key = sessionStorage.byKey ||= [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); } catch { key = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); }
  const all = new Map(), mine = {}, sent = {}; let ws, me = null, cb = null, over = false, tries = 0, beat, seen = 0; const list = () => [...all.values()], url = `${SERVER.replace(/^http/, 'ws')}/r/${code}?s=${key}`;
  const dead = why => { if (over) return; over = true; clearInterval(beat); cb?.(null); };
  const open = () => new Promise((ok, no) => {
    const w = ws = new WebSocket(url); seen = performance.now(); w.onmessage = ({ data }) => {
      seen = performance.now(); if (data === 'o' || w !== ws || over) return; let d; try { d = JSON.parse(data); } catch { return; }
      if (d.you) { me = d.you; tries = 0; const old = new Set(all.keys()); all.clear(); for (const [i, p] of d.all) all.set(i, { peer: i, sameTab: i === me, presence: i === me ? mine : p }); if (Object.keys(mine).length) w.send(JSON.stringify({ p: mine })); ok(); cb?.(list(), list().filter(p => old.has(p.peer)), list().filter(p => !old.has(p.peer))); return; }
      if (d.bye) { all.delete(d.id); cb?.(list(), [], []); return; } if (!d.p || d.id === me) return; let p = all.get(d.id); const fresh = !p; if (fresh) all.set(d.id, p = { peer: d.id, sameTab: false, presence: {} }); for (const k in d.p) if (d.p[k] === null) delete p.presence[k]; else p.presence[k] = d.p[k]; cb?.(list(), [p], fresh ? [p] : []);
    };
    w.onclose = e => { if (w !== ws || over) return; if (e.code === 4004) { no(new Error('geen kamer')); dead(); } else if (e.code === 4003) { no(new Error('vol')); dead(); } else if (e.code >= 4000 || !me || ++tries > 6) { no(new Error('net')); dead(); } else setTimeout(() => { if (!over) open().catch(() => {}); }, Math.min(3000, 250 * 2 ** (tries - 1))); };
  });
  await wait(open(), 12000).catch(e => { over = true; try { ws.close(); } catch { /* not open */ } throw e; });
  beat = setInterval(() => { if (ws.readyState !== 1) return; ws.send('p'); if (performance.now() - seen > 25000) ws.close(4999); }, 8000);
  const put = p => { const o = {}; for (const k in p) { if (p[k] === null) delete mine[k]; else mine[k] = p[k]; const t = JSON.stringify(p[k]); if (sent[k] !== t || k === 'T' || k === 's') { sent[k] = t; o[k] = p[k]; } } if (!Object.keys(o).length) return true; if (ws.readyState === 1 && ws.bufferedAmount < 60000) { ws.send(JSON.stringify({ p: o })); return true; } for (const k in o) delete sent[k]; return false; };
  return { gap: .04, quick: true, set: p => { const ok = put(p), u = all.get(me); if (u) u.presence = mine; cb?.(list(), [], []); return ok; }, peers: f => { cb = f; setTimeout(() => { if (!over) f(list(), [], list()); }, 0); }, leave: () => { over = true; clearInterval(beat); try { ws.close(1000); } catch { /* closed */ } } };
}

const BUSY = { k: 'frag', t: 0 };
export class Net {
  constructor(app) { this.app = app; this.on = false; this.peers = []; this.info = new Map(); this.fill = true; }
  get playing() { return this.on && this.match && this.app.game.fighters.length > 0; }
  async create() { if (SERVER) { const r = await fetch(SERVER + '/room', { method: 'POST', body: '{}' }), b = await r.json(); if (!b.code) throw new Error('net'); await this.enter(b.code, true); return; } let c = ''; for (const v of crypto.getRandomValues(new Uint8Array(5))) c += ABC[v % ABC.length]; await this.enter(c, true); }
  async enter(code, host) {
    if (this.on) this.leave(); const link = await connect(code); this.link = link; this.on = true; this.code = code; this.isHost = host; this.host = null; this.me = null; this.match = null; this.seq = Date.now() % 1e9; this.ev = []; this.sh = []; this.acc = 0; this.info.clear(); this.peers = []; this.gone = false; this.done = null;
    this.hello(); link.peers((p, u, j) => { if (this.link === link) this.receive(p, u, j); });
    if (!host) { const t = performance.now(); while (this.link === link && !this.host && performance.now() - t < 6000) await new Promise(r => setTimeout(r, 40)); if (this.link === link && !this.host) { this.leave(); throw new Error('geen kamer'); } }
  }
  leave() { if (!this.on) return; this.on = false; this.link.set({ h: null, m: null, s: null, b: null }); this.link.leave(); this.link = null; this.match = null; this.peers = []; }
  quiet(peer, w) { const q = this.peers.find(p => p.peer === peer)?.presence?.q; return typeof q === 'string' && q.split(',').includes(w); }
  hello() { if (this.on) this.link.set({ n: clean(save.name), o: save.outfit, w: save.weapon, k: save.gunskin, q: [save.weapon, 'klik'].filter(w => hushed(w, save.att[w])).join(), t: this.team ?? null, ...(this.isHost ? { h: 1, L: [cfgOf(save.last).map, save.last.mode] } : {}) }); }
  setTeam(t) { this.team = t; this.hello(); this.app.menu.room(); }

  receive(peers, updated, joined) {
    if (!peers) { const was = this.on; this.on = false; this.link = null; if (was) this.app.netLost('The connection to the room was lost.'); return; }
    this.peers = peers.filter(p => p.kind !== 'agent'); const mine = this.peers.find(p => p.sameTab); if (mine) this.me = mine.peer;
    if (this.isHost) this.host = this.me; else { const h = this.peers.find(p => p.peer === this.host) || this.peers.find(p => p.presence?.h === 1 && !p.sameTab); if (this.host && !this.peers.some(p => p.peer === this.host)) { this.leave(); this.app.netLost('The host closed the room.'); return; } this.host = h ? h.peer : null; }
    const now = performance.now(), seen = new Set(); for (const p of [...updated, ...joined]) if (!p.sameTab && !seen.has(p.peer)) { seen.add(p.peer); this.data(p, now); }
    const key = this.peers.map(p => [p.peer, p.presence?.n, p.presence?.t, p.presence?.h].join()).join('|') + (this.settings() || []).join(); if (key !== this.key) { this.key = key; this.roster(); this.app.menu.room(); const S = this.settings(); if (!this.isHost && S && this.app.game.state === 'menu') this.app.preload(S[0]); }
  }
  settings() { if (this.isHost) return [cfgOf(save.last).map, save.last.mode]; const L = this.peers.find(p => p.peer === this.host)?.presence?.L; return Array.isArray(L) ? [IDS.includes(L[0]) ? L[0] : 'arena', has(MODES, L[1], 'tdm')] : null; }

  data(p, now) {
    const d = p.presence || {}, g = this.app.game; let i = this.info.get(p.peer); if (!i) this.info.set(p.peer, i = { off: null, e: null, z: null, late: 30, lag: 110, T: 0 });
    if (p.peer === this.host && d.m && typeof d.m === 'object') this.follow(d.m, d.g);
    if (!this.playing) { i.e = i.z = null; return; }
    const T = num(d.T, 0, 1e13); if (T) { const o = now - T; i.off = i.off === null || Math.abs(o - i.off) > 3000 ? o : Math.min(o, i.off + .25); if (T > i.T) { const l = Math.min(400, o - i.off); i.late = l > i.late ? i.late + (l - i.late) * .35 : i.late + (l - i.late) * .02; if (i.T) i.step = (i.step || 50) + (Math.min(200, T - i.T) - (i.step || 50)) * .08; i.T = T; i.lag = Math.max(60, Math.min(230, (i.step || 50) * 1.25 + i.late * 1.15 + 8)); } }
    const mine = f => f && !f.own && (f.peer ? f.peer === p.peer : p.peer === this.host), push = (f, a) => { if (!mine(f) || !Array.isArray(a) || (f.buf.length && f.buf[f.buf.length - 1].t >= T)) return; f.off = i.off; f.link = i; f.buf.push({ t: T, x: num(a[0], -60, 60), y: num(a[1], -2, 40), z: num(a[2], -60, 60), yaw: num(a[3], -7, 7), pitch: num(a[4], -2, 2), fl: num(a[5], 0, 4095), w: W[num(a[6], 0, W.length - 1) | 0] || 'wesp', hp: num(a[7], 0, 100) }); if (f.buf.length > 14) f.buf.shift(); };
    if (d.s) push(g.fighters.find(f => f.peer === p.peer), d.s); if (p.peer === this.host && Array.isArray(d.b)) for (const a of d.b.slice(0, 26)) if (Array.isArray(a)) push(g.fighters[a[0]], a.slice(1));
    if (p.peer === this.host && Array.isArray(d.g)) this.clock(d.g);
    // gebeurtenissen: alleen nieuwer dan wat al verwerkt is
    for (const [k, list] of [['e', d.e], ['z', d.z]]) { if (!Array.isArray(list)) continue; const L = list.filter(Array.isArray).slice(-40); if (i[k] === null) { i[k] = Math.max(0, ...L.map(e => num(e[0], 0, 1e12))); continue; } for (const e of L) if (num(e[0], 0, 1e12) > i[k]) { i[k] = e[0]; this.event(k === 'z' ? 's' : e[1], k === 'z' ? e.slice(1) : e.slice(2), mine); } }
  }
  event(t, a, mine) {
    const g = this.app.game, F = g.fighters, v = (o, m = 60) => ({ x: num(a[o], -m, m), y: num(a[o + 1], -m, m), z: num(a[o + 2], -m, m) });
    if (t === 's') { const f = F[a[0]]; if (mine(f)) g.netShot(f, v(1, 140)); }
    else if (t === 'h') { const by = F[a[0]], e = F[a[1]]; if (mine(by) && e?.own) g.damage(e, num(a[2], 0, 200), by, a[4] === 'granaat' || a[4] === 'lucht' ? a[4] : has(WEAPONS, a[4], 'wesp'), !!a[3]); }
    else if (t === 'k') { const e = F[a[0]]; if (mine(e)) g.applyKill(e, F[a[1]] || null, a[2] === 'granaat' || a[2] === 'lucht' ? a[2] : has(WEAPONS, a[2], 'wesp'), !!a[3], Array.isArray(a[4]) ? a[4] : []); }
    else if (t === 'a' && !g.raid) { const f = F[a[0]]; if (mine(f) && !g.air.list.some(k => k.f === f)) g.air.start(f, num(a[1], -60, 60), num(a[2], -60, 60), num(a[3], -1, 1), num(a[4], -1, 1)); }
    else if (t === 'b') { if (g.world?.map.artillery) g.art.fall(num(a[0], -20, 20), num(a[1], -50, 50), true); }
    else if (t === 'd' && g.raid) { const f = F[a[2]] || g.me, i = num(a[0], 0, 40) | 0, k = num(a[1], 0, 3) | 0; if (k === 3 && g.raid.doors[i]) g.raid.doors[i].hits = 2; g.raid.use(i, Math.min(k === 3 ? 1 : k, 2), f); }
    else if (t === 'y' && g.raid) { if (F[a[0]]) g.raid.yield(F[a[0]]); } else if (t === 't' && g.raid) { if (F[a[0]]) g.raid.arrest(F[a[0]]); } else if (t === 'c' && g.raid) { const f = F[a[0]]; if (f?.civ) g.raid.free(f); }
    else if (t === 'g') { const f = F[a[0]]; if (mine(f)) g.netNade(f, v(1), v(4), K[num(a[7], 0, 2) | 0]); }
  }
  send(t, ...a) { if (this.playing) { this.ev.push([++this.seq, t, ...a]); if (this.ev.length > 26) this.ev.shift(); this.hot = true; } }
  shot(f, p) { if (this.playing) { this.sh.push([++this.seq, f.id, R2(p.x), R2(p.y), R2(p.z)]); if (this.sh.length > 14) this.sh.shift(); if (f.me) this.hot = true; } }

  // everybody says when the map is ready; the countdown starts for all at the same moment
  loaded() { if (!this.on || !this.match) return; const g = this.app.game; this.link.set({ rd: this.match.i }); g.hold = g.state === 'count' && (this.isHost ? this.late().length > 0 : !this.goes); g.holdT = 0; if (!g.hold && !this.isHost && this.goes > 0) g.count = this.goes; }
  late() { const F = this.app.game.fighters; return this.peers.filter(p => !p.sameTab && p.presence?.rd !== this.match?.i && F.some(f => f.peer === p.peer && !f.gone)); }
  waits(dt) { const g = this.app.game; if (!this.on) return false; g.holdT += dt; if (this.isHost) return this.late().length > 0 && g.holdT < 20; return g.holdT < 25; }
  /* ---- host ---- */
  start() {
    const L = save.last, m = MODES[L.mode], P = this.peers.slice(0, MAX), r = [], names = [...BOT_NAMES].sort(() => Math.random() - .5), any = a => a[Math.random() * a.length | 0];
    P.sort((a, b) => (b.sameTab ? 1 : 0) - (a.sameTab ? 1 : 0)); for (const p of P) r.push(this.entry(p, m, r));
    if (m.raid) { const c = cfgOf(L); for (const e of r) e[2] = 0; this.match = { i: Math.random().toString(36).slice(2, 8), map: c.map, wx: draw(c.map), mode: L.mode, bots: L.bots, time: c.time, r: rosterOf(c.time, r, this.fill) }; this.ev = []; this.sh = []; this.link.set({ m: this.match }); this.app.begin({ ...this.match, roster: this.match.r }); this.acc = 1; return; }
    const bot = t => r.push([null, names.pop(), t, Math.random() < .45 ? 'kestrel' : any(PRIMARIES), any(['staal', 'staal', 'zand']), any(Object.keys(OUTFITS))]);
    if (m.teams) { if (this.fill) for (const t of [0, 1]) while (r.filter(e => e[2] === t).length < 5) bot(t); else if (!r.some(e => e[2] === 1) || !r.some(e => e[2] === 0)) bot(r.some(e => e[2] === 1) ? 0 : 1); }
    else if (this.fill || r.length < 2) while (r.length < (m.practice ? P.length + 4 : 8)) bot(r.length);
    this.match = { i: Math.random().toString(36).slice(2, 8), map: L.map, wx: draw(L.map), mode: L.mode, bots: L.bots, time: L.time, r }; this.ev = []; this.sh = []; this.link.set({ m: this.match }); this.app.begin({ ...this.match, roster: r }); this.acc = 1;
  }
  entry(p, m, r) { const d = p.presence || {}, c = t => r.filter(e => e[2] === t).length; return [p.peer, clean(d.n), m.teams ? (d.t === 0 || d.t === 1 ? d.t : c(0) <= c(1) ? 0 : 1) : r.length, has(WEAPONS, d.w, 'wesp'), has(GUNSKINS, d.k, 'staal'), has(OUTFITS, d.o, 'rekruut')]; }
  roster() { // binnenkomers en vertrekkers tijdens een wedstrijd
    if (!this.playing) return; const g = this.app.game;
    for (const f of g.fighters) if (f.peer && f.peer !== this.me && !f.gone && !this.peers.some(p => p.peer === f.peer)) g.dropout(f);
    if (this.isHost && ['count', 'play'].includes(g.state)) for (const p of this.peers) if (!g.fighters.some(f => f.peer === p.peer && !f.gone) && g.fighters.length < 14 && !g.raid) { const e = this.entry(p, g.mode, this.match.r); this.match = { ...this.match, r: [...this.match.r, e] }; g.join(e); this.link.set({ m: this.match }); }
  }
  /* ---- gast ---- */
  follow(m, s) {
    if (this.isHost || !Array.isArray(m.r) || !this.me) return; const g = this.app.game, r = m.r.slice(0, 32).filter(Array.isArray).map((e, i) => [typeof e[0] === 'string' ? e[0] : null, clean(e[1]), num(e[2], 0, 20) | 0, has(WEAPONS, e[3], 'wesp'), has(GUNSKINS, e[4], 'staal'), has(OUTFITS, e[5], 'rekruut')]);
    const id = String(m.i).slice(0, 12); if (!r.some(e => e[0] === this.me) || id === this.done) return;
    if (!this.match || this.match.i !== id) { if (this.app.loading) return; if (Array.isArray(s) && s[1] === 'end') return; const mode = has(MODES, m.mode, 'tdm'); this.match = { i: id }; this.goes = 0; this.ev = []; this.sh = []; this.app.begin({ map: IDS.includes(m.map) ? m.map : 'arena', wx: typeof m.wx === 'string' ? m.wx.slice(0, 12) : '', mode, bots: has(LEVELS, m.bots, 'normal'), time: num(m.time, 1, 30) || 5, roster: r }, Array.isArray(s) && s[1] === 'play' ? () => { g.count = 0; g.left = g.mode.practice ? Infinity : num(s[0], 0, 9999); } : null); for (const p of this.peers) if (!p.sameTab) this.info.delete(p.peer); }
    else for (let i = g.fighters.length; i < r.length && g.fighters.length; i++) g.join(r[i]);
  }
  clock(s) { const g = this.app.game; if (this.isHost || g.over) return;
    if (s[1] === 'count' && num(s[5], -1, 9) >= 0 || s[1] === 'play') { this.goes = s[1] === 'play' ? .01 : Math.max(.01, num(s[5], 0, 9)); if (g.hold && g.fighters.length) { g.hold = false; g.count = this.goes; } else if (g.state === 'count' && !g.mode.rounds && g.count - this.goes > .12) g.count = this.goes; } // who falls behind during the countdown catches up
    if (!g.mode.practice && s[1] === 'play') { const l = num(s[0], 0, 9999); if (Math.abs(l - g.left) > .6) g.left = l; } if (Array.isArray(s[2])) { g.teamScore = [num(s[2][0]), num(s[2][1])]; } if (Array.isArray(s[3])) s[3].forEach((t, i) => { const f = g.fighters[i]; if (f && Array.isArray(t)) { f.kills = num(t[0]); f.deaths = num(t[1]); f.score = num(t[2]); } }); if (Array.isArray(s[4])) g.follow(s[4]); if (s[1] === 'end') { this.done = this.match.i; g.finish(false); } }

  tick(dt) {
    if (!this.on || (this.acc += dt) < (this.hot && this.link?.quick ? .025 : this.link?.gap || .05)) return; this.acc = 0; this.hot = false; if (!this.match) return; const g = this.app.game, st = f => [R2(f.p.x), R2(f.p.y - f.stepY), R2(f.p.z), R2(f.yaw), R2(f.pitch), (f.alive ? 1 : 0) | (f.crouch ? 2 : 0) | (f.slide > 0 ? 4 : 0) | (f.ground ? 8 : 0) | (f.rl >= 0 ? 16 : 0) | (f.ads ? 32 : 0) | (f.sprinting ? 64 : 0) | (f.safe > 0 ? 128 : 0) | (f.use ? 256 : 0) | (f.pk < -.3 ? 512 : 0) | (f.pk > .3 ? 1024 : 0) | (f.mount ? 2048 : 0) | (f.cower ? 4096 : 0) | ((f.fear || 0) > .45 ? 8192 : 0) | (f.surr ? 16384 : 0), W.indexOf(f.weapon), Math.max(0, Math.ceil(f.hp))];
    if (!g.fighters.length) { if (this.app.loading) return; if (this.isHost && this.ended !== this.match.i) { this.ended = this.match.i; this.link.set({ g: [0, 'end', this.last?.[0] || [0, 0], this.last?.[1] || []], s: null, b: null }); } return; }
    const o = { T: Math.round(performance.now()), s: st(g.me), e: this.ev.slice(), z: this.sh.slice() };
    if (this.isHost) { const tab = g.fighters.map(f => [f.kills, f.deaths, f.score]); this.last = [g.teamScore.slice(), tab]; o.b = g.fighters.filter(f => f.brain || f.civ && f.own).map(f => [f.id, ...st(f)]); o.g = [R2(Math.min(9999, g.left)), g.state === 'end' ? 'end' : g.state, g.teamScore, tab, g.phaseInfo(), g.hold ? -1 : R2(Math.max(0, g.count || 0))]; }
    if (this.link.set(o) === true && this.link.quick) { this.ev.length = 0; this.sh.length = 0; } // this line keeps the order and loses nothing, so nothing has to be said twice
  }
  // vloeiend tussen de laatst ontvangen standen, iets achter de werkelijkheid
  move(f, dt) {
    const b = f.buf; if (!b.length) return; const want = f.link?.lag || DELAY; f.lag = f.lag === undefined ? want : f.lag + (want - f.lag) * Math.min(1, dt * (want > f.lag ? 6 : .8)); const t = performance.now() - f.off - f.lag; let i = b.length - 1; while (i > 0 && b[i].t > t) i--; const p = b[i], q = b[Math.min(i + 1, b.length - 1)], k = q.t > p.t ? Math.max(0, Math.min(1, (t - p.t) / (q.t - p.t))) : 0, far = Math.hypot(q.x - p.x, q.z - p.z) > 4, u = far ? (k > .5 ? 1 : 0) : k, L = a => p[a] + (q[a] - p[a]) * u, w = u > .5 ? q : p;
    const x = L('x'), z = L('z'); let ox = 0, oz = 0; // a late message is bridged for a moment along the way someone was going if (q.t > p.t && !far) f.v.set((q.x - p.x) / (q.t - p.t) * 1000, 0, (q.z - p.z) / (q.t - p.t) * 1000); else f.v.multiplyScalar(.8);
    const end = b[b.length - 1], over = Math.min(90, t - end.t); if (over > 0 && b.length > 1 && (end.fl & 1)) { const e = b[b.length - 2], s = over / Math.max(20, end.t - e.t); if (Math.hypot(end.x - e.x, end.z - e.z) < 1.5) { ox = (end.x - e.x) * s; oz = (end.z - e.z) * s; } }
    f.p.set(x + ox, L('y'), z + oz); f.yaw = p.yaw + Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)) * u; f.pitch = L('pitch'); const c = w.fl; f.crouch = !!(c & 2); f.slide = c & 4 ? .3 : 0; f.ground = !!(c & 8); f.rl = c & 16 ? 0 : -1; f.ads = !!(c & 32); f.sprinting = !!(c & 64); f.safe = c & 128 ? 1 : 0; f.use = c & 256 ? BUSY : null; f.pkTo = c & 1024 ? 1 : c & 512 ? -1 : 0; f.gait = (f.gait || 0); this.app.game.seat(f, !!(c & 2048)); f.cower = !!(c & 4096); f.fear = (f.fear || 0) + ((c & 8192 ? .8 : 0) - (f.fear || 0)) * .08; if (c & 16384 && !f.surr) this.app.game.raid?.yield(f); f.h += ((c & 6 ? SIZE.low : SIZE.h) - f.h) * Math.min(1, dt * 12); f.hp = w.hp; f.stepY = 0;
    if (f.weapon !== w.w) { f.arm(w.w); if (this.app.game.view !== 'cam') f.char.setGun(w.w); }
    const live = !!(c & 1); if (live && !f.alive && this.app.game.time - (f.diedAt ?? -9) > .5) { f.alive = true; f.char.heal(); f.char.root.visible = this.app.game.view !== 'cam'; } else if (!live && f.alive) { f.alive = false; f.diedAt = this.app.game.time; f.char.root.visible = false; }
  }
}

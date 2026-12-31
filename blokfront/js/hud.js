// Alles wat tijdens het spelen over het beeld ligt.
import * as THREE from '../lib/three.module.min.js';
import { WEAPONS, ICONS, GEAR } from './config.js';
import { topView } from './maps.js';
import { save } from './save.js';
import { drawReticle } from './guns.js';
import { input } from './input.js';
const $ = id => document.getElementById(id), BLUE = '#86b6f4', RED = '#f08c7f', P3 = new THREE.Vector3();
let pics = {}; export const setIcons = p => { pics = p; };
export const icon = (id, c = '') => pics[id] ? `<img class="gi ${c}" src="${pics[id]}" alt="">` : `<svg class="gi ${c}" viewBox="0 0 50 26" aria-hidden="true"><path d="${ICONS[id]}"/></svg>`;
const SKULL = '<svg class="sk" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.500 2 3 5.700 3 10.500c0 3 1.400 5 3.500 6.300V21h2.700v-2.200h1.600V21h2.400v-2.200h1.600V21h2.700v-4.200c2.100-1.300 3.500-3.300 3.500-6.300C21 5.700 17.500 2 12 2zM8.300 14a2.300 2.300 0 1 1 0-4.600 2.300 2.300 0 0 1 0 4.600zm7.400 0a2.300 2.300 0 1 1 0-4.600 2.300 2.300 0 0 1 0 4.600z"/></svg>';
export const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
export const clock = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };

function splatter() { // dark red haze and a few fine drops along the edge
  const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d'), e = g.createRadialGradient(320, 200, 170, 320, 200, 385); e.addColorStop(0, 'rgba(60,0,0,0)'); e.addColorStop(.6, 'rgba(74,4,4,.34)'); e.addColorStop(1, 'rgba(58,2,2,.88)'); g.fillStyle = e; g.fillRect(0, 0, 640, 400);
  for (let i = 0; i < 150; i++) { const a = Math.random() * 6.28, r = .92 + Math.random() * .34, x = 320 + Math.cos(a) * 330 * r, y = 200 + Math.sin(a) * 208 * r, q = .8 + Math.random() ** 5 * 7; g.fillStyle = `rgba(${64 + Math.random() * 34 | 0},3,4,${.35 + Math.random() * .4})`; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, q * (1.3 + Math.random() * 1.6), q, 0, 0, 7); g.fill(); g.restore(); }
  return `url(${c.toDataURL()})`;
}

export class Hud {
  constructor() { this.r = $('radar').getContext('2d'); this.k = $('compass').getContext('2d'); this.c = {}; this.dirs = []; this.rt = 0; this.ready = false; }
  set(id, v) { if (this.c[id] !== v) { this.c[id] = v; $(id).textContent = v; } }
  cls(id, c, on) { const k = id + '.' + c; if (this.c[k] !== !!on) { this.c[k] = !!on; $(id).classList.toggle(c, !!on); } }
  sty(id, p, v) { const k = id + p; if (this.c[k] !== v) { this.c[k] = v; $(id).style.setProperty(p, v); } }

  begin(g) {
    this.rounds = !!g.mode.rounds; this.arm = null;
    if (!this.ready) { this.ready = true; $('blood').style.backgroundImage = splatter(); }
    this.map = topView(g.world.map.id); $('feed').replaceChildren(); for (const d of this.dirs) d.e.remove(); this.dirs = []; this.c = {};
    $('hud').hidden = false; $('banner').className = ''; $('kill').className = ''; this.killcam(null); $('death').className = ''; this.sbOpen = false; $('board').hidden = true;
    $('scoreBox').className = g.mode.teams && g.me.team ? 'red' : ''; $('nmL').textContent = g.raid ? 'Hostages' : g.mode.teams ? 'Friendly' : 'You'; $('nmR').textContent = g.raid ? 'Hostiles' : g.mode.teams ? 'Enemy' : 'Leader'; $('unit').textContent = (g.me.name || 'Player') + ', ' + g.world.map.name; $('round').className = ''; $('hill').hidden = !g.mode.hill; $('frI').innerHTML = icon('granaat'); $('gearI').innerHTML = icon(g.me.tac); $('tGearI').innerHTML = icon(g.me.tac); this.goal = g.raid ? `Mission ${g.raid.n}, ` + g.raid.status().toLowerCase() : g.mode.rounds ? `First to ${g.mode.limit} rounds` : g.mode.hill ? 'Hold the centre' : g.mode.limit ? `First to ${g.mode.limit} kills` : g.mode.name; document.documentElement.style.setProperty('--cross', save.set.cross);
  }
  alive(g) { $('death').className = ''; this.sty('blood', 'opacity', '0'); this.app(false); this.killcam(null); this.cls('hud', 'dead', false); const id = g.me.weapon; this.gun = ''; }
  app(dead) { document.getElementById('view').classList.toggle('dead', dead); }
  wait(t) { if (this.wt === t) return; this.wt = t; const e = $('wait'); e.textContent = t; e.hidden = !t; }
  count(c) { const e = $('count'); e.textContent = c > 0 ? c : 'Start'; e.className = ''; void e.offsetWidth; e.className = 'go'; }

  update(g, dt) {
    const m = g.me, w = m.w, alive = m.alive;
    // tijd, stand en tussenstand
    this.set('timer', g.length === Infinity ? '∞' : clock(g.left)); this.cls('timer', 'low', g.left < 30);
    let a, b, txt;
    if (g.mode.teams) { [a, b] = g.teamScore; const d = m.team ? b - a : a - b; txt = g.mode.rounds ? (n => `Round ${g.round}, ${n[m.team]} against ${n[1 - m.team]}`)(g.alive().n) : g.mode.hill ? (g.owner === 2 ? 'The centre is contested' : g.owner < 0 ? 'Nobody holds the centre' : g.owner === m.team ? 'Your team holds the centre' : 'The enemy holds the centre') : d === 0 ? 'All square' : d > 8 ? 'Dominating, keep pushing' : d > 2 ? 'Your team is ahead' : d > 0 ? 'Barely ahead, hold on' : d > -3 ? 'Barely losing, you\'re close to the lead' : d > -9 ? 'Your team is behind' : 'Far behind, push together'; }
    else { const r = g.rank(), top = r[0] === m ? r[1] : r[0]; a = m.kills; b = top ? top.kills : 0; const p = r.indexOf(m) + 1; txt = g.mode.practice ? 'Practice, take your time' : p === 1 ? (a === b ? 'Tied for the lead' : 'You\'re in the lead') : `Place ${p} of ${r.length}, ${b - a === 0 ? 'level with the leader' : (b - a) + ' behind the leader'}`; }
    if (g.mode.teams && m.team) [a, b] = [b, a]; if (g.raid) { const c = g.raid.civs; a = 1; b = 1; txt = g.raid.status(); this.set('scoreL', c.length ? c.filter(q => q.free).length + '/' + c.length : '0'); this.set('scoreR', g.raid.foes); } else { this.set('scoreL', a); this.set('scoreR', b); } this.set('lead', g.raid ? 'Mission ' + g.raid.n : a === b ? 'Tied' : a > b ? 'Winning' : 'Losing'); this.cls('lead', 'bad', a < b); const L = g.raid ? 1e6 : g.mode.limit || 25; this.sty('tugL', 'width', (a / L * 50).toFixed(1) + '%'); this.sty('tugR', 'width', (b / L * 50).toFixed(1) + '%'); this.set('status', g.time < 9 || !alive ? this.goal : txt); if ((this.dt = (this.dt || 0) - dt) <= 0) { this.dt = .5; const n = new Date(), z = v => String(v).padStart(2, '0'); this.set('stamp', `${n.getFullYear()}-${z(n.getMonth() + 1)}-${z(n.getDate())} ${z(n.getHours())}:${z(n.getMinutes())}:${z(n.getSeconds())}`); }
    // leven en munitie
    const hp = Math.max(0, Math.ceil(m.hp)); this.set('hpN', hp); this.sty('hpB', 'transform', `scaleX(${(hp / 100).toFixed(2)})`); this.cls('hp', 'low', hp < 35);
    if (g.view !== 'cam') this.sty('blood', 'opacity', alive ? Math.max(0, (70 - m.hp) / 80).toFixed(2) : g.view === 'down' ? '1' : '0');
    const mg = m.mount; this.set('ammoN', mg ? mg.ammo : m.ammo); this.set('ammoS', mg ? '∞' : g.mode.practice ? '∞' : m.spare); this.cls('ammo', 'low', mg ? mg.ammo <= 25 : m.ammo <= w.mag * .25); this.cls('man', 'on', alive && !!g.reach && (!mg || input.touch)); this.cls('man', 'low', !!mg); { const t = mg ? 'Let go' : g.hint || 'Use machine gun'; if (this.manT !== t) $('manT').textContent = this.manT = t; }
    const one = !w.auto || g.single(m), gk = mg ? 'mg' : m.weapon + one; if (this.gun !== gk) { this.gun = gk; $('ammoI').innerHTML = icon(mg ? 'anvil' : m.weapon); $('ammoW').textContent = mg ? 'Mounted HMG' : w.name + (one ? ' Semi' : ' Auto'); this.cls('ammo', 'side', !!w.side); }
    this.set('nadeN', m.nades || 0); this.set('tNadeN', m.nades || 0); this.set('gearN', m.tacN || 0); this.set('tGearN', m.tacN || 0); this.sty('arB', 'transform', `scaleX(${(m.armor / 50).toFixed(2)})`); if (this.arm !== m.armor > 0) { this.arm = m.armor > 0; $('arB').parentNode.classList.toggle('on', this.arm); } this.sty('white', 'opacity', g.view === 'cam' ? '0' : Math.min(1, g.white * 1.25).toFixed(2)); if (g.mode.hill) this.zone(g, m);
    this.cls('reload', 'on', alive && (mg ? mg.busy || !mg.ammo : m.rl >= 0 || m.ammo === 0)); this.set('reloadT', (mg ? mg.busy : m.rl >= 0) ? 'Reloading' : mg || m.spare > 0 ? (input.touch ? 'Tap reload' : 'Press R to reload') : 'Out of ammo, switch weapon'); this.sty('reloadB', 'transform', `scaleX(${mg ? mg.busy ? (mg.rl / 7.2).toFixed(2) : 0 : m.rl >= 0 ? (m.rl / w.reload).toFixed(2) : 0})`);
    { const n = m.air || 0, k = (m.airK || 0) % 15; this.cls('air', 'on', !g.raid && !input.touch && alive); this.cls('air', 'ready', n > 0); this.set('airT', n ? n > 1 ? `Airstrike x${n}` : 'Airstrike' : `Airstrike ${k}/15`); this.sty('airB', 'transform', `scaleX(${n ? 1 : (k / 15).toFixed(2)})`); this.cls('tAir', 'on', n > 0 && !g.raid); this.cls('tMode', 'on', alive && !mg && w.auto); this.cls('tMode', 'one', g.single(m)); this.cls('tLight', 'on', !!g.vm.torch && alive && !mg); this.cls('tLight', 'lit', !!g.vm.torchOn); }
    // richtkruis
    const own = g.view === 'me' && alive, showX = own && (g.ads || 0) < .5 && !m.sprinting; this.cls('cross', 'on', showX);
    if (showX) { const s = w.spread * (.55 + Math.min(1, Math.hypot(m.v.x, m.v.z) / 5.4) * .7 + (m.ground ? 0 : .8) + m.bloom * .5 - (m.crouch ? .2 : 0)); this.sty('cross', '--gap', Math.round(Math.tan(Math.max(.004, s)) / Math.tan(g.cam.fov * Math.PI / 360) * innerHeight / 2) + 'px'); }
    const foe = own && g.aimed && g.aimed.alive ? g.aimed : null; this.cls('cross', 'foe', foe && foe.team !== m.team && !foe.civ); this.set('aimName', foe ? foe.name : ''); this.cls('aimName', 'ally', foe && (foe.team === m.team || foe.civ));
    this.cls('scope', 'on', !!g.scoped); if (g.scoped) { this.cls('scope', 'x3', g.scoped === 'x3'); const k = save.ret.s + save.ret.c; if (this.rk !== k) { this.rk = k; drawReticle($('scopeR').getContext('2d'), 512, save.ret.s, save.ret.c, .7); } } this.cls('vig', 'on', own && g.ads > .3);
    // treffer-paneel onder het vizier
    const k = g.combo; this.cls('kill', 'on', !!k); if (k) { const key = k.name + k.d + k.kills; if (key !== this.kk) { this.kk = key; $('killS').innerHTML = SKULL.repeat(Math.min(5, k.kills)); $('killN').textContent = k.name; $('killD').textContent = k.d; $('killP').textContent = k.kills ? `+${k.pts} ${k.kills > 1 ? ['', '', 'Double', 'Triple', 'Quad'][k.kills] || 'Rampage' : 'Kill'}${k.head ? ', headshot' : ''}` : ''; this.cls('kill', 'dead', k.kills > 0); } }
    // richting van schade
    for (const d of [...this.dirs]) { d.t -= dt; if (d.t <= 0) { d.e.remove(); this.dirs.splice(this.dirs.indexOf(d), 1); continue; } const an = Math.atan2(-(d.p.x - m.p.x), -(d.p.z - m.p.z)) - m.yaw; d.e.style.transform = `rotate(${-an}rad)`; d.e.style.opacity = Math.min(1, d.t); }
    if (input.score !== this.tab) { this.tab = input.score; this.board(g, input.score); }
    if (this.sbOpen && (this.st = (this.st || 0) - dt) <= 0) { this.st = .4; this.fill(g, $('boardT')); }
    if ((this.rt -= dt) <= 0) { this.rt = .05; this.radar(g); }
  }
  // marker for the centre, kept at the edge of the picture when it is out of view
  zone(g, m) {
    const c = g.cam; c.updateMatrixWorld(); P3.set(0, 2.2, 0).applyMatrix4(c.matrixWorldInverse.copy(c.matrixWorld).invert()); const back = P3.z > -.1; P3.applyMatrix4(c.projectionMatrix); let x = P3.x, y = P3.y; if (back) { x = -x; y = -1; } const k = Math.max(Math.abs(x) / .82, Math.abs(y) / .62, 1); if (back || k > 1) { x /= k; y /= k; }
    this.sty('hill', 'transform', `translate(${Math.round((x * .5 + .5) * innerWidth)}px,${Math.round((.5 - y * .5) * innerHeight)}px)`); const d = Math.round(Math.hypot(m.p.x, m.p.z)); this.set('hillD', g.inHill(m.p) ? '' : d + ' m'); const o = g.owner; this.cls('hill', 'mine', o === m.team); this.cls('hill', 'foe', o >= 0 && o < 2 && o !== m.team); this.cls('hill', 'both', o === 2);
  }
  round(t, s, c) { const e = $('round'); $('roundT').textContent = t; $('roundS').textContent = s; e.className = ''; void e.offsetWidth; e.className = 'on ' + c; }
  spectate(name, n) { this.cls('hud', 'dead', true); this.app(false); this.sty('blood', 'opacity', '0'); $('cam').className = 'on spec'; document.querySelector('#cam .kc').textContent = name ? 'Watching ' + name : 'Waiting for the next round'; $('spawn').hidden = n < 2; $('spawn').firstChild.textContent = 'Next player '; }
  radar(g) {
    const c = this.r, S = 160, m = g.me, z = 3, k = S * z / (g.world.half * 2) * .9; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(80, 80, 78, 0, 7); c.clip(); c.fillStyle = 'rgba(12,15,17,.78)'; c.fillRect(0, 0, S, S);
    c.translate(80, 80); c.rotate(m.yaw); c.globalAlpha = .55; const H = g.world.half; c.drawImage(this.map, (-H - m.p.x) * k, (-H - m.p.z) * k, H * 2 * k, H * 2 * k); c.globalAlpha = 1;
    if (g.mode.hill) { c.strokeStyle = g.owner === 2 ? '#ffc46b' : g.owner === 0 ? BLUE : g.owner === 1 ? RED : 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(-m.p.x * k, -m.p.z * k, g.mode.hill * k, 0, 7); c.stroke(); }
    for (const s of g.smokes) { c.fillStyle = 'rgba(214,218,216,.5)'; c.beginPath(); c.arc((s.p.x - m.p.x) * k, (s.p.z - m.p.z) * k, s.r * k, 0, 7); c.fill(); }
    for (const s of g.air.list) { const X = (s.x - m.p.x) * k, Y = (s.z - m.p.z) * k; c.strokeStyle = 'rgba(255,70,50,.85)'; c.lineWidth = 14 * k; c.lineCap = 'round'; c.globalAlpha = .45 + .25 * Math.sin(g.time * 9); c.beginPath(); c.moveTo(X - s.dx * 3.3 * k, Y - s.dz * 3.3 * k); c.lineTo(X + s.dx * 19.8 * k, Y + s.dz * 19.8 * k); c.stroke(); c.globalAlpha = 1; c.lineCap = 'butt'; }
    for (const p of g.packs) { c.fillStyle = '#ffd24a'; c.fillRect((p.m.position.x - m.p.x) * k - 3, (p.m.position.z - m.p.z) * k - 3, 6, 6); }
    for (const f of g.fighters) { if (f === m || !f.alive) continue; const al = f.team === m.team; if (!al && f.spotted <= 0) continue; let x = (f.p.x - m.p.x) * k, y = (f.p.z - m.p.z) * k; const l = Math.hypot(x, y); if (l > 71) { x *= 71 / l; y *= 71 / l; } c.fillStyle = g.mode.teams ? (f.team ? RED : BLUE) : RED; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, al ? 4.5 : 5.5, 0, 7); c.stroke(); c.fill(); }
    c.restore(); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(80, 71); c.lineTo(87, 88); c.lineTo(80, 84); c.lineTo(73, 88); c.closePath(); c.stroke(); c.fill();
    const q = this.k; q.clearRect(0, 0, 440, 36); q.textAlign = 'center'; q.fillStyle = '#fff'; const head = -m.yaw * 180 / Math.PI;
    for (let d = -180; d < 180; d += 15) { let o = d - head; o = ((o + 540) % 360) - 180; if (Math.abs(o) > 70) continue; const x = 220 + o * 3, n = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', '-180': 'S', '-135': 'SW', '-90': 'W', '-45': 'NW' }[d]; q.globalAlpha = 1 - Math.abs(o) / 78; if (n) { q.font = `${n.length > 1 ? 600 : 800} ${n.length > 1 ? 17 : 22}px Saira,sans-serif`; q.fillText(n, x, 28); } else q.fillRect(x - 1, 16, 2, 9); }
    q.globalAlpha = 1; q.beginPath(); q.moveTo(214, 0); q.lineTo(226, 0); q.lineTo(220, 7); q.fill();
  }
  hit(kill, head) { const h = $('hit'); h.className = ''; void h.offsetWidth; h.className = kill ? 'kill' : head ? 'head' : 'on'; }
  from(p) { if (this.dirs.length > 5) this.dirs.shift().e.remove(); const e = el('i', 'dir'); $('dirs').append(e); this.dirs.push({ p: p.clone(), t: 1.4, e }); }
  // a line somebody nearby calls out
  talk(name, text, mine) { const e = $('talk'); e.replaceChildren(el('b', mine ? 'a' : 'e', name), el('span', '', text)); e.className = ''; void e.offsetWidth; e.className = 'on'; }
  note(t) { const e = $('note'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on'; }
  feed(by, e, weapon, head, teams) {
    const n = f => { const s = el('b', f.me ? 'me' : '', f.name); s.style.color = f.me ? '#fff' : teams && f.team === 0 ? BLUE : RED; return s; };
    const r = el('div', by?.me || e.me ? 'own' : ''); if (by && by !== e) r.append(n(by)); const i = el('span'); i.innerHTML = icon(weapon) + (head ? SKULL : ''); r.append(i, n(e)); const F = $('feed'); F.prepend(r); while (F.children.length > 5) F.lastChild.remove(); setTimeout(() => r.classList.add('out'), 5200); setTimeout(() => r.remove(), 5700);
  }
  died(by, weapon, head) {
    this.cls('hud', 'dead', true); this.app(true); $('death').className = 'on'; const self = !by || by.me; $('killerN').textContent = self ? 'Yourself' : by.name; $('killerW').innerHTML = icon(WEAPONS[weapon] || weapon === 'lucht' ? weapon : 'granaat'); $('killerT').textContent = (WEAPONS[weapon]?.name || (weapon === 'lucht' ? 'Airstrike' : 'Frag grenade')) + (head ? ', headshot' : '') + (self ? '' : `, ${Math.max(1, Math.ceil(by.hp))} health left`);
  }
  // true = killcam loopt, false = alleen de respawnknop, null = weg
  killcam(v) { document.querySelector('#cam .kc').textContent = 'Killcam'; $('spawn').hidden = false; $('spawn').firstChild.textContent = this.rounds ? 'Watch team ' : 'Respawn '; $('cam').className = v === null ? '' : v ? 'on full' : 'on'; if (v) { this.app(false); this.sty('blood', 'opacity', '0'); } $('spawnKey').textContent = input.touch ? 'Tap' : 'Space'; }
  banner(t) { $('banner').textContent = t; $('banner').className = 'on'; }
  ended() { this.cls('hud', 'dead', true); }
  board(g, on) { this.sbOpen = on; $('board').hidden = !on; if (on) { this.st = .4; this.fill(g, $('boardT')); } }
  fill(g, box) { for (const f of g.fighters) f.out = g.mode.rounds && !f.alive; table(box, g.rank(), g.mode.teams, g.teamScore); }
  hide() { $('hud').hidden = true; this.app(false); this.sbOpen = false; }
}

export function table(box, rank, teams, score) {
  const col = (list, title, cls) => { const d = el('div', 'tb ' + cls); if (title) { const h = el('h3', '', title[0]); h.append(el('span', '', title[1])); d.append(h); } const t = el('table'), hd = el('tr'); for (const x of ['Player', 'Kills', 'Deaths', 'Score']) hd.append(el('th', '', x)); t.append(hd); for (const f of list) { const r = el('tr', f.me ? 'me' : f.out ? 'out' : ''); for (const x of [f.name, f.kills, f.deaths, f.score]) r.append(el('td', '', x)); t.append(r); } d.append(t); return d; };
  box.replaceChildren(...(teams ? [col(rank.filter(f => f.team === 0), ['Blue team', score[0]], 'blue'), col(rank.filter(f => f.team === 1), ['Red team', score[1]], 'red')] : [col(rank, null, '')]));
}

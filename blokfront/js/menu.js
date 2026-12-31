// Hoofdmenu, winkel, instellingen, pauze en uitslag.
import { SLOTS, choices, pickOf, ownOf, clean, tune } from './parts.js';
import { WEAPONS, PRIMARIES, MODES, LEVELS, OUTFITS, GUNSKINS, GEAR, need } from './config.js';
import { MAP_IDS, getMap } from './maps.js';
import { MISSIONS, isRaid, cfgOf } from './raid.js';
import { edit, apply } from './layout.js';
import { save, store, buy, reset } from './save.js';
import { el, table, icon } from './hud.js';
import { codeOf, PUBLIC, SERVER } from './net.js';
import { Account } from './account.js';
import * as snd from './audio.js';
import { SIGHTS_FOR, sightOf, SHAPES, drawReticle } from './guns.js';
const $ = id => document.getElementById(id), nl = n => n.toLocaleString('en-US');
const btn = (cls, on, fn, ...kids) => { const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-pressed', on); b.append(...kids); b.onclick = fn; return b; };

export class Menu {
  constructor(app) {
    this.app = app; this.tab = 'play';
    for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { snd.play('ui'); this.open(b.dataset.tab); };
    $('play').onclick = () => app.play(); $('resume').onclick = () => app.resume(); $('restart').onclick = () => app.play(); $('quit').onclick = () => app.quit();
    $('pauseSet').onclick = () => { snd.play('ui'); const o = $('pauseBox'); o.classList.toggle('set'); if (o.classList.contains('set')) this.settings($('pauseSettings')); $('pauseSet').textContent = o.classList.contains('set') ? 'Back' : 'Settings'; };
    $('pauseLay').onclick = () => { snd.play('ui'); $('tGearI').innerHTML = icon(save.gear); edit(); };
    $('again').onclick = () => { if (app.net.on && !app.net.isHost) { app.toMenu(); this.open('team'); } else app.play(); }; $('toMenu').onclick = () => app.toMenu(); $('spawn').onclick = () => { app.game.skip = true; }; $('lobby').onclick = () => app.quit();
    $('scoreBox').onclick = () => { const g = app.game; if (g.me) app.hud.board(g, !app.hud.sbOpen); }; $('board').onclick = () => app.hud.board(app.game, false);
    const n = $('name'); n.value = save.name; n.oninput = () => { save.name = n.value.trim().slice(0, 14) || 'Player'; store(); app.net.hello(); };
    const f = $('full'); f.hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled); f.onclick = () => app.fullscreen(!(document.fullscreenElement || document.webkitFullscreenElement));
    this.team(); this.account = new Account(app); this.open('play'); this.top();
  }
  /* ---- samen spelen ---- */
  team() {
    const net = this.app.net, go = async (fn, b) => { snd.play('ui'); const t = b.textContent; b.disabled = true; b.textContent = 'Connecting'; this.say(''); try { await fn(); snd.play('buy'); this.room(); this.account?.poll(true); } catch (e) { snd.play('no'); this.room(); this.say(e.message === 'vol' ? 'That room is full. Ten players fit in.' : e.message === 'geen kamer' ? 'No open room with that code. Check the code and make sure your friend has the game open.' : e.message === 'geen toegang' ? 'Playing together works in the Claude version, when you are signed in and invited to this game.' : 'Could not connect. Please try again.'); } b.disabled = false; b.textContent = t; };
    this.join = c => { this.open('team'); $('joinC').value = c; $('joinB').click(); }; $('mk').onclick = () => go(() => net.create(), $('mk')); $('joinB').onclick = () => { const c = codeOf($('joinC').value); if (c.length < 5) { snd.play('no'); this.say('A code has five characters.'); return; } go(() => net.enter(c, false), $('joinB')); };
    $('joinC').oninput = () => { $('joinC').value = codeOf($('joinC').value); }; $('joinC').onkeydown = e => { if (e.key === 'Enter') $('joinB').click(); };
    $('copy').onclick = () => { const b = $('copy'), ok = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = SERVER ? 'Share link' : 'Copy code'; }, 1600); }; snd.play('ui'); const url = `${location.origin}${location.pathname}#k-${net.code}`; if (SERVER && navigator.share && this.app.touch()) { navigator.share({ text: `Play Breachyard with me. Code: ${net.code}`, url }).catch(() => {}); return; } try { navigator.clipboard.writeText(SERVER ? url : net.code).then(ok, () => this.say('Copying is blocked here. Type the code instead.')); } catch { this.say('Copying is blocked here. Type the code instead.'); } };
    $('leave').onclick = () => { snd.play('ui'); net.leave(); this.room(); this.account?.poll(true); }; $('fill').onchange = () => { net.fill = $('fill').checked; };
    // a link that puts back missions that were lost: #mission-7
    const back = /^#mission-(\d{1,2})$/.exec(location.hash); if (back) { const n = Math.max(1, Math.min(10, +back[1])); save.raid = Math.max(save.raid, n); save.last.mode = 'raid'; save.last.mission = n; store(); history.replaceState(null, '', location.pathname + location.search); }
    const h = /^#k-([a-z0-9]{5})$/i.exec(location.hash); if (SERVER) $('copy').textContent = 'Share link'; if (h) { $('joinC').value = h[1].toUpperCase(); setTimeout(() => { if (!SERVER) { this.open('team'); return; } history.replaceState(null, '', location.pathname + location.search); this.join(h[1].toUpperCase()); }, 0); } this.room();
  }
  say(t) { $('teamMsg').textContent = t; }
  room(msg) {
    const net = this.app.net, on = net.on && (net.isHost || !!net.host); $('noRoom').hidden = on; $('inRoom').hidden = !on; if (msg !== undefined) this.say(msg); else if (on) this.say(''); const P = $('play'), guest = on && !net.isHost; P.disabled = guest; $('restart').hidden = guest;
    P.firstElementChild.textContent = !on ? 'Play' : guest ? 'Waiting' : 'Start'; const S = on ? net.settings() : null, L = S || [cfgOf(save.last).map, save.last.mode]; $('playD').textContent = guest ? 'The host starts the match' : L[1] === 'raid' ? `Mission ${save.last.mission}, ${MISSIONS[save.last.mission - 1][0]}` : `${getMap(L[0]).name}, ${MODES[L[1]].name}`; if (!on) return;
    $('codeB').textContent = net.code; $('fillR').hidden = guest; $('roomS').textContent = S ? `${getMap(S[0]).name}, ${MODES[S[1]].name}${guest ? '' : '. Change it under Play.'}` : '';
    $('people').replaceChildren(...net.peers.map(p => { const d = p.presence || {}, r = el('div'), n = String(d.n || 'Player').slice(0, 14); r.append(el('b', '', n), el('small', '', [p.sameTab ? 'you' : '', d.h === 1 ? 'host' : '', S && MODES[S[1]].teams && (d.t === 0 || d.t === 1) ? (d.t ? 'red team' : 'blue team') : ''].filter(Boolean).join(', '))); return r; }));
    const tm = S && MODES[S[1]].teams; $('teamPick').hidden = !tm; if (tm) $('teamSeg').replaceChildren(...[[null, 'Auto'], [0, 'Blue'], [1, 'Red']].map(([v, t]) => btn('seg', (net.team ?? null) === v, () => { snd.play('ui'); net.setTeam(v); }, t)));
  }
  show(id) { for (const s of ['menu', 'pause', 'result']) $(s).hidden = s !== id; document.body.dataset.screen = id || 'game'; }
  top() { $('lvl').textContent = save.level; $('xpB').style.transform = `scaleX(${save.xp / need(save.level)})`; $('xpT').textContent = `${nl(save.xp)} / ${nl(need(save.level))} XP`; $('coins').textContent = nl(save.coins); }
  open(t) { this.tab = t; $('menu').dataset.view = t; for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === t); for (const p of document.querySelectorAll('[data-panel]')) p.hidden = p.dataset.panel !== t; $('body').scrollTop = 0; this['r_' + t]?.(); }

  seg(box, items, cur, set) { box.replaceChildren(...items.map(([v, label]) => btn('seg', v === cur, () => { snd.play('ui'); set(v); store(); this.r_play(); }, label))); }
  r_play() {
    const L = save.last;
    const pic = (box, sel, make) => { if (box.children.length !== make.length) box.replaceChildren(...make.map(f => f())); [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', i === sel)); };
    pic($('maps'), MAP_IDS.indexOf(L.map), MAP_IDS.map(id => () => { const m = getMap(id), c = el('img'); c.src = `img/${id}.webp`; c.alt = ''; c.decoding = 'async'; const t = el('span'); t.append(el('b', '', m.name), el('small', '', m.desc)); return btn('map', false, () => { snd.play('ui'); if (L.map === id) return; L.map = id; store(); this.r_play(); this.app.pickMap(); }, c, t); }));
    const K = Object.keys(MODES); pic($('modes'), K.indexOf(L.mode), K.map(k => () => btn('mode', false, () => { const was = cfgOf(L).map; snd.play('ui'); L.mode = k; store(); this.r_play(); if (cfgOf(L).map !== was) this.app.pickMap(); }, MODES[k].name))); $('modeD').textContent = MODES[L.mode].desc; $('lenBox').hidden = !!MODES[L.mode].rounds;
    this.seg($('bots'), Object.entries(LEVELS).map(([k, m]) => [k, m.name]), L.bots, v => { L.bots = v; }); this.seg($('time'), [[3, '3 min'], [5, '5 min'], [10, '10 min']], L.time, v => { L.time = v; });
    const raid = isRaid(L); $('maps').hidden = raid; $('raids').hidden = !raid; if (raid) { $('modeD').textContent = MISSIONS[L.mission - 1][1]; $('raids').replaceChildren(...MISSIONS.map(([n], i) => { const lock = i + 1 > save.raid, b = btn('raid' + (lock ? ' lock' : i + 1 < save.raid ? ' done' : ''), i + 1 === L.mission, () => { if (lock) { snd.play('no'); return; } snd.play('ui'); L.mission = i + 1; store(); this.r_play(); }, el('b', '', String(i + 1)), el('span', '', n), el('small', '', lock ? 'Locked' : i + 1 < save.raid ? 'Cleared' : 'Open')); if (lock) b.setAttribute('aria-disabled', 'true'); return b; })); }
    $('extra').hidden = !!MODES[L.mode].practice || raid; this.app.net.hello(); this.room();
  }
  r_guns() {
    const max = { d: 100, r: 800, m: 100 };
    $('guns').replaceChildren(...PRIMARIES.map(id => {
      const w = WEAPONS[id], lock = w.level > save.level, i = el('img', 'gi'); i.src = this.app.show.pics[id]; i.alt = ''; const s = el('span', 'stats');
      for (const [n, v] of [['Damage', Math.min(1, w.dmg * (w.pellets ? w.pellets * .7 : 1) / max.d)], ['Fire rate', w.rpm / max.r], ['Magazine', w.mag / max.m], ['Range', Math.min(1, w.range[1] / 70)]]) { const r = el('span'), b = el('em'); b.style.setProperty('--v', v); r.append(n, b); s.append(r); }
      const h = el('span', 'hd'); h.append(el('b', '', w.name), el('small', '', lock ? `Unlocks at level ${w.level}` : w.kind));
      const b = btn('gun' + (lock ? ' lock' : ''), save.weapon === id, () => { if (lock) { snd.play('no'); return; } snd.play('swap'); save.weapon = id; store(); this.r_guns(); this.app.avatar(); }, i, h, s); if (lock) b.setAttribute('aria-disabled', 'true'); return b;
    }));
    this.r_fit();
    $('gear').replaceChildren(...Object.entries(GEAR).map(([k, q]) => { const i = el('span'); i.innerHTML = icon(k); const t = el('span'); t.append(el('b', '', q.name), el('small', '', `${q.desc}. ${q.n} per life.`)); return btn('gun', save.gear === k, () => { snd.play('ui'); save.gear = k; store(); this.r_guns(); }, i, t); }));
    this.shop($('gunskins'), GUNSKINS, 'gunskin');
  }
  // the workbench: every part of the main weapon and the pistol, in five groups, with what it does to the weapon
  r_fit() {
    if (this.edit !== 'klik') this.edit = save.weapon; const id = this.edit, A = save.att[id] ||= {}, look = () => { const i = [...document.querySelectorAll('#guns .gun[aria-pressed=true] .gi')][0], p = this.app.show.redo(id, save.gunskin, A); if (i && id === save.weapon) i.src = p; };
    const set = f => () => { snd.play('ui'); f(); store(); this.r_fit(); }, change = f => () => { snd.play('magin', .5); f(); store(); look(); this.app.armK = null; this.r_fit(); }, seg = (t, items, cur, f, plain) => { const d = el('div', 'fr'), s = el('div', 'segs'); s.append(...items.map(([v, n, c]) => { const b = btn('seg', v === cur, (plain ? set : change)(() => f(v)), n); if (c) { const i = el('i', 'col'); i.style.background = c; b.prepend(i); } return b; })); d.append(el('small', '', t), s); return d; };
    $('fitW').replaceChildren(...[save.weapon, 'klik'].map(w => btn('seg', w === id, set(() => { this.edit = w; }), WEAPONS[w].name)));
    const N = { iron: 'Iron sights', dot: 'Red dot', holo: 'Holographic', mini: 'Mini reflex', x3: '3x prism', x6: '6x scope' }, now = sightOf(id, A.sight), GROUPS = { sight: 'Sights', front: 'Barrel', hold: 'Handling', load: 'Ammo', look: 'Looks' }, G = this.bench ||= 'sight', box = $('fit'), slot = k => { const o = choices(id, k); if (o.length < 2) return []; const cur = pickOf(id, k, A), [title, all] = SLOTS[k], own = ownOf(id, k), d = seg(own !== 'none' ? `${title}, comes with: ${all[own][0].toLowerCase()}` : title, o.map(v => [v, all[v][0], all[v][2]]), cur, v => { if (v === own) delete A[k]; else A[k] = v; }); if (all[cur][1]) d.append(el('p', 'does', all[cur][1])); return [d]; };
    // how the weapon is now, against how it came out of the box
    const w = tune(id, A), b = tune(id, {}), bars = el('div', 'bench'); for (const [n, v, o] of [['Damage', w.dmg / b.dmg, .5], ['Fire rate', w.rpm / b.rpm, .5], ['Range', w.range[1] / b.range[1], .5], ['Control', b.recoil[0] * .7 / w.recoil[0] + b.recoil[1] * .3 / w.recoil[1], .5], ['Aim speed', b.adsT / w.adsT, .5], ['Reload', b.reload / w.reload, .5], ['Movement', w.move / b.move, .5], ['Magazine', w.mag / b.mag, .5]]) { const r = el('span', v > 1.005 ? 'up' : v < .995 ? 'down' : ''), m = el('em'), p = Math.round((v - 1) * 100); m.style.setProperty('--v', Math.max(.06, Math.min(1, o + (v - 1) * .9))); r.append(el('small', '', n), m, el('b', '', n === 'Magazine' ? String(w.mag) : p ? (p > 0 ? '+' : '') + p + '%' : 'standard')); bars.append(r); } if (w.quiet) { const r = el('p', 'does', 'Silenced: enemies notice your shots only from close by.'); bars.append(r); }
    const tabs = el('div', 'segs tabs'); tabs.append(...Object.entries(GROUPS).map(([k, n]) => btn('seg', k === G, set(() => { this.bench = k; }), n))); box.replaceChildren(bars, tabs);
    if (G === 'sight') {
      box.append(seg('Sight', SIGHTS_FOR[id].map(k => [k, N[k]]), now, v => { A.sight = v; }));
      if (now !== 'iron') {
        const r = el('div', 'fr'), s = el('div', 'rets'); s.append(...Object.entries(SHAPES).map(([k, n]) => { const c = el('canvas'); c.width = c.height = 96; drawReticle(c.getContext('2d'), 96, k, save.ret.c, 1.5); const b = btn('ret', save.ret.s === k, set(() => { save.ret.s = k; }), c); b.setAttribute('aria-label', n); b.title = n; return b; })); r.append(el('small', '', 'Reticle'), s); box.append(r);
        box.append(seg('Reticle colour', [['#ff1f1f', 'Red', '#ff1f1f'], ['#3dff5a', 'Green', '#3dff5a'], ['#35e0ff', 'Cyan', '#35e0ff'], ['#ffb21a', 'Amber', '#ffb21a'], ['#ff4fd0', 'Pink', '#ff4fd0']], save.ret.c, v => { save.ret.c = v; }, true));
      } box.append(el('p', 'hint', 'The 3x and 6x sights zoom in.'));
    }
    if (G === 'front') box.append(...slot('muzzle'), ...slot('light'), seg('Laser', [['none', 'None'], ['red', 'Red', '#ff2a1c'], ['green', 'Green', '#38ff4a'], ['blue', 'Blue', '#4a7dff']], A.laser || 'none', v => { if (v === 'none') delete A.laser; else A.laser = v; }), el('p', 'hint', 'A laser tightens your shots from the hip.'));
    if (G === 'hold') { const L = [...slot('grip'), ...slot('stock'), ...slot('trigger')]; box.append(...L); }
    if (G === 'load') box.append(...slot('mag'), ...slot('ammo'), ...slot('tracer'));
    if (G === 'look') box.append(...slot('camo'), ...slot('charm'), el('p', 'hint', 'The colours of the weapon itself are further down, under Finish.'));
    const bare = el('button', 'plain', 'Back to how it came'); bare.type = 'button'; bare.disabled = !Object.keys(clean(id, A)).length && now === SIGHTS_FOR[id][0]; bare.onclick = change(() => { for (const k in A) delete A[k]; }); box.append(bare);
  }
  r_skins() { this.shop($('outfits'), OUTFITS, 'outfit'); }
  shop(box, all, kind) {
    box.replaceChildren(...Object.entries(all).map(([id, o]) => {
      const own = save[kind + 's'].includes(id), on = save[kind] === id, sw = el('i', 'sw'); if (kind === 'outfit') { const m = el('img'); m.src = this.app.show.portrait(id); m.alt = ''; sw.append(m); } else for (const c of [o.a, o.b]) { const q = el('u'); q.style.background = c; sw.append(q); }
      const st = el('small', !own && save.coins < o.price ? 'poor' : '', on ? 'Equipped' : own ? 'Equip' : nl(o.price) + ' coins');
      return btn('item', on, () => { const r = buy(kind, id); if (kind === 'gunskin' && r !== 'poor') { this.app.show.icons(save.gunskin, save.att); this.r_guns(); } snd.play(r === 'poor' ? 'no' : r === 'bought' ? 'buy' : 'ui'); if (r === 'poor') { st.textContent = `${nl(o.price - save.coins)} coins short`; return; } this.top(); if (kind !== 'gunskin') this.shop(box, all, kind); this.app.avatar(); }, sw, el('b', '', o.name), st);
    }));
  }
  r_set() { this.settings($('settings')); const s = save.stats; $('statsBox').replaceChildren(...[['Matches', s.matches], ['Wins', s.wins], ['Kills', s.kills], ['Kills per death', (s.kills / Math.max(1, s.deaths)).toFixed(1)], ['Headshots', s.heads]].map(([a, b]) => { const d = el('div'); d.append(el('b', '', typeof b === 'number' ? nl(b) : b), el('small', '', a)); return d; })); }
  // the level was changed: show what the separate settings are now
  fresh() { for (const id of ['settings', 'pauseSettings']) { const b = document.getElementById(id); if (b && b.childElementCount) { const y = b.scrollTop; this.settings(b); b.scrollTop = y; } } }
  settings(box) {
    const S = save.set, pre = box.id, rows = [
      ['h', 'Controls'], ['r', 'sens', 'Mouse sensitivity', .2, 3, .05], ['r', 'touch', 'Touch sensitivity', .3, 3, .05], ['r', 'adsSens', 'Aiming sensitivity', .2, 1.5, .05], ['c', 'invert', 'Invert vertical look'], ['c', 'adsToggle', 'Click to aim (instead of hold)'], ['c', 'assist', 'Aim assist on touch'], ['c', 'autofire', 'Auto fire on touch'],
      ['h', 'Touch buttons'], ['b', 'Button layout', 'Edit', () => { snd.play('ui'); $('tGearI').innerHTML = icon(save.gear); edit(); }], ['r', 'size', 'Button size', .7, 1.4, .05], ['r', 'alpha', 'Button visibility', .25, 1, .05],
      ['h', 'Graphics'], ['s', 'quality', 'Quality', [['auto', 'Automatic'], ['low', 'Low'], ['mid', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']]], ['r', 'res', 'Render resolution', .5, 1, .05], ['s', 'cap', 'Frame limit', [['0', 'Off'], ['30', '30 FPS, saves battery'], ['60', '60 FPS'], ['90', '90 FPS'], ['120', '120 FPS']]], ['c', 'full', 'Full screen when a match starts'], ['c', 'weather', 'Rain, snow and dust'], ['c', 'cam', 'Bodycam view'], ['c', 'depth', 'Sun shafts and depth of field'], ['r', 'fov', 'Field of view', 55, 90, 1], ['s', 'cross', 'Crosshair colour', [['#ffffff', 'White'], ['#58ff7a', 'Green'], ['#ffe14a', 'Yellow'], ['#4ae6ff', 'Cyan'], ['#ff5ad1', 'Pink']]], ['c', 'fps', 'Show FPS'], ['c', 'talk', 'Show what soldiers shout'],
      ['h', 'Advanced graphics'], ['s', 'gShadow', 'Shadows', [['auto', 'By quality'], ['0', 'Low'], ['1', 'Medium'], ['2', 'High, people cast shadows'], ['3', 'Ultra']]], ['s', 'gAA', 'Smooth edges', [['auto', 'By quality'], ['off', 'Off'], ['fast', 'Fast'], ['x2', '2x MSAA'], ['x4', '4x MSAA']]], ['s', 'gPost', 'Post-processing', [['auto', 'By quality'], ['0', 'Off'], ['1', 'Basic'], ['2', 'Glow, shafts and depth'], ['3', 'Full, with ambient occlusion']]], ['s', 'gFx', 'Smoke, sparks and debris', [['auto', 'By quality'], ['low', 'Less'], ['high', 'Full']]], ['s', 'gView', 'Detail in the distance', [['auto', 'By quality'], ['near', 'Near'], ['normal', 'Normal'], ['far', 'Far']]], ['s', 'gTex', 'Texture quality', [['auto', 'Automatic'], ['low', 'Low'], ['high', 'High']]],
      ['h', 'Sound'], ['r', 'volume', 'Volume', 0, 1, .05], ['r', 'ambient', 'Rain, wind and surroundings', 0, 1, .05]];
    const ch = k => { store(); if (k === 'size' || k === 'alpha') apply(); this.app.applySettings(k); };
    box.replaceChildren(...rows.map(([t, k, label, a, b, st]) => {
      if (t === 'h') return el('h3', '', k); if (t === 'b') { const r = el('div', 'row'), q = el('button', 'plain', label); q.type = 'button'; q.onclick = a; r.append(el('span', '', k), q); return r; } const r = el('label', 'row ' + t); r.append(el('span', '', label)); let i;
      if (t === 'r') { i = el('input'); i.type = 'range'; Object.assign(i, { min: a, max: b, step: st }); i.value = S[k]; const f = v => k === 'fov' ? v + '°' : b === 1 || k === 'size' || k === 'res' ? Math.round(v * 100) + '%' : (+v).toFixed(2), o = el('output', '', f(S[k])); i.oninput = () => { S[k] = +i.value; o.textContent = f(i.value); ch(k); }; r.append(i, o); }
      if (t === 'c') { i = el('input'); i.type = 'checkbox'; i.checked = S[k]; i.onchange = () => { S[k] = i.checked; snd.play('ui'); ch(k); }; r.append(i); }
      if (t === 's') { i = el('select'); for (const [v, n] of a) { const o = el('option', '', n); o.value = v; i.append(o); } i.value = S[k]; i.onchange = () => { S[k] = i.value; snd.play('ui'); ch(k); }; r.append(i); }
      i.id = pre + '-' + k; return r;
    }));
    if (pre === 'settings') { let sure = 0; const b = el('button', 'plain', 'Reset progress'); b.type = 'button'; b.onclick = () => { if (!sure) { sure = 1; b.textContent = 'Are you sure? Tap again'; setTimeout(() => { sure = 0; b.textContent = 'Reset progress'; }, 3500); return; } reset(); $('name').value = save.name; this.top(); this.r_set(); this.app.avatar(); }; box.append(b); }
  }
  result(r) {
    this.show('result'); $('again').textContent = this.app.net.on && !this.app.net.isHost ? 'Back to the room' : r.raid ? r.win && r.raid.n < 10 ? 'Next mission' : r.win ? 'Play again' : 'Try again' : 'Play again'; if (r.raid && r.win && r.raid.n < 10 && (!this.app.net.on || this.app.net.isHost)) { save.last.mission = r.raid.n + 1; store(); } $('resT').textContent = r.title; $('result').dataset.win = r.win === null ? 'none' : r.draw ? 'none' : r.win ? 'yes' : 'no'; const me = r.rank.find(f => f.me);
    $('resS').textContent = r.raid ? `Mission ${r.raid.n}${r.raid.of ? `, ${r.raid.civ} of ${r.raid.of} hostages secured` : ''}, ${Math.floor(r.raid.t / 60)}:${String(Math.floor(r.raid.t % 60)).padStart(2, '0')}` : r.teams ? `${r.score[0]} to ${r.score[1]}` : `Place ${r.rank.indexOf(me) + 1} of ${r.rank.length}`;
    $('resK').replaceChildren(...[['Kills', me.kills], ['Deaths', me.deaths], ['Headshots', r.heads], ['Best streak', r.best]].map(([a, b]) => { const d = el('div'); d.append(el('b', '', b), el('small', '', a)); return d; }));
    $('resXP').textContent = `+${nl(r.xp)} XP`; $('resC').textContent = `+${nl(r.coins + r.up * 50)} coins`; $('resL').textContent = r.up ? `Level ${save.level} reached` : `Level ${save.level}`; const b = $('resB'); b.style.transition = 'none'; b.style.transform = `scaleX(${r.up ? 0 : r.from.xp / need(r.from.level)})`; void b.offsetWidth; b.style.transition = ''; b.style.transform = `scaleX(${save.xp / need(save.level)})`;
    table($('resB2'), r.rank, r.teams, r.score); this.top();
  }
}

// Account and friends on the website: progress travels with you, friends see you online and can invite you to a room.
// The password never leaves this device; only a key worked out from it is sent.
import { pack, unpack } from './parts.js';
import { save, store, reset } from './save.js';
import { need, OUTFITS, GUNSKINS, WEAPONS, GEAR } from './config.js';
import { SERVER } from './net.js';
import { el } from './hud.js';
import * as snd from './audio.js';
const $ = id => document.getElementById(id), KEY = 'breachyard.account', enc = new TextEncoder();
const SAY = { name: 'Choose a name of 2 to 14 letters or numbers. Some words are not allowed.', taken: 'That name is taken. Choose another one, or sign in if it is yours.', login: 'That name and password do not belong together.', locked: 'Too many tries. Wait ten minutes and try again.', busy: 'A little too fast. Try again in a minute.', unknown: 'There is no player with that name.', self: 'That is your own name.', many: 'That list is full.', session: 'Please sign in again.' };
const total = d => { let t = d.xp; for (let l = 1; l < d.level; l++) t += need(l); return t; };

export class Account {
  constructor(app) {
    this.app = app; this.ac = null; this.friends = []; this.mode = 'new'; this.seen = new Set(); if (!SERVER) return; try { this.ac = JSON.parse(localStorage.getItem(KEY)); } catch { /* no storage */ } if (!this.ac?.token) this.ac = this.ac?.name ? { name: this.ac.name } : null;
    $('account').hidden = false; $('acF').onsubmit = e => { e.preventDefault(); this.submit(); }; for (const b of $('acM').children) b.onclick = () => { snd.play('ui'); this.mode = b.dataset.v; this.say(''); this.draw(); };
    $('acShow').onclick = () => { const i = $('acW'), t = i.type === 'password'; i.type = t ? 'text' : 'password'; $('acShow').textContent = t ? 'Hide' : 'Show'; };
    $('frF').onsubmit = e => { e.preventDefault(); this.add(); }; $('acO').onclick = () => { snd.play('ui'); this.tools = !this.tools; this.sure = 0; this.say(''); this.draw(); }; $('acOut').onclick = () => this.out(); $('acDel').onclick = () => this.del(); $('pwF').onsubmit = e => { e.preventDefault(); this.password(); };
    $('invY').onclick = () => { const i = this.inv; this.closeInv(); if (i) app.menu.join(i.room); }; $('invN').onclick = () => { snd.play('ui'); this.closeInv(); };
    this.draw(); if (this.on) { this.load(); this.poll(); } setInterval(() => this.poll(), 20e3); document.addEventListener('visibilitychange', () => { if (document.hidden) this.push(); else { this.poll(true); if (this.idle()) this.load(); } }); if (this.ac?.name && !this.on) { this.mode = 'in'; $('acN').value = this.ac.name; this.draw(); }
  }
  get on() { return !!this.ac?.token; }
  idle() { return this.app.game.state === 'menu'; }
  say(t, good) { $('acMsg').textContent = t; $('acMsg').classList.toggle('good', !!good); }
  keep() { try { this.ac ? localStorage.setItem(KEY, JSON.stringify(this.ac)) : localStorage.removeItem(KEY); } catch { /* no storage */ } }
  async ask(op, data = {}, ms = 9000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(`${SERVER}/${op}`, { method: 'POST', body: JSON.stringify({ ...(this.on ? { token: this.ac.token } : {}), ...data }), signal: c.signal, cache: 'no-store', keepalive: op === 'save' }), b = await r.json(); if (r.status === 401 && b.error === 'session' && this.on) { this.ac = { name: this.ac.name }; this.keep(); this.mode = 'in'; $('acN').value = this.ac.name; this.friends = []; this.draw(); this.say(SAY.session); } return b; } catch { return { error: 'net' }; } finally { clearTimeout(t); } }
  fail(b) { snd.play('no'); this.say(b.error === 'net' ? 'No connection. Check your internet and try again.' : SAY[b.error] || 'That did not work. Please try again later.'); }
  async key(name, pw) { const k = await crypto.subtle.importKey('raw', enc.encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 300000, salt: enc.encode('breachyard|' + name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()) }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

  /* ---- progress ---- */
  data() { const s = save; return { level: s.level, xp: Math.round(s.xp), coins: s.coins, outfits: s.outfits, gunskins: s.gunskins, stats: s.stats, outfit: s.outfit, gunskin: s.gunskin, weapon: s.weapon, gear: s.gear, att: s.att, ret: s.ret, raid: s.raid }; }
  // what was earned here since the last time is added to what the server has; things you own are never lost
  merge(d, base, taste) {
    const t = Math.max(0, total(d) + total(save) - (base?.total ?? total(save))), own = (a, b, all) => [...new Set([...a, ...b])].filter(k => all[k]); save.coins = Math.max(0, d.coins + save.coins - (base?.coins ?? save.coins)); save.level = 1; save.xp = t; while (save.xp >= need(save.level)) { save.xp -= need(save.level); save.level++; }
    save.outfits = own(d.outfits, save.outfits, OUTFITS); save.gunskins = own(d.gunskins, save.gunskins, GUNSKINS); for (const k in save.stats) save.stats[k] = Math.max(0, d.stats[k] + save.stats[k] - (base?.stats?.[k] ?? save.stats[k]));
    if (d.raid > save.raid) { save.raid = Math.min(11, d.raid); save.last.mission = Math.min(10, save.raid); } // missions you have reached are never lost
    if (taste) { for (const [k, all, has] of [['outfit', OUTFITS, save.outfits], ['gunskin', GUNSKINS, save.gunskins]]) if (all[d[k]] && has.includes(d[k])) save[k] = d[k]; if (WEAPONS[d.weapon] && !WEAPONS[d.weapon].side && WEAPONS[d.weapon].level <= save.level) save.weapon = d.weapon; if (GEAR[d.gear]) save.gear = d.gear; if (Object.keys(d.att).length) save.att = d.att; if (d.ret.s) save.ret = d.ret; }
    store(); const m = this.app.menu; m.top(); if (this.idle()) { m.open(m.tab); if (taste && this.app.doll) this.app.avatar(); }
  }
  base(d) { return { total: total(d), coins: d.coins, stats: { ...d.stats } }; }
  took(b, d) { this.ac.ver = b.ver; this.ac.base = this.base(d); this.ac.last = JSON.stringify(d); this.keep(); }
  async load() { if (!this.on || this.busy || !this.idle()) return; this.busy = true; const b = await this.ask('load'); this.busy = false; if (!b.ok || !this.on) return; if (b.ver !== this.ac.ver) { const mine = JSON.stringify(this.data()) !== this.ac.last; this.merge(b.data, this.ac.base, !mine); this.ac.ver = b.ver; this.ac.base = this.base(b.data); this.ac.last = JSON.stringify(b.data); this.keep(); } this.push(); }
  async push(again) { if (!this.on || this.busy) return false; const d = JSON.parse(JSON.stringify(this.data())), t = JSON.stringify(d); if (t === this.ac.last) return true; this.busy = true; const b = await this.ask('save', { ver: this.ac.ver, data: d }); this.busy = false; if (!this.on) return false; if (b.ok) { this.took(b, d); return true; } if (b.error === 'old' && !again) { this.merge(b.data, this.ac.base, false); this.ac.ver = b.ver; this.ac.base = this.base(b.data); this.ac.last = ''; this.keep(); return this.push(true); } return false; }

  /* ---- signing in ---- */
  async submit() {
    const n = $('acN').value.replace(/\s+/g, ' ').trim(), pw = $('acW').value, b = $('acG'), fresh = this.mode === 'new'; if (n.length < 2) { this.fail({ error: 'name' }); return; } if (pw.length < 6) { snd.play('no'); this.say('Your password needs at least 6 characters.'); return; } snd.play('ui'); b.disabled = true; this.say('One moment', true);
    const k = await this.key(n, pw), mine = this.data(), r = await this.ask(fresh ? 'new' : 'in', { name: n, key: k, ...(fresh ? { data: mine } : {}) }, 12000); b.disabled = false; if (!r.ok) { this.fail(r); return; }
    const guest = { total: 0, coins: 100, stats: { matches: 0, wins: 0, kills: 0, deaths: 0, heads: 0 } }; this.ac = { name: r.name, token: r.token, ver: r.ver, base: this.base(r.data), last: '' }; if (fresh) this.ac.last = JSON.stringify(r.data); else this.merge(r.data, guest, true); this.keep(); save.name = r.name; $('name').value = r.name; store(); this.app.net.hello(); $('acW').value = ''; $('acW').type = 'password'; $('acShow').textContent = 'Show'; snd.play('buy'); this.say(fresh ? 'Your account is ready. Your progress is now kept.' : `Welcome back, ${r.name}.`, true); this.draw(); this.push(); this.poll(true);
  }
  async out() { snd.play('ui'); this.say('Saving', true); if (!await this.push() && !this.sure) { this.sure = 1; this.say('Your latest progress could not be saved. Tap again to sign out anyway.'); return; } await this.ask('out'); const n = this.ac?.name; this.ac = { name: n }; this.keep(); reset(); location.hash = ''; location.reload(); }
  async del() { if (this.sure !== 2) { this.sure = 2; snd.play('no'); this.say('This removes your account and friends for good. Tap again to delete.'); return; } const r = await this.ask('delete'); if (!r.ok) { this.fail(r); return; } this.ac = null; this.keep(); this.friends = []; this.tools = false; this.mode = 'new'; this.sure = 0; this.draw(); this.say('Your account is deleted. Your progress stays on this device.', true); }
  async password() { const pw = $('pwN').value; if (pw.length < 6) { snd.play('no'); this.say('Your password needs at least 6 characters.'); return; } const r = await this.ask('password', { key: await this.key(this.ac.name, pw) }, 12000); if (!r.ok) { this.fail(r); return; } $('pwN').value = ''; snd.play('buy'); this.say('Your new password is saved. Other devices are signed out.', true); }

  /* ---- friends ---- */
  async poll(now) { if (!this.on || document.hidden || this.asking) return; const net = this.app.net, game = !this.idle(); if (game && !now && (this.skip = !this.skip)) return; this.asking = true; const r = await this.ask('friends', { room: net.on && net.code ? net.code : null, busy: game }); this.asking = false; if (r.ok) this.got(r.list); }
  got(L) {
    this.friends = L; this.draw(); $('frDot').hidden = !L.some(f => f.state === 'request' || f.invite); if (!this.idle() || this.app.net.on) return;
    const i = L.find(f => f.invite && !this.seen.has(f.id + f.at)); if (i && this.inv?.at !== i.at) { this.inv = { room: i.invite, id: i.id, at: i.at }; $('invT').textContent = `${i.name} invites you to play`; $('inv').hidden = false; snd.play('buy'); } else if (!i && this.inv) this.closeInv();
  }
  closeInv() { if (this.inv) this.seen.add(this.inv.id + this.inv.at); this.inv = null; $('inv').hidden = true; }
  async add() { const n = $('frN').value.trim(); if (!n) return; snd.play('ui'); const r = await this.ask('add', { name: n }); if (!r.ok) { this.fail(r); return; } $('frN').value = ''; const f = r.list.find(x => x.name === r.name); this.say(f?.state === 'friend' ? `${r.name} is now your friend.` : `Request sent to ${r.name}.`, true); this.got(r.list); }
  async act(op, id, x) { snd.play('ui'); const r = await this.ask(op, { id, ...x }); if (!r.ok) { this.fail(r); return false; } if (r.list) this.got(r.list); return true; }
  async invite(f, b) { const net = this.app.net; b.disabled = true; this.say(''); if (!net.on) { b.textContent = 'Opening'; try { await net.create(); this.app.menu.room(); } catch { b.disabled = false; this.fail({ error: 'net' }); this.draw(); return; } } if (await this.act('invite', f.id, { room: net.code })) this.say(`Invitation sent to ${f.name}.`, true); (this.sent ||= {})[f.id] = Date.now(); this.poll(true); this.draw(); }
  draw() {
    if (!SERVER) return; const on = this.on; $('acIn').hidden = on; $('acOn').hidden = !on; $('acTools').hidden = !on || !this.tools; for (const b of $('acM').children) b.setAttribute('aria-pressed', b.dataset.v === this.mode); const fresh = this.mode === 'new'; $('acG').textContent = fresh ? 'Create account' : 'Sign in'; $('acW').autocomplete = fresh ? 'new-password' : 'current-password'; $('acU').textContent = fresh ? 'At least 6 characters, one you use nowhere else. We ask for no email, so write it down: we cannot recover it.' : 'Your level, coins, skins and friends come to this device.';
    $('acWho').textContent = on ? this.ac.name : ''; $('acHead').textContent = on ? 'Your account' : 'Account'; if (!on) return; const net = this.app.net, me = net.on ? net.code : null;
    const b = (t, fn, cls = '') => { const e = el('button', cls, t); e.type = 'button'; e.onclick = () => fn(e); return e; };
    $('frL').replaceChildren(...(this.friends.length ? this.friends.map(f => { const r = el('div', f.on ? 'on' : ''), w = el('span'), k = el('span', 'k'); w.append(el('b', '', f.name), el('small', '', f.state === 'request' ? 'wants to be friends' : f.state === 'asked' ? 'request sent' : !f.on ? `level ${f.level}, offline` : f.room && f.room === me ? 'in your room' : f.room ? 'in a room' : f.busy ? 'in a match' : `level ${f.level}, online`)); r.append(el('i'), w, k);
      if (f.state === 'request') k.append(b('Accept', () => this.act('accept', f.id), 'go'), b('No', () => this.act('remove', f.id))); else if (f.state === 'asked') k.append(b('Cancel', () => this.act('remove', f.id))); else { if (f.on && f.room && f.room !== me && !net.on) k.append(b('Join', () => this.app.menu.join(f.room), 'go')); else if (f.on && !(me && f.room === me)) { const late = Date.now() - (this.sent?.[f.id] || 0) < 25e3; const q = b(late ? 'Invited' : 'Invite', e => this.invite(f, e), 'go'); q.disabled = late; k.append(q); } if (this.tools) k.append(b('Remove', () => this.act('remove', f.id))); } return r; }) : [el('p', '', 'No friends yet. Add someone by the name of their account.')]));
  }
}

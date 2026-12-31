// Balance, weapons, skins and levels in one place.
export const WEAPONS = {
  wesp: { name: 'Hornet 60', kind: 'Carbine', dmg: 24, rpm: 780, mag: 60, spare: 180, reload: 2.8, auto: true, spread: .034, ads: .006, recoil: [.0075, .0045], range: [14, 34, .6], zoom: 54, adsT: .16, move: 1, level: 1, sound: 'smg', near: 9 },
  kestrel: { name: 'Nightjar SD', kind: 'Assault rifle', dmg: 32, rpm: 610, mag: 30, spare: 150, reload: 2.7, auto: true, spread: .038, ads: .0035, recoil: [.0115, .005], range: [22, 50, .72], zoom: 48, adsT: .2, move: .96, level: 1, sound: 'rifle', near: 14 },
  donder: { name: 'Bulwark 12', kind: 'Shotgun', dmg: 15, pellets: 9, rpm: 88, mag: 8, spare: 40, reload: 3.1, auto: false, spread: .062, ads: .044, recoil: [.05, .012], range: [7, 19, .25], zoom: 58, adsT: .18, move: .97, level: 2, sound: 'shotgun', near: 5 },
  naald: { name: 'Longreach', kind: 'Sniper rifle', dmg: 95, rpm: 48, mag: 5, spare: 30, reload: 3, auto: false, spread: .09, ads: .0003, recoil: [.045, .008], range: [90, 120, 1], zoom: 17, adsT: .28, move: .92, level: 3, sound: 'sniper', scope: true, near: 26 },
  klik: { name: 'Magpie', kind: 'Pistol', dmg: 30, rpm: 380, mag: 12, spare: 60, reload: 2, auto: false, spread: .026, ads: .006, recoil: [.014, .005], range: [12, 30, .55], zoom: 58, adsT: .12, move: 1.05, level: 1, sound: 'pistol', side: true, near: 10 },
  // new weapons go at the end: the order is used when playing together
  anvil: { name: 'Anvil 100', kind: 'Light machine gun', dmg: 30, rpm: 740, mag: 100, spare: 200, reload: 6.8, auto: true, spread: .056, ads: .0065, recoil: [.0092, .0062], range: [26, 60, .72], zoom: 52, adsT: .34, move: .86, level: 1, sound: 'lmg', near: 15, belt: true },
  swallow: { name: 'Swallow 45', kind: 'Submachine gun', dmg: 29, rpm: 600, mag: 25, spare: 150, reload: 2.5, auto: true, spread: .028, ads: .0055, recoil: [.0084, .0036], range: [13, 32, .55], zoom: 56, adsT: .14, move: 1.04, level: 1, sound: 'ump', near: 8 },
  valk: { name: 'Falcon 17', kind: 'Battle rifle', dmg: 41, rpm: 440, mag: 20, spare: 100, reload: 2.95, auto: true, spread: .040, ads: .0032, recoil: [.0160, .0058], range: [30, 65, .78], zoom: 46, adsT: .23, move: .93, level: 1, sound: 'battle', near: 17 },
  condor: { name: 'Condor 50', kind: 'Heavy sniper rifle', dmg: 125, rpm: 58, mag: 10, spare: 30, reload: 3.8, auto: false, spread: .12, ads: .0003, recoil: [.068, .014], range: [120, 150, 1], zoom: 17, adsT: .38, move: .8, level: 1, sound: 'heavy', scope: true, semi: true, near: 30 },
  tokyo: { name: 'Tokyo 9', kind: 'Submachine gun', dmg: 16, rpm: 1400, mag: 50, spare: 300, reload: 2.3, auto: true, spread: .036, ads: .0085, recoil: [.0040, .0030], range: [10, 26, .5], zoom: 57, adsT: .12, move: 1.07, level: 1, sound: 'buzz', near: 6 },
};
export const SIZE = { h: 1.98, low: 1.36, eye: .24, scale: 1.1 }; // standing, crouched, eyes below the top of the head, model scale
export const PRIMARIES = ['wesp', 'kestrel', 'valk', 'swallow', 'tokyo', 'anvil', 'donder', 'naald', 'condor'];
export const ICONS = {
  wesp: 'M2 9h9V6h3v3h15v-2h8v2h11v3H37v3h-4v9h-5v-9h-6l-2 7h-5l2-7H9l-2 3H2z',
  kestrel: 'M1 9h11l2-3h12v3h12V7h2v2h9v3H38v3h-8l-3 9h-5l2-9h-6l-3 6h-4l1-6H8l-3 4H1z',
  donder: 'M1 11l9-3h18v-1h21v3H28v1h15v4H27v-1h-8l-3 4h-4l1-4-8 6H1z',
  naald: 'M1 12l8-3h7V7h-2V3h16v4h-3v2h5v1h18v2H32v3H20l-2 6h-4l1-6-8 2-3 4H1z',
  anvil: 'M0 10h9V5h2v5h8l2-3h13v4h4l1-2h9v11h-6l-4-6h-3l2 9h-5l-2-7h-3v8H16v-8H9v-2H0z',
  tokyo: 'M1 9h9V7h22v2h13V6h3v7h-4v2H32l1 3 3 8h-5l-4-11h-3l-4 9h-5l3-9h-5v-2H3v4H1z',
  swallow: 'M1 11h7V7h26v3h15v8h-3l-10-4h-2l-3 9h-5l3-9h-4l-2 12h-5l1-12H8v-1H1z',
  valk: 'M0 10h9V7h10V4h9v3h3v2h16v8h-9l-5 5h-3l1-5h-7l-1 9h-6l1-9h-3l-4 8h-4l2-8H12l-7 6H1z',
  condor: 'M0 11h9V9h6V7h-2V3h13v4h-2v2h8v2h16v2H33v2h-9l-1 7h-6l1-7h-3l-3 6H9l2-6-6 2-1 2H1z',
  klik: 'M12 7h24v6H25l-1 3h-4l-3 9h-7l3-12h-2z',
  lucht: 'M23 1l3 0 2 8 18 10v3l-18-4-1 5 5 3v2l-8-1-8 1v-2l5-3-1-5-18 4v-3l18-10z',
  granaat: 'M20 5h8v3h5l3 7h-3l-2-4h-2c4 2 5 5 5 8a9 9 0 0 1-18 0c0-4 1-6 4-8z',
  flash: 'M19 2h9v3h5l2 8h-3l-1-4h-2v15a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V7h1zM21 11h5v2h-5zM21 15h5v2h-5zM21 19h5v2h-5z',
  smoke: 'M19 1h8v3h5l2 7h-3l-1-4h-2v17a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V6h2zM18.500 10v3h8v-3z',
  med: 'M21 3h8v6h6v8h-6v6h-8v-6h-6V9h6z',
  plate: 'M16 3h18l3 6-2 14-10 3-10-3-2-14zM19 7l-1.500 3 1.500 9 6 2 6-2 1.500-9L31 7z',
};
// second equipment slot, chosen in the armory; everybody also carries two frag grenades
export const GEAR = {
  flash: { name: 'Flashbang', desc: 'Blinds and deafens everyone looking at it', n: 2 },
  smoke: { name: 'Smoke grenade', desc: 'Thick cloud that blocks all sight', n: 2 },
  med: { name: 'Field injector', desc: 'Restores 75 health', n: 2 },
  plate: { name: 'Armour plate', desc: 'Takes 50 damage for you', n: 2 },
};
export const USE = { frag: [.86, .5], flash: [.86, .5], smoke: [.86, .5], med: [1.9, 1.25], plate: [1.75, 1.15] }; // seconds: whole move, moment it works
export const MODES = {
  raid: { name: 'Missions', short: 'RAID', desc: 'Clear a large estate, building by building, and free the hostages. Ten missions, each one harder.', teams: true, allies: 2, enemies: 3, limit: 0, raid: true },
  tdm: { name: 'Team deathmatch', short: 'TDM', desc: '5 v 5. First team to 60 kills wins.', teams: true, allies: 4, enemies: 5, limit: 60 },
  ffa: { name: 'Free for all', short: 'FFA', desc: 'Everyone for themselves. First to 25 kills wins.', teams: false, allies: 0, enemies: 7, limit: 25 },
  elim: { name: 'Elimination', short: 'ELIM', desc: '5 v 5 in rounds, one life each. First team to win 4 rounds.', teams: true, allies: 4, enemies: 5, limit: 4, rounds: 105 },
  hill: { name: 'Control', short: 'CTRL', desc: '5 v 5. Hold the centre of the map. First team to 100 points wins.', teams: true, allies: 4, enemies: 5, limit: 100, hill: 7.5 },
  practice: { name: 'Practice', short: 'Practice', desc: 'Easy bots, no time limit and unlimited spare ammo.', teams: false, allies: 0, enemies: 5, limit: 0, practice: true },
};
export const LEVELS = {
  easy: { name: 'Rookie', react: .75, err: .075, dmg: .4, turn: 4, burst: [2, 4], pause: [.5, 1] },
  normal: { name: 'Regular', react: .45, err: .045, dmg: .58, turn: 6.5, burst: [3, 7], pause: [.28, .6] },
  hard: { name: 'Veteran', react: .24, err: .024, dmg: .85, turn: 10, burst: [5, 11], pause: [.12, .3] },
};
export const OUTFITS = {
  rekruut: { name: 'Ranger', price: 0, keep: .85, skin: '#c08a68', hair: '#3a2a1e', shirt: '#8f8a68', shirt2: '#8a7a55', pants: '#8b8562', pants2: '#8a7a55', vest: '#7d7a59', pouch: '#99875f', glove: '#4d4a38', boot: '#7d6a4c', sole: '#3a3023', pad: '#7a6a4a', gear: '#8a7a56', accent: '#c9b27a', hat: 'helmet', hatc: '#8b8562', goggles: true, lens: '#3c4644', face: 'mask', camo: true, roll: true, kit: true, nv: true },
  straat: { name: 'Nomad', price: 150, skin: '#8a5d42', hair: '#1d1511', shirt: '#b9a583', shirt2: '#a8926e', pants: '#53575a', pants2: '#484c4f', vest: '#7a6a4e', pouch: '#87765a', accent: '#d8d2c0', hat: 'cap', hatc: '#8a7a5c', goggles: true, lens: '#2c3f4c', beard: true, roll: true },
  bouw: { name: 'Breacher', price: 200, skin: '#d3a37e', hair: '#22252a', shirt: '#3a434e', shirt2: '#323a44', pants: '#3a434e', pants2: '#323a44', vest: '#22262b', pouch: '#2b3036', accent: '#f0b428', hat: 'helmet', hatc: '#2a2e33', gear: '#4a4d42', face: 'mask', goggles: true, lens: '#3f6f86' },
  ninja: { name: 'Phantom', price: 350, skin: '#c59673', hair: '#17191c', shirt: '#24272b', shirt2: '#1c1f22', pants: '#24272b', pants2: '#1c1f22', vest: '#16181a', pouch: '#1e2124', accent: '#7d868f', hat: 'hood', hatc: '#1d2023', face: 'mask', goggles: true, lens: '#1f7a48' },
  robot: { name: 'Snowfall', price: 500, skin: '#e0b494', hair: '#e8ebee', shirt: '#dfe4e8', shirt2: '#b9c3cb', pants: '#dfe4e8', pants2: '#b9c3cb', vest: '#8d98a1', pouch: '#a4aeb6', glove: '#5a636b', boot: '#4a5157', accent: '#3f9ad0', hat: 'helmet', hatc: '#e6eaed', hatc2: '#bcc6cd', face: 'mask', goggles: true, lens: '#a04c20' },
  koning: { name: 'Sovereign', price: 900, skin: '#a06f4e', hair: '#1a1310', shirt: '#40363f', shirt2: '#352c35', pants: '#2b292c', pants2: '#232124', vest: '#6b5a3a', pouch: '#5c4d33', glove: '#1b1a1d', accent: '#b89a58', hat: 'helmet', hatc: '#66573c', hatc2: '#51452f', goggles: true, lens: '#6a3a3e' },
};
// people in the house who carry no weapon; not for sale
Object.defineProperty(OUTFITS, 'civ', { value: { name: 'Hostage', plain: true, skin: '#c9977a', hair: '#3a281c', shirt: '#d8d2c4', shirt2: '#cfc8b8', pants: '#4a5870', pants2: '#46536a', vest: '#4a5870', accent: '#d8d2c4', glove: '#c9977a', boot: '#3b3029', hat: 'none', hatc: '#3a281c' } });
export const GUNSKINS = {
  staal: { name: 'Graphite', price: 0, a: '#242527', b: '#6a5a4c' },
  zand: { name: 'Dune', price: 100, a: '#b8925c', b: '#4a4438' },
  lava: { name: 'Ember', price: 200, a: '#d63a22', b: '#26201f' },
  oceaan: { name: 'Tidal', price: 200, a: '#1f7fd0', b: '#e9eef2' },
  snoep: { name: 'Bubblegum', price: 350, a: '#ff7fb6', b: '#7fe0d4' },
  goud: { name: 'Bullion', price: 1000, a: '#f2b61d', b: '#fff1b8' },
};
export const need = l => 500 + (l - 1) * 300; // XP to the next level
export const PTS = { kill: 100, head: 25, assist: 50 };
export const BOT_NAMES = ['Maverick', 'Ghostwire', 'Juno', 'Brick', 'Saffron', 'Halcyon', 'Tango Joe', 'Rook', 'Marlow', 'Vesper', 'Dingo', 'Kodiak', 'Sable', 'Wren', 'Copperhead', 'Lucky'];

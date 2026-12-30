// The weather of a match: drawn by lot at the start, the same for everybody in it. Each kind sets sky, light, haze, wet ground, wind and sound.
const T = (top, low, glow, clouds, over = 0) => ({ top, low, glow, clouds, over }), L = (sky, ground, hemi, sun, power) => ({ sky, ground, hemi, sun, power }), K = (gain, sat, con, ex, l = .006) => ({ gain, lift: [l, l, l], sat, con, ex });
export const WX = {
  clear: { name: 'Clear sky', sky: T('#4a7ab4', '#cfdde6', '#fff0cc', .5), fog: ['#c2d0d8', 55, 260], light: L('#bcd2ee', '#7c6b52', 2.2, '#fff0d2', 4.7), look: K([1, .99, .965], .98, 1.03, .98), weather: null, wet: .3, wind: .25, ambient: 'wind' },
  golden: { name: 'Low sun', sky: T('#5f7fa8', '#f2cfa0', '#ffc27a', .62), fog: ['#e2c6a0', 40, 230], light: L('#c4d2e6', '#8a6a48', 2.3, '#ffc98a', 4.6), look: K([1.02, .985, .93], .95, 1.02, .98), weather: null, wet: .6, wind: .3, ambient: 'wind' },
  grey: { name: 'Overcast', sky: T('#747d86', '#c8cac8', '#f2e6d0', .75, 1), fog: ['#b6b8b6', 28, 180], light: L('#d2d8de', '#6e5e4a', 2.6, '#ffeedd', 2.5), look: K([.985, .975, .95], .86, 1.03, 1), weather: null, wet: .7, wind: .5, dull: 1, ambient: 'wind' },
  rain: { name: 'Rain', sky: T('#6b7078', '#c9cacb', '#fff0d8', .7, 1), fog: ['#b9bbbc', 32, 200], light: L('#d5dae0', '#6e5c49', 2.6, '#ffeed8', 2.4), look: K([.95, .955, .95], .9, 1.015, 1), weather: 'rain', wcol: '#c3ccd4', wet: .8, wind: .45, dull: 1, ambient: 'rain' },
  storm: { name: 'Thunderstorm', sky: T('#2f363f', '#747d86', '#a9b6c4', .7, 1), fog: ['#6f7880', 16, 105], light: L('#93a3b4', '#4a4238', 2.3, '#c4d0dc', 1.5), look: K([.95, .975, 1.0], .84, 1.04, 1.16), weather: 'rain', wcol: '#aab6c2', wet: 1, wind: 1, dull: 1, storm: 1, ambient: 'rain' },
  fog: { name: 'Thick fog', sky: T('#b2b9bd', '#cfd2d0', '#f4ead4', .4, 1), fog: ['#c6cac8', 4, 46], light: L('#d8dee2', '#7a6c5a', 2.7, '#fff0d8', 1.7), look: K([.985, .985, .98], .8, 1, 1, .014), weather: null, wet: .9, wind: .08, dull: 1, ambient: 'wind' },
  snow: { name: 'Snow', sky: T('#a3adb7', '#dde2e5', '#fff6e6', .7, 1), fog: ['#ced5da', 14, 100], light: L('#dce5ef', '#9aa0a6', 2.6, '#fff4e4', 2.3), look: K([.98, .99, 1.01], .86, 1.02, .94), weather: 'snow', wcol: '#ffffff', wet: 0, wind: .4, dull: 1, ambient: 'wind' },
  night: { name: 'Night', sky: T('#0d131d', '#343e4d', '#8fa6c8', .6, 1), fog: ['#1f2731', 20, 120], light: L('#6f86a8', '#2c2620', 2.1, '#a9c0e6', 1.9), look: K([.97, .99, 1.04], .92, 1.02, 1.46), weather: null, wet: .7, wind: .3, dull: 1, dark: 1, smoke: .45, ambient: 'wind' },
};
// a map that belongs to the night keeps its darkness
const DARK = { nclear: ['Clear night', { weather: null, wet: .5, wind: .2, ambient: 'wind' }], nrain: ['Night rain', { weather: 'rain', wet: .8, wind: .5, ambient: 'rain' }], nstorm: ['Night storm', { weather: 'rain', wet: 1, wind: 1, storm: 1, ambient: 'rain' }], nfog: ['Night fog', { weather: null, wet: .9, wind: .08, fog: ['#28303a', 5, 52], ambient: 'wind' }], nsnow: ['Night snow', { weather: 'snow', wcol: '#c9d6e6', wet: 0, wind: .4, ambient: 'wind' }] };
for (const k in DARK) WX[k] = { name: DARK[k][0], night: 1, ...DARK[k][1] };
const kinds = map => Object.keys(WX).filter(k => !!WX[k].night === (map === 'night')); let last = '';
export const fits = (map, k) => typeof k === 'string' && kinds(map).includes(k);
// never the same twice in a row
export function draw(map) { const L = kinds(map).filter(k => k !== last); return last = L[Math.random() * L.length | 0]; }

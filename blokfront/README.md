# Breachyard

A 3D first person shooter for the browser, built with Three.js. Four maps, bots, killcam, operators, weapon finishes, a bodycam view, and controls for desktop and phone. No build step: put the folder on a web server (GitHub Pages works) and open `index.html`.

Run locally: `python3 -m http.server`, then open http://localhost:8000. Opening it through `file://` does not work, because browsers block modules there.

| File | What it holds |
| --- | --- |
| `js/config.js` | Balance: weapons, modes, bots, operators, levels |
| `js/maps.js` | The four maps |
| `js/world.js` | World chunks, ambient light, collisions, raycasts, navigation |
| `js/textures.js`, `js/props.js` | Materials and loose objects |
| `js/sky.js`, `js/post.js` | Sky and sun, light shafts, depth of field, bodycam lens |
| `js/game.js` | Match flow, shooting, killcam, respawn |
| `js/bots.js` | Bot AI |
| `js/net.js` | Playing together with an invite code |
| `js/guns.js`, `js/solid.js` | Weapon models, hands and the tools to build them |
| `js/viewmodel.js`, `js/character.js`, `js/showcase.js` | First person view, operators, menu models |
| `js/input.js` | Keyboard, mouse and touch |
| `js/hud.js`, `js/menu.js`, `css/style.css` | Interface |
| `js/audio.js`, `sound/guns.wav`, `js/effects.js`, `js/save.js` | Sound, effects, progress |

Playing with friends uses Claude's live room and only works in the Claude version. Elsewhere the Friends tab is hidden and the rest of the game works.

Three.js r160 lives in `lib/` (MIT licence).

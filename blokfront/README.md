# Breachyard

A 3D first person shooter that runs in the browser. Plain JavaScript modules and Three.js, no build step.

## Play
Serve this folder with any static web server and open `index.html`, for example `python3 -m http.server`.

## What is in it
- **Modes:** Team deathmatch, Free for all, Elimination (rounds with one life), Control (hold the centre) and Practice.
- **Maps:** four shoot houses of OSB and timber on wet earth: Timber Yard (rain), The Maze (low sun), High Deck (morning fog, two storeys) and Night Shift (floodlights, rain).
- **Falls:** `js/fall.js` simulates a falling body. How it reacts to a wound in the leg, arm, chest, belly, head or back was trained with `tools/train.mjs` (about 330,000 falls).
- **Equipment:** seven weapons with their own sights, lasers and reticle (including the belt-fed Anvil 100 and the compact Swallow 45), frag grenades and one of flashbang, smoke, field injector or armour plate.
- **Play together:** rooms with an invite code, inside the Claude version of the game.
- **Controls:** mouse and keyboard, or touch with a button layout you can move and resize.

| Key | Action | Key | Action |
|---|---|---|---|
| WASD | Move | R | Reload |
| Shift | Sprint | X, 1, 2, wheel | Switch weapon |
| Q, E | Hold to peek left, right | | |
| C | Crouch, slide while sprinting | G | Frag grenade |
| Space | Jump | F | Use equipment |
| Left, right click | Fire, aim | Tab | Scoreboard |

## Where things are
| File | Job |
|---|---|
| `js/main.js` | start-up, loading, render loop, automatic quality |
| `js/game.js` | match rules, movement, shooting, equipment, rounds, killcam |
| `js/bots.js` | enemy and team mate behaviour |
| `js/world.js`, `js/maps.js` | building a map, light, collisions, routes |
| `js/models.js`, `js/props.js` | vehicles, furniture, plants; instancing and distance versions |
| `js/textures.js`, `js/weather.js`, `js/sky.js`, `js/post.js` | materials, rain and snow, sky, image finishing |
| `js/hands.js`, `js/grips.js` | gloved hands with a skeleton, where they hold every weapon, reload movements |
| `js/shadow.js` | sun shadow of the map, drawn once and kept |
| `js/viewmodel.js`, `js/guns.js`, `js/gear.js`, `js/character.js` | hands, weapons, equipment, operators |
| `js/audio.js`, `sound/` | sound engine and recordings |
| `js/net.js` | playing together |
| `js/hud.js`, `js/menu.js`, `js/layout.js`, `js/input.js` | interface, touch layout, controls |

# Dakenrace

Een retro rengame in 16-bit pixelstijl. Je bent Noor, de snelste koerier van de stad, en je rent over de daken om pakketjes te bezorgen voordat Vos je te snel af is.

## Spelen

Open `index.html` in een browser. Het lettertype komt van internet, Three.js (MIT-licentie) zit erbij.

| Actie | Telefoon | Toetsenbord |
|---|---|---|
| Springen | Veeg omhoog | Pijl omhoog, W of spatie |
| Glijden | Veeg omlaag | Pijl omlaag of S |
| Van dak wisselen | Veeg opzij | Pijl links/rechts of A/D |
| Pauze | Knop rechtsboven | P of Escape |

## Feedback

Feedback van de website komt in Supabase (`jh.spel_feedback`) en is te lezen in het postvak van JH Studio. Lukt versturen niet, dan wordt de tekst gekopieerd.

## Ranglijst

Per wereld telt je beste score: 1 punt per meter, 10 per klosje, 100 per bliksem, 500 voor bezorgen en 250 per hartje dat je dan nog hebt. De scores staan in Supabase (`jh.dakenrace_scores`, zie `server/formulier/schema.sql`).

## Aanpassen

- `src/src.html`: de code van het spel
- `src/spr.py`: maakt de sprites (`src/spr.json`), nodig: numpy, scipy en Pillow
- `src/build.py`: voegt alles samen tot `index.html`

```
cd src
python3 spr.py     # alleen als je de figuren verandert
python3 build.py
```

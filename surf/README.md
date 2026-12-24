# surf.game

Een 3D-spel in de browser waarin je surft of kitesurft op open zee.

- **Surfen:** peddel zelf naar de oranje boei, kies een golf en peddel mee. De golven breken op een schuin rif en vormen een echte tube.
- **Kitesurfen:** vaar dwars op de wind, spring met de kite, draai, grab en maak een kiteloop. Golven zijn je schans.
- **Spelvormen:** vrije zee, wedstrijd tegen drie rivalen, of drie levens.

## Spelen

Het spel heeft een browser met WebGL 2 nodig. Er is geen installatie of bouwstap: start in deze map een eenvoudige webserver en open de pagina.

```
python3 -m http.server 8000
```

Ga daarna naar `http://localhost:8000`.

## Besturing

| Surfen | Toetsenbord | Aanraken |
| --- | --- | --- |
| Peddelen, vaart maken | ↑ | omhoog slepen |
| Sturen, golf op en af | ← → | opzij slepen |
| Afremmen voor de tube | ↓ | omlaag slepen |
| Duiken onder schuim | spatie | knop Duik |
| Springen, bovenaan de golf | spatie | knop Spring |
| Jetski naar de boei | J | knop |

| Kitesurfen | Toetsenbord | Aanraken |
| --- | --- | --- |
| Sturen | ← → | opzij slepen |
| Meer kracht, afremmen | ↑ ↓ | omhoog, omlaag slepen |
| Springen | spatie vasthouden en loslaten | knop Spring |
| Kiteloop in de lucht | Q | knop Loop |

Voor beide: draaien in de lucht met ← →, grab met E, camera met C, pauze met P.

## Bestanden

| Bestand | Inhoud |
| --- | --- |
| `index.html` | pagina, menu en schermen |
| `spel.js` | surfen, kitesurfen, camera, trucs, jury en spelverloop |
| `golf.js` | vorm van de brekende golf |
| `zee.js` | de open zee: reeks golven, rif, water, schuim en zog |
| `lucht.js` | hemel, wolken en texturen |
| `surfer.js` | surfer, houdingen, wetsuit, haar, planken en kite |
| `mens.js` | gegevens van het lichaam |
| `decor.js` | opspattend water, kust, palmen en meeuwen |
| `geluid.js` | geluid, live opgewekt |
| `three.min.js` | three.js 0.160.0 |

## Gebruikt materiaal

- [three.js](https://threejs.org), MIT-licentie
- Lichaam gebaseerd op het basismodel van [MakeHuman](https://github.com/makehumancommunity/makehuman), CC0

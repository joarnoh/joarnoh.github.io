# surf.game

Een 3D-spel in de browser waarin je surft of kitesurft op open zee.

- **Surfen:** peddel zelf naar de oranje boei, kies een golf en peddel mee. De golven breken op een schuin rif en vormen een echte tube.
- **Kitesurfen:** vaar dwars op de wind, spring met de kite, draai, grab en maak een kiteloop. Golven zijn je schans.
- **Vijf surfspots:** van zachte golven van 2 meter tot Titaan van 8 meter, elk met een eigen golfvorm, kust en snelheid.
- **Spelvormen:** vrij surfen, carrière met acht opdrachten, wedstrijd tegen drie rivalen, big wave, oefenen en drie levens.
- **Acht trucs:** bottom turn, top turn, snap, cutback, floater, re-entry, aerial en tube. De jury kijkt naar moeilijkheid, snelheid, controle, uitvoering en combinaties. Steeds dezelfde truc levert minder op.
- **Herhaling** van elke rit, en vier camera's: volgen, dichtbij, fotograaf en vrij.

## Spelen

Het spel heeft een browser met WebGL 2 nodig. Er is geen installatie of bouwstap: start in deze map een eenvoudige webserver en open de pagina.

```
python3 -m http.server 8000
```

Ga daarna naar `http://localhost:8000`.

## Besturing

| Surfen | Toetsenbord | Aanraken |
| --- | --- | --- |
| Peddelen, naar voren leunen | ↑ of W | knop Peddel of Voor |
| Sturen, golf op en af | ← → of A D | knoppen links en rechts |
| Afremmen voor de tube | ↓ of S | knop Achter |
| Een golf pakken | spatie | knop Pak golf |
| Duiken onder schuim | spatie | knop Duik |
| Springen, bovenaan de golf | spatie | knop Spring |
| Jetski naar de boei | J | knop |

| Kitesurfen | Toetsenbord | Aanraken |
| --- | --- | --- |
| Sturen | ← → | knoppen links en rechts |
| Meer kracht, afremmen | ↑ ↓ | knoppen Voor en Achter |
| Springen | spatie vasthouden en loslaten | knop Spring |
| Kiteloop in de lucht | Q | knop Loop |

Voor beide: draaien in de lucht met ← →, grab met E of de knop Trick, camera met C, herhaling met R, volledig scherm met F, pauze met P. Slepen in plaats van knoppen kan ook, dat zet je aan bij de uitleg. Een gamecontroller werkt voor sturen, springen en de grab.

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
| `decor.js` | opspattend water, rotsen, boten en meeuwen |
| `kust.js` | strand, bos, palmen, bergen en eiland |
| `berg.js`, `berg*.webp`, `eiland*.webp`, `schaduw.webp` | hoogte, vorm en schaduw van de bergen, doorgerekend met erosie |
| `blad.webp`, `boom*.webp`, `palm*.webp` | bladerdak, bomen en palmen, gemaakt uit eigen 3D-modellen |
| `geluid.js` | geluid, live opgewekt |
| `spots.jpg`, `deel.jpg`, `icoon-*.png`, `logo.svg` | plaatjes van de spots, deelplaatje en logo |
| `three.min.js` | three.js 0.160.0 |

## Gebruikt materiaal

- [three.js](https://threejs.org), MIT-licentie
- Lichaam gebaseerd op het basismodel van [MakeHuman](https://github.com/makehumancommunity/makehuman), CC0

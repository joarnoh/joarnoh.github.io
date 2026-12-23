# Formulier van JH Studio

Aanvragen van de site gaan via een Cloudflare Worker naar Supabase.

- `worker.js`: Worker `jh-studio-formulier` op https://jh-studio-formulier.jh-studio.workers.dev/aanvraag
- `schema.sql`: tabellen en functies in het Supabase-project van Thuisinventaris, in een eigen schema `jh`
- Postvak: https://joarnoh.github.io/jh-studio/postvak.html, inloggen met het account van de eigenaar

## Wat houdt bots tegen?

1. Alleen verzoeken vanaf https://joarnoh.github.io
2. Ongeveer 5 verzoeken per minuut per bezoeker, daarna 429
3. Hoogstens 8 KB, vaste velden, strenge controle per veld, een onzichtbaar veld als valkuil
4. Cloudflare Turnstile met actie `contact`, elk bewijs werkt één keer
5. In de database: 3 aanvragen per uur en 6 per dag per bezoeker, 3 per dag per mailadres, 20 per uur en 60 per dag in totaal

Lukt het versturen niet, dan biedt de site aan om te mailen.

## Instellingen van de Worker

Gewoon: `HERKOMST`, `HOSTS`, `ACTIE`, `DB_URL`, `DB_PUBLIEK`. Geheim, alleen in Cloudflare: `TURNSTILE_GEHEIM`, `DB_GEHEIM`, `ZOUT`.
Limiet: binding `LIMIET` (ratelimit, 5 per 60 seconden). Elke nacht om 02:17 UTC ruimt de Worker oude gegevens op.
In de database staat alleen de SHA-256 van `DB_GEHEIM` (tabel `jh.instellingen`). Vervang je de sleutel, werk dan ook die waarde bij.

Verhuist de site naar een eigen domein? Pas dan `HERKOMST` en `HOSTS` aan en voeg het domein toe aan de Turnstile-widget "JH Studio contact".

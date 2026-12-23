# Formulier van JH Studio

Aanvragen van de site gaan via een Cloudflare Worker naar Supabase.

- `worker.js`: Worker `jh-studio-formulier` op https://jh-studio-formulier.jh-studio.workers.dev/aanvraag
- `schema.sql`: tabellen en functies in het Supabase-project van Thuisinventaris, in een eigen schema `jh`
- Postvak: https://jhstudio.nl/postvak.html, inloggen met het account van de eigenaar, daarna een code uit een app op zijn telefoon

## Wat houdt bots tegen?

1. Alleen verzoeken vanaf https://jhstudio.nl en https://joarnoh.github.io
2. Ongeveer 5 verzoeken per minuut per bezoeker, daarna 429
3. Hoogstens 8 KB, vaste velden, strenge controle per veld, een onzichtbaar veld als valkuil
4. Cloudflare Turnstile met actie `contact`, elk bewijs werkt één keer
5. In de database: 3 aanvragen per uur en 6 per dag per bezoeker, 3 per dag per mailadres, 20 per uur en 60 per dag in totaal

Lukt het versturen niet, dan biedt de site aan om te mailen.

## Het slot op het postvak

De database geeft pas aanvragen af als het account van de eigenaar is ingelogd én die sessie met een code is geopend. Ook wie buiten de pagina om werkt, komt er zonder code niet in.

- Codes van zes cijfers volgens RFC 6238 (SHA-1, 30 seconden), hooguit één stap speling, elke code werkt één keer
- Een sessie blijft twaalf uur open; uitloggen sluit meteen
- Na 5 foute codes een kwartier wachten, hooguit 20 foute codes per dag, ook bij veel verzoeken tegelijk
- Acht noodcodes, elk één keer te gebruiken, alleen als SHA-256 bewaard
- Een andere telefoon instellen kan alleen als het postvak open is

Dit is met opzet niet de tweestapscontrole van Supabase zelf. Die logt bij elke code je andere apparaten uit bij Thuisinventaris en verandert daar ook het wijzigen van je wachtwoord.

Telefoon én noodcodes kwijt? Voer in de SQL-editor van Supabase dit uit en stel daarna meteen een nieuwe code in:

```sql
update jh.slot set geheim = null, noodcodes = '{}', fouten = '{}', laatste_stap = 0 where een;
delete from jh.open_sessies where sessie is not null;
```

## Instellingen van de Worker

Gewoon: `HERKOMST`, `HOSTS`, `ACTIE`, `DB_URL`, `DB_PUBLIEK`. Geheim, alleen in Cloudflare: `TURNSTILE_GEHEIM`, `DB_GEHEIM`, `ZOUT`.
Limiet: binding `LIMIET` (ratelimit, 5 per 60 seconden). Elke nacht om 02:17 UTC ruimt de Worker oude gegevens op.
In de database staat alleen de SHA-256 van `DB_GEHEIM` (tabel `jh.instellingen`). Vervang je de sleutel, werk dan ook die waarde bij.

Verhuist de site naar een eigen domein? Pas dan `HERKOMST` en `HOSTS` aan en voeg het domein toe aan de Turnstile-widget "JH Studio contact".

## Melding per mail

Na elke bewaarde aanvraag mailt de Worker de eigenaar, zonder gegevens van de klant. Binding `MELDING` (send_email, alleen naar het bevestigde adres), `MELD_VAN` (meldingen@jhstudio.nl) en `MELD_NAAR`.

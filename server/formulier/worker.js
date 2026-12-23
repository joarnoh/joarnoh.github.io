// Ontvangt aanvragen van de site van JH Studio en slaat ze op in Supabase.
// Uitleg en instellingen: LEESMIJ.md. Er staan geen geheimen in dit bestand: die zijn als "secret" aan de Worker gekoppeld.
//
// Volgorde: goedkope controles eerst, zodat een bot die hamert zo weinig mogelijk werk veroorzaakt.
//   adres en herkomst -> limiet per bezoeker -> grootte -> vorm van de gegevens -> Turnstile -> database (met eigen limieten)

const MAX_BYTES = 8 * 1024;
const WAT = ["Website", "Motion", "3D"];
const TIJD = ["zo snel mogelijk", "binnen drie maanden", "ik oriënteer me nog"];
const PAKKET = ["", "Eén pagina", "Website", "Motion", "3D", "Automatisering"];
const VELDEN = ["id", "naam", "mail", "idee", "wat", "tijd", "pakket", "website2", "controle"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAIL = /^[^\s@"<>(),;:\\[\]]{1,64}@(?=.{4,190}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i;

const lijst = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);

export default {
  async fetch(request, env, ctx) {
    const herkomst = request.headers.get("Origin") || "";
    const mag = lijst(env.HERKOMST).includes(herkomst);
    const antwoord = (status, inhoud, extra = {}) =>
      new Response(inhoud === null ? null : JSON.stringify(inhoud), {
        status,
        headers: {
          ...(inhoud === null ? {} : { "Content-Type": "application/json; charset=utf-8" }),
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
          "Referrer-Policy": "no-referrer",
          Vary: "Origin",
          ...(mag ? { "Access-Control-Allow-Origin": herkomst } : {}),
          ...extra,
        },
      });

    try {
      if (new URL(request.url).pathname !== "/aanvraag") return antwoord(404, { fout: "onbekend" });
      if (request.method === "OPTIONS") {
        return mag
          ? antwoord(204, null, { "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" })
          : antwoord(403, { fout: "herkomst" });
      }
      if (request.method !== "POST") return antwoord(405, { fout: "methode" }, { Allow: "POST, OPTIONS" });
      if (!mag) return antwoord(403, { fout: "herkomst" });

      const ip = request.headers.get("CF-Connecting-IP") || "";
      if (!ip) return antwoord(403, { fout: "herkomst" });
      const bezoeker = await merk(env.ZOUT, netwerk(ip));
      if (!(await env.LIMIET.limit({ key: bezoeker })).success) return antwoord(429, { fout: "druk" }, { "Retry-After": "60" });

      if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) return antwoord(415, { fout: "invoer" });
      const tekst = await lees(request);
      if (tekst === null) return antwoord(413, { fout: "invoer" });
      const { gegevens, fouten } = keur(tekst);
      if (!gegevens) return antwoord(400, { fout: "invoer", velden: fouten });
      // Het onzichtbare veld: een mens ziet het niet, een bot vult het in.
      if (gegevens.website2) return antwoord(403, { fout: "controle" });

      const mens = await isMens(env, gegevens.controle, ip);
      if (mens === null) return antwoord(503, { fout: "storing" });
      if (!mens) return antwoord(403, { fout: "controle" });

      const { controle: _c, website2: _w, ...aanvraag } = gegevens;
      const uit = await database(env, "jh_aanvraag_opslaan", { p_aanvraag: aanvraag, p_bezoeker: bezoeker });
      if (uit?.ok) {
        ctx.waitUntil(meld(env, aanvraag.pakket));
        return antwoord(200, { ok: true });
      }
      if (uit?.fout === "limiet") return antwoord(429, { fout: "limiet" }, { "Retry-After": "3600" });
      console.error(JSON.stringify({ gebeurtenis: "opslaan mislukt", fout: uit?.fout || "geen antwoord" }));
      return antwoord(503, { fout: "storing" });
    } catch (e) {
      console.error(JSON.stringify({ gebeurtenis: "onverwachte fout", soort: e?.name || "onbekend" }));
      return antwoord(500, { fout: "storing" });
    }
  },

  // Elke nacht: oude aanvragen en gehashte adressen weggooien (zie de privacyverklaring).
  async scheduled(_event, env) {
    const uit = await database(env, "jh_opruimen", {});
    console.log(JSON.stringify({ gebeurtenis: "opgeruimd", ok: !!uit?.ok }));
  },
};

// Een thuisverbinding met IPv6 heeft een heel blok adressen. Daarom telt het blok (/64) als één bezoeker.
export function netwerk(ip) {
  if (!ip.includes(":")) return ip;
  const [voor, na = ""] = ip.toLowerCase().split("::");
  const a = voor ? voor.split(":") : [], b = na ? na.split(":") : [];
  const vol = ip.includes("::") ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  return vol.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

async function merk(zout, waarde) {
  const enc = new TextEncoder();
  const sleutel = await crypto.subtle.importKey("raw", enc.encode(zout), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", sleutel, enc.encode(waarde)));
  return [...h.slice(0, 16)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// Leest nooit meer dan MAX_BYTES, ook als de afzender over de grootte liegt.
async function lees(request) {
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BYTES) return null;
  if (!request.body) return "";
  const lezer = request.body.getReader(), delen = [];
  let n = 0;
  for (;;) {
    const { done, value } = await lezer.read();
    if (done) break;
    n += value.byteLength;
    if (n > MAX_BYTES) { await lezer.cancel(); return null; }
    delen.push(value);
  }
  const alles = new Uint8Array(n);
  let op = 0;
  for (const d of delen) { alles.set(d, op); op += d.byteLength; }
  try { return new TextDecoder("utf-8", { fatal: true }).decode(alles); } catch { return ""; }
}

// Controleert elk veld. Onbekende velden, verkeerde soorten en te lange teksten gaan er niet door.
export function keur(tekst) {
  let j;
  try { j = JSON.parse(tekst); } catch { return { fouten: ["json"] }; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return { fouten: ["json"] };
  const fouten = Object.keys(j).filter((k) => !VELDEN.includes(k)).slice(0, 5).map(() => "onbekend veld");
  const regel = (v) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, " ").trim() : null);
  const blok = (v) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\n{4,}/g, "\n\n\n").trim() : null);
  const uit = {
    id: typeof j.id === "string" && UUID.test(j.id) ? j.id : null,
    naam: regel(j.naam),
    mail: regel(j.mail),
    idee: blok(j.idee ?? ""),
    wat: Array.isArray(j.wat) && j.wat.length <= 3 && j.wat.every((x) => WAT.includes(x)) ? [...new Set(j.wat)] : null,
    tijd: TIJD.includes(j.tijd) ? j.tijd : null,
    pakket: PAKKET.includes(j.pakket ?? "") ? j.pakket ?? "" : null,
    website2: typeof (j.website2 ?? "") === "string" ? j.website2 ?? "" : null,
    controle: typeof j.controle === "string" && j.controle.length > 0 && j.controle.length <= 2048 ? j.controle : null,
  };
  if (uit.naam !== null && (!uit.naam || uit.naam.length > 60)) uit.naam = null;
  if (uit.mail !== null && !MAIL.test(uit.mail)) uit.mail = null;
  if (uit.idee !== null && uit.idee.length > 1200) uit.idee = null;
  for (const [k, v] of Object.entries(uit)) if (v === null) fouten.push(k);
  return fouten.length ? { fouten } : { gegevens: uit };
}

// true = mens, false = afgekeurd, null = de controledienst zelf werkt niet.
async function isMens(env, controle, ip) {
  let r;
  try {
    r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: env.TURNSTILE_GEHEIM, response: controle, remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok && r.status !== 400) throw new Error("status " + r.status);
    r = await r.json();
  } catch (e) {
    console.error(JSON.stringify({ gebeurtenis: "Turnstile niet bereikbaar", soort: e?.name || "onbekend" }));
    return null;
  }
  const goed = r.success === true && r.action === env.ACTIE && lijst(env.HOSTS).includes(r.hostname);
  if (!goed) console.warn(JSON.stringify({ gebeurtenis: "controle afgekeurd", codes: r["error-codes"] || [], actie: r.action || "", host: r.hostname || "" }));
  return goed;
}

// Mailt de eigenaar dat er iets nieuws is. Bewust zonder gegevens van de klant: die staan alleen in het postvak.
// Mislukt de mail, dan is de aanvraag nog steeds bewaard.
export async function meld(env, pakket) {
  if (!env.MELDING) return;
  try {
    const { EmailMessage } = await import("cloudflare:email");
    const tekst = `Er is een nieuwe aanvraag binnen via jhstudio.nl.\r\n\r\nPakket: ${pakket || "niet gekozen"}\r\n\r\nBekijk hem in je postvak:\r\nhttps://jhstudio.nl/postvak.html\r\n`;
    const b64 = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
    const bericht = [
      `From: JH Studio <${env.MELD_VAN}>`,
      `To: <${env.MELD_NAAR}>`,
      "Subject: Nieuwe aanvraag bij JH Studio",
      `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
      `Message-ID: <${crypto.randomUUID()}@jhstudio.nl>`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "Content-Transfer-Encoding: base64",
      "",
      b64(tekst).replace(/.{76}/g, "$&\r\n"),
    ].join("\r\n");
    await env.MELDING.send(new EmailMessage(env.MELD_VAN, env.MELD_NAAR, bericht));
  } catch (e) {
    console.error(JSON.stringify({ gebeurtenis: "melding mislukt", soort: e?.name || "onbekend", tekst: String(e?.message || "").slice(0, 200) }));
  }
}

async function database(env, functie, args) {
  try {
    const r = await fetch(env.DB_URL + "/rest/v1/rpc/" + functie, {
      method: "POST",
      headers: { apikey: env.DB_PUBLIEK, "Content-Type": "application/json" },
      body: JSON.stringify({ ...args, p_sleutel: env.DB_GEHEIM }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      console.error(JSON.stringify({ gebeurtenis: "database weigert", functie, status: r.status }));
      return null;
    }
    return await r.json();
  } catch (e) {
    console.error(JSON.stringify({ gebeurtenis: "database niet bereikbaar", functie, soort: e?.name || "onbekend" }));
    return null;
  }
}

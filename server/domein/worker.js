// Toont de site van JH Studio op jhstudio.nl. De bestanden blijven op GitHub Pages staan, in de map jh-studio.
const BRON = "https://joarnoh.github.io";
const MAP = "/jh-studio";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname !== "jhstudio.nl" || url.protocol !== "https:") {
      return Response.redirect(`https://jhstudio.nl${url.pathname}${url.search}`, 301);
    }
    if (url.pathname === MAP || url.pathname.startsWith(MAP + "/")) {
      return Response.redirect(`https://jhstudio.nl${url.pathname.slice(MAP.length) || "/"}${url.search}`, 301);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Niet toegestaan", { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /\n\nSitemap: https://jhstudio.nl/sitemap.xml\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    const vraag = new Headers();
    for (const naam of ["Accept", "Range", "If-None-Match", "If-Modified-Since", "If-Range"]) {
      const waarde = request.headers.get(naam);
      if (waarde) vraag.set(naam, waarde);
    }
    let bron;
    try {
      bron = await fetch(BRON + MAP + url.pathname + url.search, { method: request.method, headers: vraag, redirect: "manual" });
      // Een oude "niet gevonden" kan in de cache blijven hangen terwijl het bestand er nu wel is: vraag het dan vers op.
      if (bron.status === 404) {
        const vers = new URL(BRON + MAP + url.pathname + url.search);
        vers.searchParams.set("vers", String(Math.floor(Date.now() / 60000)));
        bron = await fetch(vers, { method: request.method, headers: vraag, redirect: "manual" });
      }
    } catch (fout) {
      console.error(JSON.stringify({ wat: "bron onbereikbaar", pad: url.pathname, fout: String(fout) }));
      return new Response("De site is even niet bereikbaar. Probeer het zo nog eens.", { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    const kop = new Headers(bron.headers);
    for (const naam of ["Access-Control-Allow-Origin", "X-GitHub-Request-Id", "X-Served-By", "X-Cache", "X-Cache-Hits", "X-Timer", "X-Fastly-Request-ID", "Via", "Server", "Set-Cookie"]) kop.delete(naam);
    kop.set("X-Content-Type-Options", "nosniff");
    kop.set("X-Frame-Options", "SAMEORIGIN");
    kop.set("Referrer-Policy", "strict-origin-when-cross-origin");
    if (bron.status === 404) {
      kop.set("Cache-Control", "no-store");
      // Een pagina die niet bestaat krijgt onze eigen foutpagina. Voor losse bestanden is die niet nodig.
      if (/text\/html/.test(request.headers.get("Accept") || "") && !/\.(?!html$)[a-z0-9]+$/i.test(url.pathname)) {
        const eigen = await fetch(BRON + MAP + "/404.html").catch(() => null);
        if (eigen?.ok) {
          kop.set("Content-Type", "text/html; charset=utf-8");
          for (const naam of ["Content-Length", "Content-Encoding", "ETag", "Last-Modified", "Content-Security-Policy"]) kop.delete(naam);
          return new Response(eigen.body, { status: 404, headers: kop });
        }
      }
    } else if (bron.ok) {
      // Bestanden met een versienummer veranderen nooit: die mag de browser een jaar bewaren. Beelden zonder nummer een week.
      if (/^v=\d+$/.test(url.search.slice(1)) && !url.pathname.endsWith("/") && !url.pathname.endsWith(".html")) kop.set("Cache-Control", "public, max-age=31536000, immutable");
      else if (/^\/(img|lib)\//.test(url.pathname) || /\.(webp|jpg|png|glb|bin|woff2|mp4)$/.test(url.pathname)) kop.set("Cache-Control", "public, max-age=604800");
    }
    const naar = kop.get("Location");
    if (naar) {
      const doel = new URL(naar, BRON);
      if (doel.origin === BRON && doel.pathname.startsWith(MAP + "/")) kop.set("Location", "https://jhstudio.nl" + doel.pathname.slice(MAP.length) + doel.search);
    }
    return new Response(bron.body, { status: bron.status, statusText: bron.statusText, headers: kop });
  },
};

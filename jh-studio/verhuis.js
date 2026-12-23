/* De site woont op jhstudio.nl. Wie op het oude adres komt, gaat door naar dezelfde pagina. */
if(location.hostname==='joarnoh.github.io')location.replace('https://jhstudio.nl'+location.pathname.replace(/^\/jh-studio/,'')+location.search+location.hash);

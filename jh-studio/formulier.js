/* Verstuurt een aanvraag. Eerst controleert Cloudflare Turnstile of het geen bot is, daarna slaat de server hem op.
   De server (map server/formulier) doet alle echte controles opnieuw. Hier staat dus niets geheims. */
window.JHFORM=(()=>{
  const SERVER='https://jh-studio-formulier.jh-studio.workers.dev/aanvraag',SITEKEY='0x4AAAAAAG9xft28crcshSra',SCRIPT='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  let laden=null,wid=null,vorige='',id='';
  const fout=(soort,extra)=>Object.assign(new Error(soort),{soort},extra);
  const nieuwId=()=>{if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return`${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`};
  /* het script van Turnstile komt pas binnen als iemand het formulier gebruikt */
  const bereid=()=>laden||(laden=new Promise((ok,nee)=>{if(window.turnstile)return ok(window.turnstile);const s=document.createElement('script'),mis=()=>{clearTimeout(t);s.remove();laden=null;nee(fout('script'))},t=setTimeout(mis,15000);s.src=SCRIPT;s.async=true;s.onerror=mis;s.onload=()=>{if(!window.turnstile)return mis();clearTimeout(t);ok(window.turnstile)};document.head.append(s)}));
  async function controle(houder,vraagt){
    const T=await bereid();if(wid!==null){try{T.remove(wid)}catch{}wid=null}const vak=document.createElement('div');houder.replaceChildren(vak);
    try{return await new Promise((ok,nee)=>{
      /* er loopt altijd een klok, zodat de knop nooit op "Versturen" blijft hangen */
      let n=0,k=0;const stop=e=>{clearTimeout(k);nee(e)},klok=(ms,soort)=>{clearTimeout(k);k=setTimeout(()=>stop(fout(soort)),ms)};klok(30000,'tijd');
      wid=T.render(vak,{sitekey:SITEKEY,action:'contact',execution:'execute',appearance:'interaction-only',theme:'dark',language:document.documentElement.lang||'nl',size:'flexible','response-field':false,
        callback:t=>{clearTimeout(k);ok(t)},'error-callback':()=>{/* Turnstile probeert het zelf nog één keer */if(++n>1)stop(fout('controle'));else klok(9000,'controle');return true},'timeout-callback':()=>stop(fout('tijd')),'unsupported-callback':()=>stop(fout('controle')),
        'before-interactive-callback':()=>{klok(180000,'tijd');vraagt(true)},'after-interactive-callback':()=>{klok(12000,'controle');vraagt(false)}});
      if(wid===undefined||wid===null)return stop(fout('controle'));T.execute(wid)})}
    finally{vraagt(false);if(wid!==null&&wid!==undefined){try{T.remove(wid)}catch{}}wid=null;houder.replaceChildren()}}
  async function stuur(gegevens,houder,vraagt=()=>{}){
    /* zelfde aanvraag nog een keer (haperende verbinding)? Dan hetzelfde nummer, zodat hij niet dubbel binnenkomt */
    const s=JSON.stringify(gegevens);if(s!==vorige||!id){vorige=s;id=nieuwId()}
    const token=await controle(houder,vraagt),af=new AbortController(),k=setTimeout(()=>af.abort(),20000);let r;
    try{r=await fetch(SERVER,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...gegevens,id,controle:token}),signal:af.signal,credentials:'omit'})}catch{throw fout('verbinding')}finally{clearTimeout(k)}
    let j={};try{j=await r.json()}catch{}
    if(r.ok&&j.ok){vorige=id='';return true}
    throw fout(j.fout||'storing',{velden:j.velden||[]})}
  return{bereid:()=>{bereid().catch(()=>{})},stuur}})();

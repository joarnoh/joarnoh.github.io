/* Rondleiding zonder 3D-kaart: rondom-foto's op vaste plekken, als kubus om je heen gevouwen met gewone CSS.
   Je draait vloeiend rond en loopt van plek naar plek; per plek worden alleen de zijden geladen die je kunt zien. */
window.hutFilm=async function({beeld,pad,HUT,klein,voortgang}){
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),glad=t=>t*t*(3-2*t),{LEN,wg,stand,extra}=maakRoute(HUT),k=klein?'k':'',R=klein?Math.round(590/Math.min(3,devicePixelRatio||1)):1000,TG=2*R/3,TM=TG+Math.max(3,R*.005),BS=2*R*1.004;
  const nog=async(f,n=3)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(o=>setTimeout(o,500*i))}};
  const kop=await nog(async()=>{const r=await fetch(pad+'/kubus.json?v=3');if(!r.ok)throw new Error(r.status);return r.json()});
  const stijl=document.createElement('style');stijl.textContent='.ruimte{position:absolute;inset:0;z-index:0;overflow:hidden;background:#16110d}.kubus{position:absolute;inset:0;overflow:hidden}.kubus i{position:absolute;left:50%;top:50%;will-change:transform;width:'+TM+'px;height:'+TM+'px;margin:'+-TM/2+'px 0 0 '+-TM/2+'px;background-repeat:no-repeat;background-size:'+BS+'px '+BS+'px}';document.head.append(stijl);
  const vak=document.createElement('div');vak.className='ruimte';beeld.insertBefore(vak,beeld.querySelector('#poster'));
  /* v voor, r rechts, a achter, l links, o boven, n onder */
  const ZIJ={v:'',r:'rotateY(-90deg) ',a:'rotateY(-180deg) ',l:'rotateY(90deg) ',o:'rotateX(-90deg) ',n:'rotateX(90deg) '};
  /* Elke zijde bestaat uit negen tegels; tegels die achter je liggen doen niet mee. Zonder videokaart kan een browser een vlak dat deels achter je ligt namelijk niet tekenen */
  const DR={v:p=>p,r:([x,y,z])=>[-z,y,x],a:([x,y,z])=>[-x,y,-z],l:([x,y,z])=>[z,y,-x],o:([x,y,z])=>[x,z,-y],n:([x,y,z])=>[x,-z,y]};
  const N=kop.n.map((q,i)=>({...q,s:wg[q.k],i,el:null,ok:false,bezig:null}));
  const laad=n=>n.bezig||(n.bezig=(async()=>{const el=document.createElement('div');el.className='kubus';el.style.visibility='hidden';n.t=[];const im=[...n.z].map(z=>{const i=new Image();i.decoding='async';i.alt='';i.src=`${pad}/k/${n.i}${z}${k}.webp?v=3`;return i});[...n.z].forEach((z,j)=>{for(let a=0;a<3;a++)for(let b=0;b<3;b++){const t=document.createElement('i'),x=(a-1)*TG,y=(b-1)*TG,rs_=(TM-TG)/2-(BS-2*R)/2,bx_=rs_-a*TG,by_=rs_-b*TG;t.style.cssText=`background-image:url(${im[j].src});background-position:${bx_}px ${by_}px`;el.append(t);n.t.push({t,z:1,v:`${ZIJ[z]}translate3d(${x}px,${y}px,-${R}px)`,h:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>DR[z]([x+p*TG/2,y+q*TG/2,-R]))})}});await Promise.all(im.map(i=>nog(()=>i.decode().catch(e=>{const u=i.src;i.src='';i.src=u;throw e}))));n.el=el;n.ok=true;vak.append(el)})().catch(e=>{n.bezig=null;throw e}));
  const weg=n=>{if(n.el){n.el.remove();n.el=null}n.ok=false;n.bezig=null;n.v=undefined};
  voortgang&&voortgang(.2);await laad(N[0]);voortgang&&voortgang(.8);laad(N[1]).catch(()=>{});
  let W=1,H=1,bx=0,by=0,rich=1,vs=0,tijd=0,mix=0,oi=-9,stil=0;
  const maat=(w,h)=>{W=w;H=h},deg=v=>(v*180/Math.PI).toFixed(3)+'deg';
  function teken(s,dt,adem=1){tijd+=dt;const gaat=Math.abs(s-vs)>1e-4;if(gaat)rich=s>vs?1:-1;stil=gaat?0:stil+dt;vs=s;const q=stand(s),x=extra(s),a=W/H,w=q.w+x.zij*clamp((a-1)/.6)+clamp(bx,-.5,.5)+.004*Math.sin(tijd*.41)*adem,p=clamp(q.p+clamp(by,-.35,.35),-1.2,1.2);
    let fv=x.f;if(a<1){const hf=2*Math.atan(Math.tan(x.f*Math.PI/360)*(1.18+(.92-1.18)*clamp((a-.45)/.55)));fv=clamp(2*Math.atan(Math.tan(hf/2)/Math.max(a,.62))*180/Math.PI,x.f,84)}
    const P=H/2/Math.tan(fv*Math.PI/360);
    let i=0;while(i<N.length-2&&s>=N[i+1].s)i++;const A=N[i],B=N[i+1],t=clamp((s-A.s)/Math.max(1e-6,B.s-A.s));
    for(let d=0;d<=3;d++){const n=N[i+(rich>0?d:1-d)];if(n&&!n.bezig)laad(n).catch(()=>{})}for(const n of N)if(n.ok&&(n.i<i-3||n.i>i+4))weg(n);
    const th=Math.PI/2-w,basis=`translateZ(${P.toFixed(1)}px) rotateX(${deg(p)}) rotateY(${deg(th)}) `,zet=(n,o,z)=>{const m=R/n.d,dx=(q.x-n.p[0])*m,dy=(q.y-n.p[1])*m,dz=(q.z-n.p[2])*m;const v=o.toFixed(3);if(n.v!==v){n.v=v;n.el.style.opacity=v;n.el.style.visibility=o>.002?'visible':'hidden'}if(o<=.002)return;n.el.style.perspective=P.toFixed(1)+'px';n.el.style.zIndex=z;const hier=basis+`translate3d(${(-dx).toFixed(1)}px,${dz.toFixed(1)}px,${dy.toFixed(1)}px) `,ct=Math.cos(th),st=Math.sin(th),cp=Math.cos(p),sp=Math.sin(p);
      for(const t of n.t){let vis=1;for(const h of t.h){const X=h[0]-dx,Y=h[1]+dz,Z=h[2]+dy;if(Y*sp+(-X*st+Z*ct)*cp>-R*.045){vis=0;break}}if(vis!==t.z){t.z=vis;t.t.style.display=vis?'':'none'}if(vis)t.t.style.transform=hier+t.v}};
    /* tweede plek vloeit over de eerste; ontbreekt er nog een, dan blijft de dichtstbijzijnde staan */
    const ov=glad(clamp((t-.28)/.44));
    /* sta je stil tussen twee plekken, dan wint de dichtstbijzijnde: één scherp beeld */
    if(i!==oi){mix=Math.abs(i-oi)>1?ov:clamp(mix+oi-i);oi=i}mix+=((stil>.1?Math.round(ov):ov)-mix)*(1-Math.exp(-dt*(stil>.1?6:16)));if(Math.abs(mix-Math.round(mix))<.004)mix=Math.round(mix);let een=A.ok?A:null,twee=B.ok?B:null;if(!een&&!twee){let m=1e9;for(const n of N)if(n.ok&&Math.abs(n.s-s)<m){m=Math.abs(n.s-s);een=n}}
    for(const n of N)if(n.ok&&n!==een&&n!==twee&&n.v!=='0'){n.v='0';n.el.style.visibility='hidden'}if(een)zet(een,1,1);if(twee)zet(twee,een&&een===A?mix:1,2)}
  return{soort:'film',LEN,wg,stand,maat,teken,kijk(x,y){bx=x;by=y},N}
};

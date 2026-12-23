/* Filmversie van JH Studio: dezelfde scroll-regie voor apparaten zonder (snelle) 3D.
   De laptop bestaat uit vooraf gemaakte beelden met een leeg scherm; de sites op het scherm, de lucht en de wolken zijn echt.
   Wordt alleen geladen als het nodig is. */
window.maakFilm=async function({$,clamp,glad,lerp,nogEens,sleutels,tekenaar,staat,MT,tempo,balkKaart,scrolHoog,muisBij,stilKleur,STILBG,siteOp}){
  const TAU=Math.PI*2,SCR=[31.7,19.8125],VAK=[68,12,34],LF=1.16,LP=.17,klein=Math.min(innerWidth,innerHeight)<600,kl=klein?'-tel':'',vlak=$('#lucht');
  const plaat=u=>nogEens(()=>new Promise((ok,nee)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=nee;i.src='img/'+u})),bitmap=async b=>{if(window.createImageBitmap)try{return await createImageBitmap(b)}catch{}const i=new Image();i.src=URL.createObjectURL(b);await i.decode();URL.revokeObjectURL(i.src);return i};
  let vers=true;
  /* ── beelden: het bestand blijft ingepakt in het geheugen, alleen rond de huidige stand is alles uitgepakt ── */
  const pak=(url,genoeg,na)=>new Promise(async(ok,nee)=>{const uit=[];try{const r=await nogEens(async()=>{const q=await fetch(url);if(!q.ok)throw new Error(q.status);return q});let buf=new Uint8Array(1<<20),n=0,kop=null,o=0,k=0;
    const lees=()=>{const dv=new DataView(buf.buffer);if(!kop){if(n<4)return;const l=dv.getUint32(0,true);if(n<4+l)return;kop=JSON.parse(new TextDecoder().decode(buf.subarray(4,4+l)));o=4+l}
      while(k<kop.length&&n>=o+kop[k][1]){const h=kop[k],q={p:h[0],q:h[2],l:h[3],r:h[4],b:new Blob([buf.slice(o,o+h[1])],{type:'image/webp'}),i:null,bezig:false,vast:k<genoeg};uit.push(q);uit.sort((a,b)=>a.p-b.p);o+=h[1];k++;na&&na(q)}if(k>=Math.min(genoeg,kop.length))ok(uit)};
    const erbij=b=>{if(n+b.length>buf.length){const g=new Uint8Array(Math.max(buf.length*2,n+b.length));g.set(buf.subarray(0,n));buf=g}buf.set(b,n);n+=b.length;lees()};
    if(r.body&&r.body.getReader){const L=r.body.getReader();for(;;){const{done,value}=await L.read();if(done)break;erbij(value)}}else erbij(new Uint8Array(await r.arrayBuffer()));
    if(!kop||k<kop.length)throw new Error('film niet compleet');ok(uit)}catch(e){uit.length>12?ok(uit):nee(e)}});
  let open=0;const haalUit=q=>{if(q.i||q.bezig||open>3)return;q.bezig=true;open++;bitmap(q.b).then(i=>{q.i=i;vers=true},()=>{}).finally(()=>{q.bezig=false;open--})},sluit=q=>{if(q.i&&!q.vast){q.i.close?.();q.i=null}};
  /* dichtstbijzijnde twee uitgepakte beelden, en alvast de volgende klaarzetten in de richting waarin je scrolt */
  let rich=1;const RUIM=klein?10:14;const kies=(B,p)=>{if(!B.length)return null;let lo=0,hi=B.length-1;while(lo<hi){const m=(lo+hi+1)>>1;B[m].p<=p?lo=m:hi=m-1}
    for(let d=0;d<=RUIM;d++){const a=B[lo+d*rich],b=B[lo-(d>>1)*rich];a&&haalUit(a);b&&haalUit(b)}for(let i=0;i<B.length;i++)if(Math.abs(i-lo)>RUIM+6)sluit(B[i]);
    let a=lo,b=lo+1;while(a>=0&&!B[a].i)a--;while(b<B.length&&!B[b].i)b++;const A=B[a],C=B[b];if(!A&&!C)return null;if(!A)return[C,C,0];if(!C)return[A,A,0];return[A,C,clamp((p-A.p)/Math.max(1e-6,C.p-A.p))]};
  const RT=window.maakRitme(window.gsap),[balk,tekenBalk]=balkKaart(klein?1:1.5);
  const [lucht,jh,hoogK,...rest]=await Promise.all([plaat('film/lucht.jpg'),plaat(`scherm/jh${kl}.jpg`),plaat(`scherm/hoogland-klein${kl}.jpg`),...[0,1,2,3,4,5,6,7].map(k=>plaat('film/w'+k+'.webp')),pak(`img/film/laptop${kl}.bin`,24)]),W8=rest.slice(0,8),B=rest[8];
  await Promise.all(B.filter(q=>q.vast).map(q=>bitmap(q.b).then(i=>{q.i=i},()=>{})));
  /* later: de scherpe site en de koptelefoon */
  let hoog=hoogK,stil=[],stA=null,stV=null,kop3=null,vb=null;
  const straks=async()=>{try{hoog=await bitmap(await(await fetch(`img/scherm/hoogland${kl}.jpg`)).blob());vers=true}catch{}
    [stA,stV]=await Promise.all([plaat(`scherm/stil-achter${kl}.webp`),plaat(`scherm/stil-voor${kl}.webp`)]).catch(()=>[null,null]);kleurA();pak(`img/film/stil${kl}.bin`,4,q=>{if(q.vast)haalUit(q)}).then(q=>{stil=q;vers=true},()=>{});
    plaat('dag.jpg').then(i=>{vb=tekenaar(i,klein?1:1.5);staat.vers=true;vers=true},()=>{});plaat('film/kop.webp').then(i=>{kop3=i;staat.vers=true},()=>{})};

  /* ── doek ── */
  const oud=$('#beeld'),cv=document.createElement('canvas'),c=cv.getContext('2d',{alpha:false});cv.id='beeld';
  const vel=(w,h)=>{const v=document.createElement('canvas');v.width=Math.max(1,Math.round(w));v.height=Math.max(1,Math.round(h));return v};
  let W=1,H=1,D=1,schaal=1,laagK=1,KF=[],hemel=vel(1,1),hx=0,hy=0,fo=.6;
  /* lucht en wolken zijn zacht en gaan in eigen lagen op lagere resolutie; de laptop blijft zo lang mogelijk op volle scherpte */
  const LA=vel(8,8),LB=vel(8,8),la=LA.getContext('2d',{alpha:false}),lb=LB.getContext('2d');
  function maat(){MT.meet();W=vlak.clientWidth;H=vlak.clientHeight;D=Math.min(devicePixelRatio||1,klein?3:2,Math.sqrt(6.2e6/(W*H)))*schaal;cv.width=Math.round(W*D);cv.height=Math.round(H*D);const smal=W/H<.95;fo=smal?.80:Math.min(.60,2*Math.atan(.61*H/W));
    const dl=Math.min(Math.min(devicePixelRatio||1,klein?1.35:1.15)*laagK,D);LA.width=LB.width=Math.round(W*dl);LA.height=LB.height=Math.round(H*dl);
    hy=LA.height*Math.tan(LF/2)/Math.tan(fo/2);hx=hy*lucht.width/lucht.height;/* lucht één keer op maat, daarna alleen schuiven */
    const f=Math.min(1,2600/hx),nb=Math.round(hx*f);if(hemel.width!==nb){hemel=vel(hx*f,hy*f);hemel.getContext('2d').drawImage(lucht,0,0,hemel.width,hemel.height)}meet()}
  function meet(){KF=sleutels(W,H,SCR);vers=true}
  /* schaduw op de wolken */
  const sch=vel(256,64);{const g=sch.getContext('2d'),q=g.createRadialGradient(128,128,8,128,128,126);q.addColorStop(0,'rgba(30,84,160,1)');q.addColorStop(.5,'rgba(30,84,160,.5)');q.addColorStop(1,'rgba(30,84,160,0)');g.scale(1,.25);g.fillStyle=q;g.fillRect(0,0,256,256)}
  /* wolken: zelfde vlucht als in 3D */
  const MA=[[96,64],[96,64],[92,61],[98,65],[120,42],[120,42],[150,52],[130,87]],PL=[],DIEP=360;let zaad=11;const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647,NP=klein?12:16;
  for(let i=0;i<NP;i++){const k=i%8;rnd();rnd();const s=.55+rnd()*.75;PL.push({k,s,w:MA[k][0]*s,h:MA[k][1]*s,om:i%3===1,z0:(i+.5)/NP*DIEP,kant:i%2?1:-1,xr:rnd(),yr:rnd(),dr:(rnd()-.5)*.8,ijl:k>5})}

  /* ── wat er op het laptopscherm staat ── */
  const SB=.055;let sv=vel(8,5),sg=sv.getContext('2d'),wis=null,sA=0,sB=0,sc=0,ritT=0;const stZ=vel(8,8),lz=vel(8,8);
  /* letters 'stil' op de achtergrond, in elke kleur te gebruiken */
  let stLet=null;const kleurA=()=>{if(!stA)return;stLet=vel(stA.width,stA.height);const g=stLet.getContext('2d',{willReadFrequently:true});g.drawImage(stA,0,0);const d=g.getImageData(0,0,stLet.width,stLet.height),q=d.data;for(let i=0;i<q.length;i+=4){q[i+3]=q[i];q[i]=q[i+1]=q[i+2]=255}g.putImageData(d,0,0)};
  const mengK=(a,b,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),p=h(a),q=h(b);return`rgb(${p.map((v,i)=>Math.round(lerp(v,q[i],t))).join()})`};let kNu='klei',kVan='klei',kT=1;
  function site(g,k,w,h,p,dt){if(k===0){g.drawImage(jh,0,0,w,h);return true}
    if(k===1){const bh=hoog.width*756/1280;g.drawImage(hoog,0,sc*(hoog.height-bh),hoog.width,bh,0,0,w,h);return true}
    if(k===2){g.save();RT.doek(g,w,staat.still?1.45:ritT,h/(w*756/1280));g.restore();return true}
    if(k===3){const nk=stilKleur(p);if(nk!==kNu){kVan=kNu;kNu=nk;kT=0}kT=Math.min(1,kT+dt*3.2);g.fillStyle=mengK(STILBG[kVan][0],STILBG[kNu][0],kT);g.fillRect(0,0,w,h);if(stLet){lz.width=Math.round(w);lz.height=Math.round(h);const l=lz.getContext('2d');l.drawImage(stLet,0,0,w,h);l.globalCompositeOperation='source-in';l.fillStyle=mengK(STILBG[kVan][1],STILBG[kNu][1],kT);l.fillRect(0,0,w,h);g.drawImage(lz,0,0)}
      const r=clamp((p-.36)/.48),q=kies(stil,r);if(q){const t=n=>g.drawImage(n.i,n.r[0]*w,n.r[1]*h,n.r[2]*w,n.r[3]*h);t(q[0]);if(q[2]>.02&&q[1]!==q[0]){g.globalAlpha=q[2];t(q[1]);g.globalAlpha=1}}if(stV)g.drawImage(stV,0,0,w,h);return true}
    if(!vb)return false;if(k===5){g.fillStyle='#2f83d8';g.fillRect(0,0,w,h);g.drawImage(stZ,0,0,w,h);if(kop3){const kh=h*.82,kb=kh*kop3.width/kop3.height;g.drawImage(kop3,w/2-kb/2,h*.09,kb,kh)}return true}
    g.drawImage(vb.cC,0,0,w,h);return true}
  /* voorbeeld van het formulier bijwerken; bij 3D staat de naam als lichte letters achter de koptelefoon */
  function formBeeld(){if(!vb)return;const u=vb.teken(staat.still?.7:tm);staat.vers=false;if(u!=='N')return;stZ.width=vb.cN.width;stZ.height=vb.cN.height;const m=stZ.getContext('2d',{willReadFrequently:true});m.drawImage(vb.cN,0,0);const d=m.getImageData(0,0,stZ.width,stZ.height),q=d.data;for(let i=0;i<q.length;i+=4){q[i+3]=q[i];q[i]=143;q[i+1]=199;q[i+2]=248}m.putImageData(d,0,0)}
  const pijl=new Path2D('M0 0L0 17.5L5.1 15.1L12.2 12.3Z');
  /* stelt het hele scherm samen: adresbalk, site, wissel tussen sites, muispijl */
  function scherm(br,y,dt){const w=Math.max(64,Math.round(br)),h=Math.round(w*.625);if(Math.abs(sv.width-w)>w*.06||sv.width<w*.98){sv.width=w;sv.height=h}const g=sg,V=sv.width,U=sv.height,bh=U*SB,sh=U-bh,nu=siteOp(KF,y);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingQuality='high';
    if(wis===null){sA=sB=nu;wis=1}if(nu!==sB){if(wis<1)sA=sB;sB=nu;wis=0}if(wis<1){wis=staat.still?1:Math.min(1,wis+dt/.85);if(wis>=1)sA=sB}
    if(sA>3||sB>3)formBeeld();
    const pp=i=>i>=1&&i<=3?clamp((y-KF.sec[i-1][0])/Math.max(1,KF.sec[i-1][1])):0;if(sB===1||sA===1)sc+=(scrolHoog(pp(1))-sc)*(staat.still?1:1-Math.exp(-dt*9));if((sA===2||sB===2)&&!staat.still)ritT+=dt;
    const strook=(i,x0,x1)=>{const v=balk.width/1600;g.drawImage(balk,x0*balk.width,i*55*v,(x1-x0)*balk.width,55*v,x0*V,0,(x1-x0)*V,Math.ceil(bh)+.5)},deel=(k,dy)=>{g.save();g.beginPath();g.rect(0,bh,V,sh);g.clip();g.translate(0,bh+dy);site(g,k,V,sh,pp(k),dt);g.restore()};
    if(wis>=1){deel(sB,0);strook(sB,0,1)}else{const m=glad(wis),q=(1-m)**3;deel(sA,-(1-q)*.25*sh);g.fillStyle=`rgba(0,0,0,${(.45*m).toFixed(3)})`;g.fillRect(0,bh,V,sh);g.save();g.beginPath();g.rect(0,bh+q*sh,V,sh);g.clip();deel(sB,q*sh);g.restore();strook(m<.5?sA:sB,0,1)}
    const mu=staat.still||wis<1?[-1,0]:muisBij(sB,pp(sB));if(mu[0]>-.5){const z=V/1280*1.7;g.save();g.translate(mu[0]*V,bh+(1-mu[1])*sh);g.scale(z,z);g.lineJoin='round';g.lineWidth=2.4;g.strokeStyle='#fff';g.stroke(pijl);g.fillStyle='#0d0d0d';g.fill(pijl);g.restore()}
    return sv}
  /* legt het schermbeeld in perspectief op de laptop; q: vier hoeken in centimeters, l: helderheid */
  let ov=vel(8,8),og=ov.getContext('2d');
  const homo=(p0,p1,p2,p3)=>{const dx1=p1[0]-p2[0],dx2=p3[0]-p2[0],dx3=p0[0]-p1[0]+p2[0]-p3[0],dy1=p1[1]-p2[1],dy2=p3[1]-p2[1],dy3=p0[1]-p1[1]+p2[1]-p3[1],n=dx1*dy2-dx2*dy1,g=(dx3*dy2-dx2*dy3)/n,h=(dx1*dy3-dx3*dy1)/n;return(u,v)=>{const w=g*u+h*v+1;return[((p1[0]-p0[0]+g*p1[0])*u+(p3[0]-p0[0]+h*p3[0])*v+p0[0])/w,((p1[1]-p0[1]+g*p1[1])*u+(p3[1]-p0[1]+h*p3[1])*v+p0[1])/w]}};
  function leg(src,q,l,X,Y,u){const x0=Math.max(0,Math.floor(Math.min(q[0],q[2],q[4],q[6])*u+X)),x1=Math.min(cv.width,Math.ceil(Math.max(q[0],q[2],q[4],q[6])*u+X)),y0=Math.max(0,Math.floor(Math.min(q[1],q[3],q[5],q[7])*u+Y)),y1=Math.min(cv.height,Math.ceil(Math.max(q[1],q[3],q[5],q[7])*u+Y)),w=x1-x0,h=y1-y0;if(w<4||h<4)return;if(ov.width<w||ov.height<h){ov.width=Math.max(ov.width,w+8);ov.height=Math.max(ov.height,h+8)}
    const o=og,pt=i=>[q[i*2]*u+X-x0,q[i*2+1]*u+Y-y0],P=homo(pt(0),pt(1),pt(2),pt(3)),sw=src.width,sh=src.height,scheef=Math.abs(q[1]-q[3])+Math.abs(q[5]-q[7])+Math.abs(q[0]-q[6])+Math.abs(q[2]-q[4]),N=scheef<2.4?5:9,M=scheef<2.4?4:6;o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.clearRect(0,0,w+1,h+1);o.save();
    const a=.42/SCR[0],b=.42/SCR[1],bo=[[a,0],[1-a,0],[1,b],[1,1-b],[1-a,1],[a,1],[0,1-b],[0,b]],hk=[null,[1,0],null,[1,1],null,[0,1],null,[0,0]];o.beginPath();bo.forEach((r,i)=>{const e=P(...r);if(!i)o.moveTo(...e);else if(hk[i-1]&&i%2===0)o.quadraticCurveTo(...P(...hk[i-1]),...e);else o.lineTo(...e)});o.quadraticCurveTo(...P(0,0),...P(a,0));o.closePath();o.clip();o.imageSmoothingQuality='high';
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=P(i/N,j/M),b=P((i+1)/N,j/M),d=P(i/N,(j+1)/M),e=P((i+1)/N,(j+1)/M),cw=sw/N,ch=sh/M,ux=(b[0]-a[0]+e[0]-d[0])/2/cw,uy=(b[1]-a[1]+e[1]-d[1])/2/cw,vx=(d[0]-a[0]+e[0]-b[0])/2/ch,vy=(d[1]-a[1]+e[1]-b[1])/2/ch,rx=i<N-1?1.6:0,ry=j<M-1?1.6:0;
      o.setTransform(ux,uy,vx,vy,(a[0]+b[0]+d[0]+e[0])/4-ux*cw/2-vx*ch/2,(a[1]+b[1]+d[1]+e[1])/4-uy*cw/2-vy*ch/2);o.drawImage(src,i*cw,j*ch,cw+rx,ch+ry,0,0,cw+rx,ch+ry)}
    o.restore();c.globalCompositeOperation='lighter';c.globalAlpha=l;c.drawImage(ov,0,0,w,h,x0,y0,w,h);c.globalAlpha=1;c.globalCompositeOperation='source-over'}

  /* ── elk beeld ── */
  const cur={x:0,y:-30,z:-110,p:.13,sl:0,k:1,f:0};let eerste=true,tm=0,vlucht=0,vv=0,ly=scrollY,mx=0,my=0,sx=0,sy=0,intro=0,mg=vel(8,8),mc=mg.getContext('2d'),vf=0,rust=0;
  const beeldP=f=>f>3&&f<4?3:f>8&&f<9?8:f>13&&f<14?13:f;
  function frame(dt){const st=staat.still,y=scrollY;if(!st)tm+=dt;
    let i=0;while(i<KF.length-2&&y>=KF[i+1].y)i++;const a=KF[i],b=KF[i+1]||a,e=glad(clamp((y-a.y)/Math.max(1,b.y-a.y))),z=lerp(a.z,b.z,e);
    const d={x:lerp(a.s[0],b.s[0],e)*KF.w(z),y:lerp(a.s[1],b.s[1],e)*KF.Z(z),z,p:lerp(a.p,b.p,e),sl:lerp(a.sl[1],b.sl[1],e),f:st?(e<.5?a.f:b.f):lerp(a.f,b.f,e)};
    if(eerste){Object.assign(cur,d);if(!st){cur.y-=14;cur.z*=1.22}eerste=false}
    const k=st?1:1-Math.exp(-dt*(intro<1?2.6:8.5));if(intro<1)intro+=dt/2.4;for(const q in d)cur[q]+=(d[q]-cur[q])*k;if(Math.abs(d.f-cur.f)<.0008)cur.f=d.f;if(Math.abs(cur.f-vf)>1e-4){rich=cur.f>vf?1:-1;rust=0}else rust+=dt;vf=cur.f;
    const kant=a.sl[1]*(1-e)>b.sl[1]*e?a.sl[0]:b.sl[0];if(cur.sl<.12)cur.k=kant;const sluier=cur.k===kant?cur.sl:Math.max(0,cur.sl*(1-Math.abs(d.sl-cur.sl)));
    sx+=(mx-sx)*Math.min(1,dt*4);sy+=(my-sy)*Math.min(1,dt*4);
    vv+=((st?0:(y-ly)*.10)-vv)*(1-Math.exp(-dt*6));ly=y;vlucht+=(st?0:dt*1.5)+Math.max(-9,Math.min(9,vv));
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;const w=cv.width,h=cv.height,wl=LA.width,hl=LA.height,t2=Math.tan(fo/2);la.setTransform(1,0,0,1,0,0);la.globalAlpha=1;
    /* lucht */
    const yaw=Math.min(15,cur.f)/5*TAU*.010+.03*Math.sin(tm*.03)+sx*.02,cy=hl/2-Math.tan(LP-cur.p+sy*.012)/t2*hl/2,cx=wl/2-Math.tan(yaw)/t2*hl/2;la.drawImage(hemel,cx-hx/2,cy-hy/2,hx,hy);
    /* wolken van achter naar voor, laptop ertussen */
    const voorL=-cur.z,zie=cur.y>-KF.Z(cur.z)*.92,asp=W/H,L=[];
    for(const p of PL){const zz=((p.z0-vlucht)%DIEP+DIEP)%DIEP+16;if(zz<30)continue;const vh=KF.Z(zz),vw=vh*asp,voor=zz<voorL-8,yy=-vh*((voor?.40+(p.ijl?.20:0)+.24*clamp((78-voorL)/28):.24)+p.yr*.22)-p.h*.24-(cur.p-.12)*zz*.7,xx=p.kant*(p.xr*.62+.04)*vw+p.dr*tm*.3;
      const bij=clamp(1.5-Math.abs(zz-voorL)/11)*(zie?1:0)*clamp((21+p.w*.34-Math.abs(xx-cur.x))/12),al=(1-bij)*clamp((zz-30)/22)*clamp((DIEP+10-zz)/70)*(p.ijl?.85:1);if(al>.01)L.push({zz,p,xx,yy,al,u:hl/vh})}
    L.sort((a,b)=>b.zz-a.zz);
    const wolk=(g,q)=>{const bw=q.p.w*q.u,bh=q.p.h*q.u,X=wl/2+q.xx*q.u,Y=hl/2-q.yy*q.u;if(Y-bh/2>hl||X+bw/2<0||X-bw/2>wl)return 0;g.globalAlpha=q.al;if(q.p.om){g.setTransform(-1,0,0,1,X,Y);g.drawImage(W8[q.p.k],-bw/2,-bh/2,bw,bh);g.setTransform(1,0,0,1,0,0)}else g.drawImage(W8[q.p.k],X-bw/2,Y-bh/2,bw,bh);g.globalAlpha=1;return 1};
    /* alles achter de laptop */
    const achter=()=>{for(const q of L)if(q.zz>=voorL)wolk(la,q);
      if(sluier>.01){const v=(q,r)=>`rgba(10,58,140,${(q*r).toFixed(3)})`;let g;if(KF.smal){g=la.createLinearGradient(0,0,0,hl);g.addColorStop(.26,v(sluier,.84));g.addColorStop(.62,v(sluier,0))}else{g=cur.k>0?la.createLinearGradient(0,0,wl,0):la.createLinearGradient(wl,0,0,0);g.addColorStop(.10,v(sluier,.84));g.addColorStop(.38,v(sluier,.46));g.addColorStop(.68,v(sluier,0))}la.fillStyle=g;la.fillRect(0,0,wl,hl)}
      const so=.42*clamp((voorL-52)/16);if(zie&&so>.01){const u=hl/KF.Z(cur.z);la.globalAlpha=so;la.drawImage(sch,wl/2+(cur.x-39)*u,hl/2-(cur.y-21-Math.max(0,cur.y)*.2)*u-5*u,76*u,10*u);la.globalAlpha=1}
      c.imageSmoothingQuality='medium';c.drawImage(LA,0,0,w,h)};
    const laptop=()=>{if(!zie)return;const u=h/KF.Z(cur.z),zw=st?0:Math.sin(tm*.8)*.28;
      const fp=beeldP(cur.f),n=kies(B,fp);if(!n)return;/* in rust geen mengbeeld maar één scherp beeld */if(n[0]!==n[1])n[2]=lerp(n[2],Math.round(n[2]),st?1:glad(clamp((rust-.12)/.4)));const x=w/2+(cur.x-VAK[0]/2+sx*.6)*u,yy=h/2-(cur.y+VAK[1]+zw)*u,bw=VAK[0]*u,bh=(VAK[1]+VAK[2])*u;
      /* onderweg twee beelden vloeiend in elkaar */
      const zetB=(g,q,X,Y)=>g.drawImage(q.i,X+q.r[0]*u,Y+q.r[1]*u,q.r[2]*u,q.r[3]*u);
      if(n[2]<.03||n[0]===n[1])zetB(c,n[0],x,yy);else if(n[2]>.97)zetB(c,n[1],x,yy);else{const x0=Math.max(0,Math.floor(x)),y0=Math.max(0,Math.floor(yy)),x1=Math.min(w,Math.ceil(x+bw)),y1=Math.min(h,Math.ceil(yy+bh)),mw=x1-x0,mh=y1-y0;if(mw>1&&mh>1){if(mg.width<mw||mg.height<mh){mg.width=Math.max(mg.width,mw);mg.height=Math.max(mg.height,mh)}mc.globalCompositeOperation='source-over';mc.globalAlpha=1;mc.clearRect(0,0,mw,mh);mc.globalAlpha=1-n[2];zetB(mc,n[0],x-x0,yy-y0);mc.globalCompositeOperation='lighter';mc.globalAlpha=n[2];zetB(mc,n[1],x-x0,yy-y0);c.drawImage(mg,0,0,mw,mh,x0,y0,mw,mh)}}
      /* scherm */
      const p0=n[0],p1=n[1],t=n[2],l=lerp(p0.l||0,p1.l||0,t);if(l>.01&&p0.q&&p1.q&&(p0.l>0||t>.5)&&(p1.l>0||t<.5)){const q=p0.q.map((v,j)=>lerp(p0.l>0?v:p1.q[j],p1.l>0?p1.q[j]:v,t)),br=Math.hypot(q[2]-q[0],q[3]-q[1])*u,hel=clamp(l*1.02);if(br>6)leg(scherm(Math.min(2200,br*1.12),y,dt),q,hel,x,yy,u)}};
    achter();laptop();let vo=0;if(L.some(q=>q.zz<voorL)){lb.setTransform(1,0,0,1,0,0);lb.clearRect(0,0,wl,hl);for(const q of L)if(q.zz<voorL)vo+=wolk(lb,q)}if(vo)c.drawImage(LB,0,0,w,h);
    /* staat alles stil? dan mag het beeld bevriezen op volle scherpte */
    const bw=Math.abs(cur.x-vor[0])+Math.abs(cur.y-vor[1])+Math.abs(cur.z-vor[2])*.3+Math.abs(cur.f-vor[3])*20+Math.abs(sc-vor[4])*400+(wis<1?1:0)+Math.abs(sx-vor[5])*9+(sB===2||(sB===4&&staat.toon==='Motion')?1:0)+(intro<1?1:0)+(open?1:0);vor=[cur.x,cur.y,cur.z,cur.f,sc,sx];stilT=bw<.02?stilT+dt:0}
  let vor=[0,0,0,0,0,0],stilT=0,trap=0,scherpNu=false;const ST=[[1,1],[1,.6],[.82,.6],[.66,.5],[.5,.45]],zetTrap=k=>{[schaal,laagK]=ST[k];maat()};

  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}},{passive:true});
  let last=0,vy=-1;const dlg=$('#kijk'),meetTempo=tempo(4,k=>{trap=k;zetTrap(k)});
  function lus(now){requestAnimationFrame(lus);if(window.__film)return;const raw=(now-last)/1000;last=now;if(dlg.open)return;
    /* traag toestel: onderweg lichter, maar zodra je stopt met scrollen één beeld op volle scherpte */
    if(scherpNu){if(scrollY===vy&&!staat.vers&&Math.abs(mx-sx)<.02&&trap)return;scherpNu=false;if(staat.vers&&scrollY===vy){frame(.016);scherpNu=true;return}zetTrap(trap)}
    if(staat.still&&scrollY===vy&&!vers&&!staat.vers)return;
    if(trap>1&&stilT>.28&&scrollY===vy&&!staat.still){scherpNu=true;zetTrap(0);frame(.001);return}
    vy=scrollY;vers=false;frame(Math.min(.06,raw));if(!staat.still)meetTempo(raw)}
  let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>150||innerWidth>900){rw=innerWidth;rh=innerHeight;maat()}});
  document.fonts?.ready.then(()=>{tekenBalk();staat.vers=true;meet()});
  maat();frame(.001);oud.replaceWith(cv);requestAnimationFrame(t=>{cv.classList.add('aan');last=t;lus(t)});setTimeout(straks,60);
  return{soort:'film',frame,meet,wek(){vers=true},cur,B,K:()=>KF,licht(k){trap=k;zetTrap(k)},get trap(){return trap},get scherpNu(){return scherpNu}}
};

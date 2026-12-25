/* Rondleiding door een berghut. Model, licht en texturen zijn vooraf berekend in Blender; hier loop je er live doorheen. */
window.maakHut=async function({doek,basis,pad,klein,voortgang,fout,HUT}){
  const T=window.THREE,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,glad=t=>t*t*(3-2*t);
  const R=new T.WebGLRenderer({canvas:doek,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
  R.debug.onShaderError=(gl,p,vs,fs)=>{const e=gl.getShaderInfoLog(fs)||gl.getShaderInfoLog(vs);console.error(e);fout&&fout(e)};
  /* zelfde filmcurve als in Blender (AgX), met iets meer contrast */
  T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','uniform vec3 uWB;vec3 CustomToneMapping( vec3 color ){vec3 c=AgXToneMapping(color*uWB);c=pow(max(c,0.),vec3(1.24));float l=dot(c,vec3(.2126,.7152,.0722));return clamp(mix(vec3(l),c,1.16)*1.04,0.,1.);}');
  R.toneMapping=T.CustomToneMapping;R.toneMappingExposure=1;
  /* witbalans: binnen went je oog aan het warme lamplicht, buiten niet */
  const uWB={value:new T.Vector3(1,1,1)};
  /* ── laden ── */
  let gehad=0,totaal=1;const stap=n=>{gehad+=n;voortgang&&voortgang(clamp(gehad/totaal))};
  const nog=async(f,n=3)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(o=>setTimeout(o,500*i))}};
  const haal=u=>nog(async()=>{const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);return r});
  const k=klein?'k':'',an=Math.min(klein?6:12,R.capabilities.getMaxAnisotropy());
  const tex=async(u,o={})=>{const b=await(await haal(u)).blob();let im;try{im=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch{im=await new Promise((ok,nee)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=nee;i.src=URL.createObjectURL(b)})}
    const t=new T.Texture(im);t.flipY=false;t.colorSpace=o.kleur===false?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=o.klem?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=o.mip===false?1:an;t.generateMipmaps=o.mip!==false;t.minFilter=o.mip===false?T.LinearFilter:T.LinearMipmapLinearFilter;/* zodra het plaatje op de grafische chip staat mag de kopie in het werkgeheugen weg */if(im.close)t.onUpdate=()=>{im.close();t.onUpdate=null};t.needsUpdate=true;stap(1);return t};
  const model=async()=>{const r=await haal(pad+'/model.bin?v=3');let b=await r.arrayBuffer();const u=new Uint8Array(b);if(u[0]===31&&u[1]===139)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();stap(6);return b};
  const TN=HUT.tex||['hout','ruit','wol','linnen','kleed','kaart','steen','rots','bordje'];totaal=6+TN.length+3+3+1;
  const lm=[0,1,2].map(i=>tex(`${pad}/m${i}${k}.webp?v=3`,{kleur:false,klem:true,mip:false})),uit=HUT.uitzicht?pad:basis,pn=[0,1,2].map(i=>tex(`${uit}/p${i}${k}.jpg`,{kleur:false,klem:true}));
  /* welk deel vanaf welke plek te zien is, vooraf bekeken; zonder dit bestand wordt gewoon alles getekend */
  const zicht=haal(pad+'/zicht.json?v=3').then(r=>r.json()).catch(()=>null);
  const [buf,bol,L0,L1,L2,p0,p1,p2,...tt]=await Promise.all([nog(model),tex(uit+'/bol.jpg',{kleur:false}),...lm,...pn,...TN.map(n=>tex(`${basis}/${n}${k}.webp`))]),ZICHT=await zicht;
  const LM=[L0,L1,L2],LMAX=[8,8,6],TX=Object.fromEntries(TN.map((n,i)=>[n,tt[i]]));bol.wrapS=T.RepeatWrapping;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.03,400);cam.up.set(0,0,1);
  /* ── uitzicht ── */
  const uL={value:1},HE=`uniform sampler2D p0,p1,p2,bl;vec3 hemel(vec3 d){float az=atan(-d.x,-d.y)/6.2831853,el=asin(clamp(d.z,-1.,1.))*57.29578;vec3 g=texture2D(bl,vec2(az+.5,(90.-el)/180.)).rgb;float v=(42.-el)/73.,u=az*3.+1.5;float i=floor(clamp(u,0.,2.999));float f=clamp((u-i)*(1.-16./RB)+8./RB,0.,1.);vec3 c=i<.5?texture2D(p2,vec2(f,v)).rgb:i<1.5?texture2D(p0,vec2(f,v)).rgb:texture2D(p1,vec2(f,v)).rgb;float m=smoothstep(0.,.05,v)*(1.-smoothstep(.95,1.,v));c=mix(g,c,m);return c*c*6.;}`.replace(/RB/g,'4096.');
  const hu={uWB,p0:{value:p0},p1:{value:p1},p2:{value:p2},bl:{value:bol}};
  const lucht=new T.Mesh(new T.SphereGeometry(200,48,32),new T.ShaderMaterial({uniforms:hu,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}',fragmentShader:HE.replace(/texture2D\((p\d),vec2\(f,v\)\)/g,'textureGrad($1,vec2(f,v),gx,gy)').replace('vec3 c=i<.5','vec2 uc=vec2(az*3.,v),gx=dFdx(uc),gy=dFdy(uc);if(abs(gx.x)+abs(gy.x)>.5){gx=vec2(0.);gy=vec2(0.);}vec3 c=i<.5')+'varying vec3 d;void main(){gl_FragColor=vec4(hemel(normalize(d)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));lucht.renderOrder=1e4;/* als laatste: binnen is er dan bijna niets meer van te tekenen */lucht.frustumCulled=false;sc.add(lucht);
  /* ── model ── */
  const dv=new DataView(buf),kl=dv.getUint32(0,true),K=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,kl)));let o=4+kl;const nv=K.nv,neem=(A,n)=>{const a=new A(buf,o,n);o+=n*A.BYTES_PER_ELEMENT;return a};
  const P=neem(Int16Array,nv*4),N=neem(Int8Array,nv*4),U=neem(Int16Array,nv*2),L=neem(Uint16Array,nv*2),C=neem(Uint8Array,nv*4),I=neem(Uint32Array,K.ni);
  const uT={value:0},uV={value:0},ENV={},groepen={},mats=[];
  const stof=(d)=>{const m=new T.MeshStandardMaterial({roughness:1,metalness:1,lightMap:LM[d.p],lightMapIntensity:1,envMapIntensity:1});LM[d.p].channel=1;const t=TX[d.m];if(t)m.map=t;const bump=t&&!klein&&d.m!=='kaart';
    m.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uV=uV;s.uniforms.uWB=uWB;s.uniforms.uS={value:d.st*255};s.uniforms.uM={value:LMAX[d.p]};
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC;attribute float aM;varying vec4 vC;varying float vM;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;vM=clamp(aM/255.,0.,1.);vW=(modelMatrix*vec4(position,1.)).xyz;');
      let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC;varying float vM;varying vec3 vW;uniform float uT,uV,uS,uM;float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}');
      f=f.replace('#include <map_fragment>',`#include <map_fragment>\nfloat lu=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb*=vC.rgb*uS;`);
      f=f.replace('#include <roughnessmap_fragment>',`float roughnessFactor=vC.a;${d.m==='hout'?'roughnessFactor=clamp(roughnessFactor*(1.28-.62*lu),.12,1.);':''}`).replace('#include <metalnessmap_fragment>','float metalnessFactor=vM;');
      if(bump)f=f.replace('#include <normal_fragment_maps>',`{vec2 q=vMapUv,e=vec2(1./${d.m==='hout'?'3000.':'700.'},0.);float h0=texture2D(map,q).g,hx=texture2D(map,q+dFdx(q)).g-h0,hy=texture2D(map,q+dFdy(q)).g-h0;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec3 g=sign(de)*(hx*r1+hy*r2)*${{hout:'.0014',steen:'.012',rots:'.03',wol:'.0016',linnen:'.001',ruit:'.0016',kleed:'.005',bordje:'.002'}[d.m]||'.001'};normal=normalize(abs(de)*normal-g);}`);
      f=f.replace('#include <lights_fragment_maps>',`{vec4 q=texture2D(lightMap,vLightMapUv);vec3 l=q.rgb*q.rgb*q.rgb*uM*3.14159265;${d.g==='b'&&HUT.vuur?`vec3 vd=vec3(${HUT.vuur.map(v=>v.toFixed(3)).join(',')})-vW;float r2=dot(vd,vd);l+=vec3(1.,.36,.09)*uV*.55*max(0.,dot(normalize(vd),inverseTransformDirection(normal,viewMatrix))*.7+.3)/(.35+r2);l=max(l,0.);`:''}lmV=l;irradiance+=l;
        #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
        #endif
        }`).replace('void main() {','vec3 lmV;void main() {');
      /* spiegeling dooft in donkere hoeken */
      f=f.replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=mix(clamp(.10+dot(lmV,vec3(.33))*.85,0.,1.1),1.,vM*.8);');
      if(d.m==='sneeuw')f=f.replace('#include <normal_fragment_maps>','{vec3 q=floor(vW*260.);float a=hs(q),b=hs(q+7.),c=hs(q+13.);float dd=length(vViewPosition);normal=normalize(normal+(vec3(a,b,c)-.5)*mix(.5,.0,smoothstep(2.,14.,dd)));}').replace('#include <opaque_fragment>','{vec3 q=floor(vW*vec3(90.));float a=hs(q);vec3 v=normalize(cameraPosition-vW);float s=pow(max(0.,sin(a*6283.+dot(v,vec3(37.,51.,29.))*3.)),60.)*step(.968,hs(q+3.))*smoothstep(16.,3.,length(vViewPosition));outgoingLight+=s*.55*vec3(1.,.9,.78)*lmV;}\n#include <opaque_fragment>');
      const D=HUT.ruimte[d.g];if(D)f=f.replace('#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',`reflectVec=inverseTransformDirection(reflectVec,viewMatrix);{vec3 a=(vec3(${D.min})-vW)/reflectVec,b=(vec3(${D.max})-vW)/reflectVec,m=max(a,b);float t=min(min(m.x,m.y),m.z);if(t>0.)reflectVec=vW+reflectVec*t-vec3(${D.p.map(v=>v.toFixed(3)).join(',')});}`));
      s.fragmentShader=f};m.customProgramCacheKey=()=>HUT.id+d.m+d.g+d.p+(klein?'k':'');mats.push([m,d]);return m};
  const v3=a=>new T.Vector3(...a);
  /* glas: spiegelt buitenlucht of de kamer, naar de hoek waarop je kijkt */
  const glasU={...hu,uB:{value:0}},glasM=new T.ShaderMaterial({uniforms:glasU,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:'varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:HE+'uniform float uB;varying vec3 w,n;void main(){vec3 v=normalize(w-cameraPosition),m=normalize(n);float c=abs(dot(v,m));float f=.04+.96*pow(1.-c,5.);vec3 r=reflect(v,m);vec3 k=mix(hemel(r),vec3(.10,.065,.04),uB);gl_FragColor=vec4(k*f*mix(1.,.6,uB),f*.85+.015);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const S=K.s,vachten=[],DEEL=[];
  for(const d of K.d){const g=new T.BufferGeometry(),pb=new T.InterleavedBuffer(P.subarray(d.v*4,(d.v+d.n)*4),4);g.setAttribute('position',new T.InterleavedBufferAttribute(pb,3,0));g.setAttribute('aM',new T.InterleavedBufferAttribute(pb,1,3));g.setAttribute('normal',new T.BufferAttribute(N.subarray(d.v*4,(d.v+d.n)*4),4,true));
    const uv=new Float32Array(d.n*2),u0=d.v*2;for(let i=0;i<d.n*2;i++)uv[i]=U[u0+i]*d.su;g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('uv1',new T.BufferAttribute(L.subarray(u0,u0+d.n*2),2,true));g.setAttribute('aC',new T.BufferAttribute(C.subarray(d.v*4,(d.v+d.n)*4),4,true));
    const ix=I.subarray(d.i,d.i+d.k);g.setIndex(new T.BufferAttribute(d.n<65536?Uint16Array.from(ix):ix.slice(),1));
    if(d.m==='vacht')vachten.push([g,d,DEEL.length]);let m;if(d.m==='glas')m=glasM;else if(d.m==='licht'){m=new T.ShaderMaterial({uniforms:{uWB,uS:{value:d.st*255},uV,uT},vertexShader:'attribute vec4 aC;varying vec3 c;varying vec3 w;uniform float uS;void main(){c=aC.rgb*uS;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec3 c,w;uniform float uV,uT;void main(){float vu=step(length(w-vec3(VUUR)),.6);vec3 k=c*(1.+vu*(uV*1.6+.35*sin(w.x*60.+uT*2.)*sin(w.y*50.-uT*1.7)));gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'.replace('VUUR',(HUT.vuur||[99,99,99]).map(v=>v.toFixed(3)).join(','))})}else m=stof(d);
    const q=new T.Mesh(g,m);q.scale.setScalar(d.s||S);q.name=d.g+'-'+d.m;q.matrixAutoUpdate=false;q.updateMatrix();if(d.m==='glas')q.renderOrder=5;g.computeBoundingBox();DEEL.push([q,new T.Box3(g.boundingBox.min.clone().multiplyScalar(d.s||S),g.boundingBox.max.clone().multiplyScalar(d.s||S)),d]);(groepen[d.g]||(groepen[d.g]=sc.add(new T.Group())&&sc.children[sc.children.length-1])).add(q)}
  /* ── schapenvacht: haren in laagjes ── */
  const NV=klein?11:18;for(const [g,d,di] of vachten){(DEEL[di].haar=[]);for(let i=1;i<=NV;i++){const m=new T.ShaderMaterial({uniforms:{uWB,lm:{value:LM[d.p]},uM:{value:LMAX[d.p]},h:{value:i/NV},uS:{value:d.st*255}},side:T.DoubleSide,vertexShader:`attribute vec4 aC;
#ifndef USE_UV1
attribute vec2 uv1;
#endif
varying vec2 u,l;varying vec3 c;varying float k;uniform float h,uS;void main(){u=uv;l=uv1;c=aC.rgb*uS;vec3 n=normalize(normal);vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec3 kr=vec3(sin(uv.x*46.+uv.y*17.),cos(uv.y*41.-uv.x*23.),-.75)*.42;p+=(n+kr*h*h)*h*.040;k=abs(dot(n,normalize(cameraPosition-p)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform sampler2D lm;uniform float uM,h;varying vec2 u,l;varying vec3 c;varying float k;float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}void main(){vec2 q=u*150.;q+=.9*vec2(sin(u.y*61.),cos(u.x*57.));vec2 i=floor(q),f=fract(q)-.5;float a=hs(i),b=hs(i+17.);f-=(vec2(a,b)-.5)*.5;float r=length(f);if(a*.75+.25<h||r>.52*(1.12-h))discard;vec3 e=texture2D(lm,l).rgb;e=e*e*e*uM;vec3 kl=c*mix(.42,1.12,h)*(.86+.28*b);gl_FragColor=vec4(kl*e*(1.+.35*pow(1.-k,2.)*h),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
      const q=new T.Mesh(g,m);q.scale.setScalar(d.s||S);q.matrixAutoUpdate=false;q.updateMatrix();DEEL[di].haar.push(q);groepen[d.g].add(q)}}
  /* ── vuur, gloed, rook, stof ── */
  const bijkomend=new T.Group();sc.add(bijkomend);
  const vlamM=new T.ShaderMaterial({uniforms:{uT,uWB},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'varying vec2 u;varying float s;void main(){u=uv;s=position.z;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);vec3 d=normalize(vec3((cameraPosition-c.xyz).xy,0.)),x=vec3(-d.y,d.x,0.);vec3 p=c.xyz+x*position.x+vec3(0.,0.,position.y)+d*position.z;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec2 u;varying float s;uniform float uT;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3)*.15;}void main(){float z=s*SEED,t=uT*1.2,y=u.y;vec2 p=u;float wal=b(vec2(p.x*2.6+z*3.,y*1.7-t*1.1))-.5;p.x+=wal*.34*y;
      float zij=smoothstep(.02,.24,p.x)*smoothstep(.98,.76,p.x),hg=(.34+.66*pow(max(0.,sin(3.14159*clamp(p.x,0.,1.))),.7))*(.62+.62*n(vec2(p.x*3.1+z*7.,t*.9)));vec2 q=vec2(p.x*4.2+z*5.,y*2.1-t*1.7);float f=b(q+.55*vec2(b(q*1.6+vec2(3.,-t*.8))-.5,0.))*.80+n(vec2(p.x*10.+z*9.,y*5.-t*3.6))*.22-y/hg*.66+.02;
      float w=smoothstep(.13,.44,f)*zij*smoothstep(0.,.07,y)*(1.-smoothstep(.80,1.,y));float c=smoothstep(.24,.66,f);vec3 k=(mix(vec3(1.30,.17,.010),vec3(2.5,.98,.15),c)*w+vec3(.25,.42,1.1)*.10*smoothstep(.16,.0,y)*w)*STERK;gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace('SEED',HUT.vlam?'410.':'37.').replace('STERK',(HUT.vlamk||1).toFixed(2))});
  if(HUT.vuur)for(const z of HUT.vlam||[-.06,.0,.07]){const g=new T.PlaneGeometry(.36,.30);g.translate(0,.15,z);const m=new T.Mesh(g,vlamM);m.position.set(HUT.vuur[0],HUT.vuur[1],HUT.vuur[2]-.03);m.renderOrder=3;m.frustumCulled=false;bijkomend.add(m)}
  /* donkere strips achter naden, tegen lichte kiertjes tussen vloer en wand */
  for(const [x0,y0,z0,x1,y1,z1] of HUT.dicht||[]){const m=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),new T.MeshBasicMaterial({color:0x170c06,toneMapped:false}));m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);bijkomend.add(m)}
  /* houtblokken als donkere vormen voor de vlammen */
  for(const [x,y,z,l,a,d] of HUT.blok||[]){const m=new T.Mesh(new T.CylinderGeometry(d*.9,d,l,11),new T.MeshBasicMaterial({color:0x140907,toneMapped:false}));m.position.set(x,y,z);m.rotation.x=a;bijkomend.add(m)}
  const gc=document.createElement('canvas');gc.width=gc.height=128;{const g=gc.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=16;i++){const t=i/16;q.addColorStop(t,`rgba(255,255,255,${(Math.pow(1-t,2.6)).toFixed(4)})`)}g.fillStyle=q;g.fillRect(0,0,128,128)}const gT=new T.CanvasTexture(gc);
  const gloeden=[];for(const [x,y,z,st,gr,kl,fl] of HUT.gloed||[]){const m=new T.Sprite(new T.SpriteMaterial({map:gT,color:new T.Color(...(kl||[1,.62,.30])),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:st,toneMapped:false}));m.scale.setScalar(gr);m.position.set(x,y,z);m.renderOrder=6;bijkomend.add(m);gloeden.push([m,st,fl||0,new T.Vector3(x,y,z)])}
  const rook=[];if(HUT.schoorsteen)for(let i=0;i<(klein?7:11);i++){const m=new T.Sprite(new T.SpriteMaterial({map:gT,color:new T.Color(.82,.76,.74),transparent:true,depthWrite:false,opacity:0,toneMapped:false}));m.renderOrder=4;bijkomend.add(m);rook.push([m,i/(klein?7:11)])}
  let stofjes=null;if(HUT.stof){const n=klein?50:110,g=new T.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)a[i*3+j]=lerp(HUT.stof[0][j],HUT.stof[1][j],Math.random());g.setAttribute('position',new T.BufferAttribute(a,3));stofjes=new T.Points(g,new T.ShaderMaterial({uniforms:{uT,px:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'uniform float uT,px;varying float a;void main(){vec3 p=position;float s=dot(position,vec3(13.1,7.7,3.3));p+=.12*vec3(sin(uT*.13+s),cos(uT*.11+s*1.7),sin(uT*.09+s*2.3));vec4 q=viewMatrix*vec4(p,1.);a=.35+.35*sin(uT*.7+s*5.);gl_PointSize=clamp(px*.0065/-q.z,1.,5.);gl_Position=projectionMatrix*q;}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.82,.58)*a*smoothstep(.5,.1,r)*.5,1.);}'}));stofjes.frustumCulled=false;bijkomend.add(stofjes)}
  /* ── spiegelproeven per ruimte ── */
  const pm=new T.PMREMGenerator(R);pm.compileCubemapShader();{const s2=new T.Scene();s2.add(lucht.clone());ENV.u=pm.fromScene(s2,0,.1,300).texture}
  for(const [m,d] of mats){m.envMap=ENV.u;m.envMapIntensity=d.g==='u'?.55:.9}
  for(const g in HUT.ruimte){const rt=new T.WebGLCubeRenderTarget(klein?128:256,{type:T.HalfFloatType}),cc=new T.CubeCamera(.04,300,rt);cc.position.set(...HUT.ruimte[g].p);bijkomend.visible=false;cc.update(R,sc);bijkomend.visible=true;ENV[g]=pm.fromCubemap(rt.texture).texture;rt.dispose()}
  for(const [m,d] of mats){m.envMap=ENV[d.g]||(d.g.startsWith('deur')?ENV.b:0)||ENV.u;m.envMapIntensity=d.g==='u'?.55:1;m.needsUpdate=true}pm.dispose();
  /* ── deuren ── */
  const deuren=(HUT.deuren||[]).map(q=>{const g=groepen[q.g];if(!g)return null;const o=new T.Group();sc.remove(g);g.position.set(-q.as[0],-q.as[1],0);o.add(g);o.position.set(q.as[0],q.as[1],0);sc.add(o);return[o,q.hoek*Math.PI/180]}).filter(Boolean);
  /* zichtlijst per plek op de route, uitgepakt tot een snelle tabel */
  const ZN=ZICHT?.d?.length===DEEL.length?ZICHT.n:0,open_=l=>{const a=new Uint8Array(ZN+1);for(let i=0;i<l.length;i+=2)a.fill(1,l[i],l[i+1]);return a},ZT=ZN?ZICHT.d.map(open_):null,ZL=ZN?open_(ZICHT.lucht):null;let zp=-1,zichtAan=true;
  const zetZicht=(s,x,y,z)=>{const p=ZN&&zichtAan?Math.round(clamp(s/LEN)*ZN):-2;if(p===zp&&p!==-2)return;zp=p;doelK.set(x,y,z);DEEL.forEach((e,i)=>{const [q,doos,d]=e,aan=p<0||ZT[i][p]===1;q.visible=aan;if(e.haar)for(const h of e.haar)h.visible=aan;/* dichtbij eerst: wat erachter ligt hoeft dan niet berekend te worden */if(d.m!=='glas')q.renderOrder=Math.floor(doos.distanceToPoint(doelK)*.7)});lucht.visible=p<0||ZL[p]===1};
  const zetDeur=dicht=>{for(const [o,h] of deuren)o.rotation.z=-h*dicht};
  const {LEN,wg,stand,extra}=maakRoute(HUT);
  let W=1,H=1,dpr=1,tijd=0,blikX=0,blikY=0;const doelK=new T.Vector3();
  const maat=(w,h,d)=>{W=w;H=h;dpr=d;R.setPixelRatio(d);R.setSize(w,h,false);cam.aspect=w/h;if(stofjes)stofjes.material.uniforms.px.value=h*d};
  function teken(s,dt,adem=1){tijd+=dt;uT.value=tijd;uV.value=.16*Math.sin(tijd*9.1)+.12*Math.sin(tijd*13.7+1)+.10*Math.sin(tijd*5.3+2)+.08*Math.sin(tijd*23.);
    const k=stand(s),q=extra(s),a=W/H,x=k.x,y=k.y,z=k.z+.006*Math.sin(tijd*.9)*adem,w=k.w+q.zij*clamp((a-1)/.6)+blikX+.004*Math.sin(tijd*.41)*adem,p=clamp(k.p+blikY+.003*Math.sin(tijd*.53)*adem,-1.3,1.3);
    /* staand scherm: iets wijder kijken */
    const f=q.f;let fv=f;if(a<1){const hf=2*Math.atan(Math.tan(f*Math.PI/360)*lerp(1.18,.92,clamp((a-.45)/.55)));fv=clamp(2*Math.atan(Math.tan(hf/2)/Math.max(a,.62))*180/Math.PI,f,84)}
    cam.fov=fv;cam.position.set(x,y,z);doelK.set(x+Math.cos(w)*Math.cos(p),y+Math.sin(w)*Math.cos(p),z+Math.sin(p));cam.lookAt(doelK);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    zetDeur(1-q.deur);zetZicht(s,x,y,z);R.toneMappingExposure=q.e;uWB.value.set(1-.15*q.wb,1,1+.27*q.wb);const bin=y>.0;glasU.uB.value=bin?1:0;
    for(const [m,st,fl,q] of gloeden){m.material.opacity=st*(1+fl*uV.value*1.4);const e=cam.position.distanceTo(q);m.position.copy(q).addScaledVector(doelK.copy(cam.position).sub(q).normalize(),Math.min(.09,e*.3))}
    for(const [m,f0] of rook){const t=(tijd*.055+f0)%1,sch=HUT.schoorsteen;m.position.set(sch[0]+t*t*2.6+.12*Math.sin(tijd*.5+f0*20),sch[1]+t*.9,sch[2]+t*3.4);m.scale.setScalar(.25+t*1.9);m.material.opacity=.30*Math.sin(Math.min(1,t*5)*1.57)*(1-t)**1.6}
    R.render(sc,cam)}
  /* alles één keer tekenen op een piepklein doek: shaders en geometrie staan dan klaar en het scrollen hapert niet bij een nieuwe kamer */
  {const los=[];sc.traverse(o=>{if(o.frustumCulled){o.frustumCulled=false;los.push(o)}});R.setPixelRatio(1);R.setSize(8,8,false);cam.position.set(...HUT.ruimte[Object.keys(HUT.ruimte)[0]].p);cam.lookAt(0,9,1);cam.updateMatrixWorld();try{await R.compileAsync?.(sc,cam)}catch{}R.render(sc,cam);for(const o of los)o.frustumCulled=true}
  return{set zichtAan(v){zichtAan=v;zp=-1},T,R,sc,cam,zetDeur,groepen,mats,glasU,uT,uV,uWB,LEN,wg,teken,maat,stand,kijk(x,y){blikX=x;blikY=y},get tijd(){return tijd},K,ENV}
};

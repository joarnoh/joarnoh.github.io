/* Eigen laptopontwerp van JH Studio, live in 3D. Eenheid: 1 = 1 cm. Oorsprong: midden onderkant, voorkant = +z */
async function maakLaptop(T,{bin,ao,toetsen,scherm,bron}){
  const tk=atob((await(await fetch(bin)).json()).laptop),buf=Uint8Array.from(tk,c=>c.charCodeAt(0)).buffer,dv=new DataView(buf),jl=dv.getUint32(0,true),kop=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,jl))),K=kop.k,B0=8+jl;
  const u={uA:{value:0},uAO:{value:ao},uTo:{value:toetsen},uS:{value:scherm},uCam:{value:new T.Vector3()},uCamK:{value:new T.Vector3()},uHel:{value:0},uKB:{value:new T.Vector4(K.kb[0],-K.kb[1],K.kb[2],K.kb[3])},uSp:{value:new T.Vector4(K.spk[0],-K.spk[1],K.spk[2],K.spk[3])},uSc:{value:new T.Vector4(K.scr[0],K.scr[1],K.scr[2],K.scr[3])},uAs:{value:new T.Vector2(K.AY,K.AZ)},uD:{value:new T.Vector3(K.W,K.D,K.TB)},uLD:{value:K.LD},uGrijs:{value:.72}};
  const GEM=`varying vec3 vP;varying vec3 vNl;uniform float uA,uHel,uLD,uGrijs;uniform sampler2D uAO,uTo,uS;uniform vec3 uCam,uCamK,uD;uniform vec4 uKB,uSp,uSc;uniform vec2 uAs;
  float ruisje(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  /* deel van de hemel dat de klep afdekt */
  float klepF(vec3 p){float s=p.z-uAs.x,c=cos(uA),n=sin(uA);float x=-s+uLD*c,y=max(.05,uLD*n-(p.y-uAs.y));float F=.5*(1.+x/sqrt(x*x+y*y));float zij=smoothstep(uD.x*.5+4.,uD.x*.5-9.,abs(p.x))*.75+.25;return clamp(F*zij,0.,1.);}
  /* wat ziet een weerkaatste straal: het scherm of de lucht? */
  vec4 klepR(vec3 p,vec3 r,float ruw){vec3 A=vec3(0.,uAs.y,uAs.x),d=vec3(0.,sin(uA),cos(uA)),n=vec3(0.,-cos(uA),sin(uA));float rn=dot(r,n);if(rn>-.001)return vec4(0.);float t=dot(A-p,n)/rn;if(t<0.)return vec4(0.);vec3 q=p+r*t;float l=dot(q-A,d);float z=ruw*3.5+.05;
    float in_=smoothstep(uD.x*.5+z,uD.x*.5-z,abs(q.x))*smoothstep(-z,z,l)*smoothstep(uLD+z,uLD-z,l);vec2 uv=vec2(q.x/uSc.x+.5,(l-uSc.z)/uSc.y+.5);float b=ruw*.09+.004;float sc=smoothstep(-b,b,uv.x)*smoothstep(1.+b,1.-b,uv.x)*smoothstep(-b,b,uv.y)*smoothstep(1.+b,1.-b,uv.y);
    vec3 c=textureLod(uS,clamp(uv,.02,.98),clamp(1.+ruw*13.,0.,6.5)).rgb;c=c*c*sc*uHel*1.15;return vec4(c+.004,in_);}
  `;
  const VS=s=>s.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vNl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vNl=normal;');
  function patch(m,soort){m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=VS(s.vertexShader);let f=s.fragmentShader.replace('#include <common>','#include <common>\n'+GEM);
      const glas=soort==='glas'||soort==='glans',deck=soort!=='klep'&&!glas;
      if(soort==='toets')f=f.replace('#include <emissivemap_fragment>',`{vec2 k=vec2((vP.x-uKB.x)/uKB.z+.5,.5-(vP.z-uKB.y)/uKB.w);if(vNl.y>.7){float l=texture2D(uTo,k).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62),l*.9);totalEmissiveRadiance+=vec3(.92,.91,.88)*l*.26;}}`);
      if(soort==='put')f=f.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(.2,.2,.2)*.035;');
      if(soort==='alu')f=f.replace('#include <color_fragment>',`{vec2 q=vec2(vP.x-uSp.x,vP.z-uSp.y);if(vNl.y>.6&&vP.y>.8&&abs(q.x)<uSp.z*.5-.2&&abs(q.y)<uSp.w*.5-.07){vec2 g=q*vec2(6.4,6.4);g.x+=step(1.,mod(floor(g.y+100.),2.))*.5;vec2 h=fract(g)-.5;float a=length(h),w=fwidth(a)*1.2+.02;float gat=smoothstep(.31+w,.31-w,a)*smoothstep(1.2,.25,fwidth(g.x));float ver=smoothstep(.2,1.1,fwidth(g.x))*.32;diffuseColor.rgb*=1.-max(gat*.97,ver);}}`);
      f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${soort==='alu'||soort==='klep'||soort==='pad'?'{/* de korrel vervaagt zodra hij kleiner is dan een beeldpunt, anders gaat hij glinsteren */float fk=clamp(1.6-length(fwidth(vP))*34.,0.,1.);roughnessFactor*=1.+fk*(.12*ruisje(floor(vP.xz*34.)+floor(vP.y*34.))-.06);}':''}`);
      const V=`vec3 Vl=normalize(vP-uCam);vec3 Nl=normalize(vNl);vec3 Rl=reflect(Vl,Nl);`;
      if(deck)f=f.replace('#include <lights_fragment_end>',`{${V}float bo=smoothstep(-.2,.5,Nl.y);float ao=vP.y>.78?texture2D(uAO,vec2(vP.x/uD.x+.5,.5-vP.z/uD.y)).r*1.05:1.;ao=mix(1.,min(1.,ao),smoothstep(-.3,.2,Nl.y));ao*=ao;float F=klepF(vP)*bo;
        vec3 gem=textureLod(uS,vec2(.5,.45),9.).rgb;gem=gem*gem*uHel;
        iblIrradiance*=(1.-F)*ao;iblIrradiance+=gem*F*ao*2.6;irradiance*=ao;
        vec4 kr=klepR(vP,Rl,material.roughness);radiance*=mix(1.,ao,.85);radiance=mix(radiance,kr.rgb*ao,kr.a);}\n#include <lights_fragment_end>`);
      if(glas)f=f.replace('#include <lights_fragment_end>',`{ /* spiegelt het toetsenbord zacht in het glas */
        vec3 A=vec3(0.,uAs.y,uAs.x);float c=cos(uA),n=sin(uA);vec3 Vl=normalize(vP-uCamK);vec3 P=vP,N=normalize(vNl);vec3 R=reflect(Vl,N);
        vec3 p2=vec3(P.x,P.y*c+P.z*n,-P.y*n+P.z*c)+A;vec3 r2=vec3(R.x,R.y*c+R.z*n,-R.y*n+R.z*c);
        if(r2.y<-.001){float t=(uD.z-p2.y)/r2.y;vec3 q=p2+r2*t;float in_=smoothstep(uD.x*.5+.3,uD.x*.5-.3,abs(q.x))*smoothstep(uD.y*.5+.3,uD.y*.5-.3,q.z);radiance=mix(radiance,vec3(.02,.022,.026),in_);}}\n#include <lights_fragment_end>`);
      if(soort==='glans')f=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(1.35))*.26;').replace('vec3 totalSpecular','reflectedLight.directSpecular*=0.;vec3 totalSpecular');
      f=f.replace('#include <opaque_fragment>',`#include <opaque_fragment>\n${soort==='toets'?'':'{float l=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(l)*vec3(.985,1.,1.02),uGrijs);}'}`);
      s.fragmentShader=f};m.customProgramCacheKey=()=>'jh-'+soort;return m}
  const std=(c,me,ro,e)=>new T.MeshStandardMaterial({color:new T.Color().setRGB(...c),metalness:me,roughness:ro,...e});
  const mat={vast:{alu:patch(std([.086,.088,.094],1,.37),'alu'),fase:patch(std([.30,.31,.33],1,.20),'fase'),put:patch(std([.006,.006,.007],0,.7),'put'),gat:patch(std([.004,.004,.005],.2,.5),'gat'),toets:patch(std([.012,.0125,.0135],0,.5),'toets'),pad:patch(std([.092,.094,.101],1,.30),'pad'),zwart:patch(std([.05,.052,.056],1,.34),'zw')},
    klep:{alu:patch(std([.086,.088,.094],1,.37),'klep'),glas:patch(std([.0015,.0015,.002],0,.05),'glas'),logo:patch(std([.80,.82,.85],1,.13),'klep'),gat:std([.01,.014,.03],.3,.15),zwart:patch(std([.05,.052,.056],1,.34),'klep')}};
  const groep=new T.Group(),klep=new T.Group();groep.add(klep);klep.position.set(0,K.AZ,K.AY);
  for(const d of kop.d){const g=new T.BufferGeometry(),o=B0+d.o,p=new Int16Array(buf,o,d.v*4),n=new Int8Array(buf,o+d.v*8,d.v*4),ix=new Uint16Array(buf,o+d.v*12,d.i),pf=new Float32Array(d.v*3);for(let i=0;i<d.v;i++)for(let j=0;j<3;j++)pf[i*3+j]=p[i*4+j]*K.S;
    g.setAttribute('position',new T.BufferAttribute(pf,3));g.setAttribute('normal',new T.BufferAttribute(n,4,true));g.setIndex(new T.BufferAttribute(ix.slice(0,d.n),1));const m=new T.Mesh(g,mat[d.g][d.m]);m.castShadow=true;m.receiveShadow=d.m!=='put'||true;m.name=d.g+'-'+d.m;(d.g==='klep'?klep:groep).add(m)}
  /* beeld op het scherm */
  const [sw,sh,sz,sy]=K.scr,pg=new T.PlaneGeometry(sw,sh,1,1);pg.rotateX(Math.PI/2);
  const beeld=new T.Mesh(pg,new T.ShaderMaterial({uniforms:{...bron.u,uHel:u.uHel,uK:{value:new T.Vector2(sw,sh)}},vertexShader:'varying vec2 v;varying vec3 q;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);q=normalize(normalMatrix*vec3(0.,-1.,0.))*vec3(1.);vec3 e=normalize(-m.xyz);q.x=abs(dot(q,e));gl_Position=projectionMatrix*m;}',
    fragmentShader:bron.glsl+`uniform float uHel;uniform vec2 uK;varying vec2 v;varying vec3 q;void main(){vec2 a=dFdx(v),b=dFdy(v),p=abs(v-.5)*uK,h=uK*.5-.42,d=max(p-h,0.);float r=length(d)-.42,w=max(length(a*uK),length(b*uK)),m=clamp(.5-r/w,0.,1.);if(m<.01)discard;vec3 c=scherm(v,a,b);c*=mix(.72,1.,smoothstep(.1,.75,q.x));gl_FragColor=vec4(c*uHel*m,1.);}`,toneMapped:false}));
  beeld.position.set(0,sy-.012,sz);klep.add(beeld);
  const glans=patch(new T.MeshStandardMaterial({color:0,metalness:0,roughness:.05,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),'glans'),gp=new T.Mesh(pg,glans);gp.position.set(0,sy-.022,sz);/* normaal naar buiten */klep.add(gp);
  const inv=new T.Matrix4();
  return{groep,klep,K,u,mat,beeld,glans,
    open(g){const a=g*Math.PI/180;u.uA.value=a;klep.rotation.x=-a},
    voor(cam){groep.updateMatrixWorld();inv.copy(groep.matrixWorld).invert();u.uCam.value.copy(cam.position).applyMatrix4(inv);inv.copy(klep.matrixWorld).invert();u.uCamK.value.copy(cam.position).applyMatrix4(inv)}}
}

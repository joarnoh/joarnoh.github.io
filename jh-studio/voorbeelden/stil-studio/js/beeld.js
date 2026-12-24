/* Laatste stap op de videokaart: zachte gloed rond felle randen, ACES-filmkleuren, lichte vignet en korrel. */
import * as T from 'three';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function nabewerking(R,{gloed=.10,monsters=4}={}){
  const c=new T.OrthographicCamera(-1,1,1,-1,0,1),s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;s.add(q);
  const sh=(f,un)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false});
  const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter},basis=new T.WebGLRenderTarget(2,2,{...o,samples:monsters}),a=new T.WebGLRenderTarget(2,2,{...o,depthBuffer:false}),b=a.clone();
  const helder=sh('uniform sampler2D t;void main(){vec3 k=min(texture2D(t,u).rgb,vec3(12.));float l=max(k.r,max(k.g,k.b));gl_FragColor=vec4(k*smoothstep(.9,2.2,l),1.);}',{t:{value:null}});
  const waas=sh('uniform sampler2D t;uniform vec2 d;void main(){vec4 k=texture2D(t,u)*.1633;float w[4];w[0]=.1531;w[1]=.1224;w[2]=.0918;w[3]=.0510;for(int i=0;i<4;i++){vec2 e=d*(float(i)*2.+1.5);k+=(texture2D(t,u+e)+texture2D(t,u-e))*w[i];}gl_FragColor=k;}',{t:{value:null},d:{value:new T.Vector2}});
  const eind=sh(`uniform sampler2D t,g;uniform float sterk,licht,tijd,vig,korrel,snede;uniform vec2 px;
vec3 pak(vec2 p){vec3 c=texture2D(t,p).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 aces(vec3 v){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*(v/.6);v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(B*v,0.,1.);}
void main(){vec3 m=pak(u),n1=pak(u+vec2(px.x,0.)),n2=pak(u-vec2(px.x,0.)),n3=pak(u+vec2(0.,px.y)),n4=pak(u-vec2(0.,px.y));vec3 lo=min(m,min(min(n1,n2),min(n3,n4))),hi=max(m,max(max(n1,n2),max(n3,n4)));m=clamp(m+(m*4.-n1-n2-n3-n4)*snede,lo,hi);vec3 c=m/max(.004,1.-max(m.r,max(m.g,m.b)))+texture2D(g,u).rgb*sterk;vec2 p=u-.5;c*=licht*(1.-vig*dot(p,p));c=aces(c);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));float n=fract(sin(dot(u*917.3+tijd,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)*korrel,1.);}`,{t:{value:null},g:{value:null},sterk:{value:gloed},licht:{value:1},tijd:{value:0},vig:{value:.5},korrel:{value:.008},snede:{value:.2},px:{value:new T.Vector2}});
  const teken=(m,doel)=>{q.material=m;R.setRenderTarget(doel);R.render(s,c)};
  /* stapelen */
  const los=new T.WebGLRenderTarget(2,2,o),som=new T.WebGLRenderTarget(2,2,{...o,depthBuffer:false}),uitk=new T.WebGLRenderTarget(2,2,{...o,depthBuffer:false});
  const tel=sh('uniform sampler2D t;uniform float k;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(60.));gl_FragColor=vec4(c/(1.+max(c.r,max(c.g,c.b))),k);}',{t:{value:los.texture},k:{value:1}});tel.transparent=true;tel.blending=T.CustomBlending;tel.blendSrc=T.SrcAlphaFactor;tel.blendDst=T.OneMinusSrcAlphaFactor;
  const terug=sh('uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(c/max(.004,1.-max(c.r,max(c.g,c.b))),1.);}',{t:{value:som.texture}});let vol=[0,0];
  return{basis,los,eind,teken,maat(w,h,W,H){basis.setSize(w,h);const s=Math.max(1,H/360);a.setSize(Math.ceil(W/s),Math.ceil(H/s));b.setSize(a.width,a.height);vol=[W,H]},
    /* i-de opname erbij; het gemiddelde is direct zichtbaar */
    stapel(i){if(los.width!==vol[0]||los.height!==vol[1]){los.setSize(...vol);som.setSize(...vol);uitk.setSize(...vol)}return los},
    tel(i){tel.uniforms.k.value=1/(i+1);const c=R.autoClear;R.autoClear=false;teken(tel,som);R.autoClear=c;teken(terug,uitk);return uitk.texture},
    af(bron,doel=null,snede=.2){const im=bron.image;eind.uniforms.px.value.set(1/im.width,1/im.height);eind.uniforms.snede.value=snede;helder.uniforms.t.value=bron;teken(helder,a);for(const k of[1,2.6]){waas.uniforms.t.value=a.texture;waas.uniforms.d.value.set(k/a.width,0);teken(waas,b);waas.uniforms.t.value=b.texture;waas.uniforms.d.value.set(0,k/a.height);teken(waas,a)}eind.uniforms.t.value=bron;eind.uniforms.g.value=a.texture;teken(eind,doel);R.setRenderTarget(null)}}}

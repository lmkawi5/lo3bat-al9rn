/* Emoji Secret - 3D level map engine (Three.js r128, loaded from three.min.js).
   The scene code (road, islands, trees, temples, volcano, space world, planets, aliens...) is the approved prototype; this file only wraps it so the game can
   create it inside any element, pause it when the map is hidden and ask where a stage is on screen.
   ESMap3D.create(container, {total}) -> engine   (throws if WebGL / Three.js is not available: map.js then shows the plain grid map) */
(function () {
"use strict";
function create(container, opts) {
opts = opts || {};
if (!window.THREE) throw new Error("no three");
const LOWMEM=!!((navigator.deviceMemory&&navigator.deviceMemory<=3)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4));
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=c=>new THREE.Color(c);
let seed=7;const R=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};
let TOTAL=Math.max(5,opts.total|0||1876);const STEP=5,PER=5;          /* STEP: المسافة بين مرحلتين، PER: مراحل فكل قطعة */
/* 8 مناطق من لتحت للفوق، بحال التصويرة: [الاسم، العشب، الصخر، لون السما تحت، لون السما فوق] */
const WORLDS=[['قرية الربيع',0x5f9e34,0x6e5138,0x5a72b8,0x2c3a78],['مرج الكشك',0x4f9440,0x625040,0x5b6cb0,0x2a3472],
['المعابد',0x6a8c3a,0x7a5e34,0x5c66a6,0x28306a],['البركان',0x332422,0x4a2c24,0x4a2c50,0x140c2a],['الثلج',0xdfeafc,0x4c5c8c,0x566cb4,0x232e70],
['حديقة الكريستال',0x2f7a8c,0x3a4470,0x4c5cae,0x1e2466],['المدينة البنفسجية',0x4c4478,0x3c2c58,0x4a4696,0x1a1652],['قصر النجوم',0x484a8c,0x453a72,0x1c1650,0x03020f]];
let ZONE=Math.ceil(TOTAL/WORLDS.length);const zoneOf=i=>Math.max(0,Math.min(WORLDS.length-1,Math.floor(i/ZONE))),worldOf=i=>WORLDS[zoneOf(i)];

/* ===== renderer ===== */
const renderer=new THREE.WebGLRenderer({antialias:!LOWMEM,alpha:true,powerPreference:'high-performance'});
let LOW=(function(){try{var v=localStorage.getItem('es_fx');return v==='low'||(v!=='high'&&localStorage.getItem('es_fxauto')==='low')||(v!=='high'&&LOWMEM)}catch(e){return LOWMEM}})();
const DPR=function(){var d=window.devicePixelRatio||1;return LOW?Math.min(d,1.25):Math.min(d,2)};
renderer.setPixelRatio(DPR());renderer.outputEncoding=THREE.sRGBEncoding;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
if(!renderer.getContext())throw new Error("no webgl");
renderer.domElement.className="mp3-canvas";container.prepend(renderer.domElement);
const starsEl=document.createElement("div");starsEl.className="mp3-stars";
{let s="";for(let i=0;i<70;i++)s+="radial-gradient("+(1+i%2)+"px "+(1+i%2)+"px at "+((i*37.7)%100)+"% "+((i*i*7.3)%46)+"%,#fff,#fff0),";starsEl.style.backgroundImage=s.slice(0,-1)}
container.prepend(starsEl);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(WORLDS[0][3],55,130);
const cam=new THREE.PerspectiveCamera(50,.53,.5,200);
scene.add(new THREE.HemisphereLight(0xaabbff,0x50363c,.72));
const sun=new THREE.DirectionalLight(0xffd9a0,1.15);sun.castShadow=true;sun.shadow.mapSize.set(LOWMEM?1024:2048,LOWMEM?1024:2048);sun.shadow.bias=-.001;
Object.assign(sun.shadow.camera,{left:-25,right:25,top:35,bottom:-35,near:1,far:90});scene.add(sun,sun.target);
const rim=new THREE.DirectionalLight(0x8c78ff,.6);rim.position.set(14,6,-40);scene.add(rim);
function applyQuality(){renderer.setPixelRatio(DPR());renderer.shadowMap.enabled=!LOW;sun.castShadow=!LOW;scene.fog.near=LOW?38:55;scene.fog.far=LOW?95:130;
 scene.traverse(function(o){if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){m.needsUpdate=true})}});
 if(typeof W!=='undefined'&&W){renderer.setSize(W,H,false)}dirty=true}


/* ===== أداة التجميع: بزاف ديال الأشكال = مجسم واحد ===== */
const litMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}),glowMat=new THREE.MeshBasicMaterial({vertexColors:true}),
 leafMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide});
const dummy=new THREE.Object3D(),empty=()=>({p:[],n:[],c:[]});
let buf,OWN=false;
function put(geo,color,pos,scale=V(1,1,1),rot=[0,0,0],to='lit'){
 const g=geo.index?geo.toNonIndexed():geo.clone();
 dummy.position.copy(pos);dummy.scale.copy(scale);dummy.rotation.set(...rot);dummy.updateMatrix();g.applyMatrix4(dummy.matrix);
 const p=g.attributes.position,n=g.attributes.normal,c=C(color).convertSRGBToLinear(),b=buf[to];
 for(let i=0;i<p.count;i++){b.p.push(p.getX(i),p.getY(i),p.getZ(i));b.n.push(n.getX(i),n.getY(i),n.getZ(i));b.c.push(c.r,c.g,c.b)}
 g.dispose()}
function build(fn){buf={lit:empty(),glow:empty(),leaf:empty()};fn();const group=new THREE.Group();
 for(const k in buf){const b=buf[k];if(!b.p.length)continue;const g=new THREE.BufferGeometry();
  [['position',b.p],['normal',b.n],['color',b.c]].forEach(a=>g.setAttribute(a[0],new THREE.Float32BufferAttribute(a[1],3)));
  const m=new THREE.Mesh(g,k==='lit'?litMat:k==='leaf'?leafMat:glowMat);m.castShadow=k!=='glow';m.receiveShadow=k==='lit';m.userData.own=OWN;group.add(m)}
 return group}
const box=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(1,1,1,14),hex=new THREE.CylinderGeometry(.85,1,1,6),
 roof=new THREE.ConeGeometry(1,1,4),ball=new THREE.IcosahedronGeometry(1,1),leafGeo=new THREE.OctahedronGeometry(1),
 cliff=new THREE.CylinderGeometry(1,.3,1,11,5).toNonIndexed();
{const p=cliff.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=y>.45?1:1+.2*Math.sin(x*9+y*23)*Math.cos(z*7+y*11);p.setXYZ(i,x*k,y,z*k)}cliff.computeVertexNormals()}

/* =====================  الشجرة  =====================
   جذور + جذع بقشرة محفرة + أغصان وفروع + ورقات بشكل ديال الورقة (براس وعرق فالوسط)
   + أزهار بخمس بتلات (الشجرة الوردية) + تفاح (الشجرة الخضرا) */
/* ورقة: مطوية على العرق ديالها، طولها 1 */
const leafShape=(()=>{const P=[[0,0,0],[.27,.09,.28],[.24,.1,.62],[0,.02,1],[-.24,.1,.62],[-.27,.09,.28],[0,0,.34],[0,0,.68]];
 const F=[0,6,1, 1,6,7, 1,7,2, 2,7,3, 0,5,6, 5,7,6, 5,4,7, 4,3,7];
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(F.flatMap(i=>P[i]),3));g.computeVertexNormals();return g})();
const UP=V(0,1,0),FWD=V(0,0,1),eu=new THREE.Euler(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
const randDir=()=>{const y=R(-.75,1),a=R(0,6.283),m=Math.sqrt(1-y*y);return V(Math.cos(a)*m,y,Math.sin(a)*m)};
/* dir: فين كيشوف راس الورقة، roll: دوران على راسها */
function leaf(pos,dir,len,color,roll){qa.setFromUnitVectors(FWD,dir);qb.setFromAxisAngle(FWD,roll);qa.multiply(qb);eu.setFromQuaternion(qa);
 put(leafShape,color,pos,V(len,len,len),[eu.x,eu.y,eu.z],'leaf')}
function flower(pos,out,r){qa.setFromUnitVectors(FWD,out);const u=V(1,0,0).applyQuaternion(qa),v=V(0,1,0).applyQuaternion(qa),col=[0xffd9e8,0xffb3d1,0xfff0f6][R(0,2.99)|0],a0=R(0,6);
 for(let i=0;i<5;i++){const a=a0+i*1.2566,d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a)).addScaledVector(out,.3).normalize();
  qa.setFromUnitVectors(FWD,d);const n=V(0,1,0).applyQuaternion(qa),t=out.clone().addScaledVector(d,-out.dot(d)).normalize();
  let roll=Math.acos(Math.max(-1,Math.min(1,n.dot(t))));if(n.clone().cross(t).dot(d)<0)roll=-roll;
  leaf(pos,d,r,col,roll)}
 put(ball,0xffc62e,pos.clone().addScaledVector(out,r*.25),V(r*.22,r*.22,r*.22))}
function branch(a,b,r1,r2){const d=b.clone().sub(a),len=d.length(),g=new THREE.CylinderGeometry(r2,r1,len,11,4);
 const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),an=Math.atan2(z,x),k=1+.16*Math.sin(an*7+y*5)+.07*Math.sin(an*3-y*11);p.setX(i,x*k);p.setZ(i,z*k)}
 g.computeVertexNormals();
 g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.clone().normalize())));
 put(g,0x74472a,a.clone().lerp(b,.5));g.dispose();
 /* خطوط القشرة */
 const dir=d.clone().normalize(),s=V(1,0,0).cross(dir);if(s.length()<.1)s.set(0,0,1);s.normalize();const t=dir.clone().cross(s);
 if(r1>.1)for(let i=0;i<7;i++){const an=i*.9+R(0,.4),o=s.clone().multiplyScalar(Math.cos(an)).addScaledVector(t,Math.sin(an)),f=R(.2,.75),rr=r1+(r2-r1)*f;
  const c=a.clone().lerp(b,f).addScaledVector(o,rr*1.05);qa.setFromUnitVectors(UP,dir);eu.setFromQuaternion(qa);
  put(box,i%3?0x4e2d19:0x9a6a44,c,V(.028,len*R(.18,.4),.028),[eu.x,eu.y,eu.z])}}
/* cols: [غامق، وسط، فاتح] */
function clump(c,r,cols,pink){
 put(ball,pink?0xb8487c:C(cols[0]).multiplyScalar(.8),c,V(r*.42,r*.36,r*.42));
 const N=pink?120:130;
 for(let i=0;i<N;i++){const o=randDir(),p=c.clone().addScaledVector(o,r*R(.62,1));
  const dir=o.clone().multiplyScalar(.7).add(V(R(-.7,.7),R(-.9,.25),R(-.7,.7))).normalize();
  leaf(p,dir,r*R(.45,.62),cols[o.y>.45?2:o.y>-.15?1:0],R(-1,1))}
 if(pink)for(let i=0;i<30;i++){const o=randDir();flower(c.clone().addScaledVector(o,r*R(1,1.15)),o,r*R(.19,.26))}
 else if(R()<.7)for(let i=0;i<3;i++){const o=randDir();o.y=-Math.abs(o.y)*.6;o.z=Math.abs(o.z);o.normalize();
  const p=c.clone().addScaledVector(o,r*1.02);put(ball,0xe0352b,p,V(.085,.085,.085));put(cyl,0x4e2d19,p.clone().add(V(0,.11,0)),V(.012,.08,.012))}}
function makeTree(cols,pink){return build(()=>{seed=pink?321:123;
 for(let i=0;i<6;i++){const a=i*1.047+R(-.2,.2),l=R(.55,.75);branch(V(Math.cos(a)*l,0,Math.sin(a)*l),V(Math.cos(a)*.1,.42,Math.sin(a)*.1),.04,.15)}
 branch(V(0,0,0),V(.09,.75,0),.32,.23);branch(V(.09,.75,0),V(-.07,1.4,.03),.23,.18);branch(V(-.07,1.4,.03),V(0,2,0),.18,.13);
 [[-1.05,2.5,.2],[1.05,2.65,0],[.2,2.55,-.95],[-.1,2.35,.95],[-.55,3.05,-.35],[.6,3.1,.4]].forEach((a,i)=>{const end=V(...a),from=V(0,i>3?1.95:1.6,0),mid=from.clone().lerp(end,.5).add(V(0,-.12,0));
  branch(from,mid,.13,.085);branch(mid,end,.085,.04);
  for(let j=0;j<2;j++)branch(mid,mid.clone().lerp(end,.5).add(V(R(-.45,.45),R(.15,.45),R(-.45,.45))),.045,.015);
  clump(end,i>3?.62:.7,cols,pink)});
 clump(V(0,3.5,0),.8,cols,pink)})}
const GREEN=makeTree([0x14521f,0x35a22c,0xa6e64a],false),PINK=makeTree([0xc9558c,0xee74ae,0xffaed2],true);

/* ===== الطريق والأرض ===== */
const pathX=z=>2.3*Math.sin(z*.36)+.7*Math.sin(z*.09);
const at=(i,o=0,h=0)=>{const z=-i*STEP,dx=(pathX(z-.1)-pathX(z+.1))/.2,l=Math.hypot(dx,1);return V(pathX(z)+o/l,h,z+o*dx/l)};
function island(p,r,h,w){
 put(cyl,w[1],V(p.x,p.y-.22,p.z),V(r,.3,r));
 put(cliff,w[2],V(p.x,p.y-.35-h*.2,p.z),V(r*.98,h*.4,r*.98),[0,R(0,6),0]);
 put(cliff,C(w[2]).multiplyScalar(.65),V(p.x,p.y-h*.65,p.z),V(r*.72,h*.7,r*.72),[0,R(0,6),0]);
 for(let i=0;i<18;i++){const a=R(0,6.28),s=R(.18,.42);put(ball,C(w[1]).multiplyScalar(R(.75,1.15)),V(p.x+Math.cos(a)*r*.95,p.y-.2,p.z+Math.sin(a)*r*.95),V(s,s*.6,s))}}
const ring=new THREE.TorusGeometry(1,.22,8,16);
function lantern(p){const q=(x,y,z)=>V(p.x+x,y,p.z+z),iron=0x23202e,gold=0xd9a441;
 put(cyl,0x8f8072,q(0,.09,0),V(.27,.18,.27));put(cyl,iron,q(0,.24,0),V(.16,.14,.16));put(cyl,iron,q(0,.82,0),V(.06,1.1,.06));
 [.34,.8,1.32].forEach(y=>put(ring,gold,q(0,y,0),V(.085,.085,.085),[1.571,0,0]));
 put(box,iron,q(0,1.42,0),V(.42,.08,.42));put(box,0xffe08a,q(0,1.7,0),V(.28,.46,.28),[0,0,0],'glow');
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>put(box,iron,q(a*.16,1.7,b*.16),V(.05,.52,.05)));
 [-1,1].forEach(a=>{put(box,iron,q(0,1.7,a*.16),V(.025,.5,.025));put(box,iron,q(a*.16,1.7,0),V(.025,.5,.025))});
 put(box,gold,q(0,1.96,0),V(.44,.06,.44));put(roof,iron,q(0,2.15,0),V(.37,.34,.37),[0,.785,0]);put(ball,gold,q(0,2.37,0),V(.07,.09,.07))}
function fence(a,b){const d=b.clone().sub(a),ang=Math.atan2(-d.z,d.x);for(let i=0;i<=5;i++){const p=a.clone().lerp(b,i/5);put(cyl,0x8a5630,V(p.x,.35,p.z),V(.08,.75,.08))}
 const m=a.clone().lerp(b,.5);[.3,.55].forEach(h=>put(box,0xa8703c,V(m.x,h,m.z),V(d.length(),.09,.07),[0,ang,0]))}
const at3=(p)=>(x,y,z)=>V(p.x+x,y,p.z+z);
const glows={};function halo(group,pos,color,size){const m=glows[color]||(glows[color]=new THREE.SpriteMaterial({map:puff.map,color,transparent:true,opacity:.38,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
 const sp=new THREE.Sprite(m);sp.position.copy(pos);sp.scale.set(size,size,1);group.add(sp)}
const win=(q,x,y,z,w=.34,h=.4,col=0xffc04a)=>put(box,col,q(x,y,z),V(w,h,.06),[0,0,0],'glow');
const spire=(q,x,y,z,r,h,col)=>put(cyl_cone,col,q(x,y+h/2,z),V(r,h,r));
const cyl_cone=new THREE.ConeGeometry(1,1,10);
function house(p,h,wall,top){const q=at3(p);put(box,0x7a6a62,q(0,.18,0),V(2.3,.36,1.9));put(box,wall,q(0,1,0),V(1.9,1.35,1.5));
 put(roof,top,q(0,2.25,0),V(1.85,1.15,1.65),[0,.785,0]);put(roof,C(top).multiplyScalar(1.25),q(0,2.72,0),V(.9,.6,.8),[0,.785,0]);
 [-.9,0,.9].forEach(x=>put(box,0x5a3420,q(x,1,.77),V(.1,1.35,.06)));put(box,0x5a3420,q(0,1.6,.77),V(1.9,.1,.07));
 win(q,-.48,1.05,.79);win(q,.48,1.05,.79);put(box,0x4a2a18,q(0,.72,.79),V(.38,.75,.08));put(box,0x8a7a78,q(.55,2.6,-.2),V(.3,.9,.3));
 h.push([q(0,1.1,1.1),0xffa53c,2.6])}
function pagoda(p,h){const q=at3(p);put(hex,0x9a8a80,q(0,.25,0),V(1.6,.5,1.6));
 [[0,1.15,.95],[1.35,.85,.65]].forEach(([b,wr,hh],k)=>{const y=.5+b;put(hex,0x8a3a2c,q(0,y+hh/2,0),V(wr*.9,hh,wr*.9));win(q,0,y+hh/2,wr*.85,.4,hh*.6);
  put(hex,0x2f62b8,q(0,y+hh+.12,0),V(wr*1.75,.18,wr*1.75));put(cyl_cone,0x3f7ad4,q(0,y+hh+.45,0),V(wr*1.35,.55,wr*1.35));
  for(let i=0;i<6;i++){const a=i*1.047;put(ball,0xffc84a,q(Math.cos(a)*wr*1.6,y+hh+.2,Math.sin(a)*wr*1.6),V(.1,.1,.1),[0,0,0],'glow')}});
 spire(q,0,3.6,0,.12,.8,0xffc84a);h.push([q(0,1.3,1.4),0xffa53c,2.4])}
function temple(p,h){const q=at3(p),st=0xb08c50;
 for(let i=0;i<4;i++){const w=2.6-i*.55;put(box,C(st).multiplyScalar(1-i*.06),q(0,.3+i*.55,0),V(w,.5,w*.8));put(box,0xd4b06a,q(0,.57+i*.55,0),V(w+.12,.08,w*.8+.12));
  [-1,1].forEach(x=>spire(q,x*w*.45,.55+i*.55,w*.35,.14,.5,0xc8a25c))}
 put(box,st,q(0,2.6,0),V(.6,.6,.6));spire(q,0,2.9,0,.45,.9,0xd4b06a);win(q,0,.5,1.05,.5,.62);h.push([q(0,.7,1.5),0xffa53c,1.8])}
function pool(p,h){const q=at3(p);put(cyl,0x8a7454,q(0,.12,0),V(1.5,.24,1.5));put(cyl,0x35b4e8,q(0,.26,0),V(1.28,.04,1.28),[0,0,0],'glow');
 for(let i=0;i<5;i++){const a=i*1.256+.5,x=Math.cos(a)*1.6,z=Math.sin(a)*1.6,tall=.7+(i%3)*.45;put(cyl,0xbc9c66,q(x,tall/2,z),V(.17,tall,.17));put(box,0xd4b06a,q(x,tall,z),V(.44,.14,.44))}}
function volcano(p,h){const q=at3(p);
 [[0,0,1.25,3.2],[-1.1,.4,.75,2],[1,.5,.65,1.6],[.5,-.9,.8,2.4]].forEach(([x,z,r,tall])=>{put(cyl_cone,0x3a2420,q(x,tall/2,z),V(r,tall,r),[0,R(0,6),0]);
  put(ball,0xff7a18,q(x,tall*.93,z),V(r*.16,r*.2,r*.16),[0,0,0],'glow');for(let i=0;i<7;i++){const f=.9-i*.12;put(box,i%2?0xff5a10:0xffa020,q(x+R(-.05,.05),tall*f,z+r*(1-f)+.02),V(.1,tall*.13,.08),[-Math.atan(r/tall),0,0],'glow')}
  h.push([q(x,tall,z),0xff6a10,1.8])})}
function brazier(p,h){const q=at3(p);put(hex,0x4a3430,q(0,.55,0),V(.7,1.1,.7));put(cyl,0x6a4438,q(0,1.2,0),V(.85,.2,.85));
 for(let i=0;i<6;i++){put(cyl_cone,i%2?0xff6a10:0xffc030,q(R(-.35,.35),1.6,R(-.35,.35)),V(.22,R(.5,1),.22),[0,0,0],'glow')}h.push([q(0,1.8,0),0xff7a18,3.2])}
function cabin(p,h){house(p,h,0x9a5a30,0xf2f7ff)}
function snowman(p){const q=at3(p);[[.5,.7],[1.35,.5],[1.98,.34]].forEach(([y,r])=>put(ball,0xffffff,q(0,y,0),V(r,r,r)));
 put(cyl,0xd8342c,q(0,1.72,0),V(.4,.16,.4));put(box,0xd8342c,q(.15,1.4,.48),V(.16,.6,.1));put(cyl_cone,0xff8a20,q(0,2,.45),V(.08,.35,.08),[1.571,0,0]);
 [-.12,.12].forEach(x=>put(ball,0x20202a,q(x,2.1,.31),V(.05,.05,.05)));put(cyl,0x2a2a3a,q(0,2.4,0),V(.24,.38,.24));put(cyl,0x2a2a3a,q(0,2.24,0),V(.38,.05,.38))}
function crystals(p,h){const q=at3(p),cols=[0x4fd8ff,0xb070ff,0xff6ad0];
 for(let i=0;i<9;i++){const x=R(-1.1,1.1),z=R(-.8,.8),tall=R(.6,2),c=cols[i%3];put(leafGeo,c,q(x,tall*.5,z),V(.24,tall*.6,.24),[R(-.3,.3),R(0,3),R(-.3,.3)],'glow')}
 h.push([q(0,1,0),0x7a6aff,3.4])}
function shrooms(p,h){const q=at3(p);[[0,0,1.7,.9,0xd060e8],[-1,.5,1,.55,0x4ac0ff],[.95,.4,1.2,.6,0xff70b8]].forEach(([x,z,y,r,c])=>{put(cyl,0xe8d8f8,q(x,y/2,z),V(r*.2,y,r*.2));
  put(ball,c,q(x,y,z),V(r,r*.55,r),[0,0,0],'glow');for(let i=0;i<6;i++){const a=i*1.047;put(ball,0xffffff,q(x+Math.cos(a)*r*.6,y+r*.4,z+Math.sin(a)*r*.6),V(.09,.06,.09),[0,0,0],'glow')}h.push([q(x,y,z),c,r*2.6])})}
function tower(p,h){const q=at3(p);[[0,0,.65,2.6],[-1.05,.3,.45,1.8],[1.05,.25,.45,2]].forEach(([x,z,r,tall])=>{put(hex,0x6a3a8a,q(x,tall/2,z),V(r,tall,r));put(cyl,0xd0a050,q(x,tall,z),V(r*1.12,.14,r*1.12));
  spire(q,x,tall,z,r*1.25,r*2.2,0x8a3ab8);put(ball,0xffd060,q(x,tall+r*2.3,z),V(.1,.1,.1),[0,0,0],'glow');for(let y=.6;y<tall-.2;y+=.7)win(q,x,y,z+r*.93,r*.42,.34)});h.push([q(0,1.2,1),0xc070ff,2.8])}
function castle(p,h){const q=at3(p),w=0xcdbcf2;put(box,w,q(0,.9,0),V(3,1.8,1.4));
 [[-1.7,2.8],[-.95,3.6],[.95,3.6],[1.7,2.8]].forEach(([x,tall])=>{put(cyl,w,q(x,tall/2,0),V(.34,tall,.34));spire(q,x,tall,0,.5,1.25,0x9a4ac8);win(q,x,tall-.5,.34,.2,.36)});
 put(new THREE.TorusGeometry(.85,.16,10,28),0xffd878,q(0,2.35,.75),V(1,1,1),[0,0,0],'glow');put(cyl,0x40c8ff,q(0,2.35,.72),V(.74,.06,.74),[1.571,0,0],'glow');
 win(q,0,.55,.73,.7,1.05,0x70d8ff);h.push([q(0,2.35,1),0x40b8ff,4.5])}
function fountain(p,h){const q=at3(p);put(cyl,0x8a80c0,q(0,.2,0),V(1.4,.4,1.4));put(cyl,0x40d0ff,q(0,.43,0),V(1.2,.05,1.2),[0,0,0],'glow');
 put(leafGeo,0x80e8ff,q(0,1.7,0),V(.45,1.35,.45),[0,.4,0],'glow');for(let i=0;i<4;i++){const a=i*1.571+.7;put(leafGeo,0x60c0ff,q(Math.cos(a)*.65,.85,Math.sin(a)*.65),V(.18,.55,.18),[0,a,0],'glow')}h.push([q(0,1.6,0),0x50c8ff,4])}
/* أشجار الثلج، والشجر المحروق */
const pine=snowy=>build(()=>{seed=55;branch(V(0,0,0),V(0,1.5,0),.22,.1);for(let i=0;i<6;i++){const r=1.2-i*.17,y=.9+i*.42;put(cyl_cone,0x123e30,V(0,y+.1,0),V(r*.62,.75,r*.62));
 const n=30-i*3;for(let j=0;j<n;j++){const a=j/n*6.283+i*.4,d=V(Math.cos(a),-.45,Math.sin(a)).normalize(),st=V(Math.cos(a)*r*.25,y+.28,Math.sin(a)*r*.25);
  leaf(st,d,r*R(.85,1.05),j%2?0x1f6e46:0x2f8a54,R(-.2,.2));if(snowy&&j%2===0)leaf(st.clone().add(V(0,.07,0)),d,r*R(.5,.7),0xf6faff,0)}}
 put(cyl_cone,snowy?0xf6faff:0x2f8a54,V(0,3.45,0),V(.22,.6,.22))});
const PINE=pine(true),DARKPINE=pine(false),DEAD=build(()=>{branch(V(0,0,0),V(.05,1.4,0),.25,.14);[[-.8,2.2,.1],[.75,2.4,-.2],[.1,2.8,.3]].forEach(a=>branch(V(.05,1.3,0),V(...a),.12,.03))});
/* المناظر ديال كل منطقة */
const SCENES=[[(p,h)=>house(p,h,0xd8a868,0x8a4a26),(p,h)=>house(p,h,0xc89058,0x2f5a9a)],[pagoda,(p,h)=>house(p,h,0xd8b880,0x2f62b8)],[temple,pool],[volcano,brazier],
 [cabin,snowman],[crystals,shrooms],[tower,tower],[castle,fountain]];
const FLORA=[i=>i%4?GREEN:PINK,i=>i%5?GREEN:PINK,i=>GREEN,i=>DEAD,i=>PINE,i=>i%2?PINK:DARKPINE,i=>DARKPINE,i=>i%3?DARKPINE:PINK];

/* البلاط: حجر مرسوم بالكود (شقوق + حواف + حبيبات)، وكيتعاود بلا ما يبان فين كيتلصق */
function stoneTex(){const W=512,c=document.createElement('canvas'),h=document.createElement('canvas');c.width=c.height=h.width=h.height=W;
 const x=c.getContext('2d'),y=h.getContext('2d'),a=x.createImageData(W,W),b=y.createImageData(W,W);let sd=91;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const N=4,M=5,P=[],cols=[[232,178,92],[218,160,78],[242,196,112],[204,146,70],[226,184,120]];
 for(let j=0;j<M;j++)for(let i=0;i<N;i++)P.push([(i+(j%2)*.5+.2+r()*.6)*W/N,(j+.22+r()*.56)*W/M,cols[r()*5|0]]);
 const noise=(u,v)=>{const t=Math.sin(u*12.9898+v*78.233)*43758.5453;return t-Math.floor(t)};
 const smooth=(u,v,k)=>{const i=Math.floor(u/k),j=Math.floor(v/k),f=u/k-i,g=v/k-j,n=W/k,q=(m,l)=>noise((m+n)%n,(l+n)%n);return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g};
 for(let v=0;v<W;v++)for(let u=0;u<W;u++){const wu=u+(smooth(u,v,32)-.5)*18,wv=v+(smooth(v,u,16)-.5)*14;let d1=1e9,d2=1e9,p1=null,p2=null,o1,o2;
  for(const p of P){let dx=p[0]-wu,dy=p[1]-wv;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/W)*W;const d=dx*dx+dy*dy;if(d<d1){d2=d1;p2=p1;o2=o1;d1=d;p1=p;o1=[dx,dy]}else if(d<d2){d2=d;p2=p;o2=[dx,dy]}}
  const ex=o2[0]-o1[0],ey=o2[1]-o1[1],el=Math.hypot(ex,ey),edge=(d2-d1)/(2*el),k=(v*W+u)*4,grain=(smooth(u,v,4)-.5)*26+(smooth(u,v,32)-.5)*36;
  let col,ht;if(edge<5){col=[84+grain*.4,56+grain*.3,34];ht=40}else{const bev=Math.max(0,1-(edge-5)/11),lit=bev*((ex/el)*.55+(ey/el)*.85)*62;col=p1[2].map(z=>z+grain+lit);ht=150+Math.min(1,(edge-5)/10)*80+grain;
   if(Math.abs(smooth(u,v,64)-.5)<.006&&edge>12){col=col.map(z=>z-55);ht-=50}}
  a.data.set([col[0],col[1],col[2],255],k);b.data.set([ht,ht,ht,255],k)}
 x.putImageData(a,0,0);y.putImageData(b,0,0);
 const make=cv=>{const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t};
 const map=make(c);map.encoding=THREE.sRGBEncoding;return new THREE.MeshStandardMaterial({map,bumpMap:make(h),bumpScale:.07,roughness:.86})}
const roadMat=stoneTex();
function road(first){const pos=[],uv=[],idx=[],N=PER*24;
 for(let k=0;k<=N;k++){const i=first+k*PER/N;for(let j=0;j<2;j++){const p=at(i,j?1.2:-1.2,.09);pos.push(p.x,p.y,p.z);uv.push(j,i*STEP/2.4)}
  if(k<N){const q=k*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,roadMat);m.receiveShadow=true;return m}

/* الشلال: شادر متحرك */
const VS='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const water=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0}},vertexShader:VS,
 fragmentShader:`uniform float t;varying vec2 v;
 float h(float n){return fract(sin(n)*43758.5453);}
 void main(){float d=1.-v.y,x=v.x+sin(d*9.-t*3.)*.012;
 float a=floor(x*22.),b=floor(x*47.);
 float s1=smoothstep(.45,1.,fract(d*2.2-t*1.1+h(a)));float s2=smoothstep(.7,1.,fract(d*4.5-t*1.9+h(b+7.)));
 vec3 c=mix(vec3(.02,.34,.74),vec3(.12,.66,.93),h(a+3.));c=mix(c,vec3(.72,.95,1.),s1*.85);c=mix(c,vec3(1.),s2);
 float foam=max(1.-smoothstep(0.,.07,d),smoothstep(.62,.9,d)*(.5+.5*h(b+floor(d*30.-t*9.))));c=mix(c,vec3(1.),foam);
 float al=smoothstep(0.,.07,v.x)*smoothstep(1.,.93,v.x)*(1.-smoothstep(.86,1.,d));gl_FragColor=vec4(c,al);}`});
const pondMat=new THREE.ShaderMaterial({uniforms:water.uniforms,vertexShader:VS,
 fragmentShader:`uniform float t;varying vec2 v;void main(){vec2 p=(v-.5)*2.;float r=length(p);
 float w=sin(r*24.-t*3.4)*.5+.5,k=sin(p.x*13.+t*1.7)*sin(p.y*11.-t*1.3);
 vec3 c=mix(vec3(.02,.3,.66),vec3(.1,.64,.9),r);c+=vec3(.45)*pow(w,7.)+vec3(.55)*smoothstep(.72,1.,k);c=mix(c,vec3(1.),smoothstep(.9,1.,r));gl_FragColor=vec4(c,1.);}`});
const lavaPond=pondMat.clone();lavaPond.uniforms=water.uniforms;lavaPond.fragmentShader=pondMat.fragmentShader.replace('vec3(.02,.3,.66),vec3(.1,.64,.9)','vec3(1.,.72,.1),vec3(.85,.18,.01)').replace('vec3(1.),smoothstep(.9','vec3(1.,.8,.2),smoothstep(.9');
const pondGeo=new THREE.CircleGeometry(1,40),foamMat=new THREE.SpriteMaterial({color:0xffffff,transparent:true,depthWrite:false,opacity:.8});
const lava=water.clone();lava.fragmentShader=water.fragmentShader.replace('vec3(.3,.72,.92),vec3(.95,1.,1.)','vec3(.95,.24,.02),vec3(1.,.85,.25)');lava.uniforms=water.uniforms;
const fallGeo=new THREE.PlaneGeometry(1.7,6);
/* السحاب: نسيج مرسوم بالكود */
const cv=document.createElement('canvas');cv.width=cv.height=128;
{const x=cv.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
const puff=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,opacity:.4,color:0xb9bfee,fog:false});

/* ===== قطعة من العالم (5 مراحل) ===== */
function chunk(k){OWN=true;try{return chunk0(k)}finally{OWN=false}}
function chunk0(k){
 seed=1000+k*7919;const first=k*PER,z0=zoneOf(Math.max(0,first)),w=WORLDS[z0],extras=[],lights=[],spots=[];
 const group=build(()=>{
  for(let i=0;i<PER;i+=.34){const p=at(first+i);p.y=-(Math.round(i*3)%3)*.02;island(p,R(2.35,2.75),R(3.2,5.2),w)}
  for(let d=0;d<PER;d+=.065){const i=first+d,z=-i*STEP,a=Math.atan((pathX(z-.1)-pathX(z+.1))/.2),y=Math.round(d/.065);
   put(box,0x6a4a24,at(i,0,-.02),V(2.5,.1,.42),[0,-a,0]);
   if(y%2===0)[-1.36,1.36].forEach(o=>{const c=C([0xb9a690,0x9c8874,0xcbbba4][R(0,2.99)|0]);put(box,c,at(i,o,.12),V(.24,R(.2,.27),.44),[0,-a+R(-.08,.08),0])})}
  for(let i=0;i<PER;i++){const n=first+i,side=n%2?1:-1;
   const lp=at(n+.5,1.65*side);lantern(lp);lights.push([V(lp.x,1.7,lp.z),0xffb040,1.25]);
   if(z0!==3&&z0!==4&&z0!==7)for(let f=0;f<34;f++){const p=at(n+R(),R(1.55,2.35)*(R()<.5?-1:1));for(let j=0;j<4;j++)put(roof,C(w[1]).multiplyScalar(R(.8,1.5)),V(p.x+R(-.09,.09),.1,p.z+R(-.09,.09)),V(.035,R(.18,.34),.035),[R(-.4,.4),0,R(-.4,.4)])}
   for(let f=0;f<14;f++){const p=at(n+R(),R(1.6,2.4)*(R()<.5?-1:1));
    if(z0===3){put(ball,f%3?0x2a1a18:0xff6a10,V(p.x,.04,p.z),V(.2,.09,.2),[0,0,0],f%3?'lit':'glow')}
    else if(z0===7){const q=R(.08,.24);put(leafGeo,C(w[2]).multiplyScalar(R(1,2)),V(p.x,.03,p.z),V(q,q*.6,q),[R(0,3),R(0,3),0]);if(f%7===0)put(ringGeo,0x7a78b8,V(p.x,-.02,p.z),V(.24,.24,.12),[1.571,0,0])}
    else if(z0===4)put(ball,0xffffff,V(p.x,.03,p.z),V(.3,.14,.3));
    else{put(ball,C(w[1]).multiplyScalar(.75),V(p.x,.05,p.z),V(.17,.12,.17));put(ball,[0xff8ab8,0xffffff,0xffd83c,0xb48cff][f%4],V(p.x,.2,p.z),V(.09,.07,.09))}}}
  /* جوج جزر فيهم المناظر: وحدة على اليمن ووحدة على اليسر */
  (z0===7?[[1,(k%2?1:-1),0]]:[[1,(k%2?1:-1),0],[3.5,(k%2?-1:1),1]]).forEach(([off,side,j])=>{const p=at(first+off,side*4.5,0);island(p,2.35,4.2,w);spots.push([p,side]);if(z0!==3)SCENES[z0][Math.abs(k+j)%2](p,lights)});
  for(let i=0;i<5;i++){const p=at(first+R(0,PER),R(8,12)*(i%2?1:-1),R(-6,-1));island(p,R(.5,1.1),R(1.5,3),w)}
 });
 for(let i=0;i<(z0===7?0:PER*2);i++){const n=first+i/2,side=i%4<2?-1:1,t=FLORA[z0](Math.abs(k*10+i)).clone();
  const p=at(n+.2,side*R(2.5,2.95));if(spots.some(sp=>Math.hypot(sp[0].x-p.x,sp[0].z-p.z)<2.6))continue;
  t.position.copy(p);t.scale.setScalar(R(.62,.86));t.rotation.y=R(0,6);group.add(t)}
 spots.forEach(([p,side])=>{const m=new THREE.Mesh(fallGeo,z0===3?flowMat:water);m.position.set(p.x+side*.5,-2.9,p.z+2.46);group.add(m);
  const pond=new THREE.Mesh(pondGeo,z0===3?lavaPond:pondMat);pond.rotation.x=-1.5708;pond.scale.set(.95,.75,1);pond.position.set(p.x+side*.5,.02,p.z+1.75);group.add(pond);
  foamMat.map=puff.map;if(z0!==3)for(let j=0;j<6;j++){const f=new THREE.Sprite(foamMat),q=R(.6,1.2);f.scale.set(q,q*.6,1);f.position.set(p.x+side*.5+R(-.8,.8),-5.4+R(-.4,.4),p.z+2.6);group.add(f)}
  build(()=>{for(let j=0;j<11;j++){const an=3.3+j*.27,sz=R(.13,.24);put(ball,0x9c8c7c,V(p.x+side*.5+Math.cos(an)*1.02,.08,p.z+1.75+Math.sin(an)*.82),V(sz,sz*.8,sz))}}).children.forEach(o=>group.add(o))});
 group.add(road(first));
 if(z0===3){for(let i=0;i<PER;i++){const p=at(first+i+.25),m=new THREE.Mesh(crackGeo,crackMat);m.rotation.x=-1.5708;m.rotation.z=i*1.3;m.scale.setScalar(2.2);m.position.set(p.x,-.045-(i%3)*.004,p.z);group.add(m)}
  spots.forEach(([p],j)=>volcanoBig(group,p,Math.abs(k+j)%2?-.7:0))}
 {const isles=build(()=>{if(z0===3||z0===7)for(let i=0;i<2;i++)skyIsle(group,at(first+(i?3.4:1.2)+1.1,(i?1:-1)*(k%2?1:-1)*R(6,7),R(-1.5,.3)),R(.7,1.05),z0,lights)});[...isles.children].forEach(o=>group.add(o))}
 lights.forEach(l=>halo(group,...l));
 if(z0===7){for(let i=0;i<PER;i++){const n=first+i,side=n%2?-1:1,p=at(n+.28,side*2.15);if(!spots.some(sp=>Math.hypot(sp[0].x-p.x,sp[0].z-p.z)<2.4))alien(group,p,Math.abs(n),side);
   else alien(group,at(n+.28,-side*2.15),Math.abs(n),-side)}
  for(let i=0;i<16;i++){const side=i%2?1:-1,near=i<6,p=at(first+R(0,PER),side*(near?R(2.8,4):R(4.5,8)),near?R(-.3,1.4):R(-4,2));
   if(spots.some(sp=>Math.hypot(sp[0].x-p.x,sp[0].z-p.z)<2.6))continue;asteroid(group,p,near?R(.22,.55):R(.3,1),i+Math.abs(k))}}
 if(z0===7){const s1=k%2?1:-1,n=((k%4)+4)%4;
  planet(group,at(first+3.5,-s1*3.9,1),1.5,n,n%2===0);planet(group,at(first+1.9,s1*4.6,3.2),.62,(n+1)%4,n%2===1);planet(group,at(first+.2,-s1*3.7,1.6),.5,(n+2)%4,false);
  vortex(group,at(first+3.5,-s1*4.4,-2.6),4.2);vortex(group,at(first+.8,s1*6,-7),3.6)}
 if(z0!==7)for(let c=0;c<(z0===3?3:7);c++){const o=at(first+c*.72,R(8,12)*(c%2?1:-1),R(-10,-6));for(let j=0;j<8;j++){const s=new THREE.Sprite(z0===3?ashMat:puff),q=R(2.5,5.5);s.position.set(o.x+R(-3,3),o.y+R(-1,1.2),o.z+R(-2,2));s.scale.set(q,q*.72,1);group.add(s)}}
 scene.add(group);return group}
/* ===== أرض الحمم، الكواكب، والمادة المظلمة ===== */
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
const rng=a=>()=>(a=(a*16807)%2147483647)/2147483647;
/* أرض محروقة مشققة والشقوق فيها نار */
const crackTex=canvasTex(512,512,(x,W)=>{const r=rng(17),P=[];for(let j=0;j<6;j++)for(let i=0;i<6;i++)P.push([(i+r())*W/6,(j+r())*W/6]);
 const img=x.createImageData(W,W);for(let v=0;v<W;v++)for(let u=0;u<W;u++){let a=1e9,b=1e9;for(const p of P){let dx=p[0]-u,dy=p[1]-v;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/W)*W;const d=Math.hypot(dx,dy);if(d<a){b=a;a=d}else if(d<b)b=d}
  const e=b-a,g=(r()-.5)*18,k=(v*W+u)*4,c=e<3?[255,205,60]:e<7?[240,84,8]:e<13?[92,28,14]:[46+g,34+g,34+g];img.data.set([...c,255],k)}x.putImageData(img,0,0)},true);
const crackMat=new THREE.MeshBasicMaterial({map:crackTex}),crackGeo=new THREE.CircleGeometry(1,36);
/* شلال وأنهار الحمم */
const flowMat=new THREE.ShaderMaterial({uniforms:water.uniforms,transparent:true,side:THREE.DoubleSide,vertexShader:VS,
 fragmentShader:`uniform float t;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){float k=n(vec2(v.x*5.,v.y*7.+t*1.1))*.65+n(vec2(v.x*13.,v.y*17.+t*2.))*.35;
 vec3 c=mix(vec3(.32,.03,.01),vec3(1.,.3,.0),smoothstep(.25,.55,k));c=mix(c,vec3(1.,.9,.25),smoothstep(.56,.8,k));
 gl_FragColor=vec4(c,smoothstep(0.,.14,v.x)*smoothstep(1.,.86,v.x));}`});
const mountGeo=(()=>{const g=new THREE.CylinderGeometry(.22,1,1,28,14,true).toNonIndexed(),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+(.17*Math.sin(a*7+y*4)+.1*Math.sin(a*13-y*17)+.07*Math.sin(y*31+a*3))*(.6-y*.6);p.setXYZ(i,x*k,y+(y>.48?.07*Math.sin(a*5):0),z*k)}
 g.computeVertexNormals();return g})();
const ringGeo=new THREE.TorusGeometry(1,.2,8,24);
function volcanoBig(group,p,extraH){const q=at3(p),peaks=[[0,0,1.75,3.6+extraH],[-1.35,.45,.9,2],[1.3,.55,.8,1.7]];
 peaks.forEach(([x,z,r,tall],i)=>{const g=build(()=>{seed=40+i;put(mountGeo,0x4a2e28,q(x,tall/2,z),V(r,tall,r),[0,R(0,6),0]);
   put(ringGeo,0x2c1a18,q(x,tall,z),V(r*.27,r*.27,r*.4),[1.571,0,0]);put(cyl,0xffb020,q(x,tall-.03,z),V(r*.23,.04,r*.23),[0,0,0],'glow');
   for(let j=0;j<14;j++){const an=R(0,6.28),f=R(0,.45),rr=r*(1-.78*f),sz=R(.12,.3)*r;put(leafGeo,j%3?0x6a4438:0x2a1a18,q(x+Math.cos(an)*rr,tall*f,z+Math.sin(an)*rr),V(sz,sz,sz),[R(0,3),R(0,3),0])}});
  [...g.children].forEach(o=>group.add(o));
  (i?[0]:[-.55,.15,.8]).forEach(an=>{const geo=new THREE.PlaneGeometry(1,1,1,16),a=geo.attributes.position;
   for(let n=0;n<a.count;n++){const f=a.getY(n)+.5,w=a.getX(n)*r*(.34-.18*f),rr=r*(1-.78*f)*1.13,th=an+Math.sin(f*7+an*3)*.16+w/rr;a.setXYZ(n,p.x+x+Math.sin(th)*rr,p.y+f*tall,p.z+z+Math.cos(th)*rr)}
   group.add(new THREE.Mesh(geo,flowMat))});
  halo(group,q(x,tall+.15,z),0xff6a10,r*2.2);
  for(let j=0;j<5;j++){const sm=new THREE.Sprite(smokeMat);const sc=r*(.7+j*.28);sm.scale.set(sc,sc,1);sm.position.copy(q(x+Math.sin(j*1.7)*.25+j*.12,tall+.55+j*.48,z));group.add(sm)}});
 const pool=new THREE.Mesh(pondGeo,lavaPond);pool.rotation.x=-1.5708;pool.scale.set(.75,.55,1);pool.position.set(p.x,.06,p.z+1.75);group.add(pool)}
const smokeMat=new THREE.SpriteMaterial({map:puff.map,color:0x241a28,transparent:true,opacity:.34,depthWrite:false,fog:false});
/* جزيرة طايرة بالتفاصيل: طبقات ديال الحجر، سنان لتحت، ووجه حسب المنطقة */
const spike=new THREE.ConeGeometry(1,1,7);
function skyIsle(group,p,r,z0,lights){const w=WORLDS[z0],q=at3(p),hot=z0===3;island(p,r,r*2.6,w);
 for(let j=0;j<9;j++){const a=R(0,6.28),d=R(.15,.75)*r,l=R(.4,1.2)*r;put(spike,C(w[2]).multiplyScalar(R(.7,1.5)),V(p.x+Math.cos(a)*d,p.y-r*1.1-l/2,p.z+Math.sin(a)*d),V(r*R(.1,.24),l,r*R(.1,.24)),[Math.PI,0,0])}
 for(let j=0;j<3;j++){const yy=-.45-j*r*.38,rr=r*(1.03-j*.17);put(cyl,C(w[2]).multiplyScalar(1.7-j*.2),q(0,yy,0),V(rr,.08,rr))}
 if(hot){for(let j=0;j<6;j++){const a=j*1.047+R(-.3,.3),rr=r*.86;for(let m=0;m<4;m++)put(box,m%2?0xffb020:0xff5a10,q(Math.cos(a+m*.07*(j%2?1:-1))*rr*(1-m*.13),-.35-m*r*.3,Math.sin(a+m*.07*(j%2?1:-1))*rr*(1-m*.13)),V(.09,r*.34,.09),[0,-a,0],'glow')}
  put(mountGeo,0x4a2e28,q(0,r*.65,0),V(r*.62,r*1.3,r*.62));put(cyl,0xffb020,q(0,r*1.3,0),V(r*.14,.05,r*.14),[0,0,0],'glow');lights.push([q(0,r*1.4,0),0xff6a10,r*1.8])}
 else for(let j=0;j<3;j++){const x=R(-.5,.5)*r,z=R(-.5,.5)*r;put(leafGeo,[0x70e0ff,0xc080ff,0xff80d0][j],q(x,r*.45,z),V(r*.13,r*.5,r*.13),[R(-.2,.2),R(0,3),0],'glow')}}
/* كواكب: خطوط وعواصف وحفر، مع غلاف جوي وحلقات */
const planetTex=[['#3a1a7a','#7a3ac8','#c078f0','#5a24a0','#e8b8ff'],['#08306a','#1668c0','#48b8f0','#0c4890','#c8f4ff'],['#7a2a10','#d86a28','#f8b860','#a84018','#ffe8c0'],['#5a1448','#c03888','#f880b8','#88206a','#ffd8ec']].map((c,n)=>canvasTex(1024,512,(x,W,H)=>{const r=rng(31+n*13);
 x.fillStyle=c[0];x.fillRect(0,0,W,H);for(let y=0;y<H;){const h=8+r()*46;x.fillStyle=c[(r()*4|0)+1];x.globalAlpha=.9;x.beginPath();x.moveTo(0,y);for(let u=0;u<=W;u+=16)x.lineTo(u,y+Math.sin(u/W*6.283*(2+n)+y)*7);for(let u=W;u>=0;u-=16)x.lineTo(u,y+h+Math.sin(u/W*6.283*3+y*2)*9);x.fill();y+=h*.8}
 for(let i=0;i<70;i++){const u=r()*W,v=r()*H,rx=5+r()*30;x.globalAlpha=.35;x.fillStyle=i%2?c[4]:c[0];x.beginPath();x.ellipse(u,v,rx,rx*(n%2?.9:.4),0,0,6.283);x.fill()}
 x.globalAlpha=1;x.fillStyle=c[4];x.beginPath();x.ellipse(W*.3,H*.62,58,28,0,0,6.283);x.fill();x.strokeStyle=c[0];x.lineWidth=5;for(let k=1;k<4;k++){x.beginPath();x.ellipse(W*.3,H*.62,58-k*13,28-k*6,0,0,6.283);x.stroke()}}));
const planetMat=planetTex.map(map=>new THREE.MeshStandardMaterial({map,roughness:.7,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.22,fog:false}));
const planetGeo=new THREE.SphereGeometry(1,48,32);
const saturnGeo=(()=>{const g=new THREE.RingGeometry(1.35,2.25,80,1),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const d=Math.hypot(p.getX(i),p.getY(i));u.setXY(i,(d-1.35)/.9,.5)}return g})();
const saturnMat=new THREE.MeshBasicMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false,map:canvasTex(256,4,(x,W,H)=>{const r=rng(5);for(let u=0;u<W;u+=3){const gap=(u>150&&u<168)||r()<.1;x.fillStyle=`rgba(${215+r()*40},${180+r()*60},255,${gap?.05:.45+r()*.55})`;x.fillRect(u,0,3,H)}})});
const atmoTex=canvasTex(256,256,x=>{const g=x.createRadialGradient(128,128,70,128,128,127);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.18,'rgba(255,255,255,.85)');g.addColorStop(.45,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256)});
const atmoMats=[0xb070ff,0x50c0ff,0xffa050,0xff70c0].map(color=>new THREE.SpriteMaterial({map:atmoTex,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
function planet(group,pos,r,n,ringed){const m=new THREE.Mesh(planetGeo,planetMat[n]);m.position.copy(pos);m.scale.setScalar(r);m.rotation.set(.35,n*1.7,.25);group.add(m);
 const a=new THREE.Sprite(atmoMats[n]);a.position.copy(pos);a.scale.set(r*3.1,r*3.1,1);group.add(a);
 if(ringed){const g=new THREE.Mesh(saturnGeo,saturnMat);g.position.copy(pos);g.scale.setScalar(r);g.rotation.set(-1.25,.35,0);group.add(g)}}
/* المادة المظلمة: دوامة كحلة وبنفسجية دايرة بخيوط ونجوم */
const darkTex=canvasTex(512,512,x=>{const r=rng(77);x.translate(256,256);
 const blob=(u,v,rad,col)=>{const g=x.createRadialGradient(u,v,0,u,v,rad);g.addColorStop(0,col);g.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));x.fillStyle=g;x.beginPath();x.arc(u,v,rad,0,6.283);x.fill()};
 blob(0,0,250,'rgba(12,2,32,.95)');
 for(let arm=0;arm<4;arm++)for(let i=0;i<190;i++){const f=i/190,a=arm*1.571+f*5.2+(r()-.5)*.35,d=34+f*200;blob(Math.cos(a)*d,Math.sin(a)*d,5+r()*22*(1-f*.5),i%5?`rgba(${120+r()*90},${40+r()*50},255,${.2*(1-f)+.04})`:'rgba(4,0,14,0.55)')}
 for(let i=0;i<260;i++){const a=r()*6.283,d=30+r()*210;x.fillStyle=`rgba(255,${200+r()*55},255,${.4+r()*.6})`;x.beginPath();x.arc(Math.cos(a)*d,Math.sin(a)*d,r()*2.1,0,6.283);x.fill()}
 blob(0,0,80,'rgba(255,150,255,.9)');x.fillStyle='#030008';x.beginPath();x.arc(0,0,38,0,6.283);x.fill();x.strokeStyle='#ffd8ff';x.lineWidth=4;x.beginPath();x.arc(0,0,41,0,6.283);x.stroke()});
const darkMat=new THREE.MeshBasicMaterial({map:darkTex,transparent:true,depthWrite:false,fog:false}),darkGeo=new THREE.PlaneGeometry(2,2);
function vortex(group,pos,r){const m=new THREE.Mesh(darkGeo,darkMat);m.position.copy(pos);m.rotation.x=-1.5708;m.scale.setScalar(r);m.userData.spin=1;group.add(m)}

const ashMat=puff.clone();ashMat.color.set(0x7a4a58);ashMat.opacity=.35;
/* ===== مخلوقات فضائية وكويكبات (بلاصة الشجر فالفضاء) ===== */
const V0=V(0,0,0),antenna=(x,y,col)=>{put(cyl,0x8890b0,V(x,y,0),V(.025,.42,.025),[0,0,-x*1.2]);put(ball,col,V(x*1.5,y+.25,0),V(.11,.11,.11),[0,0,0],'glow')};
const eye=(x,y,z,r)=>{put(ball,0xffffff,V(x,y,z),V(r,r*1.15,r*.6),[0,0,0],'glow');put(ball,0x141024,V(x,y-r*.1,z+r*.52),V(r*.52,r*.62,r*.3),[0,0,0],'glow');put(ball,0xffffff,V(x+r*.18,y+r*.18,z+r*.8),V(r*.16,r*.16,r*.1),[0,0,0],'glow')};
/* 1: خضر بثلاثة ديال العينين */
const ALIEN1=build(()=>{[-.22,.22].forEach(x=>{put(cyl,0x4fbf62,V(x,.18,0),V(.11,.36,.11));put(ball,0x2f8f48,V(x,.05,.1),V(.17,.09,.23))});
 put(ball,0x6fe07a,V(0,.65,0),V(.42,.45,.36));put(ball,0x6fe07a,V(0,1.32,0),V(.62,.52,.48));eye(-.28,1.35,.4,.14);eye(0,1.5,.43,.15);eye(.28,1.35,.4,.14);
 put(box,0x1c4a28,V(0,1.08,.45),V(.24,.05,.05),[0,0,0],'glow');[-1,1].forEach(k=>{branch0(k,0x6fe07a)});antenna(-.25,1.95,0xff70d0);antenna(.25,1.95,0xffd040)});
function branch0(k,col){put(cyl,col,V(k*.5,.68,0),V(.08,.5,.08),[0,0,k*.85]);put(ball,col,V(k*.72,.52,0),V(.12,.12,.12))}
/* 2: بنفسجي بعين وحدة وأرجل ملوية */
const ALIEN2=build(()=>{for(let i=0;i<6;i++){const a=i*1.047;for(let j=0;j<4;j++){const d=.28+j*.16,q=.15-j*.025;put(ball,0x9a58e0,V(Math.cos(a+j*.25)*d,.42-j*.1,Math.sin(a+j*.25)*d),V(q,q,q))}}
 put(ball,0xb474f8,V(0,.92,0),V(.6,.66,.55));eye(0,1.02,.46,.27);put(box,0x3a1860,V(0,.62,.53),V(.22,.05,.05),[0,0,0],'glow');
 for(let i=0;i<7;i++){const a=R(0,6.28),y=R(1.15,1.45);put(ball,0x7a3ac0,V(Math.cos(a)*.44,y,Math.sin(a)*.4-.08),V(.1,.1,.1))}antenna(0,1.78,0x50ffd0)});
/* 3: راكب فصحن طاير */
const UFO=build(()=>{put(ball,0xaeb8d8,V(0,.5,0),V(1.05,.24,1.05));put(ball,0x6a74a0,V(0,.36,0),V(.6,.22,.6));put(ball,0x7ae070,V(0,.86,0),V(.27,.3,.25));eye(-.1,.92,.22,.08);eye(.1,.92,.22,.08);
 put(ringGeo,0x70e8ff,V(0,.72,0),V(.48,.48,.35),[1.571,0,0],'glow');for(let i=0;i<10;i++){const a=i*.628;put(ball,i%2?0xffe060:0xff60c0,V(Math.cos(a)*.93,.48,Math.sin(a)*.93),V(.09,.09,.09),[0,0,0],'glow')}});
const domeMat=new THREE.MeshStandardMaterial({color:0xbfeaff,transparent:true,opacity:.3,roughness:.1,depthWrite:false});
const dome=new THREE.Mesh(new THREE.SphereGeometry(.48,20,10,0,6.283,0,1.571),domeMat);dome.position.y=.68;UFO.add(dome);
/* الكويكبات: حجر معوج وفيه حفر */
const rockGeos=[3,19,41].map(n=>{const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position,r=rng(n),holes=[...Array(9)].map(()=>[V(r()-.5,r()-.5,r()-.5).normalize(),.2+r()*.35]),col=[],v=V(0,0,0);
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let k=1+.2*Math.sin(v.x*3+n)*Math.sin(v.y*4+n)+.12*Math.sin(v.z*7+v.x*5)+.05*Math.sin(v.y*17+v.z*13),c=.17+.05*Math.sin(v.x*11)*Math.sin(v.z*9+v.y*6);
  for(const[h,w]of holes){const d=v.distanceTo(h)/w;if(d<1){k-=(1-d*d)*w*.4;c*=.62}else if(d<1.25){k+=.035;c*=1.25}}
  v.multiplyScalar(k);p.setXYZ(i,v.x,v.y,v.z);col.push(c*1.15,c*.9,c*.75)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g});
const rockMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true,emissive:0x120c14});
function asteroid(group,pos,r,n){const m=new THREE.Mesh(rockGeos[n%3],rockMat);m.position.copy(pos);m.scale.set(r,r*.8,r*.9);m.rotation.set(n,n*2.1,n*.7);m.userData.tumble=.003+(n%4)*.0015;m.castShadow=m.receiveShadow=true;group.add(m)}
function alien(group,pos,n,side){const t=[ALIEN1,ALIEN2,UFO][n%3].clone();t.position.copy(pos);t.rotation.y=-side*.45;t.scale.setScalar(n%3===2?.85:.8);
 t.userData.bob={y:pos.y+(n%3===2?.5:0),a:n%3===2?.22:.07,f:n%3===2?1.4:2.6,o:n};group.add(t);halo(group,V(pos.x,pos.y+.8,pos.z),[0x50ff90,0xb070ff,0x50d0ff][n%3],1.8)}

const live=new Map();let dirty=true;
/* كنبنيو قطعة وحدة فكل صورة، وكنمسحو البعيدة: هكا 2000 مرحلة كتبقى خفيفة */
function stream(view){const c=Math.floor(view/PER),a=Math.max(-1,c-1),b=Math.min(Math.ceil(TOTAL/PER)-1,c+3);
 for(const[k,g]of live)if(k<a||k>b){g.children.forEach(m=>{if(m.isMesh&&(m.userData.own||m.material===roadMat))m.geometry.dispose()});scene.remove(g);live.delete(k);dirty=true}
 for(const k of [c,c+1,c-1,c+2,c+3])if(k>=a&&k<=b&&!live.has(k)){live.set(k,chunk(k));dirty=true;break}}


/* ===== camera + frame loop ===== */
let W=1,H=1,view=0,target=0,hop=0,heroT=0,running=false,raf=0,last=0,focus=-99,frameCb=null,lastBg="";
const sky=C(0),skyT=C(0),topNow=C(WORLDS[0][4]);
function resize(){const w=container.clientWidth||window.innerWidth,h=container.clientHeight||window.innerHeight;if(w===W&&h===H&&renderer.domElement.width)return;
 W=w;H=h;renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dirty=true}
const clampL=v=>Math.max(0,Math.min(TOTAL-1,v));
function darkSpin(){const t=performance.now()/1000;for(const g of live.values())for(const o of g.children){const d=o.userData;if(d.spin)o.rotation.z+=.004;if(d.tumble){o.rotation.x+=d.tumble;o.rotation.y+=d.tumble*.7}if(d.bob)o.position.y=d.bob.y+Math.sin(t*d.bob.f+d.bob.o)*d.bob.a}}
function frame(t){
 view+=(target-view)*.08;if(Math.abs(target-view)<.001)view=target;
 hop+=(heroT-hop)*.11;if(Math.abs(hop-heroT)>3)hop=heroT;
 stream(view);
 const z=-view*STEP+3.2,x=pathX(-view*STEP)*.8;
 cam.position.set(x,18,z+13.5);cam.lookAt(x,0,z-6);cam.updateMatrixWorld();
 const c=Math.floor(view/PER);
 if(c!==focus||dirty){focus=c;dirty=false;const sz=-(c+.5)*PER*STEP;sun.position.set(-18,30,sz+15);sun.target.position.set(0,0,sz-5);renderer.shadowMap.needsUpdate=true}
 const wid=zoneOf(Math.floor(view)),w=WORLDS[wid];scene.fog.color.lerp(sky.set(w[3]),.05);renderer.setClearColor(scene.fog.color,0);topNow.lerp(skyT.set(w[4]),.05);
 const bg="linear-gradient(#"+topNow.getHexString()+",#"+scene.fog.color.getHexString()+" 55%,#"+scene.fog.color.getHexString()+")";
 if(bg!==lastBg){lastBg=bg;container.style.background=bg}
 water.uniforms.t.value=t/1000;darkSpin();
 renderer.render(scene,cam);
 if(frameCb)frameCb(wid)}
let perfN=0,perfSum=0,perfDone=false;
function loop(t){if(!running)return;raf=requestAnimationFrame(loop);const dt=t-last;if(dt<(LOW?45:30))return;last=t;
 if(!perfDone&&dt<400&&dt>0){perfN++;if(perfN>20){perfSum+=dt}if(perfN>=140){perfDone=true;const avg=perfSum/120;
  try{if(!LOW&&avg>46&&localStorage.getItem('es_fx')!=='high'){LOW=true;localStorage.setItem('es_fxauto','low');applyQuality()}}catch(e){}}}   /* frames slower than ~22 fps: switch to the light look by itself */
 frame(t)}
document.addEventListener('visibilitychange',function(){if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0}else if(!document.hidden&&running&&!raf){last=0;raf=requestAnimationFrame(loop)}});
if(LOW)applyQuality();
const P3=new THREE.Vector3();
/* where is stage i (0-based) on the screen? h = height above the road. Returns pixels + a size factor */
function project(i,h){P3.copy(at(i,0,h||.3));const d=P3.distanceTo(cam.position);P3.project(cam);
 const k=Math.min(W/672,H/1276);return{x:(P3.x+1)/2*W,y:(1-P3.y)/2*H,s:20/Math.max(6,d)*k,behind:P3.z>1,d:d}}
return{
 worlds:WORLDS,worldId:function(i){return zoneOf(i)},zone:function(){return ZONE},total:function(){return TOTAL},
 setTotal:function(n){TOTAL=Math.max(5,n|0);ZONE=Math.ceil(TOTAL/WORLDS.length);target=clampL(target);view=clampL(view)},
 view:function(){return view},target:function(){return target},
 setTarget:function(v,jump){target=clampL(v);if(jump||Math.abs(view-target)>25)view=target},
 nudge:function(d){target=clampL(target+d)},
 hero:function(){return hop},heroTo:function(v,jump){heroT=v;if(jump)hop=v},
 project:project,onFrame:function(fn){frameCb=fn},
 start:function(){if(running)return;running=true;resize();last=0;raf=requestAnimationFrame(loop)},
 stop:function(){running=false;if(raf)cancelAnimationFrame(raf);raf=0},
 setLow:function(v){LOW=!!v;try{localStorage.setItem('es_fx',LOW?'low':'high');localStorage.removeItem('es_fxauto')}catch(e){}perfDone=true;applyQuality()},isLow:function(){return LOW},
 resize:resize,isRunning:function(){return running},
 renderOnce:function(){resize();frame(performance.now())}
}}
window.ESMap3D={create:create};
})();

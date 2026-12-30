import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {ImprovedNoise} from 'three/examples/jsm/math/ImprovedNoise.js';

export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const map=(v,a,b,c,d)=>lerp(c,d,clamp((v-a)/(b-a)));
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const ease={out:t=>1-Math.pow(1-t,3),io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,in:t=>t*t*t,lin:t=>t,
  back:t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)},bounce:t=>{const n=7.56,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984}};

const IN=new ImprovedNoise();
export const n3=(x,y,z)=>IN.noise(x+71.3,y+13.7,z+37.1);
export const fbm=(x,y,z,o=3)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*n3(x*f,y*f,z*f);a*=.5;f*=2.03}return s};

export const canvas=document.getElementById('gl');
export const renderer=(()=>{try{return new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:0;display:grid;place-items:center;padding:30px;text-align:center;line-height:1.8">このブラウザでは3Dを表示できません。Safari か Chrome の新しい版で開いてください。</p>');throw e}})();
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
export const scene=new THREE.Scene();
const pm=new THREE.PMREMGenerator(renderer);
scene.environment=pm.fromScene(new RoomEnvironment(),.035).texture;scene.environmentIntensity=.34;
export const camera=new THREE.PerspectiveCamera(36,1,5,400);

// 光：天井灯＋熱ランプ＋縁の光
export const key=new THREE.DirectionalLight('#ffedd2',2.75);key.position.set(-16,46,14);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:5,far:120});key.shadow.bias=-.0006;key.shadow.normalBias=.05;key.shadow.radius=4;
export const lamp=new THREE.PointLight('#ff9a3c',290,90,1.7);lamp.position.set(11,27,-19);
export const rim=new THREE.DirectionalLight('#bfe4ff',.7);rim.position.set(20,16,-26);
export const hemi=new THREE.HemisphereLight('#fff6e8','#33403f',.32);
scene.add(key,key.target,lamp,rim,hemi);

export let view={w:1,h:1,aspect:1};
let quality=Math.min(window.devicePixelRatio||1,2);
export function resize(){const w=innerWidth,h=innerHeight;view={w,h,aspect:w/h};renderer.setPixelRatio(quality);renderer.setSize(w,h,false);camera.aspect=w/h;applyCam(true)}
// 重い端末では自動で解像度を下げる
let slow=0,fast=0;
export function adapt(dt){if(dt>.04)slow++;else slow=Math.max(0,slow-1);if(slow>50&&quality>1){quality=Math.max(1,quality-.35);slow=0;renderer.setPixelRatio(quality);renderer.setSize(view.w,view.h,false)}
  else if(slow>120&&quality<=1&&key.shadow.mapSize.x>1024){slow=0;key.shadow.mapSize.set(1024,1024);key.shadow.map&&key.shadow.map.dispose();key.shadow.map=null}}

// カメラ：必要な幅と高さが必ず入る距離に合わせる
const cur={t:new THREE.Vector3(),d:new THREE.Vector3(0,.8,.6),w:26,h:44,sx:0},goal={t:new THREE.Vector3(),d:new THREE.Vector3(0,.8,.6),w:26,h:44,sx:0};
export const shake={v:0};let ct=0;
export function setCam(c,instant){goal.t.set(...c.t);goal.d.set(...c.d).normalize();goal.w=c.w;goal.h=c.h;goal.sx=c.sx||0;if(instant){cur.t.copy(goal.t);cur.d.copy(goal.d);cur.w=goal.w;cur.h=goal.h;cur.sx=goal.sx;applyCam()}}
function applyCam(){const k=Math.tan(camera.fov*Math.PI/360),D=Math.max(cur.h/(2*k),cur.w/(2*k*camera.aspect));
  camera.position.copy(cur.t).addScaledVector(cur.d,D);
  if(shake.v>.001){camera.position.x+=Math.sin(ct*71)*shake.v;camera.position.y+=Math.sin(ct*87)*shake.v}
  camera.lookAt(cur.t);
  // 横長画面ではメニューを左に置くため絵を右へ寄せる
  if(cur.sx&&view.aspect>1.1)camera.setViewOffset(view.w,view.h,-cur.sx*view.w,0,view.w,view.h);else camera.clearViewOffset();
  camera.updateProjectionMatrix();camera.updateMatrixWorld()}
export function updateCam(dt,sp=4.5){ct+=dt;const k=1-Math.exp(-dt*sp);cur.t.lerp(goal.t,k);cur.d.lerp(goal.d,k).normalize();cur.w=lerp(cur.w,goal.w,k);cur.h=lerp(cur.h,goal.h,k);cur.sx=lerp(cur.sx,goal.sx,k);shake.v*=Math.exp(-dt*9);applyCam()}

const rc=new THREE.Raycaster(),ndc=new THREE.Vector2(),pl=new THREE.Plane();
export function rayTo(x,y,planeY){ndc.set(x/view.w*2-1,1-y/view.h*2);rc.setFromCamera(ndc,camera);pl.set(new THREE.Vector3(0,1,0),-planeY);const o=new THREE.Vector3();return rc.ray.intersectPlane(pl,o)||o}
export function rayHit(x,y,objs){ndc.set(x/view.w*2-1,1-y/view.h*2);rc.setFromCamera(ndc,camera);return rc.intersectObjects(objs,true)[0]}
const pv=new THREE.Vector3();
export function toScreen(v){pv.copy(v).project(camera);return{x:(pv.x+1)/2*view.w,y:(1-pv.y)/2*view.h}}

// 時間で進むアニメ。中断したら全部捨てる
let tw=[];
export function tween(d,fn,e=ease.io){return new Promise(r=>{if(d<=0){fn(1);r();return}tw.push({d,t:0,fn,e,r})})}
export const wait=d=>tween(d,()=>{},ease.lin);
export function updateTweens(dt){const l=tw;tw=[];const done=[];for(const a of l){a.t+=dt;const k=Math.min(1,a.t/a.d);a.fn(a.e(k),k);if(k>=1)done.push(a);else tw.push(a)}for(const a of done)a.r()}
export function clearTweens(){tw=[]}

// ===== 質感 =====
export function ctex(w,h,draw,{srgb=true,rep}={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,c);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
const brushed=ctex(512,512,(g,w,h)=>{g.fillStyle='#8a8a8a';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const y=Math.random()*h,l=60+Math.random()*420,x=Math.random()*w-100,v=90+Math.random()*100|0;g.strokeStyle=`rgba(${v},${v},${v},.22)`;g.lineWidth=.6+Math.random();g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y);g.stroke()}},{srgb:false,rep:[1,1]});
export const M={
  steel:new THREE.MeshStandardMaterial({color:'#b3bbbd',metalness:.95,roughness:.55,roughnessMap:brushed,bumpMap:brushed,bumpScale:.25}),
  steelDark:new THREE.MeshStandardMaterial({color:'#7d8486',metalness:.9,roughness:.5}),
  table:new THREE.MeshStandardMaterial({color:'#7f8a8c',metalness:.9,roughness:.6,roughnessMap:brushed,bumpMap:brushed,bumpScale:.3}),
  black:new THREE.MeshStandardMaterial({color:'#17191a',metalness:.2,roughness:.55}),
  rubber:new THREE.MeshStandardMaterial({color:'#242829',roughness:.85}),
  teal:new THREE.MeshStandardMaterial({color:'#0f5a50',roughness:.45,metalness:.1}),
  cream:new THREE.MeshStandardMaterial({color:'#fbf0d6',roughness:.6}),
  glow:new THREE.MeshBasicMaterial({color:'#ff8a2a'}),
};
export const MS=(o)=>new THREE.MeshStandardMaterial(o);
export const MP=(o)=>new THREE.MeshPhysicalMaterial(o);
export function mesh(g,m,cast=true,recv=true){const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=recv;return o}
export function rbox(w,h,d,r=.3,seg=3){// 角を丸めた箱
  const s=new THREE.Shape(),x=w/2-r,y=d/2-r;s.absarc(x,y,r,0,Math.PI/2);s.absarc(-x,y,r,Math.PI/2,Math.PI);s.absarc(-x,-y,r,Math.PI,Math.PI*1.5);s.absarc(x,-y,r,Math.PI*1.5,Math.PI*2);
  const b=Math.min(.12,r*.5,h*.3);const g=new THREE.ExtrudeGeometry(s,{depth:h-b*2,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:seg*2});g.rotateX(-Math.PI/2);g.translate(0,b,0);return g}

// 湯気
const puff=ctex(64,64,(g)=>{const a=g.createRadialGradient(32,32,2,32,32,31);a.addColorStop(0,'rgba(255,255,255,.55)');a.addColorStop(.5,'rgba(255,255,255,.18)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,64,64)});
const steamM=new THREE.SpriteMaterial({map:puff,transparent:true,depthWrite:false,opacity:.3});
const pool=[];export const steamG=new THREE.Group();scene.add(steamG);
for(let i=0;i<46;i++){const s=new THREE.Sprite(steamM.clone());s.visible=false;steamG.add(s);pool.push({s,l:0,t:1,v:new THREE.Vector3(),z:1,o:.3})}
let pi=0;
export function steam(x,y,z,{n=1,sp=1,size=3,o=.28,vy=5,col='#ffffff',life=1.5}={}){for(let i=0;i<n;i++){const p=pool[pi=(pi+1)%pool.length];p.s.visible=true;p.s.material.color.set(col);p.s.position.set(x+rnd(-sp,sp),y,z+rnd(-sp,sp));p.v.set(rnd(-.8,.8),vy*rnd(.6,1.3),rnd(-.8,.4));p.l=p.t=life*rnd(.7,1.2);p.z=size*rnd(.7,1.3);p.o=o}}
export function updateSteam(dt){for(const p of pool){if(!p.s.visible)continue;p.l-=dt;if(p.l<=0){p.s.visible=false;continue}const k=1-p.l/p.t;p.s.position.addScaledVector(p.v,dt);p.v.multiplyScalar(1-dt*.5);p.s.scale.setScalar(p.z*(.5+k*1.4));p.s.material.opacity=p.o*Math.sin(Math.PI*Math.min(1,k*1.05+.05))}}
export function clearSteam(){for(const p of pool)p.s.visible=false}

// 紙吹雪・火花
const cg=new THREE.PlaneGeometry(.55,.9);const CN=170;
const conf=new THREE.InstancedMesh(cg,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),CN);conf.frustumCulled=false;conf.visible=false;scene.add(conf);
const cd=[];const dummy=new THREE.Object3D();
export function confetti(x,y,z,k=1){const cs=['#ffc23a','#e5432d','#7dbe3c','#fff3d6','#17806f','#ff8f5a'].map(c=>new THREE.Color(c));cd.length=0;conf.visible=true;for(let i=0;i<CN;i++){const a=rnd(Math.PI*2),r=rnd(4,20)*k;cd.push({p:new THREE.Vector3(x,y,z),v:new THREE.Vector3(Math.cos(a)*r,rnd(18,42)*k,Math.sin(a)*r*.6),r:[rnd(6),rnd(6),rnd(6)],w:rnd(3,11)});conf.setColorAt(i,cs[i%cs.length])}conf.instanceColor.needsUpdate=true}
export function updateConfetti(dt){if(!conf.visible)return;let live=0;cd.forEach((c,i)=>{c.v.y-=30*dt;c.v.multiplyScalar(1-dt*1.5);c.p.addScaledVector(c.v,dt);if(c.p.y>-30)live++;dummy.position.copy(c.p);dummy.rotation.set(c.r[0]+=c.w*dt,c.r[1]+=c.w*.6*dt,c.r[2]);dummy.scale.setScalar(1);dummy.updateMatrix();conf.setMatrixAt(i,dummy.matrix)});conf.instanceMatrix.needsUpdate=true;if(!live)conf.visible=false}
export {dummy,THREE};

export function dispose(o){o.traverse(c=>{if(c.isMesh||c.isPoints||c.isLine){if(c.geometry&&!c.geometry.userData.keep)c.geometry.dispose();if(c.isInstancedMesh)c.dispose()}})}
export const keep=g=>{g.userData.keep=true;return g};

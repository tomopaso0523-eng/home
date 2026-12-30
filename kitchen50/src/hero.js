// 仕上がりを見せるステージ（タイトルと結果で使う）
import {THREE,scene,setCam,mesh,MS,M,rbox,ctex,tween,wait,ease,clamp,lerp,rnd,toScreen,shake,confetti,steam,renderer,camera,view,dispose,key,resize} from './gfx.js';
import * as F from './food.js';import {ING} from './data.js';import {S} from './audio.js';import {el,$} from './ui.js';
const V=THREE.Vector3;
const bg=ctex(16,512,(g)=>{const a=g.createLinearGradient(0,0,0,512);a.addColorStop(0,'#0c3a35');a.addColorStop(.5,'#1a7264');a.addColorStop(.72,'#0f4b43');a.addColorStop(1,'#061f1c');g.fillStyle=a;g.fillRect(0,0,16,512)});
const wood=ctex(512,512,(g,w)=>{g.fillStyle='#a86a35';g.fillRect(0,0,w,w);for(let i=0;i<260;i++){g.strokeStyle=`rgba(${70+rnd(60)|0},${32+rnd(30)|0},10,${rnd(.06,.3)})`;g.lineWidth=rnd(.6,3.4);const y=rnd(w);g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd(-16,16),w*.6,y+rnd(-16,16),w,y+rnd(-8,8));g.stroke()}});
export class Hero{
  constructor(){const R=this.root=new THREE.Group();scene.add(R);scene.background=bg;this.t=0;this.spin=.35;const T=this.T=new THREE.Group();R.add(T);
    const fl=mesh(new THREE.CircleGeometry(90,64).rotateX(-Math.PI/2),MS({color:'#0c4a42',roughness:.55,metalness:.1}));fl.position.y=-2.6;R.add(fl);
    const d=mesh(new THREE.CylinderGeometry(10.4,10.4,1.1,80),MS({map:wood,roughness:.5}));d.position.y=-1.1;const e=mesh(new THREE.CylinderGeometry(10.8,11,1,80),M.steel);e.position.y=-2;T.add(d,e);
    const pt=ctex(512,512,g=>{g.fillStyle='#fff3da';g.fillRect(0,0,512,512);g.fillStyle='#0f5a50';for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%2)g.fillRect(x*64,y*64,64,64);g.globalAlpha=.88;g.fillStyle='#fff3da';g.fillRect(0,0,512,512)});const pp=mesh(new THREE.PlaneGeometry(13.4,13.4,12,12).rotateX(-Math.PI/2),MS({map:pt,roughness:.8,side:THREE.DoubleSide}));const q=pp.geometry.attributes.position;for(let i=0;i<q.count;i++){const r=Math.hypot(q.getX(i),q.getZ(i));q.setY(i,Math.max(0,r-6)*.13+rnd(.05))}pp.geometry.computeVertexNormals();pp.position.y=-.5;pp.rotation.y=.4;T.add(pp);
    this.items=[]}
  add(o,x=0,z=0,s=1){const g=new THREE.Group();g.add(o);g.position.set(x,-.38,z);g.scale.setScalar(s);this.T.add(g);this.items.push(g);return g}
  clear(){for(const i of this.items){this.T.remove(i);dispose(i)}this.items=[]}
  camTitle(inst){setCam({t:[0,view.aspect>1.1?4:-6.5,0],d:[.12,.34,.94],w:23,h:view.aspect>1.1?25:41,sx:.2},inst)}
  camBig(H=7){setCam({t:[0,H/2,0],d:[.1,.24,.97],w:23,h:Math.max(26,H*2.1),sx:0})}
  camRes(H=7){setCam({t:[0,view.aspect>1.1?3.4:-H*.5-5.2,0],d:[.12,.36,.93],w:21,h:view.aspect>1.1?24:44,sx:-.2})}
  update(dt){this.t+=dt;this.T.rotation.y+=dt*this.spin;if(this.lbs)for(const l of this.lbs){const p=toScreen(l.v());l.e.style.left=p.x+'px';l.e.style.top=p.y+'px'}}
  dispose(){this.unlabel();scene.remove(this.root);dispose(this.root);scene.background=null}
  // タイトル：具が落ちてきて勝手に組み上がる
  async loop(recs){let i=0;this.alive=true;while(this.alive){this.clear();const b=F.ideal(recs[i++%recs.length]);const g=this.add(b);const L=b.userData.layers;for(const l of L)l.c.position.y=l.y0+34;for(const l of L){tween(.34,k=>{l.c.position.y=lerp(l.y0+34,l.y0,k)},ease.in).then(()=>{tween(.3,k=>{g.scale.set(1+Math.sin(k*Math.PI)*.045,1-Math.sin(k*Math.PI)*.07,1+Math.sin(k*Math.PI)*.045)},ease.lin)});await wait(.17)}
      await wait(3.6);await tween(.8,k=>F.explode(b,k*.62),ease.io);await wait(1.7);await tween(.35,k=>F.explode(b,(1-k)*.62),ease.in);await wait(1.8);await tween(.4,k=>{g.position.x=-k*46;},ease.in)}}
  // 検品：層をばらして採点を見せ、また閉じる
  async inspect(ls,inv,fx){this.clear();this.spin=0;this.T.rotation.y=-.35;const b=F.stackUp(ls,inv),H=b.userData.H,L=b.userData.layers,g=this.add(b);this.b=b;g.position.y=26;this.camBig(H+3);
    await tween(.3,k=>g.position.y=lerp(26,-.38,k),ease.in);S.thud();shake.v=.5;await tween(.22,k=>{const q=Math.sin(k*Math.PI)*.12;g.scale.set(1+q,1-q,1+q)},ease.lin);steam(0,H,0,{n:8,sp:4,size:6,o:.22});await wait(.25);
    const n=L.length,K=n>9?.62:.95,EH=H+(n-1)*1.75*K;setCam({t:[0,EH/2-.5,0],d:[.1,.2,.98],w:30,h:Math.max(30,EH*1.42)});
    const ring=mesh(new THREE.TorusGeometry(7.4,.09,8,80).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffc23a'}),false,false);this.root.add(ring);S.scan();
    this.lbs=[];const shown=new Set();const spin=tween(1.5,(k,t)=>{F.explode(b,K*ease.out(clamp(t*1.6)));ring.position.y=t*EH;this.T.rotation.y=-.35+t*.7;L.forEach((l,i)=>{if(!shown.has(i)&&ring.position.y>l.c.position.y&&l.recs&&t>.25){shown.add(i);const r=l.recs[0],e=el('div','lb'+(shown.size%2?'':' l'),`<i>${r.label}</i><b class="${r.score<70?'lo':''}">${r.score}</b>`);const sd=shown.size%2?5.5:-5.5;$('#fx').append(e);this.lbs.push({e,v:()=>new V(sd,l.c.position.y+.4,0)});S.tick(shown.size*2)}})},ease.lin);await spin;this.root.remove(ring);await wait(1.5);
    this.unlabel();await tween(.26,k=>F.explode(b,K*(1-k)),ease.in);S.thud();shake.v=.55;tween(.25,k=>{const q=Math.sin(k*Math.PI)*.14;g.scale.set(1+q,1-q,1+q)},ease.lin);this.spin=.4;this.H=H}
  unlabel(){if(this.lbs){this.lbs.forEach(l=>l.e.remove());this.lbs=null}}
  drop(o,x,z,s=1){const g=this.add(o,x,z,s);g.position.y=26;return tween(.3,k=>g.position.y=lerp(26,-.38,k),ease.in).then(()=>{S.thud();shake.v=.35})}
  // 写真：いまの仕上がりを正方形で撮る
  photo(sz=1080,def={t:[0,4.6,0],d:[.14,.3,.95],w:20,h:17}){const r=this.T.rotation.y,pa=view.aspect;this.T.rotation.y=.35;renderer.setPixelRatio(1);renderer.setSize(sz,sz,false);const w=view.w,h=view.h;view.w=view.h=sz;view.aspect=1;camera.aspect=1;setCam(def,true);renderer.render(scene,camera);const c=document.createElement('canvas');c.width=c.height=sz;c.getContext('2d').drawImage(renderer.domElement,0,0);this.T.rotation.y=r;view.w=w;view.h=h;view.aspect=pa;resize();return c}
}

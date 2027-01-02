// 厨房のセット（作業台・ビン・トースター・ソースガン・包み紙・箱）
import {THREE,M,MS,MP,mesh,rbox,ctex,rnd,clamp,lerp,ss,scene,keep,map} from './gfx.js';
import * as F from './food.js';
import {ING,nm} from './data.js';
export const FONT='"Dela Gothic One","Hiragino Kaku Gothic StdN","Hiragino Sans",sans-serif';

const tileT=ctex(256,256,(g,w)=>{g.fillStyle='#0a3c37';g.fillRect(0,0,w,w);for(let y=0;y<4;y++)for(let x=-1;x<3;x++){const v=Math.random()*14-7;g.fillStyle=`rgb(${22+v},${104+v},${94+v})`;g.fillRect(x*128+(y%2)*64+3,y*64+3,122,58);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x*128+(y%2)*64+3,y*64+3,122,6)}},{rep:[7,4]});
const wallM=MS({map:tileT,roughness:.3});
export function room(){
  const g=new THREE.Group();const t=mesh(new THREE.BoxGeometry(120,2,70),M.table);t.position.set(0,-1,2);g.add(t);
  const w=mesh(new THREE.PlaneGeometry(140,80),wallM,false);w.position.set(0,34,-33);g.add(w);
  const lip=mesh(new THREE.BoxGeometry(120,1.6,1.2),M.steel);lip.position.set(0,.4,-31);g.add(lip);return g}

// 保温キャビネット（奥の棚）
export function cabinet(){const g=new THREE.Group();for(const s of[-1,1]){const b=mesh(rbox(15,15,8,.5),M.steelDark);b.position.set(s*22,0,-26);g.add(b);for(let i=0;i<3;i++){const h=mesh(new THREE.BoxGeometry(12.5,3,.4),M.black);h.position.set(s*22,2.8+i*4.4,-21.9);const l=mesh(new THREE.PlaneGeometry(12,.5),M.glow,false,false);l.position.set(s*22,4.0+i*4.4,-21.66);g.add(h,l)}}return g}
export function toaster(steamer){const g=new THREE.Group();const b=mesh(rbox(23,10,7.5,.8),M.steel);b.position.y=0;const slot=mesh(new THREE.BoxGeometry(21,3.4,.5),M.black);slot.position.set(0,2.6,3.7);
  const gm=new THREE.MeshBasicMaterial({color:'#ff7a1e',transparent:true,opacity:.15});const glow=mesh(new THREE.PlaneGeometry(20,2.6),gm,false,false);glow.position.set(0,2.6,3.99);
  const plate=mesh(new THREE.PlaneGeometry(9,1.7),new THREE.MeshBasicMaterial({map:label(steamer?'スチーマー':'トースター','#0c2d2a','#ffc23a',360,68)}),false,false);plate.position.set(0,7.5,3.82);
  const lt=mesh(new THREE.SphereGeometry(.45,16,12),new THREE.MeshBasicMaterial({color:'#5a2a10'}),false,false);lt.position.set(8.5,7.5,3.8);g.add(b,slot,glow,plate,lt);g.position.z=-22;
  g.userData.heat=v=>{gm.opacity=.15+v*.85;lt.material.color.set(v>.05?'#ff5a1e':'#3c7a4a')};g.userData.heat(0);return g}
export function label(t,bg,fg,w=256,h=80,fs){return ctex(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;let s=fs||h*.6;g.font=`${s}px ${FONT}`;while(g.measureText(t).width>w*.92&&s>10){s-=2;g.font=`${s}px ${FONT}`}g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2+h*.03)})}

export function gun(k){// ソースガン
  const g=new THREE.Group(),c=ING[k].c;const body=mesh(new THREE.CylinderGeometry(1.75,1.75,7,36),MP({color:'#f6f3ea',roughness:.3,clearcoat:.5}));body.position.y=5.2;
  const band=mesh(new THREE.CylinderGeometry(1.8,1.8,3.6,36,1,true),MS({color:c,roughness:.4}));band.position.y=5.4;const cap=mesh(new THREE.CylinderGeometry(1.5,1.85,.9,36),M.steel);cap.position.y=9.1;
  const head=mesh(new THREE.CylinderGeometry(1.95,2.3,1.1,36),M.steel);head.position.y=1.2;const grip=mesh(rbox(1.1,5,1.6,.4),M.rubber);grip.position.set(3,3.4,0);grip.rotation.z=-.12;const br=mesh(rbox(3,1,1.2,.3),M.rubber);br.position.set(2,7.4,0);
  const tr=mesh(rbox(.5,2.4,.7,.2),MS({color:'#e5432d',roughness:.4}));tr.position.set(2.1,4.3,0);g.add(body,band,cap,head,grip,br,tr);for(const[x,z]of[[0,0],[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]]){const n=mesh(new THREE.CylinderGeometry(.34,.24,.8,12),M.black);n.position.set(x,.35,z);g.add(n)}g.userData.tr=tr;return g}

const BW=5.5,BD=6.7;
export function bin(k,rec,easy){// 食材ビン。中身は本物のモデルを縮めて入れる
  const g=new THREE.Group(),kind=ING[k].k,fr=M.steel;const H=1.5;
  const add=(w,h,d,x,y,z,m=fr)=>{const b=mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b)};
  add(BW,H,.28,0,H/2,-BD/2);add(BW,H,.28,0,H/2,BD/2-1.25);add(.28,H,BD-1.2,-BW/2+.14,H/2,-.6);add(.28,H,BD-1.2,BW/2-.14,H/2,-.6);add(BW-.4,.1,BD-1.4,0,.06,-.6,kind==='sauce'?M.rubber:M.steelDark);
  const pl=mesh(new THREE.PlaneGeometry(BW-.15,1.75),new THREE.MeshBasicMaterial({map:label(nm(k,easy),'#fff3d6','#1b2b29',256,82)}),false,false);pl.rotation.x=-.95;pl.position.set(0,.85,BD/2-.42);g.add(pl);g.userData.plate=pl;
  const c=new THREE.Group();c.position.set(0,.2,-.6);g.add(c);g.userData.c=c;
  const put=(o,x,y,z,s,ry=0)=>{const w=new THREE.Group();w.add(o);w.position.set(x,y,z);w.scale.setScalar(s);w.rotation.y=ry;c.add(w)};
  if(kind==='sauce')put(gun(k),-.35,.1,-.3,.86);
  else if(k==='pickle')for(let i=0;i<15;i++){const o=F.pickle();o.rotation.set(rnd(-.35,.35),0,rnd(-.35,.35));put(o,rnd(-1.4,1.4),.1+i*.075,rnd(-1.7,1.7),.72,rnd(6))}
  else if(kind==='sprinkle'){const m=mesh(new THREE.SphereGeometry(1,24,12),MS({color:k==='onion'?'#e9dfc2':'#8fb545',roughness:.8}));m.scale.set(2.3,1.0,2.5);c.add(m);const s=new F.Sprinkle(k,90);const N=k==='onion'?90:130;for(let i=0;i<N;i++){const a=rnd(6.28),r=Math.sqrt(Math.random())*2.35;const q=s.add(Math.cos(a)*r,0,Math.sin(a)*r*1.05);if(!q)break;s.rest(q,Math.sqrt(Math.max(0,1-r*r/6.6))*1.02-.02);q.s*=k==='onion'?.95:.62;s.put(q)}c.add(s.g)}
  else if(kind==='pan'){const m=mesh(new THREE.CylinderGeometry(2.45,2.45,.2,40),F.sauceM.teri);m.position.y=.75;m.scale.z=1.02;c.add(m)}
  else{const n={cheese:7,halfcheese:7,patty:3,pork:3,fish:2,leaf:3,heel:2,crown:1}[k]||2;const st={cheese:.25,halfcheese:.25,patty:.8,pork:.92,fish:1.4,leaf:.42,heel:1.4,crown:3.3}[k];for(let i=0;i<n;i++){const o=F.make(k,rec);if(o.userData.drape)o.userData.drape(0);put(o,rnd(-.12,.12),i*st*.49,rnd(-.12,.12),.49,k==='cheese'?rnd(-.1,.1):k==='leaf'?rnd(6):0)}}
  const hit=new THREE.Mesh(new THREE.BoxGeometry(BW+.2,4.5,BD+.3),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=1.6;hit.userData.bin=k;g.add(hit);g.userData.hit=hit;
  const ring=mesh(new THREE.PlaneGeometry(BW+1.1,BD+1.1),new THREE.MeshBasicMaterial({color:'#ff9500',toneMapped:false,transparent:true,opacity:0,depthWrite:false}),false,false);ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);g.userData.ring=ring;return g}
export const BIN={w:BW,d:BD,pos:i=>[(i%4-1.5)*(i<4?5.95:5.62),0,i<4?13.2:20.6]};

// ===== 包み紙：頂点を折り目に沿って動かす =====
const N=56,R=5.25;
export class Wrap{
  constructor(rec){const W=this.W=32;const g=this.geo=new THREE.PlaneGeometry(W,W,N,N);g.rotateX(-Math.PI/2);this.b=g.attributes.position.array.slice();this.f=[0,0,0,0];this.h=5;this.un=1;
    const tex=ctex(1024,1024,(c,w)=>{c.fillStyle='#fff3da';c.fillRect(0,0,w,w);c.save();c.translate(w/2,w/2);
      c.globalAlpha=.9;for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){if(Math.abs(x)<2&&Math.abs(y)<2)continue;const X=x*92+(y%2?46:0),Y=y*92;c.fillStyle=(x+y)%2?rec.col:'#0f5a50';c.beginPath();if((x+y)%3===0){c.arc(X,Y,15,Math.PI,0);c.fillRect(X-15,Y+3,30,6);c.fill()}else{c.arc(X,Y,8,0,7);c.fill()}}c.globalAlpha=1;
      c.fillStyle=rec.col;c.beginPath();c.arc(0,0,168,0,7);c.fill();F.owl(c,0,-38,88);c.fillStyle='#fff3da';let s=58;c.textAlign='center';do{c.font=`${s}px ${FONT}`;s-=2}while(c.measureText(rec.label).width>268);c.fillText(rec.label,0,100);c.font=`22px ${FONT}`;c.fillText('OWL BURGER',0,134);c.restore()});tex.flipY=false;
    const it=ctex(512,512,(c,w)=>{c.fillStyle='#fff6e2';c.fillRect(0,0,w,w);c.fillStyle='#efe2c4';for(let y=0;y<13;y++)for(let x=0;x<13;x++)if((x+y)%2){c.beginPath();c.arc(x*41+10,y*41+10,5,0,7);c.fill()}c.strokeStyle='#e8d6ae';c.lineWidth=3;c.strokeRect(7,7,w-14,w-14)});this.in=mesh(g,MS({map:it,roughness:.75,side:THREE.FrontSide}));this.out=mesh(g,MS({map:tex,roughness:.6,side:THREE.BackSide}));
    this.g=new THREE.Group();this.g.add(this.in,this.out);this.seed=rnd(100);this.update()}
  axis(d,t,h,r,lo){// 中心からの距離 d を、折りの進み t で曲げた先
    if(d<=r)return[d,0,0];const a1=ss(0,.62,t)*Math.PI/2,a2=ss(.34,1,t)*Math.PI/2;const s=d-r,s1=Math.min(s,h);let p=r+Math.cos(a1)*s1,y=Math.sin(a1)*s1,th=a1;if(s>h){th=a1+a2;p+=Math.cos(th)*(s-h);y+=Math.sin(th)*(s-h)}return[Math.max(p,lo),y,th]}
  update(){const P=this.geo.attributes.position,b=this.b,h=this.h,[fF,fB,fL,fR]=this.f,un=this.un;
    for(let i=0;i<P.count;i++){let x=b[i*3],z=b[i*3+2];const ax=Math.abs(x);
      const rz=R*(1-.13*Math.pow(clamp(ax/R),4)),cov=1-ss(R-.8,R+2.6,ax);const any=Math.max(fF,fB);const hh=lerp(lerp(h,.5,any),h,cov);
      const tz=z>0?fF:fB;const top=z>0?.12:.02;let [pz,y]=this.axis(Math.abs(z),tz,hh,rz,-R*.7);y+=tz>0?top*tz:0;pz*=Math.sign(z)||1;
      const cr=Math.sin(x*1.9+this.seed)*Math.sin(z*1.4+x*.6)*.13+Math.sin(x*.7+z*2.3)*.08;const k=Math.max(fF,fB,fL,fR);y+=cr*(.25+k*.9)*(Math.hypot(x,z)>R-1?1:.15);
      const tx=x>0?fR:fL;let nx=x;if(tx>0){const rr=R*(1-.1*Math.pow(clamp(Math.abs(pz)/R),4));const [px,py,th]=this.axis(ax,tx,h+.35,rr,-R*.75);const yy=ax>rr?y*.55:y;nx=(px-Math.sin(th)*yy*(ax>rr?1:0))*Math.sign(x);y=ax>rr?py+Math.cos(th)*yy+(x>0?.22:.1)*tx:y;if(ax>rr){const pinch=ss(R,W0,ax)*tx*.45;pz*=1-pinch}}
      y+=.02;if(un<1){const e=ss(0,1,un*1.6-(z/this.W+.5)*.6);y+=(1-e)*7*Math.sin((z/this.W+.5)*3);nx*=lerp(.75,1,e);pz=lerp(-15,pz,e)}
      P.setXYZ(i,nx,Math.max(y,.02),pz)}
    P.needsUpdate=true;this.geo.computeVertexNormals()}
}
const W0=15.9;

// ===== 2段用の紙箱 =====
export class Box{
  constructor(rec){this.g=new THREE.Group();const face=(tex)=>MS({color:tex?'#fff':'#0f5a50',map:tex||null,roughness:.55});const inn=MS({color:'#e6d3a6',roughness:.85,side:THREE.BackSide});
    const side=ctex(512,128,(c)=>{c.fillStyle='#0f5a50';c.fillRect(0,0,512,128);c.fillStyle='#ffb92e';for(let i=0;i<9;i++)c.fillRect(i*62+6,0,14,128);c.fillStyle='#0f5a50';c.fillRect(90,24,332,80);c.fillStyle='#fff3d6';c.font=`46px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(rec.label,256,66,310)});
    const top=ctex(512,512,(c)=>{c.fillStyle='#0f5a50';c.fillRect(0,0,512,512);c.strokeStyle='#ffb92e';c.lineWidth=16;c.strokeRect(28,28,456,456);F.owl(c,256,200,120);c.fillStyle='#ffb92e';c.font=`56px ${FONT}`;c.textAlign='center';c.fillText(rec.label,256,408,420)});
    const tray=(h,sg,lid)=>{const t=new THREE.Group(),A=5.75,B=6.15;const q=(p,uv,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();t.add(mesh(g,m),mesh(g,inn))};
      const uv=lid?[1,1,0,1,0,0,1,0]:[0,0,1,0,1,1,0,1];const sm=face(side);q([-A,0,A,A,0,A,B,h,B,-B,h,B],uv,sm);q([A,0,-A,-A,0,-A,-B,h,-B,B,h,-B],uv,sm);q([-A,0,-A,-A,0,A,-B,h,B,-B,h,-B],uv,sm);q([A,0,A,A,0,-A,B,h,-B,B,h,B],uv,sm);
      const tm=lid?face(top):face();q([-A,.03,-A,A,.03,-A,A,.03,A,-A,.03,A],lid?[1,1,0,1,0,0,1,0]:[0,0,1,0,1,1,0,1],tm);return t};
    this.base=tray(2.3,1,false);this.base.position.x=6.3;this.lid=new THREE.Group();const l=tray(2.3,-1,true);l.position.x=-6.3;this.lid.add(l);this.l=l;this.g.add(this.base,this.lid);this.close(0)}
  close(t){this.lid.position.y=2.3*ss(0,1,t);this.lid.rotation.z=-Math.PI*t;this.l.scale.y=lerp(1,3.2,ss(.1,.8,t));this.l.position.y=lerp(0,-2.3*3.2,ss(.1,.9,t))*1}
}

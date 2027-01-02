import {THREE,M,MS,MP,mesh,rbox,ctex,n3,fbm,rnd,clamp,lerp,ss,dummy,keep} from './gfx.js';
const C=h=>new THREE.Color(h);const V=THREE.Vector3;

// 回転体＋ノイズで「焼き物らしい」形を作る
export function blob(prof,seg,disp,col,rs){
  const n=prof.length,pos=[],cl=[],idx=[];const c=new THREE.Color();
  const add=(x,y,z,i,t)=>{const d=disp?disp(x,y,z,i):null;if(d){x+=d[0];y+=d[1];z+=d[2]}pos.push(x,y,z);if(col){col(c,x,y,z,t);cl.push(c.r,c.g,c.b)}};
  add(0,prof[0][1],0,0,0);
  for(let i=1;i<n-1;i++)for(let j=0;j<seg;j++){const a=j/seg*Math.PI*2,k=prof[i][0]*(rs?rs(a):1);add(Math.cos(a)*k,prof[i][1],Math.sin(a)*k,i,i/(n-1))}
  add(0,prof[n-1][1],0,n-1,1);const last=pos.length/3-1,at=(i,j)=>1+(i-1)*seg+(j%seg);
  for(let j=0;j<seg;j++){idx.push(0,at(1,j),at(1,j+1));for(let i=1;i<n-2;i++)idx.push(at(i,j),at(i+1,j),at(i,j+1),at(i,j+1),at(i+1,j),at(i+1,j+1));idx.push(at(n-2,j),last,at(n-2,j+1))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setIndex(idx);g.computeVertexNormals();return keep(g)}
const mix3=(o,a,b,t)=>o.copy(a).lerp(b,clamp(t));

// ===== バンズ =====
const toastTex=(steam)=>ctex(512,512,(g,w)=>{const c=w/2;const im=g.createImageData(w,w),d=im.data;
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const dx=(x-c)/c,dy=(y-c)/c,r=Math.hypot(dx,dy);const n=fbm(x*.018,y*.018,1,4),f=fbm(x*.11,y*.11,5,2),p=fbm(x*.21,y*.21,9,2);
    let t=clamp(.62+n*1.15+f*.5-ss(.72,1,r)*.75);if(steam)t*=.12;const pore=p<-.2?.78:1;
    const a=[250,226,176],b=[196,122,52],e=[122,64,24];let q=[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];if(!steam&&t>.82){const u=(t-.82)*3;q=q.map((v,i)=>lerp(v,e[i],clamp(u)*.6))}
    const i=(y*w+x)*4;d[i]=q[0]*pore;d[i+1]=q[1]*pore;d[i+2]=q[2]*pore;d[i+3]=255}g.putImageData(im,0,0)});
const tt=toastTex(false),ts=toastTex(true);
const cutM=MS({map:tt,bumpMap:tt,bumpScale:1.2,roughness:.92}),cutS=MS({map:ts,bumpMap:ts,bumpScale:.8,roughness:.95});
const crustM=MP({vertexColors:true,roughness:.5,clearcoat:.28,clearcoatRoughness:.45});const crumbM=MS({vertexColors:true,roughness:.9});
const disc=keep(new THREE.CircleGeometry(4.93,72).rotateX(-Math.PI/2));
const cA=C('#a9571c'),cB=C('#cf8736'),cD=C('#f1d39a'),cE=C('#8a3f12');
const domeP=t=>{const a=t*Math.PI/2;return[5.12*Math.pow(Math.sin(a),.8),2.75*(1-Math.pow(Math.cos(a),.82))]};
const crownGeo=(()=>{const p=[[0,0]];for(let i=1;i<=24;i++)p.push(domeP(i/24));p.push([5.13,2.95],[5.08,3.12],[4.98,3.25],[4.9,3.3],[4.4,3.29],[0,3.29]);
  return blob(p,80,(x,y,z,i)=>{if(i>26)return null;const n=fbm(x*.22,y*.22,z*.22,2)*.22+fbm(x*1.6,y*1.6,z*1.6,2)*.035;const l=Math.hypot(x,y-3,z)||1;return[x/l*n,(y-3)/l*n,z/l*n]},
    (c,x,y,z)=>{const h=y/3.3,n=fbm(x*.5,y*.5,z*.5,3);mix3(c,cA,cB,h*1.25+n*.8);if(h<.25)c.lerp(cE,(.25-h)*1.2+n*.3);if(h>.72)c.lerp(cD,ss(.72,.93,h+n*.12))})})();
const heelGeo=blob([[0,0],[.5,0],[1,0],[1.5,0],[2,0],[2.5,0],[3,0],[3.5,.01],[4,.02],[4.6,.08],[4.95,.28],[5.08,.6],[5.08,.95],[5,1.2],[4.9,1.34],[4.4,1.33],[0,1.33]],80,(x,y,z,i)=>{if(i<9||i>14)return null;const n=fbm(x*.3,y*.3,z*.3+4,3)*.16,l=Math.hypot(x,z)||1;return[x/l*n,0,z/l*n]},
  (c,x,y,z)=>{const n=fbm(x*.6,y*.6,z*.6,3);mix3(c,cB,cD,ss(.1,.75,y+n*.35));if(y<.2)c.lerp(cA,.7+n*.4)});
const clubGeo=blob([[0,0],[4.4,0],[4.9,.04],[5,.25],[5.02,.65],[5,1.05],[4.9,1.26],[4.4,1.25],[0,1.25]],80,(x,y,z,i)=>{if(i<2||i>6)return null;const n=fbm(x*.35,y*.5,z*.35+9,3)*.2,l=Math.hypot(x,z)||1;return[x/l*n,0,z/l*n]},(c,x,y,z)=>{mix3(c,cD,C('#e3b673'),fbm(x*.8,y*1.4,z*.8,3)*1.4+.2)});
const seedG=keep(new THREE.SphereGeometry(.2,8,6).scale(1.35,.5,.85)),seedM=MS({color:'#f6e3b0',roughness:.55});
const wrapG=(h,...o)=>{const g=new THREE.Group();g.add(...o);g.userData.h=h;return g};
export function crown(sesame,steam){// 逆さ（切り口が上）
  const d=mesh(disc,steam?cutS:cutM,false);d.position.y=3.315;const g=wrapG(3.3,mesh(crownGeo,crustM),d);
  if(sesame){const N=105,im=new THREE.InstancedMesh(seedG,seedM,N);let k=0;for(let i=0;i<N;i++){const t=.06+.6*Math.sqrt((i+.5)/N)+rnd(-.02,.02),a=i*2.39996+rnd(-.25,.25),p=domeP(t);dummy.position.set(Math.cos(a)*p[0],p[1]-.03,Math.sin(a)*p[0]);
      const nn=new V(Math.cos(a)*p[0]/5.1,(p[1]-3.2)/3.2,Math.sin(a)*p[0]/5.1).normalize();dummy.quaternion.setFromUnitVectors(new V(0,1,0),nn);dummy.rotateY(rnd(6));dummy.scale.setScalar(rnd(.8,1.1));dummy.updateMatrix();im.setMatrixAt(k++,dummy.matrix)}im.castShadow=true;g.add(im)}
  return g}
export function heel(steam){const d=mesh(disc,steam?cutS:cutM,false);d.position.y=1.355;return wrapG(1.35,mesh(heelGeo,crustM),d)}
export function club(){const d=mesh(disc,cutM,false);d.position.y=1.275;const e=mesh(disc,cutM,false);e.rotation.x=Math.PI;e.position.y=-.01;return wrapG(1.27,mesh(clubGeo,crumbM),d,e)}
// 上下を返した向きで使うもの
export const flip=(o)=>{const g=new THREE.Group(),h=o.userData.h;o.rotation.x=Math.PI;o.position.y=h;g.add(o);g.userData.h=h;return g};

// ===== 肉 =====
const pProf=(r,h)=>{const p=[[0,0]];for(let i=1;i<=9;i++)p.push([r*.93*i/9,0]);p.push([r*.985,h*.18],[r,h*.5],[r*.985,h*.82]);for(let i=22;i>=1;i--)p.push([r*.93*i/22,h]);p.push([0,h]);return p};
const kD=C('#2c150b'),kM=C('#5e3320'),kL=C('#8d5a3a'),kR=C('#c08a80'),kR2=C('#dcb0a6');
const pattyBase=(r,h,s)=>blob(pProf(r,h),84,(x,y,z)=>{const a=Math.atan2(z,x),w=n3(Math.cos(a)*1.3+s,Math.sin(a)*1.3,s)*.3,l=Math.hypot(x,z)||1,k=clamp(l/r)**4*w;const b=(fbm(x*1.15,y*2+s,z*1.15,3)*.36+fbm(x*4,y+s,z*4,2)*.12)*(y>h*.5?1:-1);return[x/l*k,b*.8,z/l*k]},
  (c,x,y,z)=>{const n=fbm(x*.8+s,y,z*.8,3),m=fbm(x*3,y*2,z*3+s,2);mix3(c,kM,kL,.35+n*1.6+m);if(m+n<-.1)c.lerp(kD,.75)});
// ひき肉・パン粉の「粒」を作る（いちばん近い粒と2番目との距離）
function grains(sz,cells,pal,seed){const pts=[];for(let i=0;i<(cells+2)*(cells+2);i++)pts.push([Math.random(),Math.random(),Math.random()]);const h=new Float32Array(sz*sz),out=pal.map(()=>new Uint8ClampedArray(sz*sz*4)),bm=new Uint8ClampedArray(sz*sz*4);
  for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){const wx=n3(x*.02,y*.02,seed)*.9,wy=n3(x*.02,y*.02,seed+9)*.9,u=x/sz*cells+wx,v=y/sz*cells+wy,cx=Math.floor(u),cy=Math.floor(v);let a=9,b=9,id=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const k=((cy+j+cells)%cells)*cells+((cx+i+cells)%cells),p=pts[k];const d=Math.hypot(cx+i+p[0]-u,cy+j+p[1]-v);if(d<a){b=a;a=d;id=p[2]}else if(d<b)b=d}
    const e=clamp((b-a)*2.6),low=fbm(x*.011,y*.011,seed+3,3),f=n3(x*.35,y*.35,seed)*.5;const i=(y*sz+x)*4,hh=e*.75+id*.25+f*.12;bm[i]=bm[i+1]=bm[i+2]=hh*255;bm[i+3]=255;pal.forEach((fn,q)=>{const c=fn(e,id,low,f);out[q][i]=c[0];out[q][i+1]=c[1];out[q][i+2]=c[2];out[q][i+3]=255})}
  const T=(d,s)=>ctex(sz,sz,g=>g.putImageData(new ImageData(d,sz,sz),0,0),{srgb:s,rep:[1,1]});return[...out.map(o=>T(o,true)),T(bm,false)]}
const L3=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],clamp(t)));
const [beefT,rawT,beefB]=grains(512,44,[(e,id,l,f)=>{let c=L3([104,60,36],[150,96,62],id*.6+f*.7+.15);c=L3([70,37,21],c,.35+e*.9);return L3(c,[52,27,15],ss(-.02,.34,l+id*.1-.02)*.62)},
  (e,id,l,f)=>L3([188,122,114],L3([206,142,132],[232,190,182],id*.8+f*.7),.4+e+l*.4)],4);
const [crumbT,crumbB]=grains(512,42,[(e,id,l,f)=>L3([146,78,18],L3([206,134,44],[243,190,96],id+f*.7),.25+e+l*.5)],21);
const planar=(g,r,y)=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z)||1,k=1+Math.max(0,l-r*.92)*0;u[i*2]=.5+(x+x/l*(p.getY(i)-y)*.0)/(r*2.1)*k;u[i*2+1]=.5+z/(r*2.1)+p.getY(i)*.05}g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.deleteAttribute('color');return g};
const pg=[1,7].map(s=>planar(pattyBase(5.12,.82,s),5.12,.8)),porkG=planar(pattyBase(5.0,.95,15),5,.9);
const pattyM=MP({map:beefT,bumpMap:beefB,bumpScale:1.7,roughness:.55,clearcoat:.4,clearcoatRoughness:.35});const rawM=MP({map:rawT,bumpMap:beefB,bumpScale:1.1,roughness:.8,clearcoat:.12});
let pi=0;
export function patty(){return wrapG(.8,mesh(pg[pi++%2],pattyM))}
const porkM=MP({map:beefT,bumpMap:beefB,bumpScale:1.6,roughness:.6,clearcoat:.3,clearcoatRoughness:.4});
export function pork(){const m=mesh(porkG,porkM.clone());const g=wrapG(.92,m);g.userData.coat=t=>{m.material.color.setRGB(lerp(1.15,.42,t),lerp(1.05,.26,t),lerp(1,.16,t));m.material.clearcoat=.3+.7*t;m.material.clearcoatRoughness=lerp(.4,.08,t);m.material.roughness=lerp(.6,.28,t)};g.userData.coat(0);return g}
// 生→焼けのパティ
export function cookPatty(){const m=mesh(pg[pi++%2],rawM.clone());const o=wrapG(.8,m);o.userData.cook=t=>{if(t>=1){const b=clamp(1-(t-1)*.6,.22,1);if(m.userData.c!==1){m.userData.c=1;m.material=pattyM.clone()}m.material.color.setScalar(b)}else m.material.color.setRGB(lerp(1,.72,t*3),lerp(1,.6,t*3),lerp(1,.5,t*3))};return o}
// フィッシュ
const fishG=blob(pProf(4.35,1.45),96,(x,y,z)=>{const l=Math.hypot(x,z)||1,b=fbm(x*2.2,y*2.2,z*2.2,3)*.42+fbm(x*6,y*6,z*6,2)*.16;return[x/l*b*clamp(l/4),(y>.7?b:-b)*.7,z/l*b*clamp(l/4)]},(c,x,y,z)=>{const n=fbm(x*1.4,y*1.4,z*1.4,3),m=fbm(x*5,y*5,z*5,2);mix3(c,C('#b8701f'),C('#e9ad4c'),.5+n*1.3+m*1.2);if(m<-.22)c.lerp(C('#8a4a12'),.6)},a=>Math.pow(Math.pow(Math.abs(Math.cos(a)),5)+Math.pow(Math.abs(Math.sin(a)),5),-1/5));
planar(fishG,4.9,1.4);const fishM=MS({map:crumbT,bumpMap:crumbB,bumpScale:4,roughness:.75});
export const fish=()=>wrapG(1.4,mesh(fishG,fishM));

// ===== チーズ =====（角が熱で垂れる）
const cheeseM=MP({color:'#ff9d12',roughness:.36,clearcoat:.35,clearcoatRoughness:.35,emissive:'#7a3200',emissiveIntensity:.32});
export function cheese(half){const w=8.7,d=half?4.5:8.7,g=new THREE.BoxGeometry(w,.24,d,20,1,half?10:20);g.translate(0,.12,0);const b=g.attributes.position.array.slice();const m=mesh(g,cheeseM);const o=wrapG(.2,m);
  o.userData.drape=k=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=b[i*3],z=b[i*3+2],r=Math.hypot(x,z),e=Math.max(0,r-4.35);p.setY(i,b[i*3+1]-k*Math.pow(e,1.5)*1.05);const s=1-Math.abs(k)*e*.07;p.setX(i,x*s);p.setZ(i,z*s)}p.needsUpdate=true;g.computeVertexNormals()};o.userData.drape(.25);return o}

// ===== ピクルス =====
const pkT=ctex(256,256,(g,w)=>{g.fillStyle='#8f9a34';g.fillRect(0,0,w,w);const c=w/2;const a=g.createRadialGradient(c,c,10,c,c,c);a.addColorStop(0,'#c3c069');a.addColorStop(.62,'#a7ac49');a.addColorStop(.86,'#7c8a2b');a.addColorStop(1,'#4d6119');g.fillStyle=a;g.fillRect(0,0,w,w);
  for(let i=0;i<3;i++){g.save();g.translate(c,c);g.rotate(i*2.094+.3);g.fillStyle='rgba(214,208,130,.55)';g.beginPath();g.ellipse(46,0,36,26,0,0,7);g.fill();for(let k=0;k<9;k++){const q=k/9*6.28;g.fillStyle='#e9dca0';g.strokeStyle='rgba(90,90,20,.6)';g.lineWidth=1.5;g.beginPath();g.ellipse(46+Math.cos(q)*25,Math.sin(q)*17,7,3.4,q,0,7);g.fill();g.stroke()}g.restore()}
  for(let i=0;i<900;i++){g.fillStyle=`rgba(255,255,200,${Math.random()*.08})`;g.fillRect(rnd(w),rnd(w),2,2)}});
const pkTop=MP({map:pkT,roughness:.45,clearcoat:.35,clearcoatRoughness:.4,emissive:'#3a4208',emissiveIntensity:.3}),pkSide=MP({color:'#5d7420',roughness:.3,clearcoat:.8});
const pkS=(()=>{const g=new THREE.CylinderGeometry(1.72,1.72,.32,96,1,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+Math.cos(a*20)*.03;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();g.translate(0,.16,0);return keep(g)})(),pkD=keep(new THREE.CircleGeometry(1.7,48).rotateX(-Math.PI/2));
export function pickle(){const t=mesh(pkD,pkTop,false);t.position.y=.32;const b=mesh(pkD,pkTop,false);b.rotation.x=Math.PI;return wrapG(.18,mesh(pkS,pkSide),t,b)}
export const PR=1.7;

// ===== 葉もの =====
const lfA=C('#6fa52e'),lfB=C('#c9e08a'),lfW=C('#eef3cf');
const leafG=(()=>{const R=14,S=72,pos=[],col=[],idx=[],c=new THREE.Color();for(let i=0;i<=R;i++)for(let j=0;j<S;j++){const a=j/S*6.2832,r=i/R*(5.5+n3(Math.cos(a)*1.5,Math.sin(a)*1.5,3)*1.1),x=Math.cos(a)*r,z=Math.sin(a)*r;const e=Math.pow(i/R,2.2);const y=.26+e*(Math.sin(a*9+r)*.36+Math.sin(a*17)*.14)+fbm(x*.5,2,z*.5,2)*.4;pos.push(x,y,z);mix3(c,lfB,lfA,e+fbm(x*.7,0,z*.7,2));const v=Math.abs(n3(x*.35,7,z*.35));if(v<.03)c.lerp(lfW,.6);col.push(c.r,c.g,c.b)}
  for(let i=0;i<R;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S;idx.push(a,b,a+S,b,b+S,a+S)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return keep(g)})();
const leafM=MP({vertexColors:true,side:THREE.DoubleSide,roughness:.42,clearcoat:.3,emissive:'#2f4a08',emissiveIntensity:.25});
export function leaf(){const a=mesh(leafG,leafM),b=mesh(leafG,leafM);b.rotation.y=2.1;b.position.y=.16;b.scale.setScalar(.96);return wrapG(.5,a,b)}
const shredG=[0,1,2].map(k=>{const g=new THREE.PlaneGeometry(2.7+k*.4,.42,10,1);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setZ(i,z+Math.sin(x*(.9+k*.25))*.42);p.setY(i,Math.sin(x*1.7+k)*.16+z*Math.sin(x+k)*.8)}g.computeVertexNormals();return keep(g)});
const shredM=MP({side:THREE.DoubleSide,roughness:.42,clearcoat:.25,emissive:'#2c4408',emissiveIntensity:.28});
const onG=keep(new THREE.IcosahedronGeometry(.2,1).scale(1.15,.72,.9)),onM=MP({color:'#fff7e2',roughness:.25,clearcoat:.8,emissive:'#6b6040',emissiveIntensity:.22});

// ===== パラパラ落ちる具（オニオン・千切りレタス）=====
export class Sprinkle{
  constructor(kind,cap=90){this.kind=kind;this.n=0;this.cap=cap;this.g=new THREE.Group();this.p=[];this.ims=(kind==='onion'?[[onG,onM]]:shredG.map(g=>[g,shredM])).map(([g,m])=>{const i=new THREE.InstancedMesh(g,m,cap);i.count=0;i.frustumCulled=false;i.castShadow=i.receiveShadow=true;this.g.add(i);return i})}
  add(x,y,z,vx=0,vz=0){if(this.n>=this.cap*this.ims.length)return null;const im=this.ims[this.n%this.ims.length];if(im.count>=this.cap)return null;const i=im.count++;this.n++;
    const c=new THREE.Color();if(this.kind==='onion')c.setHSL(.12,.4,rnd(.86,.98));else{const t=Math.random();c.copy(t<.3?lfW:lfB).lerp(lfA,t<.3?.15:rnd(.1,.75))}im.setColorAt(i,c);im.instanceColor.needsUpdate=true;
    const q={im,i,x,y,z,vx,vy:rnd(-6,-2),vz,rx:rnd(6),ry:rnd(6),rz:rnd(6),w:rnd(-9,9),fly:true,floor:0,s:rnd(.85,1.15)};this.p.push(q);this.put(q);return q}
  put(q){dummy.position.set(q.x,q.y,q.z);dummy.rotation.set(q.rx,q.ry,q.rz);dummy.scale.setScalar(q.s);dummy.updateMatrix();q.im.setMatrixAt(q.i,dummy.matrix);q.im.instanceMatrix.needsUpdate=true}
  // floorOf(x,z) → 着地の高さ
  step(dt,floorOf,onLand){for(const q of this.p){if(!q.fly)continue;q.vy-=90*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.rx+=q.w*dt;const f=floorOf(q.x,q.z);if(q.y<=f){this.rest(q,f);onLand&&onLand(q)}this.put(q)}}
  rest(q,f){const on=this.kind==='onion';q.fly=false;q.y=f+(on?.1:.12)+Math.random()*(on?.08:.42);q.rx=on?rnd(6):rnd(-.32,.32);q.rz=on?rnd(6):rnd(-.32,.32)}
  settle(n,R,y=0){for(let i=0;i<n;i++){const r=R*Math.sqrt((i+.5)/n)*rnd(.9,1.04),a=i*2.39996+rnd(-.3,.3);const q=this.add(Math.cos(a)*r,0,Math.sin(a)*r);if(q){this.rest(q,y);this.put(q)}}return this}
}

// ===== ソース =====
const kiss=blob([[0,0],[.5,0],[.86,.03],[1,.14],[.96,.28],[.78,.42],[.5,.52],[.24,.6],[.1,.72],[0,.8]],22),puddle=blob([[0,0],[.6,0],[.92,.02],[1,.12],[.95,.24],[.75,.34],[.4,.38],[0,.4]],20,(x,y,z)=>[0,n3(x*2,y,z*2)*.12,0]);
const sM={};for(const [k,c,e,r] of [['mustard','#efb000','#6a4400',.3],['ketchup','#c5140a','#4a0400',.18],['special','#ee9c5e','#6a3010',.35],['mayo','#fff3cc','#5a4c28',.3],['tartar','#f7f2dc','#565038',.4],['teri','#2a1003','#0c0300',.08]])sM[k]=MP({color:c,roughness:r,clearcoat:.9,clearcoatRoughness:.12,emissive:e,emissiveIntensity:.35});
export const sauceM=sM;const bitM=MS({color:'#6d8a2a',roughness:.5}),bitG=keep(new THREE.IcosahedronGeometry(.13,0));
export const SHOT={// 1ショットの形 [x,z,大きさ]
  mustard:[[0,0,.62],[1.9,1.9,.6],[-1.9,1.9,.6],[1.9,-1.9,.6],[-1.9,-1.9,.6]],
  ketchup:[[0,0,1.05],[2.6,0,.98],[-2.6,0,.98],[0,2.6,.98],[0,-2.6,.98]],
  special:[...Array(15)].map((_,i)=>{const a=i*2.39996,r=3.1*Math.sqrt(i/15);return[Math.cos(a)*r,Math.sin(a)*r,1.15]}),
  mayo:[...Array(11)].map((_,i)=>{const a=i*2.39996,r=3*Math.sqrt(i/11);return[Math.cos(a)*r,Math.sin(a)*r,1.1]}),
  tartar:[...Array(13)].map((_,i)=>{const a=i*2.39996,r=2.6*Math.sqrt(i/13);return[Math.cos(a)*r,Math.sin(a)*r,1.2]}),
};
export function drop(kind,s){const g=new THREE.Group(),flat=!(kind==='mustard'||kind==='ketchup');const m=mesh(flat?puddle:kiss,sM[kind],true);m.scale.set(s,flat?s*.75:s*.62,s);g.add(m);if(kind==='special'||kind==='tartar')for(let i=0;i<3;i++){const b=mesh(bitG,bitM,false);b.position.set(rnd(-.7,.7)*s,.24*s,rnd(-.7,.7)*s);g.add(b)}return g}
export function shot(kind){const g=new THREE.Group();for(const [x,z,s] of SHOT[kind]){const d=drop(kind,s*rnd(.93,1.07));d.position.set(x,0,z);d.rotation.y=rnd(6);g.add(d)}g.userData.h=.08;return g}

// ===== まとめて作る =====
export function make(ing,r={}){switch(ing){
  case'patty':return patty();case'pork':return pork();case'fish':return fish();case'cheese':return cheese();case'halfcheese':return cheese(true);
  case'pickle':return pickle();case'leaf':return leaf();case'club':return club();
  case'heelUp':return heel(r.steam);case'crownUp':return crown(r.sesame,r.steam);
  case'heel':return flip(heel(r.steam));case'crown':return flip(crown(r.sesame,r.steam));}}
export const PICKLE2=[[-1.95,0],[1.95,0]];
// お手本どおりのバーガー（タイトルや一覧で使う）→ 上向きに積んだ layer の列
export function ideal(rec){
  const st={};for(const b of rec.bases)st[b]=[];
  const lay=(b,ing,o,h)=>st[b].push({ing,o,h});
  for(const b of rec.bases){const o=make(b==='crown'?'crownUp':b==='heel'?'heelUp':b,rec);lay(b,b,o,o.userData.h)}
  for(const s of rec.steps){if(s.stack){st.heel.push(...st.club);continue}
    let pk=0;for(const b of s.on){const g=new THREE.Group();let h;
      if(s.ing==='onion'||s.ing==='lettuce'){const sp=new Sprinkle(s.ing);sp.settle(s.ing==='onion'?30:34,s.ing==='onion'?4:4.1);g.add(sp.g);h=s.ing==='onion'?.12:.5}
      else if(['mustard','ketchup','special','mayo','tartar'].includes(s.ing)){const q=shot(s.ing);g.add(q);h=.1}
      else if(s.ing==='pickle'){if(s.on.length>1&&pk++){const l=st[b][st[b].length-1].o,p=pickle();p.position.set(...[PICKLE2[1][0],0,PICKLE2[1][1]]);l.add(p);continue}const p=pickle();if(s.on.length>1)p.position.x=PICKLE2[0][0];g.add(p);h=.2}
      else{const o=make(s.ing,rec);if(s.ing==='pork')o.userData.coat(1);if(s.ing==='cheese')o.rotation.y=.785;g.add(o);h=o.userData.h}
      lay(b,s.ing,g,h)}}
  return stackUp(rec.inv?st.crown:st.heel,rec.inv)}
// 組んだ層を「食べる向き」に積み直す
export function stackUp(ls,inv){const g=new THREE.Group();let y=0,H=ls.reduce((a,l)=>a+l.h,0);const out=[];
  for(const l of ls){const c=new THREE.Group();l.o.position.y=0;c.add(l.o);if(inv){c.rotation.x=Math.PI;c.position.y=H-y}else c.position.y=y;y+=l.h;g.add(c);
    l.o.traverse(o=>{if(o.userData.drape)o.userData.drape(inv?-1:1)});out.push({...l,c,y0:c.position.y})}
  if(inv)out.reverse();g.userData.layers=out;g.userData.H=H;return g}
export function explode(g,k){const L=g.userData.layers,n=L.length;L.forEach((l,i)=>{l.c.position.y=l.y0+i*k*1.75})}

// ===== ポテト =====
const fryM=MS({roughness:.62,vertexColors:false});const fryG=(()=>{const g=new THREE.BoxGeometry(.52,.52,1,1,1,4);const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);if(Math.abs(z)>.49){p.setX(i,p.getX(i)*.8);p.setY(i,p.getY(i)*.8)}}g.computeVertexNormals();return keep(g)})();
export class Fries{constructor(n){this.n=n;this.im=new THREE.InstancedMesh(fryG,fryM,n);this.im.castShadow=this.im.receiveShadow=true;this.im.frustumCulled=false;this.f=[];const c=new THREE.Color();for(let i=0;i<n;i++){const f={p:new V(),q:new THREE.Quaternion(),l:rnd(5,9.5),tone:Math.random(),vis:true};this.f.push(f)}this.cook(0)}
  cook(t){const raw=C('#f3e6bd'),ok=C('#efae34'),ok2=C('#d08a24'),over=C('#8a4d14'),c=new THREE.Color();this.f.forEach((f,i)=>{c.copy(raw).lerp(f.tone>.8?ok2:ok,clamp(t)).lerp(over,clamp((t-1)*.8));c.multiplyScalar(.9+f.tone*.18);this.im.setColorAt(i,c)});this.im.instanceColor.needsUpdate=true}
  put(i){const f=this.f[i];dummy.position.copy(f.p);dummy.quaternion.copy(f.q);const s=f.vis?1:.0001;dummy.scale.set(s,s,f.l*s);dummy.updateMatrix();this.im.setMatrixAt(i,dummy.matrix)}
  flush(){for(let i=0;i<this.n;i++)this.put(i);this.im.instanceMatrix.needsUpdate=true}}
export const boxTex=ctex(512,512,(g,w)=>{g.fillStyle='#0f5a50';g.fillRect(0,0,w,w);g.fillStyle='#ffb92e';for(let i=0;i<9;i++)g.fillRect(i*64-6,0,20,w);owl(g,256,330,105)});
const stripeTex=ctex(256,64,(g)=>{g.fillStyle='#0f5a50';g.fillRect(0,0,256,64);g.fillStyle='#ffb92e';for(let i=0;i<9;i++)g.fillRect(i*32-3,0,10,64)});
// フクロウの店マーク
export function owl(g,x,y,r,bg='#fff3d6',ink='#0f3f39'){g.save();g.translate(x,y);g.scale(r/100,r/100);g.fillStyle=bg;g.beginPath();g.arc(0,0,100,0,7);g.fill();
  g.fillStyle=ink;g.beginPath();g.moveTo(-74,-66);g.quadraticCurveTo(-40,-60,0,-34);g.quadraticCurveTo(40,-60,74,-66);g.quadraticCurveTo(84,-10,70,30);g.quadraticCurveTo(40,78,0,80);g.quadraticCurveTo(-40,78,-70,30);g.quadraticCurveTo(-84,-10,-74,-66);g.fill();
  for(const s of[-1,1]){g.fillStyle='#ffb92e';g.beginPath();g.arc(s*32,-8,29,0,7);g.fill();g.fillStyle='#c4551c';g.fillRect(s*32-29,-13,58,10);g.fillStyle=ink;g.beginPath();g.arc(s*32,-8,11,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(s*32+4,-12,4,0,7);g.fill()}
  g.fillStyle='#e5432d';g.beginPath();g.moveTo(-10,14);g.lineTo(10,14);g.lineTo(0,34);g.fill();g.restore()}
export function fryBox(){// 前が低く、後ろが高い紙箱
  const g=new THREE.Group();const mk=(h,arc,z,tx)=>{const s=new THREE.Shape();s.moveTo(-2.9,0);s.lineTo(2.9,0);s.lineTo(4.1,h);s.quadraticCurveTo(0,h+arc,-4.1,h);s.lineTo(-2.9,0);const e=new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false,curveSegments:16});const p=e.attributes.position,u=e.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+4.3)/8.6,p.getY(i)/9);const m=mesh(e,MS({map:tx,roughness:.55,side:THREE.DoubleSide}));m.position.z=z;return m};
  g.add(mk(6.2,-3.4,1.35,boxTex),mk(8.6,2.2,-1.45,stripeTex));for(const s of[-1,1]){const q=mesh(new THREE.BufferGeometry(),MS({color:'#0c4a42',side:THREE.DoubleSide,roughness:.6}));q.geometry.setAttribute('position',new THREE.Float32BufferAttribute([s*2.9,0,1.4,s*2.9,0,-1.4,s*4.1,6.2,1.4,s*4.1,8.6,-1.4],3));q.geometry.setIndex([0,1,2,1,3,2]);q.geometry.computeVertexNormals();g.add(q)}
  const b=mesh(new THREE.BoxGeometry(5.8,.1,2.8),M.teal);b.position.y=.05;g.add(b);return g}
export function fillFries(fr,i0,n,origin){// 箱の中に立てて並べる位置
  const out=[];for(let i=0;i<n;i++){const u=rnd(-1,1),v=rnd(-1,1),a=u*.26+rnd(-.09,.09);const l=fr.f[i0+i].l,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2+rnd(-.16,.1),0,-a,'ZXY'));const y=1.2+rnd(0,3.2)+l*.42+ (1-u*u)*.8;out.push({p:new V(origin.x+u*2.5+Math.sin(a)*(y-3)*.9,origin.y+y,origin.z+v*.95),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2+rnd(-.12,.12),0,0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0,0,1),-a))})}return out}
export function idealFries(){const g=new THREE.Group(),b=fryBox(),f=new Fries(64);f.cook(1);fillFries(f,0,64,new V()).forEach((o,i)=>{f.f[i].p.copy(o.p);f.f[i].q.copy(o.q)});f.flush();g.add(b,f.im);return g}
// 飲み物（トレー仕上げ用）
export function drink(){const g=new THREE.Group(),t=ctex(512,256,(c)=>{c.fillStyle='#fff3d6';c.fillRect(0,0,512,256);c.fillStyle='#e5432d';c.fillRect(0,190,512,66);c.fillStyle='#ffb92e';c.fillRect(0,176,512,14);for(let i=0;i<4;i++)owl(c,64+i*128,96,44,'#0f5a50','#fff3d6')});
  const c=mesh(new THREE.CylinderGeometry(3.1,2.3,9,48,1),MS({map:t,roughness:.5}));c.position.y=4.5;const l=mesh(new THREE.CylinderGeometry(3.25,3.25,.6,48),MS({color:'#fafafa',roughness:.3}));l.position.y=9.2;const s=mesh(new THREE.CylinderGeometry(.28,.28,6,16),MS({color:'#e5432d',roughness:.4}));s.position.set(.6,11.6,0);s.rotation.z=-.12;g.add(c,l,s);return g}

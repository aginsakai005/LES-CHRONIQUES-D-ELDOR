import {THREE,scene,TEX,fbm,noise,sr,setSeed,hash2,ss,TAU,canvasTex} from './core.js';
import * as MD from './models.js';
import {mk,std} from './models.js';

export const WR=380,WATER_Y=-1.2;
export const LAKE={x:-175,z:150,r:72};
export const POI={village:[0,0],stone:[30,-38],forest:[230,-10],lake:[LAKE.x,LAKE.z],camp:[-210,-160],ruins:[195,215],hermit:[292,-62],cave1:[88,-215],cave2:[-78,-318],lakeRuins:[-262,95],odo:[-104,100],arene:[-50,-62],peak:[170,-300]};
const FLAT=[['village',34],['stone',8],['camp',36],['ruins',40],['hermit',15],['cave1',15],['cave2',15],['lakeRuins',14],['odo',9],['arene',24],['peak',30]].map(([k,r])=>({x:POI[k][0],z:POI[k][1],r}));
export const PATHS=[
  [[0,0],[30,-38],[62,-120],[88,-203]],
  [[0,0],[95,-6],[185,-22],[285,-55]],
  [[0,0],[-55,48],[-100,96]],
  [[0,0],[80,92],[190,205]],
  [[0,0],[-18,-100],[-120,-138],[-200,-152]],
  [[-18,-100],[-58,-222],[-76,-305]],
  [[-100,96],[-180,62],[-255,92]],
  [[0,0],[-50,-62]]
];
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(px-ax-t*dx,pz-az-t*dz)}
export function pathDist(x,z){let m=1e9;for(const p of PATHS)for(let i=0;i<p.length-1;i++){const d=segDist(x,z,p[i][0],p[i][1],p[i+1][0],p[i+1][1]);if(d<m)m=d}return m}

function rawH(x,z){
  let h=fbm(x*.0055,z*.0055,5)*13+6+fbm(x*.022+40,z*.022,3)*2.4;
  const north=ss(-z,90,260);h+=north*(Math.abs(fbm(x*.009+9,z*.009,4))*55+10);
  const dl=Math.hypot(x-LAKE.x,z-LAKE.z),lf=1-ss(dl,LAKE.r-25,LAKE.r+32);h=h*(1-lf)+(-6+dl/LAKE.r*3.5)*lf;
  const d=Math.hypot(x,z);if(d>WR-45)h+=Math.min(48,(d-(WR-45))*.9)*(.65+.35*noise(Math.atan2(x,z)*6,1.5));
  return h;
}
FLAT.forEach(f=>{f.h=Math.max(rawH(f.x,f.z),WATER_Y+.8)});
export function H(x,z){
  let h=rawH(x,z);
  for(const f of FLAT){const dx=x-f.x,dz=z-f.z,dd=dx*dx+dz*dz,R=f.r*1.9;if(dd<R*R){const k=1-ss(Math.sqrt(dd),f.r,R);h+=(f.h-h)*k}}
  return h;
}
const nearFlat=(x,z,m=1)=>FLAT.some(f=>Math.hypot(x-f.x,z-f.z)<f.r*m);
export function forestK(x,z){return 1-ss(Math.hypot(x-230,z+10),118,165)}
export function region(x,z){
  if(Math.hypot(x,z)<40)return 'Village de Bramont';
  if(Math.hypot(x-POI.arene[0],z-POI.arene[1])<24)return 'Arène de Kaël';
  if(Math.hypot(x-POI.peak[0],z-POI.peak[1])<45)return 'Cimes de Vharzul';
  if(Math.hypot(x-POI.camp[0],z-POI.camp[1])<60)return 'Camp gobelin';
  if(Math.hypot(x-POI.ruins[0],z-POI.ruins[1])<62)return 'Ruines d\'Aldaron';
  if(forestK(x,z)>.3)return 'Forêt de Sylve';
  if(Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+40)return 'Lac Miroir';
  if(z<-140)return 'Collines grises';
  return 'Plaine d\'Eldor';
}

// ---------- obstacles ----------
const OC=8,obst=new Map(),okey=(i,j)=>i*100000+j;
export function addObst(x,z,r){const k=okey(Math.floor(x/OC),Math.floor(z/OC));let a=obst.get(k);if(!a)obst.set(k,a=[]);a.push({x,z,r})}
export function pushOut(x,z,rad){
  const ix=Math.floor(x/OC),iz=Math.floor(z/OC);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=obst.get(okey(ix+i,iz+j));if(!a)continue;
    for(const o of a){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+rad;if(d<m&&d>1e-4){x=o.x+dx/d*m;z=o.z+dz/d*m}}}
  return [x,z];
}

export const worldGroup=new THREE.Group();scene.add(worldGroup);
export const flames=[],fireLights=[];
const add=(o,x,z,ry=0,yo=0)=>{o.position.set(x,H(x,z)+yo,z);o.rotation.y=ry;worldGroup.add(o);o.traverse(c=>{if(c.userData.flame)flames.push(...c.userData.flame)});if(o.userData.flame)flames.push(...o.userData.flame);return o};

// ---------- terrain ----------
{
  const S=2*WR+120,seg=300,g=new THREE.PlaneGeometry(S,S,seg,seg);g.rotateX(-Math.PI/2);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,H(pos.getX(i),pos.getZ(i)));
  g.computeVertexNormals();
  const nor=g.attributes.normal,col=new Float32Array(pos.count*3),c=new THREE.Color(),t=new THREE.Color();
  const G1=new THREE.Color(0x4f7a2a),G2=new THREE.Color(0x7a9a3a),DRY=new THREE.Color(0x9a9450),FOR=new THREE.Color(0x34521f),DIRT=new THREE.Color(0x7a6244),ROCK=new THREE.Color(0x77726a),SAND=new THREE.Color(0xc2b088),SNOW=new THREE.Color(0xe4eaee);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),ny=nor.getY(i);
    c.copy(G1).lerp(G2,fbm(x*.02,z*.02,3)*.9+.45);
    c.lerp(DRY,ss(-z,120,260)*.6+Math.max(0,fbm(x*.008+3,z*.008,2))*.4);
    c.lerp(FOR,forestK(x,z)*.75);
    const pd=pathDist(x,z);c.lerp(DIRT,1-ss(pd,2,4.2));
    if(Math.hypot(x,z)<11)c.lerp(DIRT,.85);
    const dl=Math.hypot(x-LAKE.x,z-LAKE.z);if(dl<LAKE.r+40)c.lerp(SAND,1-ss(y,WATER_Y+.2,WATER_Y+1.6));
    c.lerp(ROCK,1-ss(ny,.72,.86));
    if(y>38)c.lerp(SNOW,ss(y,38,55)*ss(ny,.7,.85));
    c.multiplyScalar(.92+noise(x*.3,z*.3)*.08);
    col.set([c.r,c.g,c.b],i*3);
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const gd=TEX.groundDetail.clone();gd.repeat.set(170,170);gd.needsUpdate=true;
  const gn=TEX.groundNormal.clone();gn.repeat.set(170,170);gn.needsUpdate=true;
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,map:gd,normalMap:gn,normalScale:new THREE.Vector2(.8,.8),roughness:.96}));
  m.receiveShadow=true;worldGroup.add(m);
}
// eau
export const water=(()=>{
  const wn=TEX.water;wn.repeat.set(14,14);
  const m=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r+40,80),new THREE.MeshStandardMaterial({color:0x1d4656,roughness:.05,metalness:.15,transparent:true,opacity:.88,normalMap:wn,normalScale:new THREE.Vector2(.35,.35)}));
  m.rotation.x=-Math.PI/2;m.position.set(LAKE.x,WATER_Y,LAKE.z);m.receiveShadow=true;worldGroup.add(m);return m;
})();

// ---------- instanciation par tuiles (pour le culling) ----------
function instanced(items,geo,mat,{cast=true,recv=true}={}){
  const tiles=new Map();for(const it of items){const k=Math.floor(it.x/90)+','+Math.floor(it.z/90);let a=tiles.get(k);if(!a)tiles.set(k,a=[]);a.push(it)}
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color();
  for(const list of tiles.values()){
    const im=new THREE.InstancedMesh(geo,mat,list.length);
    list.forEach((it,i)=>{p.set(it.x,it.y,it.z);e.set(it.rx||0,it.ry||0,it.rz||0);q.setFromEuler(e);s.set(it.sx??it.s,it.sy??it.s,it.sz??it.s);m.compose(p,q,s);im.setMatrixAt(i,m);if(it.c!=null){c.setHex(it.c);im.setColorAt(i,c)}});
    im.castShadow=cast;im.receiveShadow=recv;im.computeBoundingSphere();worldGroup.add(im);
  }
}

// ---------- arbres ----------
setSeed(4242);
const T={pine:[],oak:[],birch:[]};
{
  const PC=[0x2a4f26,0x31592a,0x24482a,0x3a5f2c],OC2=[0x3f6e28,0x4b7a2e,0x557f30,0x3a6426,0x6a8a34],BC=[0x6e9a3e,0x82a644,0x92ae4a];
  for(let gx=-WR;gx<WR;gx+=5.5)for(let gz=-WR;gz<WR;gz+=5.5){
    const x=gx+(sr()-.5)*5,z=gz+(sr()-.5)*5,r1=sr(),r2=sr(),r3=sr();
    if(Math.hypot(x,z)>WR-20||pathDist(x,z)<5.5||nearFlat(x,z,1.3))continue;
    const h=H(x,z);if(h<WATER_Y+.9)continue;
    const fk=forestK(x,z),north=ss(-z,110,200);
    let dens=.022+fk*.8+north*.08+Math.max(0,fbm(x*.012,z*.012,2))*.12;
    if(r1>dens)continue;
    const s=.75+r2*.7,ry=r3*TAU;
    let type;
    if(north>.5)type='pine';else if(fk>.3)type=r2<.5?'pine':r2<.82?'oak':'birch';else type=r2<.62?'oak':'birch';
    const it={x,y:h-.2,z,s,ry};T[type].push(it);addObst(x,z,(type==='oak'?.55:.35)*s);
    it.c=type==='pine'?PC[Math.floor(r3*99)%4]:type==='oak'?OC2[Math.floor(r3*99)%5]:BC[Math.floor(r3*99)%3];
  }
  const bark=std(0xffffff,{map:TEX.bark,roughness:.95}),birch=std(0xffffff,{map:TEX.birch,roughness:.8});
  const leaf=std(0xffffff,{roughness:.8});
  const pg=MD.pineGeo(),og=MD.oakGeo(),bg=MD.birchGeo();
  instanced(T.pine.map(t=>({...t,c:undefined})),pg.trunk,bark);instanced(T.pine,pg.crown,leaf);
  instanced(T.oak.map(t=>({...t,c:undefined})),og.trunk,bark);instanced(T.oak,og.crown,leaf);
  instanced(T.birch.map(t=>({...t,c:undefined})),bg.trunk,birch);instanced(T.birch,bg.crown,leaf);
}
// rochers et buissons
{
  const rocks=[],bushes=[],flowers=[];
  for(let i=0;i<520;i++){const x=(sr()-.5)*2*WR,z=(sr()-.5)*2*WR;if(Math.hypot(x,z)>WR-15||pathDist(x,z)<4||nearFlat(x,z,1.1))continue;const h=H(x,z);if(h<WATER_Y-.5)continue;
    const s=(z<-150?1.2:.6)+sr()*(z<-150?2.6:1.5);rocks.push({x,y:h-s*.15,z,s,sy:s*(.6+sr()*.5),ry:sr()*TAU,rx:(sr()-.5)*.4,c:[0x8a857c,0x7a766e,0x99938a][i%3]});if(s>1)addObst(x,z,s*.85)}
  instanced(rocks,MD.rockGeo(1),std(0xffffff,{map:TEX.rock,normalMap:TEX.rockNormal,roughness:.95}));
  let bgeo=new THREE.IcosahedronGeometry(1,2);bgeo.deleteAttribute('uv');bgeo.deleteAttribute('normal');
  bgeo=MD.displace(new THREE.IcosahedronGeometry(1,3),.35,1.6,9);bgeo.scale(1,.7,1);bgeo.translate(0,.35,0);
  for(let i=0;i<900;i++){const x=(sr()-.5)*2*WR,z=(sr()-.5)*2*WR;if(Math.hypot(x,z)>WR-20||pathDist(x,z)<3.5||nearFlat(x,z,1))continue;const h=H(x,z);if(h<WATER_Y+.5)continue;
    const fk=forestK(x,z);if(sr()>.35+fk*.6)continue;const s=.5+sr()*.9;bushes.push({x,y:h-.1,z,s,ry:sr()*TAU,c:[0x3f6a26,0x4a7a2c,0x36602a,0x5a8030][i%4]})}
  instanced(bushes,bgeo,std(0xffffff,{roughness:.85}));
  const fg=new THREE.IcosahedronGeometry(.09,1);fg.translate(0,.36,0);
  const FC=[0xffe14d,0xffffff,0xff8fc8,0x9d8cff,0xff6b4a,0xffb0e0];
  for(let i=0;i<2600;i++){const x=(sr()-.5)*2*WR,z=(sr()-.5)*2*WR;if(Math.hypot(x,z)>WR-30||Math.hypot(x,z)<12||forestK(x,z)>.5||z<-150)continue;const h=H(x,z);if(h<WATER_Y+.6||pathDist(x,z)<2.5)continue;
    const n=fbm(x*.03,z*.03,2);if(n<.05)continue;const c=FC[Math.floor((n*7+i%2)*3)%FC.length];
    for(let k=0;k<3;k++){const xx=x+(sr()-.5)*2,zz=z+(sr()-.5)*2;flowers.push({x:xx,y:H(xx,zz),z:zz,s:.8+sr()*.6,c})}}
  instanced(flowers,fg,std(0xffffff,{roughness:.6}),{cast:false});
}

// ---------- herbe dynamique ----------
const grassMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9});
export const windU={value:0};
grassMat.onBeforeCompile=s=>{s.uniforms.uTime=windU;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
vec4 ip=instanceMatrix[3];
float w=sin(uTime*1.6+ip.x*.31+ip.z*.23)*.6+sin(uTime*2.7+ip.x*.9-ip.z*.4)*.25;
transformed.x+=w*position.y*.32;transformed.z+=w*position.y*.16;
#endif`)};
const MAXG=11000;
export const grass=new THREE.InstancedMesh(MD.grassGeo(),grassMat,MAXG);
grass.frustumCulled=false;grass.receiveShadow=true;grass.count=0;worldGroup.add(grass);
grass.setColorAt(0,new THREE.Color());
let gx0=1e9,gz0=1e9;
export function updateGrass(px,pz,R=40,force=false){
  if(!force&&Math.hypot(px-gx0,pz-gz0)<7)return;gx0=px;gz0=pz;
  const S=.8,rr=Math.ceil(R/S),cx=Math.floor(px/S),cz=Math.floor(pz/S),m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color(),up=new THREE.Vector3(0,1,0);
  let n=0;
  for(let i=-rr;i<=rr&&n<MAXG;i++)for(let j=-rr;j<=rr;j++){
    if(i*i+j*j>rr*rr)continue;const gx=cx+i,gz=cz+j,h1=hash2(gx,gz);if(h1<.12)continue;
    const x=(gx+hash2(gz+11,gx))*S,z=(gz+hash2(gx+3,gz-5))*S;
    if(Math.hypot(x,z)<11||Math.hypot(x-POI.arene[0],z-POI.arene[1])<19.5)continue;const y=H(x,z);if(y<WATER_Y+.35||y>40)continue;
    if(pathDist(x,z)<2.3)continue;
    const fk=forestK(x,z),dry=ss(-z,120,260);
    p.set(x,y-.03,z);q.setFromAxisAngle(up,h1*TAU*7);const sc=.75+h1*.8;s.set(sc,sc*(1-dry*.3),sc);m.compose(p,q,s);grass.setMatrixAt(n,m);
    c.setRGB(1-fk*.35+dry*.15,1-fk*.25,1-fk*.4-dry*.25);grass.setColorAt(n,c);
    if(++n>=MAXG)break;
  }
  grass.count=n;grass.instanceMatrix.needsUpdate=true;grass.instanceColor.needsUpdate=true;
}

// ---------- village de Bramont ----------
{
  const HS=[[25,0xf2e6cc,0xb5532f],[85,0xe8dcc0,0x7a3a2a],[112,0xf0e2c4,0x8a5a2f],[178,0xe6d8b8,0xa0602f],[205,0xf2e8d4,0x9a4a2a],[285,0xe8d8bc,0x8a3a24]];
  HS.forEach(([a,w,r],i)=>{const rad=a*Math.PI/180,x=Math.cos(rad)*19,z=Math.sin(rad)*19;const h=MD.house(6+(i%2),5,{wall:w,roof:r});add(h,x,z,Math.atan2(-x,-z));addObst(x,z,3.9);
    const bx=x+Math.cos(rad+.4)*4,bz=z+Math.sin(rad+.4)*4;if(i%2)add(MD.barrel(),bx,bz);else add(MD.hay(),bx,bz,a)});
  add(MD.well(),0,0);addObst(0,0,1.4);
  const cf=add(MD.campfire(),-7,7);addObst(-7,7,1);
  const L=new THREE.PointLight(0xff9a40,30,20,1.6);L.position.set(-7,H(-7,7)+1.3,7);worldGroup.add(L);fireLights.push(L);
  const st=add(MD.stall(),9,6,Math.atan2(-9,-6));addObst(9,6,1.5);
  for(let i=0;i<6;i++){const a=i/6*TAU+.3,x=Math.cos(a)*12,z=Math.sin(a)*12;add(MD.lamppost(),x,z,-a)}
  // enclos à moutons
  for(let i=0;i<10;i++){const a=i/10*TAU*.8+.6,x=-28+Math.cos(a)*8,z=-14+Math.sin(a)*8;const f=MD.fence(5);add(f,x,z,-a+Math.PI/2)}
}
// l'épée dans la pierre
export const STONE=new THREE.Vector3(POI.stone[0],0,POI.stone[1]);STONE.y=H(STONE.x,STONE.z);
export const stoneGroup=new THREE.Group();
{
  const oak=MD.oakGeo(),bark=std(0xffffff,{map:TEX.bark});
  const tr=mk(oak.trunk,bark,null,null,null,1.8);const cr=mk(oak.crown,std(0x3c6e28),null,null,null,1.8);
  const og=new THREE.Group();og.add(tr,cr);add(og,STONE.x+6,STONE.z-4);addObst(STONE.x+6,STONE.z-4,1.4);
  const rk=mk(MD.rockGeo(7),std(0x9a958c,{map:TEX.rock,normalMap:TEX.rockNormal}),stoneGroup,[0,-.2,0],null,[1.4,1.1,1.4]);
  const sw=MD.makeSword('legend');sw.rotation.set(Math.PI,0,.06);sw.position.set(0,1.6,0);stoneGroup.add(sw);stoneGroup.userData.sword=sw;
  const gl=new THREE.PointLight(0x8fe8ff,8,10,1.5);gl.position.y=1.8;stoneGroup.add(gl);stoneGroup.userData.light=gl;
  add(stoneGroup,STONE.x,STONE.z);addObst(STONE.x,STONE.z,1.4);
}
// camp gobelin
{
  const [cx,cz]=POI.camp;
  for(let i=0;i<14;i++){const a=i/14*TAU;if(Math.abs(Math.atan2(Math.sin(a-.24),Math.cos(a-.24)))<.45)continue;const x=cx+Math.cos(a)*28,z=cz+Math.sin(a)*28;add(MD.palisade(12),x,z,-a+Math.PI/2);for(let k=-2;k<=2;k++)addObst(x+Math.cos(a+Math.PI/2)*k*2.6,z+Math.sin(a+Math.PI/2)*k*2.6,.9)}
  for(let i=0;i<6;i++){const a=i/6*TAU+.4,x=cx+Math.cos(a)*15,z=cz+Math.sin(a)*15;add(MD.tent([0x7a6a4a,0x6a5a3a,0x8a6a3a][i%3]),x,z,Math.atan2(cx-x,cz-z));addObst(x,z,2.2)}
  add(MD.campfire(),cx,cz);const L=new THREE.PointLight(0xff8a30,30,22,1.6);L.position.set(cx,H(cx,cz)+1.4,cz);worldGroup.add(L);fireLights.push(L);addObst(cx,cz,1);
  const tot=new THREE.Group();mk(new THREE.CylinderGeometry(.3,.35,5,8),std(0x5a3a20,{map:TEX.bark}),tot,[0,2.5,0]);mk(new THREE.SphereGeometry(.5,12,10),std(0xe6dcc4),tot,[0,5.2,0]);mk(new THREE.BoxGeometry(2,.8,.05),std(0x8a1a1a),tot,[1,4.2,0]);add(tot,cx+7,cz+4);
}
// ruines d'Aldaron
{
  const [cx,cz]=POI.ruins;
  for(let i=0;i<12;i++){const a=i/12*TAU,br=i%3===1,x=cx+Math.cos(a)*16,z=cz+Math.sin(a)*16,h=br?1.5+sr()*2:6;add(MD.column(h,br),x,z);addObst(x,z,.8)}
  for(let i=0;i<8;i++){const x=cx+(sr()-.5)*40,z=cz+(sr()-.5)*40;const b=mk(new THREE.BoxGeometry(1.4,.8,2.4),std(0xd8d2c4,{map:TEX.rock}),null);const g=new THREE.Group();g.add(b);b.position.y=.3;b.rotation.set(sr()*.3,sr()*3,sr()*.3);add(g,x,z)}
  const arch=new THREE.Group();const am=std(0xd8d2c4,{map:TEX.rock});mk(new THREE.BoxGeometry(1.2,6,1.2),am,arch,[-3,3,0]);mk(new THREE.BoxGeometry(1.2,6,1.2),am,arch,[3,3,0]);mk(new THREE.BoxGeometry(7.6,1.2,1.4),am,arch,[0,6.6,0]);add(arch,cx,cz-24);
  const alt=new THREE.Group();mk(new THREE.BoxGeometry(3,1,2),am,alt,[0,.5,0]);mk(new THREE.BoxGeometry(2.2,.3,1.4),am,alt,[0,1.15,0]);add(alt,cx,cz);addObst(cx,cz,1.6);
}
// ermitage de Sylve
{
  const [cx,cz]=POI.hermit;const h=MD.house(4.5,4,{wall:0xc8b890,roof:0x4a6a2a});add(h,cx,cz-5,0);addObst(cx,cz-5,3.2);
  add(MD.campfire(),cx+4,cz+2);const L=new THREE.PointLight(0xff9a40,20,16,1.6);L.position.set(cx+4,H(cx+4,cz+2)+1.2,cz+2);worldGroup.add(L);fireLights.push(L);
}
// ruines du lac et ponton d'Odo
{
  const [cx,cz]=POI.lakeRuins;for(let i=0;i<6;i++){const a=i/6*TAU,x=cx+Math.cos(a)*8,z=cz+Math.sin(a)*8;add(MD.column(i%2?2.5:4,true),x,z);addObst(x,z,.8)}
  const [ox,oz]=POI.odo;const pier=new THREE.Group(),w=std(0xffffff,{map:TEX.wood});
  for(let i=0;i<8;i++)mk(new THREE.BoxGeometry(2.4,.12,.9),w,pier,[0,0,-i*.95]);for(let i=0;i<4;i++)for(const s of[-1,1])mk(new THREE.CylinderGeometry(.1,.1,2.2,6),w,pier,[s*1.1,-.9,-i*2.2]);
  const dx=LAKE.x-ox,dz=LAKE.z-oz;add(pier,ox+dx*.08,oz+dz*.08,Math.atan2(-dx,-dz),.5);
}
// arène, forge
add(MD.arena(),POI.arene[0],POI.arene[1]);
for(let i=0;i<24;i++){if(i%6===0)continue;const a=i/24*TAU;addObst(POI.arene[0]+Math.cos(a)*19,POI.arene[1]+Math.sin(a)*19,2.3)}
add(MD.forge(),-5,-10,.4);addObst(-5,-11.2,1.6);
{const L=new THREE.PointLight(0xff7a30,10,8,1.6);L.position.set(-5,H(-5,-10)+1.6,-11);worldGroup.add(L);fireLights.push(L)}
// cimes du dragon
{const [cx,cz]=POI.peak;for(let i=0;i<10;i++){const a=i/10*TAU,x=cx+Math.cos(a)*30,z=cz+Math.sin(a)*30;const r=mk(MD.rockGeo(i+20),std(0x6a6660,{map:TEX.rock,normalMap:TEX.rockNormal}),null,null,null,[3+i%3,4+i%4,3]);const g2=new THREE.Group();g2.add(r);add(g2,x,z,i);addObst(x,z,3)}
 for(let i=0;i<14;i++){const a=Math.random()*TAU,d=Math.random()*20;const b=mk(new THREE.CapsuleGeometry(.06,.6,3,6),std(0xe6dcc4),null,null,[Math.PI/2,Math.random()*3,0]);const g2=new THREE.Group();g2.add(b);add(g2,cx+Math.cos(a)*d,cz+Math.sin(a)*d,0,.05)}}
// entrées de grottes
export const caveDoors={};
for(const k of['cave1','cave2']){const [x,z]=POI[k];const a=MD.rockArch(k==='cave1'?3:8);add(a,x,z,0);caveDoors[k]={x,z:z+.5};
  for(const [dx,dz,r] of[[-3.2,0,1.8],[3.2,0,1.8],[-4.8,-1.5,1.8],[4.8,-1.5,1.8],[0,-3.5,3.2],[-1.6,-1.6,1],[1.6,-1.6,1]])addObst(x+dx,z+dz,r)}

// ---------- lieux de quête et d'apparition ----------
setSeed(777);
const inForest=(min=.5)=>{for(;;){const a=sr()*TAU,d=sr()*120,x=230+Math.cos(a)*d,z=-10+Math.sin(a)*d;if(forestK(x,z)>min&&pathDist(x,z)>6&&H(x,z)>WATER_Y+1)return [x,z]}};
export const SPOTS={chat:[inForest(.7)],farine:[[POI.camp[0]+8,POI.camp[1]-6],[POI.camp[0]-10,POI.camp[1]+3],[POI.camp[0]+2,POI.camp[1]+12]],champi:Array.from({length:8},()=>inForest(.6)),fleur:[[318,40],[200,-110],[262,90]],bague:[POI.lakeRuins[0]+2,POI.lakeRuins[1]-1]};
export function randomSpot(zone){
  for(let t=0;t<200;t++){let x,z;
    if(zone==='plaine'){const a=sr()*TAU,d=45+sr()*130;x=Math.cos(a)*d;z=Math.sin(a)*d;if(z<-140||forestK(x,z)>.3||Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+15)continue}
    else if(zone==='foret'){[x,z]=inForest(.4)}
    else if(zone==='collines'){x=(sr()-.5)*500;z=-150-sr()*170;if(Math.hypot(x,z)>WR-30)continue}
    else if(zone==='camp'){const a=sr()*TAU,d=sr()*22;x=POI.camp[0]+Math.cos(a)*d;z=POI.camp[1]+Math.sin(a)*d}
    else if(zone==='ruines'){const a=sr()*TAU,d=4+sr()*30;x=POI.ruins[0]+Math.cos(a)*d;z=POI.ruins[1]+Math.sin(a)*d}
    else if(zone==='enclos'){x=-28+(sr()-.5)*9;z=-14+(sr()-.5)*9}
    else if(zone==='arene'){const a=sr()*TAU,d=sr()*6;x=POI.arene[0]+Math.cos(a)*d;z=POI.arene[1]+Math.sin(a)*d}
    else if(zone==='lac'){const a=sr()*TAU,d=LAKE.r+18+sr()*40;x=LAKE.x+Math.cos(a)*d;z=LAKE.z+Math.sin(a)*d}
    if(H(x,z)<WATER_Y+.6||Math.hypot(x,z)>WR-25)continue;
    return [x,z];
  }
  return [60,60];
}

import {THREE,scene,TEX,sr,setSeed,TAU,canvasTex,fbm} from './core.js';
import * as MD from './models.js';
import {mk,std} from './models.js';

const webTex=canvasTex(128,(x,s)=>{x.strokeStyle='rgba(235,235,235,.75)';x.lineWidth=1.2;for(let i=0;i<9;i++){x.beginPath();x.moveTo(0,0);const a=i/8*Math.PI/2;x.lineTo(Math.cos(a)*s*1.4,Math.sin(a)*s*1.4);x.stroke()}for(let r=12;r<s*1.4;r+=14){x.beginPath();for(let i=0;i<=8;i++){const a=i/8*Math.PI/2,rr=r+Math.sin(i*2)*3;i?x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):x.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}x.stroke()}});

export function buildDungeon(cfg){
  setSeed(cfg.seed);
  const N=cfg.N,C=cfg.C,CEIL=7.5,grid=new Uint8Array(N*N),id=(i,j)=>j*N+i,at=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&grid[id(i,j)];
  const rooms=[];
  for(let t=0;t<500&&rooms.length<cfg.rooms;t++){
    const big=rooms.length===0?0:t>300?0:sr()<.15;const w=(big?5:3)+Math.floor(sr()*3),h=(big?5:3)+Math.floor(sr()*3),i=1+Math.floor(sr()*(N-w-2)),j=1+Math.floor(sr()*(N-h-2));
    if(rooms.some(r=>i<r.i+r.w+2&&i+w+2>r.i&&j<r.j+r.h+2&&j+h+2>r.j))continue;
    rooms.push({i,j,w,h,cx:i+(w>>1),cz:j+(h>>1)});
  }
  // chaîne de salles la plus proche, en partant du sud
  rooms.sort((a,b)=>b.cz-a.cz);const chain=[rooms.shift()];
  while(rooms.length){const l=chain[chain.length-1];let bi=0,bd=1e9;rooms.forEach((r,k)=>{const d=Math.abs(r.cx-l.cx)+Math.abs(r.cz-l.cz);if(d<bd){bd=d;bi=k}});chain.push(rooms.splice(bi,1)[0])}
  // la salle du boss est agrandie si possible
  const carve=(i,j)=>{if(i>0&&j>0&&i<N-1&&j<N-1)grid[id(i,j)]=1};
  for(const r of chain)for(let i=r.i;i<r.i+r.w;i++)for(let j=r.j;j<r.j+r.h;j++)carve(i,j);
  const corr=(a,b)=>{let i=a.cx,j=a.cz;const hf=sr()<.5;
    const stepI=()=>{while(i!==b.cx){carve(i,j);i+=Math.sign(b.cx-i)}},stepJ=()=>{while(j!==b.cz){carve(i,j);j+=Math.sign(b.cz-j)}};
    if(hf){stepI();stepJ()}else{stepJ();stepI()}carve(i,j)};
  for(let k=1;k<chain.length;k++)corr(chain[k-1],chain[k]);
  if(chain.length>4){corr(chain[1],chain[3])}
  const W=(i,j)=>new THREE.Vector3((i-N/2+.5)*C,0,(j-N/2+.5)*C);
  const group=new THREE.Group();group.visible=false;scene.add(group);
  const flames=[];
  // sol et plafond
  const fm=TEX.rock.clone();fm.repeat.set(N*.8,N*.8);fm.needsUpdate=true;const fn=TEX.rockNormal.clone();fn.repeat.set(N*.8,N*.8);fn.needsUpdate=true;
  const floor=mk(new THREE.PlaneGeometry(N*C,N*C),std(cfg.floor,{map:fm,normalMap:fn,roughness:.95}),group,[0,0,0],[-Math.PI/2,0,0]);floor.castShadow=false;
  mk(new THREE.PlaneGeometry(N*C,N*C),std(cfg.wall,{map:fm,normalMap:fn,roughness:1}),group,[0,CEIL,0],[Math.PI/2,0,0]).castShadow=false;
  // murs
  const wallCells=[],edge=[];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(grid[id(i,j)])continue;let nb=false;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(at(i+a,j+b))nb=true;if(nb)wallCells.push([i,j])}
  const wm=std(cfg.wall,{map:TEX.rock,normalMap:TEX.rockNormal,roughness:.95});
  const wi=new THREE.InstancedMesh(new THREE.BoxGeometry(C,CEIL,C),wm,wallCells.length);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3(),col=new THREE.Color();
  wallCells.forEach(([i,j],k)=>{const w=W(i,j);m4.makeTranslation(w.x,CEIL/2,w.z);wi.setMatrixAt(k,m4)});wi.receiveShadow=true;group.add(wi);
  // blocs rocheux le long des murs (aspect de grotte)
  let lg=new THREE.IcosahedronGeometry(1,1);lg=MD.displace(lg,.4,1.3,5);
  const lumps=[];const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(!grid[id(i,j)])continue;for(const [a,b] of dirs){if(at(i+a,j+b))continue;const c=W(i,j);
    for(let k=0;k<3;k++){const t=(sr()-.5)*C,y=sr()*CEIL;lumps.push([c.x+a*C*.5+(b?t:0),y,c.z+b*C*.5+(a?t:0),1+sr()*1.6])}}}
  const li=new THREE.InstancedMesh(lg,wm,lumps.length);
  lumps.forEach(([x,y,z,sc],k)=>{p.set(x,y,z);e.set(sr()*3,sr()*3,sr()*3);q.setFromEuler(e);s.set(sc,sc*(.7+sr()*.6),sc);m4.compose(p,q,s);li.setMatrixAt(k,m4);col.setHSL(0,0,.75+sr()*.35);li.setColorAt(k,col)});
  li.receiveShadow=true;li.castShadow=true;group.add(li);
  // stalactites et stalagmites
  const floorCells=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(grid[id(i,j)])floorCells.push([i,j]);
  const sg=new THREE.ConeGeometry(.35,1,7);sg.translate(0,-.5,0);
  const stal=[];for(const [i,j] of floorCells){if(sr()<.45){const c=W(i,j);stal.push([c.x+(sr()-.5)*C,CEIL,c.z+(sr()-.5)*C,.6+sr()*1.2,1+sr()*2.5,0])}if(sr()<.08){const c=W(i,j);stal.push([c.x+(sr()-.5)*C*.8,0,c.z+(sr()-.5)*C*.8,.6+sr()*.8,.8+sr()*1.6,1])}}
  const si=new THREE.InstancedMesh(sg,wm,stal.length);
  stal.forEach(([x,y,z,r,h,up],k)=>{p.set(x,y,z);e.set(up?Math.PI:0,sr()*3,0);q.setFromEuler(e);s.set(r,h,r);m4.compose(p,q,s);si.setMatrixAt(k,m4)});group.add(si);
  // cristaux lumineux
  const cg=new THREE.OctahedronGeometry(.3);cg.scale(1,3,1);
  const cm=std(cfg.crystal,{emissive:cfg.crystal,emissiveIntensity:1.6,roughness:.1,metalness:.2,transparent:true,opacity:.9});
  const cr=[];for(let t=0;t<cfg.crystals;t++){const [i,j]=floorCells[Math.floor(sr()*floorCells.length)];for(const [a,b] of dirs){if(at(i+a,j+b))continue;const c=W(i,j);const t2=(sr()-.5)*C*.8;
    for(let k=0;k<4;k++)cr.push([c.x+a*C*.42+(b?t2:0)+(sr()-.5)*.6,.1+sr()*.3,c.z+b*C*.42+(a?t2:0)+(sr()-.5)*.6,.5+sr()*.9,(sr()-.5)*.9,(sr()-.5)*.9]);break}}
  const ci=new THREE.InstancedMesh(cg,cm,cr.length);
  cr.forEach(([x,y,z,sc,rx,rz],k)=>{p.set(x,y,z);e.set(rx,0,rz);q.setFromEuler(e);s.setScalar(sc);m4.compose(p,q,s);ci.setMatrixAt(k,m4)});group.add(ci);
  // décor par thème
  if(cfg.theme==='echos'){
    const wmMat=new THREE.MeshBasicMaterial({map:webTex,transparent:true,side:THREE.DoubleSide,depthWrite:false,opacity:.8});
    for(let t=0;t<40;t++){const [i,j]=floorCells[Math.floor(sr()*floorCells.length)];const c=W(i,j);const w=mk(new THREE.PlaneGeometry(3.5,3.5),wmMat,group,[c.x+(sr()-.5)*C,CEIL-1.6,c.z+(sr()-.5)*C],[sr()*3,sr()*3,0],null,false)}
  }else{
    const bm=std(0xe6dcc4,{roughness:.6});const bg=new THREE.CapsuleGeometry(.04,.4,3,6);const bones=[];
    for(let t=0;t<220;t++){const [i,j]=floorCells[Math.floor(sr()*floorCells.length)];const c=W(i,j);bones.push([c.x+(sr()-.5)*C,.05,c.z+(sr()-.5)*C])}
    const bi=new THREE.InstancedMesh(bg,bm,bones.length);bones.forEach(([x,y,z],k)=>{p.set(x,y,z);e.set(Math.PI/2,sr()*3,0);q.setFromEuler(e);s.setScalar(.7+sr()*.6);m4.compose(p,q,s);bi.setMatrixAt(k,m4)});group.add(bi);
    const sk=new THREE.SphereGeometry(.13,10,8);const ski=new THREE.InstancedMesh(sk,bm,40);for(let k=0;k<40;k++){const [i,j]=floorCells[Math.floor(sr()*floorCells.length)];const c=W(i,j);m4.makeTranslation(c.x+(sr()-.5)*C,.1,c.z+(sr()-.5)*C);ski.setMatrixAt(k,m4)}group.add(ski);
  }
  // torches et lumières
  const lights=[];
  chain.forEach((r,k)=>{
    const c=W(r.cx,r.cz);
    if(k<7){const L=new THREE.PointLight(k===chain.length-1?cfg.bossLight:cfg.light,k===chain.length-1?60:38,26,1.5);L.position.set(c.x,CEIL-1.8,c.z);group.add(L);lights.push(L)}
    let placed=0;for(let i=r.i;i<r.i+r.w&&placed<2;i++){for(const [jj,b] of[[r.j,-1],[r.j+r.h-1,1]]){if(placed>=2)break;if(at(i,jj+b))continue;if((i-r.i)%2)continue;const w=W(i,jj);const t=MD.torch([w.x,0,w.z+b*C*.4]);t.scale.setScalar(1.2);group.add(t);flames.push(...t.userData.flame);placed++}}
  });
  // portail de sortie
  const st=chain[0],sw=W(st.cx,st.j+st.h-1);
  const portal=MD.portal(cfg.portal);portal.position.set(sw.x,0,sw.z+C*.3);group.add(portal);
  // coffres
  const chests=[];
  chain.slice(1,-1).forEach((r,k)=>{if(k%2)return;const c=W(r.i,r.j);const ch=MD.chest();ch.position.set(c.x,0,c.z);ch.rotation.y=Math.PI/4;group.add(ch);chests.push({x:c.x,z:c.z,mesh:ch,id:cfg.id+'-coffre-'+k})});
  // autel de la salle du boss
  const br=chain[chain.length-1],bw=W(br.cx,br.cz);
  const walkable=(x,z)=>{const i=Math.floor(x/C+N/2),j=Math.floor(z/C+N/2);return at(i,j)};
  const walkR=(x,z,r)=>walkable(x-r,z-r)&&walkable(x+r,z-r)&&walkable(x-r,z+r)&&walkable(x+r,z+r);
  return {group,grid,N,C,flames,lights,portal,chests,walkable,walkR,
    rooms:chain.map(r=>({...r,w0:W(r.cx,r.cz),cells:(()=>{const a=[];for(let i=r.i;i<r.i+r.w;i++)for(let j=r.j;j<r.j+r.h;j++)a.push(W(i,j));return a})()})),
    start:{x:sw.x,z:sw.z-C*.6},exit:{x:portal.position.x,z:portal.position.z},boss:{x:bw.x,z:bw.z}};
}

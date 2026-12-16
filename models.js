import {THREE,TEX,fbm,noise,TAU,canvasTex} from './core.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

export const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,...o});
export function mk(geo,mat,parent,pos,rot,scale,shadow=true){
  const m=new THREE.Mesh(geo,typeof mat==='number'?std(mat):mat);
  if(pos)m.position.set(...pos);if(rot)m.rotation.set(...rot);
  if(scale!=null){if(typeof scale==='number')m.scale.setScalar(scale);else m.scale.set(...scale)}
  m.castShadow=shadow;m.receiveShadow=true;parent?.add(m);return m;
}
function smooth(geo){geo.deleteAttribute('normal');geo.deleteAttribute('uv');geo=mergeVertices(geo);geo.computeVertexNormals();return geo}
export function displace(geo,amt,freq=1.5,off=0,radial=true){
  const p=geo.attributes.position,v=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=fbm(v.x*freq+off,v.z*freq+v.y*freq*.7+off*1.7,3);
    if(radial)n.copy(v).setY(radial==='xz'?0:v.y).normalize();else n.set(0,1,0);v.addScaledVector(n,k*amt);p.setXYZ(i,v.x,v.y,v.z)}
  geo.computeVertexNormals();return geo;
}

// ================= végétation =================
export function pineGeo(){
  const t=new THREE.CylinderGeometry(.16,.32,4.4,8);t.translate(0,2.2,0);
  const parts=[];for(let i=0;i<5;i++){const c=new THREE.ConeGeometry(2.3-i*.42,2.4,10,3);c.translate(0,2.4+i*1.25,0);displace(c,.35,1.4,i*3,'xz');parts.push(c)}
  return {trunk:t,crown:mergeGeometries(parts)};
}
export function oakGeo(){
  const t=new THREE.CylinderGeometry(.28,.5,4.6,9);t.translate(0,2.3,0);displace(t,.08,3,2,'xz');
  const b1=new THREE.CylinderGeometry(.1,.18,2.2,6);b1.rotateZ(.8);b1.translate(.8,4.2,0);
  const b2=new THREE.CylinderGeometry(.1,.18,2,6);b2.rotateZ(-.7);b2.rotateY(1.2);b2.translate(-.4,4.3,-.6);
  const trunk=mergeGeometries([t.toNonIndexed(),b1.toNonIndexed(),b2.toNonIndexed()].map(g=>{g.deleteAttribute('uv');return g}));
  const parts=[[0,6.2,0,2.4],[1.6,5.4,.6,1.8],[-1.5,5.6,-.4,1.9],[.3,5.5,-1.6,1.7],[-.4,7.2,.8,1.6],[.6,5.2,1.6,1.5]].map(([x,y,z,r],i)=>{let g=new THREE.IcosahedronGeometry(r,2);g=smooth(g);displace(g,.45,.9,i*5);g.translate(x,y,z);g.deleteAttribute('uv');return g.toNonIndexed()});
  return {trunk,crown:mergeGeometries(parts)};
}
export function birchGeo(){
  const t=new THREE.CylinderGeometry(.12,.2,6,8);t.translate(0,3,0);
  const parts=[[0,6.4,0,1.3],[.7,5.4,.3,1],[-.6,5.6,-.3,1.05],[0,7.3,.2,.9]].map(([x,y,z,r],i)=>{let g=new THREE.IcosahedronGeometry(r,2);g=smooth(g);displace(g,.3,1.4,i*7+30);g.scale(1,1.3,1);g.translate(x,y,z);g.deleteAttribute('uv');return g.toNonIndexed()});
  return {trunk:t,crown:mergeGeometries(parts)};
}
export function rockGeo(seed=0){let g=new THREE.IcosahedronGeometry(1,3);g=smooth(g);displace(g,.5,1.1,seed);g.scale(1,.72,1);g.translate(0,.25,0);return g}
export function grassGeo(){
  const pos=[],col=[],nor=[],c1=new THREE.Color(0x2a4a16),c2=new THREE.Color(0x9cc455);
  for(let k=0;k<6;k++){
    const a=k/6*TAU+Math.random(),r=.12*Math.random(),ox=Math.cos(a)*r,oz=Math.sin(a)*r,h=.3+Math.random()*.4,w=.035,bend=.18*Math.random();
    const dx=Math.cos(a+1.57)*w,dz=Math.sin(a+1.57)*w,bx=Math.cos(a)*bend,bz=Math.sin(a)*bend;
    const v=[[ox-dx,0,oz-dz],[ox+dx,0,oz+dz],[ox-dx*.6+bx*.35,h*.5,oz-dz*.6+bz*.35],[ox+dx*.6+bx*.35,h*.5,oz+dz*.6+bz*.35],[ox+bx,h,oz+bz]];
    for(const t of[[0,1,3],[0,3,2],[2,3,4]])for(const i of t){pos.push(...v[i]);const c=c1.clone().lerp(c2,v[i][1]/.7);col.push(c.r,c.g,c.b);nor.push(0,1,0)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  return g;
}

// ================= armes =================
const runeTex=canvasTex(64,(x)=>{},1);
{
  const c=document.createElement('canvas');c.width=32;c.height=256;const x=c.getContext('2d');
  x.strokeStyle='#8ff0ff';x.lineWidth=2.5;x.shadowColor='#4fd8ff';x.shadowBlur=6;
  for(let i=0;i<9;i++){const y=12+i*27;x.beginPath();const k=i*7%5;
    if(k===0){x.moveTo(16,y);x.lineTo(16,y+18);x.moveTo(8,y+4);x.lineTo(24,y+12)}
    else if(k===1){x.moveTo(8,y);x.lineTo(24,y+9);x.lineTo(8,y+18)}
    else if(k===2){x.moveTo(16,y);x.lineTo(8,y+9);x.lineTo(16,y+18);x.lineTo(24,y+9);x.closePath()}
    else if(k===3){x.moveTo(10,y);x.lineTo(10,y+18);x.moveTo(10,y+9);x.lineTo(22,y);x.moveTo(10,y+9);x.lineTo(22,y+18)}
    else{x.moveTo(8,y+18);x.lineTo(16,y);x.lineTo(24,y+18)}
    x.stroke()}
  runeTex.image=c;runeTex.needsUpdate=true;
}
export function makeSword(kind='fer'){
  const g=new THREE.Group(),dag=kind==='dague',leg=kind==='legend'||kind==='saint';
  const L=dag?.34:leg?1.02:.9,W=dag?.026:.036;
  const sh=new THREE.Shape();sh.moveTo(-W,0);sh.lineTo(-W*.9,L*.78);sh.quadraticCurveTo(-W*.55,L*.94,0,L);sh.quadraticCurveTo(W*.55,L*.94,W*.9,L*.78);sh.lineTo(W,0);sh.lineTo(-W,0);
  const bg=new THREE.ExtrudeGeometry(sh,{depth:.007,bevelEnabled:true,bevelThickness:.0045,bevelSize:.011,bevelSegments:2,curveSegments:10});bg.translate(0,0,-.0035);
  const metal=std(kind==='saint'?0xfff2d0:leg?0xe8eef4:0xc4c9ce,{metalness:1,roughness:kind==='fer'||dag?.34:.16});
  mk(bg,metal,g,[0,.03,0]);
  if(!dag){const fl=std(0x8a9096,{metalness:1,roughness:.35});mk(new THREE.BoxGeometry(.011,L*.6,.0185),fl,g,[0,.06+L*.33,0])}
  if(leg){const rm=new THREE.MeshBasicMaterial({map:runeTex,transparent:true,color:kind==='saint'?0xffe38a:0xffffff,blending:THREE.AdditiveBlending,depthWrite:false});
    for(const z of[.0096,-.0096]){const p=mk(new THREE.PlaneGeometry(.022,L*.52),rm,g,[0,.08+L*.3,z],[0,z<0?Math.PI:0,0],null,false)}}
  const gold=std(leg?(kind==='saint'?0xf4f0e8:0xd8a640):0x6e6a64,{metalness:.95,roughness:.28});
  if(dag){mk(new THREE.BoxGeometry(.12,.022,.03),gold,g,[0,.02,0])}
  else{
    const cv=new THREE.CatmullRomCurve3([[-.17,.05,0],[-.1,.012,0],[0,0,0],[.1,.012,0],[.17,.05,0]].map(p=>new THREE.Vector3(...p)));
    mk(new THREE.TubeGeometry(cv,24,leg?.016:.013,8),gold,g);
    for(const s of[-1,1])mk(new THREE.SphereGeometry(leg?.026:.02,12,8),gold,g,[s*.17,.05,0]);
    mk(new THREE.BoxGeometry(.06,.05,.034),gold,g,[0,.01,0]);
    if(leg){const gm=std(kind==='saint'?0xffd34a:0x3aa8ff,{metalness:.2,roughness:.05,emissive:kind==='saint'?0x8a6000:0x0a4a90,emissiveIntensity:1.2});
      for(const z of[.02,-.02])mk(new THREE.OctahedronGeometry(.017),gm,g,[0,.012,z],[0,0,0],[1,1.3,.6])}
  }
  const leather=std(0x3a2416,{roughness:.95}),gl=dag?.11:.2;
  mk(new THREE.CylinderGeometry(.018,.021,gl,12),leather,g,[0,-gl/2,0]);
  for(let i=0;i<(dag?3:6);i++)mk(new THREE.TorusGeometry(.02,.0035,6,16),leather,g,[0,-.02-i*(gl/(dag?3.5:6.5)),0],[Math.PI/2,0,(i%2?.3:-.3)]);
  mk(new THREE.SphereGeometry(dag?.022:.033,14,10),gold,g,[0,-gl-.02,0],null,[1,.85,1]);
  const tip=new THREE.Object3D();tip.position.y=L;g.add(tip);g.userData.tip=tip;
  return g;
}
export function makeShield(kind='bois'){
  const g=new THREE.Group(),pal=kind==='saint';
  const face=mk(new THREE.CylinderGeometry(.32,.3,.05,36),pal?std(0xf2efe6,{roughness:.5}):std(0xffffff,{map:TEX.wood,roughness:.8}),g,null,[Math.PI/2,0,0]);
  const metal=std(pal?0xd8a640:0x8a8e92,{metalness:.9,roughness:.35});
  mk(new THREE.TorusGeometry(.32,.025,8,48),metal,g);
  mk(new THREE.SphereGeometry(.08,16,10,0,TAU,0,Math.PI/2),metal,g,[0,0,.025],[Math.PI/2,0,0]);
  if(pal){for(let i=0;i<8;i++){const r=mk(new THREE.BoxGeometry(.03,.14,.01),metal,g,[Math.sin(i/8*TAU)*.17,Math.cos(i/8*TAU)*.17,.03],[0,0,-i/8*TAU])}}
  else for(const y of[-.12,.12])mk(new THREE.BoxGeometry(.6,.035,.02),metal,g,[0,y,.03]);
  return g;
}
export function makeStaff(kind='mage'){
  const g=new THREE.Group(),pts=[];
  for(let i=0;i<=14;i++)pts.push(new THREE.Vector3(Math.sin(i*.9)*.012,i*.11-.6,Math.cos(i*.9)*.012));
  const wood=std(kind==='necro'?0x3a3430:0xffffff,{map:kind==='necro'?null:TEX.wood,roughness:.8});
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.024,8),wood,g);
  const top=new THREE.Group();top.position.y=.95;g.add(top);
  const glow=kind==='necro'?0xb04aff:kind==='druide'?0x6aff6a:0x5ac8ff;
  const gm=std(glow,{emissive:glow,emissiveIntensity:2,roughness:.1,metalness:.1});
  if(kind==='mage'){
    const metal=std(0xd8a640,{metalness:.9,roughness:.3});
    for(let i=0;i<3;i++){const p=mk(new THREE.CylinderGeometry(.008,.012,.18,5),metal,top,[Math.sin(i/3*TAU)*.04,.04,Math.cos(i/3*TAU)*.04],[Math.cos(i/3*TAU)*.35,0,-Math.sin(i/3*TAU)*.35])}
    mk(new THREE.OctahedronGeometry(.06),gm,top,[0,.13,0],null,[1,1.8,1]);
    mk(new THREE.TorusGeometry(.09,.006,6,32),metal,top,[0,.13,0],[1.2,.3,0]);
  }else if(kind==='necro'){
    const bone=std(0xe8e0cc,{roughness:.6});
    mk(new THREE.SphereGeometry(.07,14,10),bone,top,[0,.08,0],null,[1,1.1,1.1]);
    mk(new THREE.BoxGeometry(.07,.04,.06),bone,top,[0,.02,.02]);
    for(const s of[-1,1])mk(new THREE.SphereGeometry(.018,8,6),gm,top,[s*.025,.09,.06]);
    for(const s of[-1,1])mk(new THREE.ConeGeometry(.015,.16,5),bone,top,[s*.07,.18,0],[0,0,-s*.5]);
  }else{
    const leaf=std(0x4f9a3a,{roughness:.7,side:THREE.DoubleSide});
    for(let i=0;i<6;i++){const l=mk(new THREE.SphereGeometry(.06,8,6),leaf,top,[Math.sin(i)*.05,.02+i*.02,Math.cos(i)*.05],[i,i*2,0],[1,.25,.5])}
    mk(new THREE.SphereGeometry(.045,14,10),gm,top,[0,.1,0]);
  }
  const tip=new THREE.Object3D();tip.position.y=1.08;g.add(tip);g.userData.tip=tip;g.userData.glow=glow;
  return g;
}
export function makeBow(){
  const g=new THREE.Group(),pts=[];
  for(let i=0;i<=20;i++){const y=(i/20-.5)*1.4,k=y/.7;pts.push(new THREE.Vector3(0,y,-.17*Math.cos(k*Math.PI/2)+(Math.abs(k)>.85?(Math.abs(k)-.85)*.5:0)))}
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.016,8),std(0x6b4220,{roughness:.6}),g);
  mk(new THREE.CylinderGeometry(.022,.022,.14,10),std(0x2a1a10,{roughness:.95}),g,[0,0,-.17]);
  const sg=new THREE.BufferGeometry().setFromPoints([pts[0],new THREE.Vector3(0,0,pts[0].z),pts[20]]);
  const str=new THREE.Line(sg,new THREE.LineBasicMaterial({color:0xe8e0d0}));g.add(str);g.userData.string=str;
  return g;
}
export function makeArrow(col=0xe8e0d0){
  const g=new THREE.Group();
  mk(new THREE.CylinderGeometry(.007,.007,.72,5),std(0x8a6a40),g,[0,0,0],[Math.PI/2,0,0],null,false);
  mk(new THREE.ConeGeometry(.018,.07,4),std(0x9a9ea2,{metalness:.9,roughness:.3}),g,[0,0,-.39],[-Math.PI/2,0,0],null,false);
  const f=std(col,{side:THREE.DoubleSide});for(let i=0;i<3;i++){const p=mk(new THREE.PlaneGeometry(.035,.1),f,g,[0,0,.3],[0,0,i/3*TAU],null,false);p.geometry.translate(.02,0,0);p.rotation.set(Math.PI/2,0,i/3*TAU)}
  return g;
}

// ================= personnages =================
export function human(o){
  const g=new THREE.Group(),skin=std(o.skin??0xe8b896,{roughness:.62,metalness:0}),shirt=std(o.shirt??0x6a7a9a),pants=std(o.pants??0x4a3a2a),boots=std(o.boots??0x2e2218,{roughness:.6});
  const legs=[],arms=[];
  for(const s of[-1,1]){
    const hip=new THREE.Group();hip.position.set(s*.11,.92,0);g.add(hip);
    mk(new THREE.CapsuleGeometry(.085,.42,4,10),pants,hip,[0,-.3,0]);
    mk(new THREE.CapsuleGeometry(.07,.32,4,10),pants,hip,[0,-.62,0]);
    mk(new THREE.BoxGeometry(.14,.13,.26),boots,hip,[0,-.85,.04]);
    legs.push(hip);
  }
  if(o.robe)mk(new THREE.CylinderGeometry(.24,.42,1.05,16,1,true),std(o.robe,{side:THREE.DoubleSide}),g,[0,.62,0]);
  mk(new THREE.CapsuleGeometry(.19,.34,6,14),shirt,g,[0,1.24,0],null,[1.25,1,.8]);
  mk(new THREE.CylinderGeometry(.23,.23,.07,16),std(o.belt??0x3a2a1a,{roughness:.6}),g,[0,1.0,0],null,[1,1,.75]);
  if(!o.robe)mk(new THREE.CylinderGeometry(.24,.31,.32,18,1,true),std(o.shirt??0x6a7a9a,{side:THREE.DoubleSide}),g,[0,.85,0],null,[1,1,.8]);
  mk(new THREE.BoxGeometry(.1,.12,.06),std(0x5a3a22,{roughness:.8}),g,[.17,.93,.12],[0,.3,0]);
  mk(new THREE.BoxGeometry(.07,.06,.02),std(0xc8a040,{metalness:.8,roughness:.3}),g,[0,1.0,.18]);
  if(o.armor){const a=std(o.armor,{metalness:.85,roughness:.35});mk(new THREE.CapsuleGeometry(.2,.2,6,14),a,g,[0,1.34,0],null,[1.32,1,.86]);
    for(const s of[-1,1])mk(new THREE.SphereGeometry(.13,14,10,0,TAU,0,Math.PI/2),a,g,[s*.3,1.5,0])}
  for(const s of[-1,1]){
    const sh=new THREE.Group();sh.position.set(s*.3,1.48,0);g.add(sh);
    mk(new THREE.CapsuleGeometry(.065,.24,4,10),shirt,sh,[0,-.17,0]);
    const fa=new THREE.Group();fa.position.y=-.36;sh.add(fa);
    mk(new THREE.CapsuleGeometry(.055,.22,4,10),o.gloves?std(o.gloves):shirt,fa,[0,-.12,0]);
    mk(new THREE.SphereGeometry(.055,10,8),skin,fa,[0,-.28,0]);
    sh.rotation.z=s*.08;arms.push(sh);
  }
  mk(new THREE.CylinderGeometry(.06,.07,.1,10),skin,g,[0,1.62,0]);
  const head=new THREE.Group();head.position.y=1.77;g.add(head);
  mk(new THREE.SphereGeometry(.14,20,16),skin,head,null,null,[1,1.12,1.02]);
  mk(new THREE.SphereGeometry(.025,8,6),skin,head,[0,-.01,.14]);
  const eye=std(0x1a1410,{roughness:.2}),white=std(0xf4f0ea,{roughness:.3}),iris=std(o.eyes??0x3a5a7a,{roughness:.2});
  for(const s of[-1,1]){mk(new THREE.SphereGeometry(.022,10,8),white,head,[s*.05,.03,.118],null,[1,.8,.6]);mk(new THREE.SphereGeometry(.012,8,6),iris,head,[s*.05,.03,.131]);mk(new THREE.SphereGeometry(.006,6,4),eye,head,[s*.05,.03,.137]);
    mk(new THREE.BoxGeometry(.055,.012,.014),std(o.hair??0x3a2a1a),head,[s*.05,.068,.128],[0,0,-s*.12]);
    if(o.pointyEars)mk(new THREE.ConeGeometry(.035,o.pointyEars==='gob'?.22:.14,6),skin,head,[s*.14,.02,-.01],[0,0,-s*(o.pointyEars==='gob'?1.35:1.1)]);
    else mk(new THREE.SphereGeometry(.035,8,6),skin,head,[s*.138,.0,-.005],null,[.5,1,.8])}
  mk(new THREE.BoxGeometry(.05,.012,.012),std(0x8a3a3a,{roughness:.5}),head,[0,-.062,.128]);
  if(o.hair!=null&&!o.bald){const h=std(o.hair,{roughness:.9});mk(new THREE.SphereGeometry(.152,18,12,0,TAU,0,Math.PI*.55),h,head,[0,.02,-.01],[-.2,0,0],[1,1.1,1.06]);
    if(o.longHair)mk(new THREE.BoxGeometry(.28,.3,.08),h,head,[0,-.12,-.12])}
  if(o.beard){const b=std(o.beard,{roughness:.95});mk(new THREE.ConeGeometry(.1,.24,10),b,head,[0,-.15,.08],[Math.PI+.2,0,0])}
  if(o.hood){mk(new THREE.SphereGeometry(.18,16,12,0,TAU,0,Math.PI*.62),std(o.hood),head,[0,.02,-.02],[-.25,0,0],[1,1.08,1.1])}
  if(o.hat)o.hat(head);
  if(o.cape){const cg=new THREE.PlaneGeometry(.55,1.05,4,8),p=cg.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-Math.pow(p.getX(i)/.3,2)*.06-(.5-p.getY(i))*.08);cg.computeVertexNormals();
    mk(cg,std(o.cape,{side:THREE.DoubleSide}),g,[0,1.02,-.2])}
  if(o.ghost)g.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.55;m.material.emissive=new THREE.Color(0x3a7aff);m.material.emissiveIntensity=.6;m.castShadow=false}});
  g.userData.head=head;
  return {g,legs,arms};
}

// ================= créatures =================
function legPivot(parent,mat,pos,len,r,tilt=0){const p=new THREE.Group();p.position.set(...pos);p.rotation.x=tilt;parent.add(p);mk(new THREE.CapsuleGeometry(r,len,3,6),mat,p,[0,-len/2-r*.5,0]);return p}
export const BUILD={
  lapin(){const g=new THREE.Group(),c=std(Math.random()<.5?0xe8e2d6:0xa88a64,{roughness:.95});
    mk(new THREE.SphereGeometry(.2,14,10),c,g,[0,.2,0],null,[1,.85,1.35]);mk(new THREE.SphereGeometry(.13,14,10),c,g,[0,.36,.22]);
    for(const s of[-1,1]){mk(new THREE.CapsuleGeometry(.03,.18,3,6),c,g,[s*.05,.55,.18],[-.25,0,s*.15]);mk(new THREE.SphereGeometry(.02,6,5),std(0x111111),g,[s*.07,.39,.32])}
    mk(new THREE.SphereGeometry(.06,8,6),std(0xffffff),g,[0,.25,-.27]);return {g,legs:[]}},
  cerf(){const g=new THREE.Group(),c=std(0x8f6038,{roughness:.9}),d=std(0x5e3e22);
    mk(new THREE.CapsuleGeometry(.26,.7,6,12),c,g,[0,1.05,0],[Math.PI/2,0,0]);
    const neck=mk(new THREE.CapsuleGeometry(.1,.45,4,8),c,g,[0,1.42,.45],[.5,0,0]);
    mk(new THREE.CapsuleGeometry(.1,.22,4,8),c,g,[0,1.7,.66],[Math.PI/2-.3,0,0]);
    for(const s of[-1,1]){const a=new THREE.Group();a.position.set(s*.07,1.82,.6);g.add(a);const am=std(0xd8c8a8);
      mk(new THREE.CylinderGeometry(.015,.025,.4,5),am,a,[s*.06,.18,0],[0,0,-s*.35]);mk(new THREE.CylinderGeometry(.012,.018,.18,5),am,a,[s*.14,.28,.06],[.6,0,-s*.8]);
      mk(new THREE.ConeGeometry(.04,.12,5),c,g,[s*.1,1.82,.56],[0,0,-s*1])}
    mk(new THREE.SphereGeometry(.07,8,6),std(0xf4f0e8),g,[0,1.1,-.48]);
    const legs=[[-.15,.92,.38],[.15,.92,.38],[-.15,.92,-.38],[.15,.92,-.38]].map(p=>legPivot(g,d,p,.72,.045));
    return {g,legs}},
  mouton(){const g=new THREE.Group(),w=std(0xf2efe4,{roughness:1}),d=std(0x2e2a26);
    let wg=new THREE.IcosahedronGeometry(.55,2);wg=smooth(wg);displace(wg,.12,4,3);mk(wg,w,g,[0,.78,0],null,[1,.85,1.3]);
    mk(new THREE.CapsuleGeometry(.13,.15,4,8),d,g,[0,.92,.7],[1.3,0,0]);for(const s of[-1,1])mk(new THREE.SphereGeometry(.05,6,5),d,g,[s*.14,.98,.62],null,[1.6,.6,1]);
    const legs=[[-.2,.48,.32],[.2,.48,.32],[-.2,.48,-.32],[.2,.48,-.32]].map(p=>legPivot(g,d,p,.4,.05));return {g,legs}},
  slime(o={}){const g=new THREE.Group(),col=o.col??0x4ee06a;
    const b=mk(new THREE.SphereGeometry(.6,24,16),std(col,{transparent:true,opacity:.78,roughness:.15,metalness:.1,emissive:col,emissiveIntensity:.18}),g,[0,.45,0],null,[1,.75,1]);
    mk(new THREE.SphereGeometry(.22,12,8),std(0x1a5a24,{transparent:true,opacity:.6}),b,[0,-.05,0]);
    for(const s of[-1,1]){mk(new THREE.SphereGeometry(.1,10,8),std(0xffffff,{roughness:.3}),g,[s*.18,.62,.42]);mk(new THREE.SphereGeometry(.05,8,6),std(0x111111),g,[s*.18,.62,.5])}
    return {g,legs:[],body:b,anim:(e,t,sp)=>{const k=Math.abs(Math.sin(t*3.2));e.g.children[0].scale.set(1+.15-k*.15,.75+k*.2,1+.15-k*.15);e.yOff=k*.35*(sp>.2?1:.25)}}},
  loup(o={}){const g=new THREE.Group(),c=std(o.col??0x6e6a66,{roughness:.95,...(o.ghost?{transparent:true,opacity:.6,emissive:0x2aff7a,emissiveIntensity:.8}:{})}),d=o.ghost?c:std(0x3a3632);
    mk(new THREE.CapsuleGeometry(.24,.75,6,12),c,g,[0,.78,0],[Math.PI/2,0,0]);
    mk(new THREE.SphereGeometry(.28,14,10),c,g,[0,.85,.35],null,[1,1.05,.9]);
    const head=new THREE.Group();head.position.set(0,1.0,.62);g.add(head);
    mk(new THREE.SphereGeometry(.19,14,10),c,head);mk(new THREE.ConeGeometry(.1,.3,10),c,head,[0,-.04,.22],[Math.PI/2,0,0]);mk(new THREE.SphereGeometry(.035,6,5),std(0x111111),head,[0,-.03,.37]);
    for(const s of[-1,1]){mk(new THREE.ConeGeometry(.06,.16,4),c,head,[s*.1,.18,-.02]);mk(new THREE.SphereGeometry(.03,8,6),std(o.ghost?0xaaffcc:0xffcc33,{emissive:o.ghost?0x44ff88:0xaa6600,emissiveIntensity:1.5}),head,[s*.08,.05,.15])}
    const tail=mk(new THREE.CapsuleGeometry(.06,.4,3,6),c,g,[0,.9,-.6],[-.9,0,0]);
    const legs=[[-.14,.64,.32],[.14,.64,.32],[-.14,.64,-.32],[.14,.64,-.32]].map(p=>legPivot(g,d,p,.5,.05));
    return {g,legs,head}},
  gobelin(o={}){const g=new THREE.Group(),skin=std(o.skin??0x7a9a3a,{roughness:.8}),cloth=std(o.cloth??0x5a4a2a);
    const legs=[-1,1].map(s=>legPivot(g,cloth,[s*.15,.62,0],.42,.08));
    mk(new THREE.CapsuleGeometry(.24,.3,6,12),skin,g,[0,1.0,0],null,[1.15,1,.9]);
    mk(new THREE.CylinderGeometry(.28,.34,.25,12),std(0x4a3420),g,[0,.72,0]);
    if(o.armor)mk(new THREE.CapsuleGeometry(.25,.2,6,12),std(o.armor,{metalness:.7,roughness:.4}),g,[0,1.08,0],null,[1.22,1,.95]);
    const head=new THREE.Group();head.position.y=1.5;g.add(head);
    mk(new THREE.SphereGeometry(.26,16,12),skin,head,null,null,[1.1,1,1]);mk(new THREE.ConeGeometry(.06,.18,6),skin,head,[0,-.02,.27],[Math.PI/2,0,0]);
    for(const s of[-1,1]){mk(new THREE.ConeGeometry(.07,.38,6),skin,head,[s*.32,.05,-.02],[0,0,-s*1.25]);mk(new THREE.SphereGeometry(.045,8,6),std(0xffd02a,{emissive:0xaa6a00,emissiveIntensity:1.4}),head,[s*.1,.05,.22]);
      mk(new THREE.ConeGeometry(.02,.06,4),std(0xf4eedc),head,[s*.06,-.12,.22],[Math.PI,0,0])}
    const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.34,1.2,0);g.add(a);mk(new THREE.CapsuleGeometry(.07,.4,4,8),skin,a,[0,-.25,0]);return a});
    const club=new THREE.Group();club.position.set(0,-.5,.05);arms[1].add(club);
    if(o.axe){mk(new THREE.CylinderGeometry(.025,.025,.9,6),std(0x5a3a20),club,[0,.2,0]);mk(new THREE.BoxGeometry(.04,.22,.3),std(0x8a8e92,{metalness:.9,roughness:.35}),club,[0,.55,.12])}
    else{mk(new THREE.CylinderGeometry(.05,.11,.8,8),std(0x6b4a2b),club,[0,.3,0]);for(let i=0;i<4;i++)mk(new THREE.ConeGeometry(.025,.08,4),std(0x9a9a9a,{metalness:.8}),club,[Math.sin(i*1.6)*.1,.55,Math.cos(i*1.6)*.1],[Math.cos(i*1.6)*1.4,0,-Math.sin(i*1.6)*1.4])}
    club.rotation.x=1.2;
    if(o.crown){const cr=std(0xffc83d,{metalness:.9,roughness:.25,emissive:0x553300});mk(new THREE.CylinderGeometry(.2,.22,.12,8,1,true),cr,head,[0,.24,0]);for(let i=0;i<8;i++)mk(new THREE.ConeGeometry(.03,.1,4),cr,head,[Math.sin(i/8*TAU)*.2,.34,Math.cos(i/8*TAU)*.2])}
    if(o.cape){const cg=new THREE.PlaneGeometry(.7,1.1,3,6);mk(cg,std(o.cape,{side:THREE.DoubleSide}),g,[0,.85,-.3],[.12,0,0])}
    return {g,legs,arms,weapon:club,head}},
  araignee(o={}){const g=new THREE.Group(),c=std(o.col??0x3a2e2a,{roughness:.6}),m=std(o.mark??0xaa2222,{emissive:o.mark??0xaa2222,emissiveIntensity:.4});
    mk(new THREE.SphereGeometry(.42,16,12),c,g,[0,.6,-.45],null,[1,.85,1.2]);mk(new THREE.SphereGeometry(.12,10,8),m,g,[0,.92,-.5],null,[1.2,.3,1.4]);
    mk(new THREE.SphereGeometry(.26,14,10),c,g,[0,.55,.12]);
    for(let i=0;i<6;i++)mk(new THREE.SphereGeometry(.035,6,5),std(0xff2222,{emissive:0xff0000,emissiveIntensity:2}),g,[(i%3-1)*.07,.62+(i>2?.06:0),.36]);
    for(const s of[-1,1])mk(new THREE.ConeGeometry(.03,.14,5),c,g,[s*.06,.42,.36],[Math.PI-.4,0,0]);
    const legs=[];for(let i=0;i<8;i++){const s=i<4?-1:1,k=i%4;const p=new THREE.Group();p.position.set(s*.2,.58,.25-k*.15);p.rotation.y=s*(-.6+k*.4)+(s<0?Math.PI:0);g.add(p);
      const up=new THREE.Group();up.rotation.z=.7;p.add(up);mk(new THREE.CapsuleGeometry(.03,.45,3,6),c,up,[.25,0,0],[0,0,Math.PI/2]);
      const lo=new THREE.Group();lo.position.x=.5;lo.rotation.z=-1.9;up.add(lo);mk(new THREE.CapsuleGeometry(.025,.55,3,6),c,lo,[.28,0,0],[0,0,Math.PI/2]);legs.push(p)}
    return {g,legs:[],spider:legs,anim:(e,t,sp)=>{legs.forEach((l,i)=>{l.children[0].rotation.z=.7+Math.sin(t*10+i*1.3)*.25*Math.min(1,sp)})}}},
  squelette(o={}){const g=new THREE.Group(),b=std(o.ally?0xcfe8ff:0xe6dcc4,{roughness:.55,...(o.ally?{emissive:0x2a6aff,emissiveIntensity:.5}:{})});
    const legs=[-1,1].map(s=>{const p=legPivot(g,b,[s*.11,.88,0],.38,.035);mk(new THREE.CapsuleGeometry(.03,.36,3,6),b,p,[0,-.66,0]);mk(new THREE.BoxGeometry(.1,.05,.18),b,p,[0,-.88,.04]);return p});
    mk(new THREE.CylinderGeometry(.16,.1,.12,8),b,g,[0,.92,0]);mk(new THREE.CylinderGeometry(.025,.025,.55,6),b,g,[0,1.2,0]);
    for(let i=0;i<4;i++)mk(new THREE.TorusGeometry(.15-i*.015,.016,5,14,Math.PI*1.4),b,g,[0,1.45-i*.08,.02],[Math.PI/2,0,Math.PI*1.3]);
    const head=new THREE.Group();head.position.y=1.72;g.add(head);
    mk(new THREE.SphereGeometry(.14,16,12),b,head,null,null,[1,1.05,1.1]);mk(new THREE.BoxGeometry(.13,.06,.1),b,head,[0,-.11,.06]);
    const eg=std(0x000000,{emissive:o.ally?0x55aaff:o.lich?0xb04aff:0xff3a1a,emissiveIntensity:2.5});for(const s of[-1,1])mk(new THREE.SphereGeometry(.035,8,6),eg,head,[s*.05,.01,.12]);
    const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.22,1.52,0);g.add(a);mk(new THREE.CapsuleGeometry(.025,.3,3,6),b,a,[0,-.18,0]);mk(new THREE.CapsuleGeometry(.022,.28,3,6),b,a,[0,-.5,0]);return a});
    let weapon=null;
    if(o.archer){weapon=makeBow();weapon.scale.setScalar(.9);weapon.position.set(0,-.62,0);weapon.rotation.y=Math.PI/2;arms[0].add(weapon)}
    else{weapon=makeSword('fer');weapon.scale.setScalar(.85);weapon.position.set(0,-.62,.05);weapon.rotation.x=1.3;arms[1].add(weapon)}
    return {g,legs,arms,weapon,head}},
  chauvesouris(){const g=new THREE.Group(),c=std(0x2a2228,{roughness:.8}),w=std(0x3a2a34,{side:THREE.DoubleSide,roughness:.7});
    mk(new THREE.SphereGeometry(.16,12,10),c,g,[0,0,0],null,[1,1,1.2]);mk(new THREE.SphereGeometry(.1,10,8),c,g,[0,.06,.16]);
    for(const s of[-1,1]){mk(new THREE.ConeGeometry(.03,.1,4),c,g,[s*.05,.16,.16]);mk(new THREE.SphereGeometry(.02,6,5),std(0xff2a2a,{emissive:0xff0000,emissiveIntensity:2}),g,[s*.04,.08,.24])}
    const wings=[-1,1].map(s=>{const p=new THREE.Group();p.position.x=s*.1;g.add(p);const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(s*.55,.12);sh.lineTo(s*.48,-.05);sh.lineTo(s*.32,.02);sh.lineTo(s*.25,-.12);sh.lineTo(s*.12,-.02);sh.lineTo(0,-.08);
      const m=mk(new THREE.ShapeGeometry(sh),w,p,null,[Math.PI/2,0,0]);return p});
    return {g,legs:[],anim:(e,t)=>{wings.forEach((p,i)=>p.rotation.z=Math.sin(t*18)*.8*(i?1:-1))}}},
  liche(){const g=new THREE.Group(),robe=std(0x2a1a3a,{roughness:.9,side:THREE.DoubleSide}),b=std(0xd8d0c0,{roughness:.5});
    const rg=new THREE.CylinderGeometry(.28,.6,1.8,18,6,true),p=rg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<-.6){p.setX(i,p.getX(i)*(1+Math.sin(i*3.1)*.12));p.setZ(i,p.getZ(i)*(1+Math.cos(i*2.3)*.12))}}rg.computeVertexNormals();
    mk(rg,robe,g,[0,1.1,0]);mk(new THREE.SphereGeometry(.3,14,10,0,TAU,0,Math.PI*.6),robe,g,[0,1.95,-.03],[-.2,0,0],[1,1.2,1.1]);
    const head=new THREE.Group();head.position.y=1.92;g.add(head);mk(new THREE.SphereGeometry(.15,14,10),b,head,null,null,[1,1.1,1.1]);
    const eg=std(0,{emissive:0xb04aff,emissiveIntensity:3});for(const s of[-1,1])mk(new THREE.SphereGeometry(.04,8,6),eg,head,[s*.05,.01,.13]);
    const cr=std(0x7a6a3a,{metalness:.8,roughness:.4});for(let i=0;i<7;i++)mk(new THREE.ConeGeometry(.025,.16,4),cr,head,[Math.sin(i/7*TAU)*.15,.15,Math.cos(i/7*TAU)*.15]);
    const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.34,1.65,0);g.add(a);mk(new THREE.CylinderGeometry(.06,.14,.6,10,1,true),robe,a,[0,-.25,0]);mk(new THREE.SphereGeometry(.05,8,6),b,a,[0,-.58,0]);return a});
    const st=makeStaff('necro');st.scale.setScalar(1.3);st.position.set(0,-.55,0);arms[1].add(st);
    return {g,legs:[],arms,head,weapon:st,anim:(e,t)=>{e.yOff=.4+Math.sin(t*1.5)*.15}}},
};

// ================= bâtiments et décor =================
export const windowMat=std(0xffd890,{emissive:0xffaa44,emissiveIntensity:0,roughness:.4});
export const lanternMat=std(0xffe0a0,{emissive:0xffb050,emissiveIntensity:.2});
export function house(w=6,d=5,o={}){
  const g=new THREE.Group(),h=2.8;
  mk(new THREE.BoxGeometry(w+.3,.7,d+.3),std(0xffffff,{map:TEX.stoneWall.clone()}),g,[0,.2,0]).material.map.repeat.set(w/2,.4);
  mk(new THREE.BoxGeometry(w,h,d),std(o.wall??0xffffff,{map:TEX.plaster}),g,[0,.55+h/2,0]);
  const beam=std(0x4a3020,{map:TEX.wood,roughness:.8});
  for(const sx of[-1,1])for(const sz of[-1,1])mk(new THREE.BoxGeometry(.2,h,.2),beam,g,[sx*w/2,.55+h/2,sz*d/2]);
  for(const sz of[-1,1]){mk(new THREE.BoxGeometry(w+.1,.18,.12),beam,g,[0,.55+h,sz*(d/2+.02)]);mk(new THREE.BoxGeometry(w+.1,.14,.12),beam,g,[0,.55+h*.48,sz*(d/2+.02)]);
    for(const sx of[-.3,.3]){const b=mk(new THREE.BoxGeometry(.12,h*.52,.1),beam,g,[sx*w,.55+h*.24,sz*(d/2+.03)],[0,0,sx>0?.5:-.5])}}
  const rs=new THREE.Shape();rs.moveTo(-w/2-.6,0);rs.lineTo(0,2.4);rs.lineTo(w/2+.6,0);rs.lineTo(-w/2-.6,0);
  const rg=new THREE.ExtrudeGeometry(rs,{depth:d+.9,bevelEnabled:false});rg.translate(0,0,-(d+.9)/2);
  const rt=TEX.roof.clone();rt.repeat.set(.35,.35);rt.needsUpdate=true;
  mk(rg,[std(0xffffff,{map:TEX.plaster}),std(o.roof??0xffffff,{map:rt,roughness:.75})],g,[0,.55+h,0]);
  mk(new THREE.BoxGeometry(.6,1.6,.6),std(0xffffff,{map:TEX.stoneWall}),g,[w*.25,.55+h+1.6,-d*.15]);
  mk(new THREE.BoxGeometry(1.1,2,.12),std(0x5a3a22,{map:TEX.wood}),g,[0,1.55,d/2+.02]);
  mk(new THREE.SphereGeometry(.05,6,5),std(0xc8a040,{metalness:.9}),g,[.35,1.5,d/2+.1]);
  for(const [x,z,ry] of[[-w*.3,d/2+.03,0],[w*.3,d/2+.03,0],[w/2+.03,0,Math.PI/2],[-w/2-.03,0,Math.PI/2],[0,-d/2-.03,0]]){
    mk(new THREE.BoxGeometry(.85,.8,.06),windowMat,g,[x,2.25,z],[0,ry,0]);
    mk(new THREE.BoxGeometry(1.05,.1,.12),beam,g,[x,1.82,z],[0,ry,0]);
  }
  return g;
}
export function well(){const g=new THREE.Group(),s=std(0xffffff,{map:TEX.stoneWall});
  mk(new THREE.CylinderGeometry(1.1,1.2,.9,20,1,true),s,g,[0,.45,0]).material.side=THREE.DoubleSide;
  mk(new THREE.TorusGeometry(1.12,.12,8,24),std(0x8a8680),g,[0,.92,0],[Math.PI/2,0,0]);
  mk(new THREE.CircleGeometry(1.05,20),std(0x1a2a3a,{roughness:.1,metalness:.3}),g,[0,.5,0],[-Math.PI/2,0,0]);
  const w=std(0x5a3a22,{map:TEX.wood});for(const s2 of[-1,1])mk(new THREE.BoxGeometry(.15,2.2,.15),w,g,[s2*1.05,1.5,0]);
  mk(new THREE.CylinderGeometry(.1,.1,2.2,8),w,g,[0,2.3,0],[0,0,Math.PI/2]);
  const r=new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.5,0),new THREE.Vector2(0,1),new THREE.Vector2(1.5,0)]),{depth:1.6,bevelEnabled:false});r.translate(0,0,-.8);
  mk(r,std(0xffffff,{map:TEX.roof}),g,[0,2.6,0]);return g}
export function stall(){const g=new THREE.Group(),w=std(0x6b4a2b,{map:TEX.wood});
  mk(new THREE.BoxGeometry(2.8,.9,1.1),w,g,[0,.45,0]);for(const sx of[-1.3,1.3])for(const sz of[-.5,.5])mk(new THREE.BoxGeometry(.1,2.5,.1),w,g,[sx,1.25,sz]);
  const cl=new THREE.PlaneGeometry(3.2,1.8,8,1),p=cl.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*6)*.04);cl.computeVertexNormals();
  const stripes=canvasTex(64,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#f4efe4':'#c83a3a';x.fillRect(i*8,0,8,64)}});
  mk(cl,std(0xffffff,{map:stripes,side:THREE.DoubleSide}),g,[0,2.4,0],[-Math.PI/2+.25,0,0]);
  [0xff5a3c,0xffc83d,0x7ad05a,0x9d8cff,0xff8a2a].forEach((c,i)=>mk(new THREE.SphereGeometry(.12,10,8),c,g,[-1+i*.5,1,0]));
  mk(new THREE.CylinderGeometry(.25,.22,.5,12),std(0xffffff,{map:TEX.wood}),g,[1.8,.25,.6]);
  return g}
export function barrel(){const g=new THREE.Group();mk(new THREE.CylinderGeometry(.38,.38,1,16),std(0xffffff,{map:TEX.wood}),g,[0,.5,0],null,[1,1,1]);for(const y of[.15,.85])mk(new THREE.TorusGeometry(.385,.025,6,20),std(0x4a4a4a,{metalness:.8}),g,[0,y,0],[Math.PI/2,0,0]);return g}
export function hay(){const g=new THREE.Group();mk(new THREE.CylinderGeometry(.6,.6,1.1,18),std(0xd8b85a,{roughness:1}),g,[0,.6,0],[0,0,Math.PI/2]);return g}
export function lamppost(){const g=new THREE.Group(),m=std(0x2a2a2a,{metalness:.7,roughness:.5});mk(new THREE.CylinderGeometry(.06,.09,3,8),m,g,[0,1.5,0]);mk(new THREE.BoxGeometry(.5,.05,.05),m,g,[.22,3,0]);mk(new THREE.BoxGeometry(.22,.3,.22),lanternMat,g,[.42,2.82,0]);return g}
export function fence(len){const g=new THREE.Group(),w=std(0x6b4a2b,{map:TEX.wood});const n=Math.round(len/1.6);
  for(let i=0;i<=n;i++)mk(new THREE.BoxGeometry(.12,1.1,.12),w,g,[i*len/n-len/2,.55,0]);for(const y of[.4,.85])mk(new THREE.BoxGeometry(len,.1,.06),w,g,[0,y,0]);return g}
export function tent(col=0x7a6a4a){const g=new THREE.Group();mk(new THREE.ConeGeometry(2.4,3.4,6),std(col,{roughness:1,flatShading:true}),g,[0,1.7,0]);mk(new THREE.PlaneGeometry(1,1.6),std(0x1a120a),g,[0,.8,2.0],[-.42,0,0]);mk(new THREE.CylinderGeometry(.05,.05,.8,5),std(0x5a3a20),g,[0,3.6,0]);return g}
export function palisade(len){const g=new THREE.Group(),w=std(0x5e4228,{map:TEX.bark});const n=Math.round(len/.5);
  for(let i=0;i<n;i++){const h=2.6+Math.random()*.6;mk(new THREE.CylinderGeometry(.22,.24,h,7),w,g,[i*.48-len/2,h/2,0]);mk(new THREE.ConeGeometry(.22,.4,7),w,g,[i*.48-len/2,h+.2,0])}return g}
export function column(h=5,broken=false){const g=new THREE.Group(),m=std(0xd8d2c4,{map:TEX.rock,roughness:.9});
  mk(new THREE.BoxGeometry(1.3,.4,1.3),m,g,[0,.2,0]);mk(new THREE.CylinderGeometry(.45,.5,h,16),m,g,[0,.4+h/2,0],broken?[.04,0,.03]:null);
  if(!broken)mk(new THREE.BoxGeometry(1.2,.35,1.2),m,g,[0,.4+h+.17,0]);return g}
export function rockArch(seed=0){const g=new THREE.Group(),m=std(0x8a857c,{map:TEX.rock,normalMap:TEX.rockNormal,roughness:.95});
  const rg=rockGeo(seed);
  [[-3.2,0,0,2.4,3.4,2.2],[3.2,0,0,2.4,3.6,2.2],[-2.2,3.6,-.3,2.2,1.6,2.2],[2.2,3.7,-.3,2.2,1.6,2.2],[0,4.6,-.4,2.6,1.4,2.4],[-4.8,0,-1.5,2.4,2.6,2.6],[4.8,0,-1.5,2.4,2.8,2.6],[0,3.5,-3.5,5.6,4.6,3.4]].forEach(([x,y,z,a,b,c],i)=>mk(rg,m,g,[x,y,z],[i*.7,i*1.3,0],[a,b,c]));
  mk(new THREE.CircleGeometry(2.6,24,0,Math.PI),std(0x020203,{roughness:1}),g,[0,0,-1.2]);
  for(const s of[-1,1])g.add(torch([s*1.9,0,1.2]));
  return g}
export function torch(pos){const g=new THREE.Group();g.position.set(...pos);
  mk(new THREE.CylinderGeometry(.05,.07,1.6,6),std(0x4a3020),g,[0,.8,0]);mk(new THREE.CylinderGeometry(.11,.08,.18,8),std(0x2a2a2a,{metalness:.6}),g,[0,1.65,0]);
  const f=mk(new THREE.ConeGeometry(.12,.4,8),new THREE.MeshBasicMaterial({color:0xffa040}),g,[0,1.9,0],null,null,false);
  const f2=mk(new THREE.ConeGeometry(.07,.28,8),new THREE.MeshBasicMaterial({color:0xfff0a0}),g,[0,1.86,0],null,null,false);
  g.userData.flame=[f,f2];g.userData.isTorch=true;return g}
export function campfire(){const g=new THREE.Group();
  for(let i=0;i<9;i++){const a=i/9*TAU;mk(rockGeo(i),std(0x6a6660),g,[Math.cos(a)*.75,0,Math.sin(a)*.75],null,.22)}
  for(let i=0;i<4;i++)mk(new THREE.CylinderGeometry(.09,.11,1.2,7),std(0x4a3020,{map:TEX.bark}),g,[0,.18,0],[Math.PI/2-.35,i*Math.PI/4,0]);
  const f=mk(new THREE.ConeGeometry(.38,1.1,9),new THREE.MeshBasicMaterial({color:0xff7a20,transparent:true,opacity:.9}),g,[0,.65,0],null,null,false);
  const f2=mk(new THREE.ConeGeometry(.22,.75,9),new THREE.MeshBasicMaterial({color:0xffe070}),g,[0,.5,0],null,null,false);
  g.userData.flame=[f,f2];return g}
export function chest(){const g=new THREE.Group(),w=std(0x6b4220,{map:TEX.wood}),m=std(0xc8a040,{metalness:.9,roughness:.3});
  mk(new THREE.BoxGeometry(1,.6,.65),w,g,[0,.3,0]);const lid=new THREE.Group();lid.position.set(0,.6,-.32);g.add(lid);
  mk(new THREE.CylinderGeometry(.33,.33,1,14,1,false,0,Math.PI),w,lid,[0,0,.32],[0,0,Math.PI/2]);
  for(const x of[-.35,.35]){mk(new THREE.BoxGeometry(.08,.62,.67),m,g,[x,.3,0]);mk(new THREE.TorusGeometry(.33,.03,6,14,Math.PI),m,lid,[x,0,.32],[0,Math.PI/2,0])}
  mk(new THREE.BoxGeometry(.14,.16,.06),m,g,[0,.5,.34]);g.userData.lid=lid;return g}
export function portal(col=0x6ad8ff){const g=new THREE.Group(),s=std(0x7a7670,{map:TEX.rock,roughness:.9});
  for(const x of[-1.4,1.4])mk(new THREE.BoxGeometry(.6,3.4,.6),s,g,[x,1.7,0]);mk(new THREE.BoxGeometry(3.6,.6,.7),s,g,[0,3.6,0]);
  const sw=mk(new THREE.PlaneGeometry(2.2,3.1),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.55,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}),g,[0,1.65,0],null,null,false);
  g.userData.sw=sw;return g}
export function pickupModel(kind){
  const g=new THREE.Group();
  if(kind==='champi'){for(let i=0;i<3;i++){const s=.6+i*.25,x=(i-1)*.18;mk(new THREE.CylinderGeometry(.04*s,.06*s,.3*s,8),std(0xf0e8d8),g,[x,.15*s,0]);mk(new THREE.SphereGeometry(.16*s,14,8,0,TAU,0,Math.PI/2),std(0x3ad8ff,{emissive:0x18a0d0,emissiveIntensity:1.6,roughness:.3}),g,[x,.3*s,0])}}
  else if(kind==='fleur'){mk(new THREE.CylinderGeometry(.015,.02,.5,5),std(0x3a7a2a),g,[0,.25,0]);for(let i=0;i<6;i++){const p=mk(new THREE.SphereGeometry(.09,10,6),std(0xd8e8ff,{emissive:0x7aa8ff,emissiveIntensity:1.5,roughness:.3}),g,[Math.cos(i/6*TAU)*.1,.52,Math.sin(i/6*TAU)*.1],null,[1,.25,.55]);p.rotation.y=-i/6*TAU}
    mk(new THREE.SphereGeometry(.05,8,6),std(0xfff0a0,{emissive:0xffd040,emissiveIntensity:1}),g,[0,.54,0])}
  else if(kind==='bague'){const r=mk(new THREE.TorusGeometry(.12,.03,10,28),std(0xffc83d,{metalness:1,roughness:.15}),g,[0,.5,0]);mk(new THREE.OctahedronGeometry(.05),std(0xff3a6a,{emissive:0xaa0030,emissiveIntensity:1}),r,[0,.13,0])}
  else if(kind==='grimoire'){mk(new THREE.BoxGeometry(.5,.12,.38),std(0x1a0e1a,{roughness:.6}),g,[0,.9,0]);mk(new THREE.PlaneGeometry(.2,.2),std(0,{emissive:0xb04aff,emissiveIntensity:2.5}),g,[0,.965,0],[-Math.PI/2,0,0]);
    mk(new THREE.CylinderGeometry(.3,.4,.8,8),std(0x4a4048,{map:TEX.rock}),g,[0,.4,0])}
  return g;
}

// ================= v3 : avatar personnalisable =================
function featherWing(side,col,emi=0,len=1){
  const w=new THREE.Group(),m=std(col,{roughness:.6,side:THREE.DoubleSide,emissive:emi||0x000000,emissiveIntensity:emi?.8:0});
  for(let i=0;i<7;i++){const f=mk(new THREE.SphereGeometry(.5,10,6),m,w,null,null,null,false);f.scale.set(.09,.5*len*(1-i*.08),.025);
    f.position.set(side*(.15+i*.09)*len,.25-i*.05,0);f.rotation.z=side*(.55+i*.16)}
  for(let i=0;i<5;i++){const f=mk(new THREE.SphereGeometry(.5,10,6),m,w,null,null,null,false);f.scale.set(.07,.32*len,.02);f.position.set(side*(.12+i*.08)*len,.28,.01);f.rotation.z=side*(.9+i*.12)}
  return w;
}
function batWing(side,col){
  const w=new THREE.Group(),sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(side*1.1,.55);sh.lineTo(side*1.0,.05);sh.lineTo(side*.75,.2);sh.lineTo(side*.6,-.25);sh.lineTo(side*.4,-.05);sh.lineTo(side*.2,-.35);sh.lineTo(0,-.1);
  mk(new THREE.ShapeGeometry(sh),std(col,{side:THREE.DoubleSide,roughness:.7}),w,null,null,null,false);
  const b=std(0x2a1a1a);mk(new THREE.CylinderGeometry(.02,.02,1.25,5),b,w,[side*.55,.28,0],[0,0,-side*1.1],null,false);return w;
}
function butterflyWing(side,col){
  const w=new THREE.Group(),m=std(col,{transparent:true,opacity:.6,side:THREE.DoubleSide,emissive:col,emissiveIntensity:.7,depthWrite:false});
  const a=mk(new THREE.CircleGeometry(.4,20),m,w,[side*.38,.25,0],[0,0,side*.5],[1,1.4,1],false);
  const b=mk(new THREE.CircleGeometry(.28,20),m,w,[side*.28,-.15,0],[0,0,-side*.5],[1,1.3,1],false);return w;
}
const OUTFIT={
  guerrier:(c,cl)=>({shirt:c,armor:0x9aa0a8,cape:cl,gloves:0x4a3a2a}),
  assassin:(c,cl)=>({shirt:0x2a2a32,hood:c,pants:0x1e1e24,gloves:0x1a1a1a,cape:cl}),
  mage:(c,cl)=>({shirt:c,robe:c,belt:0xd8a640,hat:h=>{mk(new THREE.ConeGeometry(.2,.45,16),std(c),h,[0,.32,-.02],[-.15,0,0]);mk(new THREE.CylinderGeometry(.27,.27,.02,20),std(c),h,[0,.12,0])}}),
  archer:(c,cl)=>({shirt:c,hood:new THREE.Color(c).multiplyScalar(.7).getHex(),pants:0x4a3a2a,quiver:1,cape:cl}),
  paladin:(c,cl)=>({shirt:0xf0ece0,armor:0xe8e4d8,cape:cl,gloves:0xd8a640}),
  necro:(c,cl)=>({shirt:0x1e1a22,robe:0x1e1a22,hood:0x2a1e30,belt:0x5a3a6a}),
  druide:(c,cl)=>({shirt:c,robe:new THREE.Color(c).multiplyScalar(.75).getHex(),hood:0x3a5a2a,belt:0x6a4a2a})
};
const GLOW=canvasTex(64,(x,s)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
export const HAIR_STYLES=['Court','Long','Queue','Crâne rasé','Crête'];
export function avatar(o){
  const R=o.race||{},L=o.look||{},cl=o.clanColor??0x8a2a2a;
  const skin=R.skinFixed??(R.tint?new THREE.Color(L.skin??0xe0b090).lerp(new THREE.Color(R.tint),.45).getHex():L.skin??0xe0b090);
  const out=(OUTFIT[o.cls]||OUTFIT.guerrier)(L.outfit??0x5a6a8a,cl);
  const style=L.hair??0;
  const h=human({skin,hair:style===3?null:L.hairC??0x3a2a1a,bald:style===3,longHair:style===1,pointyEars:R.ears,eyes:L.eyes,...out,
    hat:h2=>{out.hat?.(h2);if(style===2)mk(new THREE.CapsuleGeometry(.04,.22,4,8),std(L.hairC??0x3a2a1a),h2,[0,-.05,-.17],[.4,0,0]);if(style===4)mk(new THREE.BoxGeometry(.05,.14,.3),std(L.hairC??0x3a2a1a),h2,[0,.15,-.02]);
      if(R.horns){const hm=std(R.horns==='roi'?0x1a1010:0x3a2a22,{roughness:.4});for(const s of[-1,1]){const pts=[];const big=R.horns==='roi'?1.8:1;for(let i=0;i<=8;i++){const t=i/8;pts.push(new THREE.Vector3(s*(.08+t*.12*big),.1+t*.22*big,-.02-t*t*.12*big))}
        mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,.03*big,6),hm,h2)}}
      if(R.crown){const cr=std(0xffc83d,{metalness:.9,roughness:.25,emissive:0x552200});mk(new THREE.CylinderGeometry(.15,.16,.07,8,1,true),cr,h2,[0,.16,0]);for(let i=0;i<8;i++)mk(new THREE.ConeGeometry(.02,.08,4),cr,h2,[Math.sin(i/8*TAU)*.15,.23,Math.cos(i/8*TAU)*.15])}
      if(R.halo){const hl=mk(new THREE.TorusGeometry(R.halo==='grand'?.2:.13,.014,8,32),new THREE.MeshBasicMaterial({color:R.glow??0xfff0a0}),h2,[0,.32,0],[Math.PI/2,0,0],null,false);h2.userData.halo=hl}}});
  const g=h.g;
  if(out.quiver){const q=mk(new THREE.CylinderGeometry(.07,.06,.55,10),std(0x5a3a22),g,[.12,1.3,-.2],[.3,0,-.3]);for(let i=0;i<4;i++)mk(new THREE.ConeGeometry(.02,.08,3),std(0xe8e0d0),q,[(i%2-.5)*.05,.3,(i>1?-.02:.02)])}
  if(R.tail){const pts=[];for(let i=0;i<=10;i++){const t=i/10;pts.push(new THREE.Vector3(Math.sin(t*3)*.12,.95-t*.5+t*t*.3,-.18-t*.55))}const tm=std(new THREE.Color(skin).multiplyScalar(.6).getHex());
    mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,.025,6),tm,g);mk(new THREE.ConeGeometry(.06,.12,4),tm,g,[pts[10].x,pts[10].y,pts[10].z-.03],[-Math.PI/2,0,0])}
  const wings=[];
  if(R.wings){const back=new THREE.Group();back.position.set(0,1.42,-.17);g.add(back);
    const pairs=R.wings==='archange'?[[0,1.1],[.35,.8],[-.3,.7]]:[[0,R.wings==='fee'?1:1.15]];
    for(const [yo,len] of pairs)for(const s of[-1,1]){let w;
      if(R.wings==='demon')w=batWing(s,0x5a1a24);else if(R.wings==='fee')w=butterflyWing(s,R.glow??0xffa8ff);else w=featherWing(s,R.wings==='or'?0xffe08a:0xf8f8f4,R.wings==='or'?0xaa7a10:0,len);
      w.position.set(s*.05,yo,0);w.rotation.y=-s*.35;back.add(w);wings.push({w,s,yo})}}
  if(R.glow){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:R.glow,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scale.set(2.2,2.6,1);sp.position.y=1.1;g.add(sp)}
  const sc=(R.scale||1)*(L.height??1);g.scale.setScalar(sc);
  return {...h,wings,sc};
}

// ================= v3 : dragon, mannequin, arène, forge =================
BUILD.dragon=()=>{
  const g=new THREE.Group(),sc=std(0x6a1a1a,{roughness:.55,metalness:.2}),bel=std(0xc89a5a,{roughness:.7}),hornM=std(0xe8dcc0,{roughness:.4});
  mk(new THREE.CapsuleGeometry(.9,2.2,8,16),sc,g,[0,2,0],[Math.PI/2,0,0]);mk(new THREE.CapsuleGeometry(.7,1.8,6,12),bel,g,[0,1.65,.1],[Math.PI/2,0,0],[1,1,.6]);
  const neck=[];let prev=new THREE.Vector3(0,2.4,1.4);for(let i=0;i<5;i++){const p=new THREE.Vector3(0,2.6+i*.35,1.6+i*.38);mk(new THREE.SphereGeometry(.55-i*.05,12,10),sc,g,[p.x,p.y,p.z]);for(let k=0;k<2;k++)mk(new THREE.ConeGeometry(.08,.35,5),hornM,g,[0,p.y+.45,p.z-.1],[-.4,0,0]);neck.push(p)}
  const head=new THREE.Group();head.position.set(0,4.5,3.6);g.add(head);
  mk(new THREE.BoxGeometry(.8,.6,1.1),sc,head,null,null);mk(new THREE.BoxGeometry(.6,.25,.9),sc,head,[0,-.2,.7]);const jaw=mk(new THREE.BoxGeometry(.55,.15,.85),bel,head,[0,-.4,.6]);
  for(const s of[-1,1]){mk(new THREE.ConeGeometry(.1,.9,6),hornM,head,[s*.3,.45,-.5],[-1.1,0,s*.25]);mk(new THREE.SphereGeometry(.09,8,6),std(0xffc020,{emissive:0xff8a00,emissiveIntensity:2.5}),head,[s*.32,.12,.4])}
  for(let i=0;i<6;i++)mk(new THREE.ConeGeometry(.03,.12,4),hornM,head,[(i%3-1)*.15,-.32,.9-(i>2?.25:0)],[Math.PI,0,0]);
  const wings=[];for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.7,2.8,.4);g.add(p);
    const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(s*4.5,1.6);sh.lineTo(s*4.2,-.2);sh.lineTo(s*3.2,.3);sh.lineTo(s*2.6,-1.1);sh.lineTo(s*1.7,-.2);sh.lineTo(s*.9,-1.4);sh.lineTo(0,-.6);
    mk(new THREE.ShapeGeometry(sh),std(0x4a1018,{side:THREE.DoubleSide,roughness:.7}),p,null,[Math.PI/2-.2,0,0]);
    mk(new THREE.CylinderGeometry(.08,.12,4.6,6),sc,p,[s*2.3,0,-.8],[Math.PI/2-.2,0,-s*1.22]);wings.push({p,s})}
  const tail=[];for(let i=0;i<8;i++){const t=mk(new THREE.SphereGeometry(.5-i*.055,10,8),sc,g,[0,1.9-i*.08,-1.5-i*.55]);tail.push(t);mk(new THREE.ConeGeometry(.07,.3,4),hornM,g,[0,2.3-i*.09,-1.5-i*.55])}
  const legs=[[-.7,1.3,.9],[.7,1.3,.9],[-.7,1.3,-.9],[.7,1.3,-.9]].map(p=>{const l=new THREE.Group();l.position.set(...p);g.add(l);mk(new THREE.CapsuleGeometry(.25,.8,4,8),sc,l,[0,-.5,0]);mk(new THREE.BoxGeometry(.4,.15,.6),bel,l,[0,-1.15,.15]);return l});
  return {g,legs,head,anim:(e,t,sp)=>{wings.forEach(({p,s})=>p.rotation.z=s*Math.sin(t*(e.fly?3.5:1.2))*(e.fly?.6:.15));tail.forEach((m,i)=>m.position.x=Math.sin(t*2-i*.5)*.15*i);jaw.rotation.x=e.breath>0?.5:0;e.yOff=e.fly?4+Math.sin(t*1.5)*.6:0}};
};
BUILD.mannequin=()=>{
  const g=new THREE.Group(),w=std(0x6b4a2b,{map:TEX.wood}),st=std(0xd8b85a,{roughness:1});
  mk(new THREE.CylinderGeometry(.06,.08,2,6),w,g,[0,1,0]);mk(new THREE.CylinderGeometry(.06,.06,1.3,6),w,g,[0,1.45,0],[0,0,Math.PI/2]);
  mk(new THREE.CapsuleGeometry(.25,.5,4,10),st,g,[0,1.3,0]);mk(new THREE.SphereGeometry(.2,12,10),std(0xc8b090,{roughness:1}),g,[0,1.85,0]);
  const t=canvasTex(64,(x)=>{x.fillStyle='#c8b090';x.fillRect(0,0,64,64);x.strokeStyle='#c83a3a';x.lineWidth=5;x.beginPath();x.arc(32,32,18,0,7);x.stroke();x.beginPath();x.arc(32,32,7,0,7);x.stroke()});
  mk(new THREE.CircleGeometry(.2,16),std(0xffffff,{map:t}),g,[0,1.3,.26]);return {g,legs:[]};
};
export function arena(){
  const g=new THREE.Group(),s=std(0xbab2a2,{map:TEX.stoneWall}),R=19;
  mk(new THREE.CircleGeometry(R,48),std(0xd8c49a,{roughness:1}),g,[0,.06,0],[-Math.PI/2,0,0]).castShadow=false;
  for(let i=0;i<24;i++){if(i%6===0)continue;const a=i/24*TAU;const b=mk(new THREE.BoxGeometry(4.6,1.6+(i%2)*.4,1),s,g,[Math.cos(a)*R,.8,Math.sin(a)*R],[0,-a+Math.PI/2,0])}
  for(let i=0;i<4;i++){const a=i/4*TAU+TAU/8,x=Math.cos(a)*(R+1),z=Math.sin(a)*(R+1);mk(new THREE.CylinderGeometry(.08,.08,6,6),std(0x4a3020),g,[x,3,z]);
    mk(new THREE.PlaneGeometry(1.4,2.4),std([0x8a1a1a,0x1a3a8a,0x1a6a2a,0x8a6a1a][i],{side:THREE.DoubleSide}),g,[x+.75,4.6,z],[0,-a,0]);g.add(torch([Math.cos(a+.2)*(R-1),0,Math.sin(a+.2)*(R-1)]))}
  return g;
}
export function forge(){
  const g=new THREE.Group(),st=std(0xffffff,{map:TEX.stoneWall}),m=std(0x3a3a3e,{metalness:.9,roughness:.4});
  mk(new THREE.BoxGeometry(2.2,1.2,1.6),st,g,[0,.6,-1.2]);mk(new THREE.BoxGeometry(1.4,.5,1),std(0x1a0a04,{emissive:0xff5a10,emissiveIntensity:2}),g,[0,1.25,-1.2]);
  mk(new THREE.BoxGeometry(.9,3.4,.9),st,g,[0,2.6,-1.6]);
  mk(new THREE.BoxGeometry(.35,.6,.3),m,g,[1.2,.3,.5]);mk(new THREE.BoxGeometry(.8,.2,.35),m,g,[1.2,.7,.5]);mk(new THREE.ConeGeometry(.17,.4,4),m,g,[1.75,.7,.5],[0,0,-Math.PI/2]);
  const roof=mk(new THREE.BoxGeometry(4,.12,3.4),std(0x5a3a22,{map:TEX.wood}),g,[.4,2.7,-.3],[.12,0,0]);
  for(const [x,z] of[[-1.5,1.2],[2.3,1.2]])mk(new THREE.BoxGeometry(.15,2.7,.15),std(0x5a3a22),g,[x,1.35,z]);
  return g;
}
export function moreModel(kind){
  const g=new THREE.Group();
  if(kind==='farine'){mk(new THREE.SphereGeometry(.32,14,10),std(0xe8dcc0,{roughness:1}),g,[0,.3,0],null,[1,1.15,.85]);mk(new THREE.CylinderGeometry(.08,.12,.15,8),std(0xd8c8a8),g,[0,.68,0]);mk(new THREE.TorusGeometry(.09,.015,6,12),std(0x8a6a3a),g,[0,.65,0],[Math.PI/2,0,0])}
  else if(kind==='chat'){const o=std(0xd87a2a,{roughness:.9}),w=std(0xf4f0e8);mk(new THREE.CapsuleGeometry(.12,.3,4,8),o,g,[0,.22,0],[Math.PI/2,0,0]);const h=mk(new THREE.SphereGeometry(.12,12,10),o,g,[0,.35,.22]);
    mk(new THREE.SphereGeometry(.07,8,6),w,g,[0,.3,.3]);for(const s of[-1,1]){mk(new THREE.ConeGeometry(.04,.09,4),o,g,[s*.06,.47,.2]);mk(new THREE.SphereGeometry(.02,6,5),std(0x2a8a2a,{emissive:0x1a6a1a}),g,[s*.045,.37,.32]);for(const z of[.12,-.12])mk(new THREE.CylinderGeometry(.025,.025,.16,6),o,g,[s*.07,.08,z])}
    mk(new THREE.CapsuleGeometry(.025,.3,3,6),o,g,[0,.35,-.28],[-.6,0,0])}
  else if(kind==='minerai'){mk(rockGeo(4),std(0x5a5660,{map:TEX.rock}),g,[0,.1,0],null,.45);const c=std(0x7ad8ff,{emissive:0x2a9aff,emissiveIntensity:2,roughness:.1});for(let i=0;i<5;i++)mk(new THREE.OctahedronGeometry(.1),c,g,[Math.sin(i*1.3)*.2,.35+i*.03,Math.cos(i*1.3)*.2],[i,i*2,0],[1,2.2,1])}
  return g;
}

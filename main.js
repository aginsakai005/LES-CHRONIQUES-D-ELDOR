import {THREE,TAU,clamp,ss,lerp,rnd,renderer,scene,camera,rig,sky,sun,hemi,stars,setSun,updateEnv,sunDir,burst,updateParticles,ring,pillar,beam,updateFx,snd,noiseSnd,audio,SFX,slash,sweep} from './core.js';
import * as MD from './models.js';
import {H,WR,WATER_Y,LAKE,POI,region,pushOut,worldGroup,flames as worldFlames,fireLights,water,windU,updateGrass,grass,STONE,stoneGroup,caveDoors,SPOTS,randomSpot,pathDist,forestK} from './world.js';
import {buildDungeon} from './dungeon.js';
import {CLASSES,CLASS_ORDER,MON,NPCS,QUESTS,NOREQ_LINES,ITEMS,RACES,RACE_ORDER,CLANS,CLAN_ORDER,SPECIALS} from './data.js';
import {drawIcon} from './icons.js';
import {createNet} from './net.js';
{
const $=id=>document.getElementById(id);
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.body.prepend(renderer.domElement);
$('loading')?.remove();
renderer.xr.setFramebufferScaleFactor?.(.9);
const net=createNet();

// ================= compte (secrets débloqués, options) et emplacements =================
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const ACC=Object.assign({races:{},clans:{},classes:{},quality:null,view:3},lsGet('eldor-v3-acc')||{});
const saveAcc=()=>lsSet('eldor-v3-acc',ACC);
function unlockAcc(kind,id){if(ACC[kind][id])return;ACC[kind][id]=1;saveAcc();const n=(kind==='races'?RACES:kind==='clans'?CLANS:CLASSES)[id].name;
  toast(`Secret débloqué : ${kind==='races'?'race':kind==='clans'?'clan':'classe'} ${n} ! Disponible pour tes prochains personnages.`);SFX.holy()}
const slotKey=i=>'eldor-v3-slot-'+i;

// ================= état du joueur =================
const P0=()=>({slot:0,name:'Héros',race:'humain',clan:'nel',cls:'guerrier',look:{skin:0xe0b090,hair:0,hairC:0x3a2a1a,outfit:0x5a6a8a,height:1,eyes:0x3a5a7a},
  lvl:1,xp:0,hp:1,mana:1,bonusSP:0,tree:{},quests:{},items:{},potions:3,kills:0,x:0,z:9,yaw:0,area:'world',taken:{},time:.3,cleared:{},tracked:null,
  special:0,forge:0,pvp:0,pvpWins:0,bossKills:0});
let P=P0();
const rank=id=>P.tree[id]|0;
const spent=()=>Object.values(P.tree).reduce((a,b)=>a+b,0);
const points=()=>P.lvl+P.bonusSP-spent();
const xpNeed=()=>80+P.lvl*60;
let S={};
function bonus(k){return (RACES[P.race]?.bonus?.[k]||0)+(CLANS[P.clan]?.bonus?.[k]||0)}
function calcStats(){
  const C=CLASSES[P.cls],r=rank,l=P.lvl-1;
  let maxHp=C.hp*(1+l*.1),maxMana=C.mana+l*6,dmg=C.dmg*(1+l*.09),speed=C.speed,atkCd=C.cd,crit=C.crit||.05,dr=0,regen=0,mregen=5,heal=1,spell=1,summon=1;
  if(P.cls==='guerrier'){maxHp*=1+.15*r('robuste');dmg*=1+.1*r('force')}
  if(P.cls==='assassin'){crit+=.08*r('critique');speed*=1+.08*r('vitesse');atkCd/=1+.08*r('vitesse')}
  if(P.cls==='mage'){maxMana+=25*r('sagesse');mregen*=1+.2*r('sagesse');spell*=1+.12*r('puissance')}
  if(P.cls==='archer'){crit+=.07*r('precision');dmg*=1+.08*r('precision');speed*=1+.08*r('agilite');atkCd/=1+.08*r('agilite')}
  if(P.cls==='paladin'){heal*=1+.2*r('foi');maxMana*=1+.2*r('foi');dr+=.08*r('armure')}
  if(P.cls==='necro'){dmg*=1+.12*r('tenebres');summon*=1+.3*r('pacte')}
  if(P.cls==='druide'){maxHp*=1+.12*r('nature');regen+=2*r('nature');dr+=.08*r('ecorce');dmg*=1+.08*r('ecorce')}
  maxHp*=1+bonus('hp');maxMana*=1+bonus('mana');dmg*=1+bonus('dmg');speed*=1+bonus('speed');crit+=bonus('crit');dr+=bonus('dr');regen+=bonus('regen');mregen*=1+bonus('mregen');heal*=1+bonus('heal');atkCd/=1+bonus('atk');
  if(P.items.lame)dmg*=1.2;if(P.forge)dmg*=1.15;
  S={maxHp:Math.round(maxHp),maxMana:Math.round(maxMana),dmg,speed,atkCd,crit,critMult:C.critMult||2,dr:Math.min(.8,dr),regen,mregen,heal,spell,summon,block:C.block||0,xp:1+bonus('xp'),loot:bonus('loot')};
  P.hp=Math.min(P.hp,S.maxHp);P.mana=Math.min(P.mana,S.maxMana);hudDirty=true;
}
const B={cri:0,poison:0,invis:0,invuln:0,regenPal:0,regenDru:0,rollShot:0,ward:0,haste:0,surp:0,eveil:0};
let hudDirty=true,started=false,dead=0,invul=0,atkCd=0,shakeT=0,dash=null,jumpY=0,vy=0,pitch=0,airSlam=false;
const cds=[0,0,0,0];const cdx={special:0,race:0,clan:0,eveil:0};
const me=V3();
const view3=()=>ACC.view===3&&!renderer.xr.isPresenting;
function camPos(v=me){return camera.getWorldPosition(v)}
function playerPos(v=me){if(renderer.xr.isPresenting||!view3())return camPos(v);return v.set(rig.position.x,rig.position.y+1.6*(avatarSc||1),rig.position.z)}
const actives=()=>CLASSES[P.cls].tree.filter(n=>n.type==='a');
const later=[];const after=(t,fn)=>later.push({t,fn});
const flash=(c='#fff')=>{const f=$('flash');f.style.background=c;f.style.opacity=.55;setTimeout(()=>f.style.opacity=0,90)};

// ================= zones =================
const CAVES={
  cave1:{id:'cave1',name:'Grotte des Échos',seed:91,N:26,C:5,rooms:9,floor:0x8a7a66,wall:0x8a7a68,crystal:0x5ad8ff,light:0xffa050,bossLight:0xff6a3a,portal:0x6ad8ff,crystals:34,theme:'echos',mobs:['araignee','araignee','chauvesouris','slime'],boss:'reine'},
  cave2:{id:'cave2',name:'Grotte des Murmures',seed:57,N:28,C:5,rooms:10,floor:0x5a5462,wall:0x6a6474,crystal:0xb04aff,light:0xff9a50,bossLight:0xb04aff,portal:0xb04aff,crystals:40,theme:'murmures',mobs:['squelette','squelette','squelarcher','chauvesouris'],boss:'liche'}
};
const areas={world:{id:'world',name:'Plaine d\'Eldor',ents:[],pickups:[],group:worldGroup}};
let area=areas.world;
function getCave(id){if(!areas[id]){const cfg=CAVES[id],d=buildDungeon(cfg);areas[id]={id,name:cfg.name,cfg,d,ents:[],pickups:[],group:d.group}}return areas[id]}
const ground=(a,x,z)=>a.id==='world'?H(x,z):0;
const inVillage=p=>area.id==='world'&&Math.hypot(p.x,p.z)<36;
const inArena=p=>area.id==='world'&&Math.hypot(p.x-POI.arene[0],p.z-POI.arene[1])<18.5;

// ================= entités =================
const ALLY={allySkel:{name:'Squelette allié',build:'squelette',opts:{ally:1},hp:90,dmg:11,speed:5.4,reach:1.7,aggro:22,r:.5,barY:2.1},allyWolf:{name:'Loup spectral',build:'loup',opts:{ghost:1},hp:130,dmg:15,speed:7.5,reach:1.7,aggro:22,r:.6,barY:1.5}};
const BOPTS={gobarcher:{skin:0x8aa040,cloth:0x3a5a2a},roi:{crown:1,cape:0x8a1a1a,armor:0x6a5a4a,axe:1,skin:0x6a8a2a},reine:{col:0x2a1a2e,mark:0xaa22ff},squelarcher:{archer:1}};
const barBg=new THREE.PlaneGeometry(1,.12),barFg=new THREE.PlaneGeometry(1,.12);barFg.translate(.5,0,0);
const barBgM=new THREE.MeshBasicMaterial({color:0x111111,fog:false,transparent:true,opacity:.8});
const PLAYER={isPlayer:true};
function addBar(e,col,big){const bar=new THREE.Group(),fg=new THREE.Mesh(barFg,new THREE.MeshBasicMaterial({color:col,fog:false}));fg.position.set(-.5,0,.003);bar.add(new THREE.Mesh(barBg,barBgM),fg);bar.position.y=e.def.barY;bar.scale.set((big?2.4:1)/e.sc,1/e.sc,1/e.sc);e.g.add(bar);e.bar=bar;e.fg=fg}
function spawn(kind,x,z,a=area,o={}){
  const def=MON[kind]||ALLY[kind],b=MD.BUILD[def.build||kind](def.opts||BOPTS[kind]||{}),sc=def.scale||1,g=b.g;
  g.scale.setScalar(sc);g.position.set(x,ground(a,x,z),z);g.rotation.y=Math.random()*TAU;a.group.add(g);
  const team=ALLY[kind]?'ally':def.animal?'ani':'mon',hp=(def.hp||1)*(team==='ally'?S.summon:1);
  const e={kind,def,g,legs:b.legs||[],arms:b.arms||[],anim:b.anim,head:b.head,weapon:b.weapon,hp,max:hp,team,a,home:V3(x,0,z),dir:g.rotation.y,spd:0,t:rnd(0,3),atkCd:rnd(.6,1.6),hitCd:0,flash:0,alive:true,ph:Math.random()*9,mats:[],yOff:0,stun:0,slow:0,poison:null,kb:V3(),ab:5,ab2:9,zone:o.zone,life:o.life||0,sc,frozen:false,tick:0};
  g.traverse(m=>{if(m.isMesh&&m.material.emissive){const mt=m.material;if(mt.userData.e0==null){mt.userData.e0=mt.emissive.getHex();mt.userData.ei=mt.emissiveIntensity}e.mats.push(mt)}});
  if(team!=='ani'){addBar(e,team==='ally'?0x5ad8ff:def.boss?0xff3a2a:0xe8433a,def.boss);e.bar.visible=team==='ally'}
  a.ents.push(e);return e;
}
const SPAWNS=[{zone:'plaine',kind:'slime',n:16},{zone:'plaine',kind:'lapin',n:10},{zone:'plaine',kind:'cerf',n:6},{zone:'enclos',kind:'mouton',n:6},{zone:'lac',kind:'lapin',n:5},{zone:'lac',kind:'cerf',n:3},
  {zone:'foret',kind:'loup',n:12},{zone:'foret',kind:'cerf',n:6},{zone:'foret',kind:'slime',n:4},{zone:'collines',kind:'gobelin',n:9},{zone:'collines',kind:'gobarcher',n:6},
  {zone:'camp',kind:'gobelin',n:6},{zone:'camp',kind:'gobarcher',n:3},{zone:'ruines',kind:'squelette',n:8},{zone:'ruines',kind:'squelarcher',n:2},{zone:'arene',kind:'mannequin',n:3}];
const respawns=[];
function populateWorld(){for(const s of SPAWNS)for(let i=0;i<s.n;i++){const [x,z]=randomSpot(s.zone);spawn(s.kind,x,z,areas.world,{zone:s.zone})}}
function populateCave(a){
  for(const e of a.ents)if(e.team!=='ally'&&!e.remote){e.alive=false;a.group.remove(e.g)}a.ents=a.ents.filter(e=>e.alive);
  const cfg=a.cfg,rooms=a.d.rooms;
  rooms.forEach((r,k)=>{if(k===0)return;const last=k===rooms.length-1;const n=last?2:2+Math.min(3,Math.floor(r.cells.length/6));
    for(let i=0;i<n;i++){const c=r.cells[Math.floor(Math.random()*r.cells.length)];spawn(cfg.mobs[Math.floor(Math.random()*cfg.mobs.length)],c.x+rnd(-1.5,1.5),c.z+rnd(-1.5,1.5),a)}});
  if(!P.cleared[cfg.boss])spawn(cfg.boss,a.d.boss.x,a.d.boss.z,a);
  else if(cfg.boss==='liche'&&!P.taken.grimoire0)addPickup(a,'grimoire','grimoire0',a.d.boss.x,a.d.boss.z);
  for(const q of QUESTS){const s=curStep(q);if(s?.t==='collect'&&s.item==='minerai'&&id(a)==='cave1')spawnPickups('minerai')}
}
const id=a=>a.id;
const findEnt=k=>{for(const a of Object.values(areas))for(const e of a.ents)if(e.alive&&e.kind===k)return e;return null};
const center=(e,v=V3())=>v.copy(e.g.position).setY(e.g.position.y+(e.def.cy??.8)*e.sc);

// ================= dégâts =================
const BLOOD={slime:0x6eff8a,squelette:0xf4eedc,squelarcher:0xf4eedc,liche:0xc08aff,araignee:0xa86aff,reine:0xa86aff,chauvesouris:0xff5a5a,mannequin:0xe8d090,dragon:0xff8a2a};
function dmgEnt(e,amt,from,o={}){
  if(!e.alive||(!o.noCd&&e.hitCd>0))return 0;
  e.hitCd=o.cd??.16;e.flash=.12;if(e.bar)e.bar.visible=true;
  const c=center(e);burst(c,BLOOD[e.kind]??0xff4a3a,o.crit?26:12,o.crit?6:4,9,.6);
  if(o.crit){burst(c,0xffe066,16,7,0,.4);SFX.crit()}else SFX.hit();
  if(e.remote){sendHit(e,amt);return amt}
  e.hp-=amt;
  if(from&&!e.def.boss&&!e.def.dummy){const k=V3().subVectors(e.g.position,from).setY(0);if(k.lengthSq()>1e-4)e.kb.addScaledVector(k.normalize(),(o.kb??1)*6)}
  if(o.stun)e.stun=Math.max(e.stun,e.def.boss?o.stun*.35:o.stun);
  if(o.freeze){e.stun=Math.max(e.stun,e.def.boss?1:o.freeze);e.frozen=true}
  if(o.poison)e.poison={t:4,dps:o.poison};
  if(e.hp<=0)kill(e);
  return amt;
}
function playerHit(e,mult,from,o={}){
  if(!e.alive||e.team!=='mon')return 0;
  let d=S.dmg*mult*(B.cri>0?1.5:1)*(B.invis>0?2:1)*(B.surp>0?3:1)*(B.eveil>0?1.5:1)*(o.spell?S.spell:1);
  let crit=o.crit||Math.random()<S.crit;if(crit)d*=S.critMult;
  if(B.poison>0&&!o.noPoison)o.poison=S.dmg*.5;
  if(e.remote)d*=.3;
  const done=dmgEnt(e,d*rnd(.9,1.1),from,{...o,crit});
  if(done){const C=CLASSES[P.cls];if(C.lifeSteal)healP(done*C.lifeSteal,true);if(C.lifeHit)healP(C.lifeHit*S.heal,true);if(o.steal)healP(done*o.steal,true)}
  return done;
}
function healP(n,quiet){P.hp=Math.min(S.maxHp,P.hp+n);hudDirty=true;if(!quiet)burst(V3(me.x,me.y-.6,me.z),0x5fe07a,40,2,-4)}
function kill(e){
  e.alive=false;e.a.group.remove(e.g);
  const c=center(e);burst(c,BLOOD[e.kind]??0xffc83d,e.def.boss?240:40,e.def.boss?11:5,6,1);
  if(e.team!=='mon')return;
  snd(660,.12,'triangle',.06,1320);P.kills++;gainXp((e.def.xp||10)*S.xp);questEvent('kill',e.kind);
  if(Math.random()<.09+S.loot||e.def.boss){P.potions+=e.def.boss?3:1;toast(e.def.boss?'Butin : 3 potions de soin':'Potion de soin trouvée')}
  if(e.def.boss){P.cleared[e.kind]=1;P.bossKills++;toast(e.def.name+' est vaincu !');SFX.holy();flash('#fff3c0');
    if(P.race==='demon'&&P.bossKills>=3)unlockAcc('races','roidemon');
    if(e.kind==='dragon')unlockAcc('clans','nelissen');
    if(e.kind==='liche')addPickup(e.a,'grimoire','grimoire0',e.g.position.x,e.g.position.z);save()}
  else if(e.a.id==='world'&&e.zone)respawns.push({kind:e.kind,zone:e.zone,t:e.def.dummy?8:rnd(25,45)});
}
function gainXp(n){
  P.xp+=n;
  while(P.xp>=xpNeed()&&P.lvl<40){P.xp-=xpNeed();P.lvl++;calcStats();P.hp=S.maxHp;P.mana=S.maxMana;
    toast(`Niveau ${P.lvl} ! +1 point de compétence (Tab)`);ring(V3(me.x,ground(area,me.x,me.z)+.1,me.z),0xffc83d,5,.8);pillar(V3(me.x,ground(area,me.x,me.z),me.z),0xffe08a,8,.9,.9);burst(me,0xffe066,60,4,-2,1.2);
    [523,659,784,1047].forEach((f,i)=>snd(f,.2,'triangle',.07,0,i*.1));
    if(P.lvl===5)toast('Niveau 5 : Kaël t\'attend à l\'arène, à l\'ouest du village.');
    if(P.lvl===15)toast('Capacité cachée débloquée : Éveil (touche T, ou stick droit vers le haut en VR).');
    if(P.lvl>=20)unlockAcc('races','deesse');save()}
  hudDirty=true;
}
let pvpKiller=null;
function hurtPlayer(d,src){
  if(dead>0||B.invuln>0||B.surp>0||invul>0)return;
  if(S.block&&Math.random()<S.block){d*=.35;burst(V3(me.x,me.y-.4,me.z),0xffe8a0,14,4,5,.3);snd(1800,.06,'square',.05,900)}
  d*=(1-S.dr)*(B.cri>0?.7:1)*(B.ward>0?.4:1);P.hp-=d;invul=.3;hudDirty=true;
  const h=$('hurt');h.style.opacity=Math.min(1,.4+d/S.maxHp*3);setTimeout(()=>h.style.opacity=0,200);
  snd(120,.2,'sawtooth',.08,60);haptic('left',.7,100);haptic('right',.7,100);
  if(P.hp<=0){P.hp=0;dead=3;dash=null;if(src?.pvp){pvpKiller=src.from;koCount++;toast('Vaincu dans l\'arène !')}else toast('Tu t\'es évanoui… On te ramène en lieu sûr.')}
}

// ================= projectiles et zones d'effet =================
const PT={};
{
  const bm=c=>new THREE.MeshBasicMaterial({color:c}),glow=(r,c,o=.35)=>new THREE.Mesh(new THREE.SphereGeometry(r,12,8),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));
  PT.bolt=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),bm(0x8ad8ff));PT.bolt.add(glow(.26,0x3a8aff));
  PT.fire=new THREE.Mesh(new THREE.SphereGeometry(.26,14,10),bm(0xff8a30));PT.fire.add(glow(.42,0xff4a10,.4));
  const flip=o=>{o.rotation.y=Math.PI;const g=new THREE.Group();g.add(o);return g};PT.arrow=flip(MD.makeArrow());PT.arrowE=flip(MD.makeArrow(0x8a2a2a));
  PT.dagger=MD.makeSword('dague');PT.dagger.rotation.x=Math.PI/2;PT.daggerG=new THREE.Group();PT.daggerG.add(PT.dagger);
  PT.bone=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.28,3,6),new THREE.MeshStandardMaterial({color:0xe8e0cc,emissive:0x6a2aaa,emissiveIntensity:.6}));PT.bone.rotation.x=Math.PI/2;PT.boneG=new THREE.Group();PT.boneG.add(PT.bone);
  PT.thorn=new THREE.Mesh(new THREE.ConeGeometry(.07,.45,6),new THREE.MeshStandardMaterial({color:0x4a8a2a,emissive:0x2a8a2a,emissiveIntensity:.8}));PT.thorn.rotation.x=Math.PI/2;PT.thornG=new THREE.Group();PT.thornG.add(PT.thorn);
  PT.hammer=new THREE.Group();const gm=new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xffb020,emissiveIntensity:1.2,metalness:.8,roughness:.3});
  PT.hammer.add(new THREE.Mesh(new THREE.BoxGeometry(.5,.28,.28),gm));const hh=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.6,6),gm);hh.position.y=-.3;PT.hammer.add(hh);PT.hammer.add(glow(.6,0xffd040,.25));
  PT.orb=new THREE.Mesh(new THREE.SphereGeometry(.3,12,10),bm(0xc07aff));PT.orb.add(glow(.45,0x8a2aff));
  PT.web=new THREE.Mesh(new THREE.IcosahedronGeometry(.35,1),new THREE.MeshBasicMaterial({color:0xf0f0f0,transparent:true,opacity:.7,wireframe:true}));
  PT.meteor=new THREE.Mesh(new THREE.IcosahedronGeometry(1.3,2),new THREE.MeshStandardMaterial({color:0x5a2a1a,emissive:0xff5a10,emissiveIntensity:2,roughness:.8,flatShading:true}));PT.meteor.add(glow(2,0xff6a10,.3));
  PT.tornado=new THREE.Group();for(let i=0;i<6;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.5+i*.35,.12,6,24),new THREE.MeshBasicMaterial({color:0xc8ffd0,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));t.rotation.x=Math.PI/2;t.position.y=i*.6;PT.tornado.add(t)}
  PT.bomb=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),new THREE.MeshStandardMaterial({color:0x2a2a2a,metalness:.5,roughness:.4}));PT.bomb.add(glow(.12,0xffa020,.9));
  PT.void=new THREE.Mesh(new THREE.SphereGeometry(1.2,24,16),new THREE.MeshBasicMaterial({color:0x2a0a4a}));PT.void.add(glow(1.8,0xa04aff,.45));PT.void.add(glow(2.4,0x6a1aff,.2));
  PT.lance=new THREE.Group();{const l=new THREE.Mesh(new THREE.ConeGeometry(.25,4,10),new THREE.MeshBasicMaterial({color:0xfff6d0}));l.rotation.x=Math.PI/2;PT.lance.add(l,glow(.8,0xffe08a,.35))}
}
const projs=[],zones=[];
function shoot(type,o,v,opt){
  const m=PT[type].clone();m.position.copy(o);area.group.add(m);
  const p={m,v:v.clone(),grav:0,life:3,team:'p',mult:1,r:.35,aoe:0,col:0xffffff,pierce:false,hit:new Set(),face:true,...opt};projs.push(p);return p;
}
function explodeAt(pos,r,mult,col,o={}){
  burst(pos,col,70,r*2,3,.8);burst(pos,0xffe080,25,r,2,.5);ring(pos.clone().setY(pos.y+.2),col,r,.4,.12);SFX.boom();
  if(o.team==='e'){if(me.distanceTo(pos)<r+.5)hurtPlayer(o.dmg,null);return}
  for(const e of area.ents)if(e.alive&&e.team==='mon'&&center(e).distanceTo(pos)<r+e.def.r*e.sc){e.hitCd=0;playerHit(e,mult,pos,{...o,kb:1.5})}
}
function updProjs(dt){
  const tmp=V3();
  for(let i=projs.length-1;i>=0;i--){
    const p=projs[i];p.life-=dt;p.v.y-=p.grav*dt;p.m.position.addScaledVector(p.v,dt);
    if(p.face)p.m.lookAt(tmp.copy(p.m.position).add(p.v));if(p.spin)p.m.rotation.x+=dt*p.spin;
    if(p.trail&&Math.random()<.8)burst(p.m.position,p.trail,1,.5,-1,.4);
    if(p.tick){p.acc=(p.acc||0)+dt;p.m.rotation.y+=dt*8;if(p.acc>.25){p.acc=0;for(const e of area.ents)if(e.alive&&e.team==='mon'&&center(e).distanceTo(p.m.position)<p.tick){e.hitCd=0;playerHit(e,p.mult,p.m.position,{kb:-.6,spell:1})}}}
    let boom=p.life<=0,target=null;const pos=p.m.position;
    const gy=ground(area,pos.x,pos.z);
    if(!p.tick&&pos.y<gy+.05)boom=true;
    if(p.tick)pos.y=gy;
    if(area.id!=='world'&&(!area.d.walkable(pos.x,pos.z)||pos.y>7.4))boom=true;
    if(!boom&&!p.tick){
      if(p.team==='p'){for(const e of area.ents){if(!e.alive||e.team!=='mon'||p.hit.has(e))continue;if(center(e,tmp).distanceTo(pos)<e.def.r*e.sc+p.r){target=e;break}}}
      else{if(tmp.set(me.x,me.y-.6,me.z).distanceTo(pos)<.8)target=PLAYER;else for(const e of area.ents)if(e.alive&&e.team==='ally'&&center(e,tmp).distanceTo(pos)<e.def.r+p.r){target=e;break}}
    }
    if(target){
      if(p.team==='p'){if(p.aoe&&!p.pierce){boom=true}else{playerHit(target,p.mult,pos,{kb:.6,spell:p.spell,crit:p.crit});p.hit.add(target);if(!p.pierce)boom=true;else if(p.hit.size>(p.maxHits||5))boom=true}}
      else{if(target===PLAYER){hurtPlayer(p.dmg);if(p.slow)P.slowT=2.5}else dmgEnt(target,p.dmg,pos);boom=true}
    }
    if(boom){
      if(p.aoe)explodeAt(pos.clone(),p.aoe,p.mult,p.col,{team:p.team,dmg:p.dmg,spell:p.spell,stun:p.stun});
      else if(!target)burst(pos,p.col,8,2,6,.3);
      if(p.onEnd)p.onEnd(pos);
      area.group.remove(p.m);projs.splice(i,1);
    }
  }
  for(let i=zones.length-1;i>=0;i--){const z=zones[i];z.t-=dt;z.acc=(z.acc||0)+dt;while(z.acc>z.every){z.acc-=z.every;z.fn(z)}if(z.t<=0)zones.splice(i,1)}
  for(let i=later.length-1;i>=0;i--){later[i].t-=dt;if(later[i].t<=0){const f=later[i].fn;later.splice(i,1);f()}}
}

// ================= visée =================
const _q=new THREE.Quaternion();
const mainHand=()=>P.cls==='archer'?'left':'right';
function aim(hand){
  if(renderer.xr.isPresenting){const c=ctrl(hand||mainHand());if(c){const o=c.getWorldPosition(V3()),d=V3(0,0,-1).applyQuaternion(c.getWorldQuaternion(_q));return {o,d}}}
  const d=camera.getWorldDirection(V3());
  if(view3()){const o=V3(rig.position.x,rig.position.y+1.35*avatarSc,rig.position.z).addScaledVector(V3(d.x,0,d.z).normalize(),.6);
    const tgt=camPos(V3()).addScaledVector(d,30);return {o,d:tgt.sub(o).normalize()}}
  const o=camPos(V3()).add(V3(0,-.22,0)).addScaledVector(d,.4);return {o,d};
}
const fwdFlat=()=>{const d=aim().d;return V3(d.x,0,d.z).normalize()};
const yawOf=v=>Math.atan2(v.x,v.z);
function groundAim(max){
  const {o,d}=aim(),p=o.clone();
  for(let t=0;t<max;t+=.5){p.copy(o).addScaledVector(d,t);if(p.y<ground(area,p.x,p.z)||(area.id!=='world'&&!area.d.walkable(p.x,p.z)))break}
  p.y=ground(area,p.x,p.z);return p;
}
function enemiesNear(pos,r){return area.ents.filter(e=>e.alive&&e.team==='mon'&&Math.hypot(e.g.position.x-pos.x,e.g.position.z-pos.z)<r+e.def.r*e.sc)}
function nearestEnemy(pos,r,dir){let best=null,bd=r;for(const e of area.ents){if(!e.alive||e.team!=='mon')continue;const v=V3(e.g.position.x-pos.x,0,e.g.position.z-pos.z),d=v.length();if(dir&&d>2&&v.normalize().dot(V3(dir.x,0,dir.z).normalize())<.5)continue;if(d<bd){bd=d;best=e}}return best}
function lineHit(o,d,len,w,mult,opt={}){const f=d.clone().normalize();for(const e of area.ents){if(!e.alive||e.team!=='mon')continue;const c=center(e),t=clamp(c.clone().sub(o).dot(f),0,len),cl=o.clone().addScaledVector(f,t);if(cl.distanceTo(c)<w+e.def.r*e.sc){e.hitCd=0;playerHit(e,mult,o,opt)}}}
function groundY(){return ground(area,me.x,me.z)}

// ================= attaques =================
let swingR=0,swingL=0,altHand=false,animSeq=0,animKind='atk',castT=0;
function markAnim(k){animSeq++;animKind=k;if(k==='cast')castT=.4;else swingR=1}
function basicAttack(){
  if(atkCd>0||dead>0)return;const C=CLASSES[P.cls];atkCd=S.atkCd/(B.haste>0||B.surp>0?1.5:1);
  const {o,d}=aim();
  if(C.atk==='melee'){
    markAnim('atk');if(P.cls==='assassin'){altHand=!altHand;if(altHand){swingL=1;swingR=0}}
    SFX.slash();const f=fwdFlat();
    slash(V3(me.x,me.y-.45,me.z).addScaledVector(f,.9),yawOf(f),P.cls==='assassin'?0xc8a8ff:P.cls==='paladin'?0xffe08a:0xdff6ff,C.range*.9,(altHand?.4:-.4));
    let hit=false;
    for(const e of area.ents){if(!e.alive||e.team!=='mon')continue;const to=V3(e.g.position.x-me.x,0,e.g.position.z-me.z),dd=to.length(),rr=e.def.r*e.sc;
      if(dd<C.range+rr&&(dd<rr+.6||to.divideScalar(dd).dot(f)>.35)){if(playerHit(e,1,me,{kb:1}))hit=true}}
    if(hit){haptic('right',.6,50);shakeT=Math.max(shakeT,.08)}
  }else{
    markAnim('cast');
    if(C.atk==='bolt'){shoot('bolt',o,d.clone().multiplyScalar(34),{mult:1,col:0x8ad8ff,trail:0x5aa8ff,spell:1});snd(900,.12,'sine',.05,1500)}
    else if(C.atk==='arrow'){const m=B.rollShot>0?3:1;B.rollShot=0;shoot('arrow',o,d.clone().multiplyScalar(52),{mult:m,grav:4,col:0xffe0a0,crit:m>1,trail:m>1?0xffe08a:0});sweep(.15,.08,1800,600);snd(300,.08,'triangle',.04,120)}
    else if(C.atk==='bone'){shoot('boneG',o,d.clone().multiplyScalar(30),{mult:1,col:0xd8c8ff,trail:0x8a4aff,spin:12});snd(500,.1,'square',.03,200)}
    else if(C.atk==='thorn'){shoot('thornG',o,d.clone().multiplyScalar(32),{mult:1,col:0x6ad86a,trail:0x4aa84a});snd(700,.08,'triangle',.04,400)}
  }
}
function useSkill(i){
  if(dead>0)return;const n=actives()[i];if(!n)return;
  if(!rank(n.id)){toast(`${n.name} n'est pas encore apprise. Ouvre l'arbre (Tab).`);return}
  if(cds[i]>0)return;if(P.mana<n.mana){toast('Pas assez de mana');snd(150,.1,'square',.04);return}
  if(SK[n.id]()===false)return;
  markAnim(CLASSES[P.cls].atk==='melee'?'atk':'cast');P.mana-=n.mana;cds[i]=n.cd;hudDirty=true;
}
const SK={
  tourbillon(){const p=V3(me.x,me.y-.6,me.z);for(let k=0;k<3;k++)after(k*.08,()=>slash(p,k*2.1,0xdff6ff,4.5,0,.35,TAU*.9));ring(V3(me.x,groundY()+.3,me.z),0xffffff,5,.5);SFX.heavy();
    for(const e of enemiesNear(me,5)){e.hitCd=0;playerHit(e,2,me,{kb:2})}haptic('right',1,120)},
  charge(){dash={dir:fwdFlat(),t:.38,speed:28,hit:new Set(),charge:true,mult:1.7};SFX.whoosh()},
  cri(){B.cri=8;ring(V3(me.x,groundY()+.2,me.z),0xff5a3a,8,.7,.15);[220,330,440].forEach((f,i)=>snd(f,.4,'sawtooth',.06,0,i*.05));toast('Cri de guerre ! +50 % de dégâts')},
  seisme(){shakeT=.6;const p=V3(me.x,groundY()+.1,me.z);ring(p,0xffb060,9,.6,.2);ring(p,0xffffff,6,.4,.1);burst(p,0x8a6a4a,90,9,12,1);SFX.boom();
    for(const e of enemiesNear(me,8.5)){e.hitCd=0;playerHit(e,3.5,me,{stun:2.5,kb:2.5})}},
  ombre(){const e=nearestEnemy(me,16,aim().d)||nearestEnemy(me,12);if(!e){toast('Aucun ennemi à portée');return false}
    const ep=e.g.position,away=V3(ep.x-me.x,0,ep.z-me.z).normalize();burst(V3(me.x,me.y-.5,me.z),0x6a3aaa,40,3,-1);teleport(ep.x+away.x*1.6,ep.z+away.z*1.6);faceTo(ep);
    e.hitCd=0;playerHit(e,2.5,me,{crit:true});swingL=1;slash(center(e),yawOf(away),0xb08aff,2,.6);SFX.crit()},
  eventail(){const {o,d}=aim();for(let k=-3;k<=3;k++)shoot('daggerG',o,d.clone().applyAxisAngle(V3(0,1,0),k*.12).multiplyScalar(30),{mult:.9,col:0xc8c8ff,pierce:true,trail:0x8a6aff});sweep(.3,.1,3000,800)},
  poison(){B.poison=8;burst(me,0x6aff4a,40,2,-2);toast('Lames empoisonnées !');snd(300,.3,'sine',.05,150)},
  voile(){B.invis=7;burst(me,0x3a2a5a,80,3,-1);toast('Voile de nuit : tu es invisible');SFX.dark();for(const e of area.ents)if(e.team==='mon')e.t=0},
  feu(){const {o,d}=aim();shoot('fire',o,d.clone().multiplyScalar(26),{mult:2.2,aoe:3.4,col:0xff7a2a,trail:0xff8a2a,spell:1});sweep(.4,.1,300,1200)},
  glace(){const p=V3(me.x,groundY()+.2,me.z);ring(p,0x9ff6ff,7.5,.5,.15);burst(V3(me.x,me.y-.8,me.z),0xcff8ff,140,8,1,.9);SFX.magic(1200);flash('#cff8ff');
    for(const e of enemiesNear(me,7.5)){e.hitCd=0;playerHit(e,1.2,me,{freeze:3,kb:.3,spell:1})}},
  eclair(){let cur=nearestEnemy(me,22,aim().d)||nearestEnemy(me,15);if(!cur){toast('Aucun ennemi à portée');return false}
    let from=aim().o,hit=new Set(),m=1.8;
    for(let k=0;k<5&&cur;k++){const c=center(cur);beam(from,c,0xbfe8ff,.3,.06);beam(from,c,0xffffff,.15,.025);hit.add(cur);cur.hitCd=0;playerHit(cur,m,from,{spell:1,stun:.3,kb:.3});from=c;m*=.85;
      let nx=null,bd=10;for(const e of area.ents)if(e.alive&&e.team==='mon'&&!hit.has(e)){const dd=center(e).distanceTo(c);if(dd<bd){bd=dd;nx=e}}cur=nx}
    SFX.thunder()},
  meteore(){const p=groundAim(32);ring(V3(p.x,p.y+.1,p.z),0xff5a2a,7,1,.1);meteor(p,5,7)},
  multi(){const {o,d}=aim();for(let k=-2;k<=2;k++)shoot('arrow',o,d.clone().applyAxisAngle(V3(0,1,0),k*.1).multiplyScalar(50),{mult:1,grav:4,col:0xffe0a0});sweep(.25,.1,2000,500)},
  roulade(){const f=fwdFlat();dash={dir:f.negate(),t:.28,speed:22,hit:new Set()};B.rollShot=1;burst(V3(me.x,groundY()+.3,me.z),0x9a8a6a,30,3,5);SFX.whoosh()},
  explosive(){const {o,d}=aim();shoot('arrow',o,d.clone().multiplyScalar(48),{mult:2.6,aoe:3.6,grav:4,col:0xff7a2a,trail:0xff8a2a});snd(300,.15,'triangle',.05,120)},
  pluie(){const p=groundAim(28);ring(V3(p.x,p.y+.1,p.z),0xffe0a0,6.5,.6,.1);
    zones.push({t:4,every:.07,fn:()=>{const a=Math.random()*TAU,r=Math.random()*6.5,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;shoot('arrow',V3(x,p.y+18,z),V3(0,-45,0),{mult:.6,aoe:1.4,col:0xffe0a0})}});snd(400,.5,'triangle',.04,200)},
  marteau(){const {o,d}=aim();shoot('hammer',o,d.clone().multiplyScalar(24),{mult:2.3,aoe:3.2,col:0xffe08a,trail:0xffd040,face:false,spin:-14,spell:1,stun:.8});healP(S.maxHp*.04*S.heal,true);SFX.magic(520)},
  aura(){healP(S.maxHp*.35*S.heal);B.regenPal=6;ring(V3(me.x,groundY()+.2,me.z),0xffe08a,4,.8,.12);pillar(V3(me.x,groundY(),me.z),0xffe8a0,6,1,.9);SFX.holy()},
  bouclier(){B.invuln=4;toast('Bouclier divin : invulnérable 4 s');ring(V3(me.x,me.y-.6,me.z),0xffe08a,2,1,.2);snd(880,.6,'sine',.06,1320)},
  jugement(){const es=enemiesNear(me,15);if(!es.length){toast('Aucun ennemi à portée');return false}
    for(const e of es){const p=e.g.position.clone();pillar(p,0xffe08a,14,1.1,.8);e.hitCd=0;playerHit(e,3.6,p,{stun:1,spell:1,kb:.2})}shakeT=.3;flash('#fff6d0');SFX.holy()},
  squelettes(){summon('allySkel',2,25);SFX.dark()},
  drain(){const es=enemiesNear(me,14).sort((a,b)=>a.g.position.distanceTo(me)-b.g.position.distanceTo(me)).slice(0,3);if(!es.length){toast('Aucun ennemi à portée');return false}
    let tot=0;for(const e of es){beam(center(e),V3(me.x,me.y-.4,me.z),0xc06aff,.5,.07);e.hitCd=0;tot+=playerHit(e,1.5,me,{spell:1,kb:0})}healP(tot*.8);SFX.dark()},
  nuee(){const {o,d}=aim();for(let k=0;k<10;k++){const v=d.clone().applyAxisAngle(V3(0,1,0),(Math.random()-.5)*.7).add(V3(0,(Math.random()-.4)*.15,0)).normalize().multiplyScalar(26+Math.random()*8);shoot('boneG',o,v,{mult:.8,col:0xd8c8ff,spin:14})}noiseSnd(.3,.1,1200)},
  armee(){summon('allySkel',6,20);ring(V3(me.x,groundY()+.2,me.z),0xb04aff,7,1,.15);SFX.dark();flash('#3a1a5a')},
  ronces(){const f=fwdFlat(),p=V3(me.x+f.x*7,0,me.z+f.z*7);p.y=ground(area,p.x,p.z);thorns(p,4.8,14);
    for(const e of enemiesNear(p,4.8)){e.hitCd=0;playerHit(e,1.9,p,{stun:3,spell:1,kb:0})}noiseSnd(.4,.1,700)},
  loup(){summon('allyWolf',2,30);snd(300,.6,'sawtooth',.05,600)},
  regen(){B.regenDru=6;burst(me,0x6ad86a,60,2,-3);ring(V3(me.x,groundY()+.2,me.z),0x6ad86a,3,.8,.1);SFX.magic(440)},
  tornade(){const f=fwdFlat();shoot('tornado',V3(me.x,groundY(),me.z).addScaledVector(f,2),f.multiplyScalar(8),{mult:.7,tick:3.4,life:5,face:false,pierce:true,col:0xc8ffd0});sweep(1.4,.1,150,900,0,1)}
};
function meteor(p,mult,r,delay=0){after(delay,()=>shoot('meteor',V3(p.x+8,p.y+40,p.z-8),V3(-8,-40,8).multiplyScalar(1/.95),{mult,aoe:r,col:0xff5a10,trail:0xff8a30,face:false,spin:3,spell:1,stun:1.5,onEnd:()=>{shakeT=Math.max(shakeT,.4)}}));if(!delay)sweep(1,.08,100,1200)}
const thornGeo=new THREE.ConeGeometry(.25,2.2,6),thornMat=new THREE.MeshStandardMaterial({color:0x3a6a22,emissive:0x1a4a10,emissiveIntensity:.6,roughness:.8});
function thorns(p,r,n,big=1){for(let k=0;k<n;k++){const a=Math.random()*TAU,d=Math.sqrt(Math.random())*r,m=new THREE.Mesh(thornGeo,thornMat);m.position.set(p.x+Math.cos(a)*d,p.y-2,p.z+Math.sin(a)*d);m.rotation.set(rnd(-.4,.4),0,rnd(-.4,.4));m.scale.setScalar(big*rnd(.7,1.4));area.group.add(m);
  const t0=performance.now();const up=()=>{const k2=(performance.now()-t0)/1000;m.position.y=p.y-2+Math.min(1,k2*6)*2*big-(k2>1.6?(k2-1.6)*4:0);if(k2<2.2)requestAnimationFrame(up);else area.group.remove(m)};up()}
  ring(V3(p.x,p.y+.1,p.z),0x6ad86a,r,.5,.12);burst(p,0x4a8a2a,50,5,8)}
function summon(kind,n,life){for(let k=0;k<n;k++){const a=k/n*TAU,x=me.x+Math.cos(a)*2.2,z=me.z+Math.sin(a)*2.2;spawn(kind,x,z,area,{life});burst(V3(x,ground(area,x,z)+.5,z),kind==='allyWolf'?0x6aff9a:0x8ab8ff,30,3,-2)}}
function teleport(x,z){if(area.id!=='world'&&!area.d.walkR(x,z,.35))return;const off=V3().subVectors(rig.position,playerPos(V3()));rig.position.x=x+off.x;rig.position.z=z+off.z;playerPos()}
function faceTo(p){if(renderer.xr.isPresenting)return;P.yaw=Math.atan2(-(p.x-me.x),-(p.z-me.z))}
function usePotion(){if(dead>0)return;if(P.potions<=0){toast('Plus de potions. Lina en a peut-être.');return}if(P.hp>=S.maxHp){toast('Ta vie est déjà pleine');return}
  P.potions--;healP(S.maxHp*.5);snd(500,.15,'sine',.06,900);snd(700,.2,'sine',.05,1100,.1)}

// ----- attaque spéciale de classe (touche 5) -----
function useSpecial(){
  if(dead>0)return;if(!P.special){toast('Attaque spéciale verrouillée : fais l\'épreuve d\'Ysolde, au village.');return}
  const sp=SPECIALS[P.cls];if(cdx.special>0)return;cdx.special=sp.cd;hudDirty=true;markAnim(CLASSES[P.cls].atk==='melee'?'atk':'cast');
  toast(sp.name+' !');flash('#ffffff');
  const f=fwdFlat();
  ({
    guerrier(){if(!renderer.xr.isPresenting&&jumpY<=.01)vy=8;SFX.whoosh();
      after(.55,()=>{const p=V3(me.x,groundY()+.1,me.z);shakeT=.8;ring(p,0x9fe8ff,10,.6,.25);ring(p,0xffffff,7,.4,.12);burst(p,0x9fe8ff,160,10,10,1);SFX.thunder();
        for(const e of enemiesNear(me,10)){e.hitCd=0;playerHit(e,4.5,me,{stun:2,kb:3})}
        enemiesNear(me,16).slice(0,6).forEach((e,i)=>after(.1+i*.09,()=>{if(!e.alive)return;const c=center(e);beam(c.clone().setY(c.y+25),c,0xbfe8ff,.35,.12);beam(c.clone().setY(c.y+25),c,0xffffff,.2,.05);e.hitCd=0;playerHit(e,2,c,{stun:.5});burst(c,0xbfe8ff,30,5,4)}))})},
    assassin(){const ts=area.ents.filter(e=>e.alive&&e.team==='mon'&&e.g.position.distanceTo(me)<18).sort((a,b)=>a.g.position.distanceTo(me)-b.g.position.distanceTo(me)).slice(0,7);
      if(!ts.length){toast('Aucun ennemi à portée');cdx.special=1;return}const start=V3(rig.position.x,0,rig.position.z);
      ts.forEach((e,i)=>after(i*.13,()=>{if(!e.alive)return;const ep=e.g.position,a=rnd(0,TAU);teleport(ep.x+Math.cos(a)*1.5,ep.z+Math.sin(a)*1.5);faceTo(ep);swingR=1;swingL=1;
        slash(center(e),a+Math.PI/2,0xb08aff,2.4,rnd(-.8,.8),.25);slash(center(e),a,0xffffff,1.8,rnd(-.8,.8),.2);e.hitCd=0;playerHit(e,2.4,ep,{crit:true});SFX.crit();burst(center(e),0x6a3aaa,30,4,0)}));
      after(ts.length*.13+.1,()=>{teleport(start.x,start.z);burst(me,0x6a3aaa,50,3,-1)})},
    mage(){const p=groundAim(30);ring(V3(p.x,p.y+.1,p.z),0xff5a2a,9,1.6,.12);for(let k=0;k<8;k++){const a=k/8*TAU,r=k?rnd(2,7):0;meteor(V3(p.x+Math.cos(a)*r,p.y,p.z+Math.sin(a)*r),3,4.5,k*.15)}SFX.boom()},
    archer(){const {o,d}=aim();const end=o.clone().addScaledVector(d,45);beam(o,end,0xffe08a,.6,.5);beam(o,end,0xffffff,.4,.2);lineHit(o,d,45,2.2,5,{crit:true});SFX.thunder();burst(o,0xffe08a,60,5,0)},
    paladin(){const p=groundAim(20);pillar(p,0xffe08a,30,6,1.1);pillar(p,0xffffff,30,3,.8);ring(V3(p.x,p.y+.2,p.z),0xffe08a,8,.8,.2);for(const e of enemiesNear(p,7)){e.hitCd=0;playerHit(e,5,p,{stun:1.5,spell:1})}healP(S.maxHp*.5*S.heal);SFX.holy();shakeT=.4},
    necro(){const sc=new THREE.Group();const bl=new THREE.Mesh(new THREE.TorusGeometry(5,.18,6,40,Math.PI*.6),new THREE.MeshBasicMaterial({color:0xc06aff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));bl.rotation.x=Math.PI/2;sc.add(bl);
      sc.position.set(me.x,me.y-.6,me.z);scene.add(sc);let t=0;const spin=()=>{t+=1/60;sc.rotation.y+=.35;sc.position.set(me.x,me.y-.6,me.z);bl.material.opacity=.8*(1-t/2);if(t<2)requestAnimationFrame(spin);else scene.remove(sc)};spin();
      zones.push({t:2,every:.25,fn:()=>{for(const e of enemiesNear(me,6)){e.hitCd=0;playerHit(e,1.2,me,{spell:1,steal:.5,kb:.3})}}});SFX.dark()},
    druide(){const p=groundAim(15);thorns(p,10,40,1.6);for(const e of enemiesNear(p,10)){e.hitCd=0;playerHit(e,4,p,{stun:3,spell:1,kb:0})}SFX.boom()}
  })[P.cls]();
}
// ----- capacité raciale (G) -----
function useRace(){
  if(dead>0||cdx.race>0)return;const R=RACES[P.race];cdx.race=R.skill.cd;hudDirty=true;toast(R.skill.name+' !');markAnim('cast');
  const p=V3(me.x,groundY()+.1,me.z),f=fwdFlat();
  ({
    humain(){healP(S.maxHp*.3);P.mana=Math.min(S.maxMana,P.mana+S.maxMana*.3);SFX.holy()},
    ange(){if(!renderer.xr.isPresenting){vy=11;airSlam=true}else after(.6,angelSlam);burst(me,0xffffff,60,3,-2);SFX.whoosh()},
    demon(){ring(p,0xff4a10,6,.6,.3);for(let k=0;k<24;k++){const a=k/24*TAU;burst(V3(p.x+Math.cos(a)*5,p.y+.3,p.z+Math.sin(a)*5),0xff5a10,6,2,-4,.8)}for(const e of enemiesNear(me,6.5)){e.hitCd=0;playerHit(e,2.5,me,{poison:S.dmg*.6,kb:1})}SFX.boom()},
    lutin(){B.invis=4;B.haste=4;burst(me,0x8aff6a,50,3,-1);SFX.magic(1400)},
    fee(){for(const e of enemiesNear(me,8)){e.stun=Math.max(e.stun,4)}burst(me,0xffa8ff,140,6,-1,1.4);healP(S.maxHp*.2);SFX.magic(990)},
    gobelin(){const {o,d}=aim();shoot('bomb',o,d.clone().multiplyScalar(18).add(V3(0,5,0)),{mult:3,aoe:4,grav:12,face:false,spin:6,col:0xff8a2a,trail:0xffa020})},
    roidemon(){ring(p,0xff1a1a,10,.8,.3);flash('#5a0a0a');for(const e of enemiesNear(me,10)){e.hitCd=0;playerHit(e,4,me,{stun:3,kb:2})}SFX.dark();shakeT=.5},
    deesse(){P.hp=S.maxHp;B.invuln=5;pillar(p,0xffe08a,20,2,1.2);flash('#fff6d0');SFX.holy()},
    archange(){const {o,d}=aim();shoot('lance',o,d.clone().multiplyScalar(40),{mult:4,pierce:true,maxHits:12,r:1.2,face:true,col:0xffe08a,trail:0xfff6d0});SFX.holy()}
  })[P.race]();
}
function angelSlam(){const p=V3(me.x,groundY()+.1,me.z);ring(p,0xffffff,6,.5,.2);burst(p,0xffffff,80,7,6);for(const e of enemiesNear(me,6)){e.hitCd=0;playerHit(e,2.5,me,{kb:2.5,stun:1})}SFX.boom();shakeT=.4}
// ----- capacité de clan (F) -----
function useClan(){
  if(dead>0||cdx.clan>0)return;const K=CLANS[P.clan];cdx.clan=K.skill.cd;hudDirty=true;toast(K.skill.name+' !');markAnim('atk');
  const f=fwdFlat(),p=V3(me.x,me.y-.5,me.z);
  ({
    nel(){slash(p.clone().addScaledVector(f,1.5),yawOf(f),0xff3a2a,6,0,.4,Math.PI*1.1);slash(p.clone().addScaledVector(f,1.5),yawOf(f),0xffffff,4.5,0,.3,Math.PI);SFX.heavy();
      for(const e of area.ents){if(!e.alive||e.team!=='mon')continue;const to=V3(e.g.position.x-me.x,0,e.g.position.z-me.z),d=to.length();if(d<7&&to.normalize().dot(f)>.1){e.hitCd=0;playerHit(e,2.6,me,{kb:2})}}},
    ben(){B.ward=6;ring(p,0x4a8aff,2.5,1,.2);burst(me,0x4a8aff,60,2,-1);snd(500,.5,'sine',.06,700)},
    tha(){enemiesNear(me,18).slice(0,5).forEach((e,i)=>after(i*.08,()=>{if(!e.alive)return;const c=center(e);beam(c.clone().setY(c.y+30),c,0x9fe8ff,.3,.1);e.hitCd=0;playerHit(e,2.2,c,{stun:.6})}));SFX.thunder();flash('#cfefff')},
    sfr(){dash={dir:f,t:.25,speed:40,hit:new Set(),charge:true,mult:2};burst(me,0x6a3aaa,40,3,-1);SFX.whoosh()},
    nat(){thorns(V3(me.x,groundY(),me.z),7,16,.8);for(const e of enemiesNear(me,7)){e.stun=Math.max(e.stun,3);e.hitCd=0;playerHit(e,1,me,{kb:0})}},
    astral(){const {o,d}=aim();shoot('void',o.clone().addScaledVector(d,1.5),d.clone().multiplyScalar(18),{mult:4,pierce:true,maxHits:20,r:1.6,face:false,col:0xa04aff,trail:0xc08aff,life:3});SFX.dark();flash('#2a0a4a')},
    nelissen(){B.surp=10;flash('#ffe08a');pillar(V3(me.x,groundY(),me.z),0xffd34a,16,1.5,1);SFX.holy();toast('SURPUISSANCE !')}
  })[P.clan]();
}
function useEveil(){if(P.lvl<15){toast('Capacité cachée : se débloque au niveau 15.');return}if(cdx.eveil>0||dead>0)return;cdx.eveil=60;B.eveil=15;flash(RACES[P.race].glow?'#'+RACES[P.race].glow.toString(16).padStart(6,'0'):'#fff');toast('Éveil ! Puissance décuplée pendant 15 s');SFX.holy();pillar(V3(me.x,groundY(),me.z),0xffffff,14,1.2,1)}

// ================= quêtes =================
const QBY=Object.fromEntries(QUESTS.map(q=>[q.id,q]));
const curStep=q=>{const st=P.quests[q.id];return st&&!st.done?q.steps[st.s]:null};
const questOk=q=>!P.quests[q.id]&&!q.auto&&(!q.cls||q.cls===P.cls)&&(q.req||[]).every(r=>P.quests[r]?.done);
function startQuest(q){P.quests[q.id]={s:0,n:0};P.tracked=q.id;toast('Nouvelle quête : '+q.title);snd(523,.15,'triangle',.07);snd(784,.25,'triangle',.07,0,.15);stepStart(q);save();hudDirty=true}
function advanceQuest(q){const st=P.quests[q.id];st.s++;st.n=0;if(st.s>=q.steps.length)completeQuest(q);else{stepStart(q);P.tracked=q.id;snd(660,.12,'triangle',.06)}hudDirty=true;save()}
function completeQuest(q){
  const st=P.quests[q.id],r=q.reward;st.done=1;
  const parts=[];if(r.xp)parts.push(`+${r.xp} XP`);if(r.sp){P.bonusSP+=r.sp;parts.push(`+${r.sp} point${r.sp>1?'s':''} de compétence`)}if(r.potions){P.potions+=r.potions;parts.push(`+${r.potions} potions`)}
  toast(`Quête terminée : ${q.title}${parts.length?' ('+parts.join(', ')+')':''}`);
  if(r.unlock)unlockAcc('classes',r.unlock);
  if(r.special){P.special=1;toast(`Attaque spéciale apprise : ${SPECIALS[P.cls].name} (touche 5)`)}
  if(r.forge){P.forge=1;calcStats();buildWeapons()}
  if(r.pvp){P.pvp=1}
  if(r.xp)gainXp(r.xp*S.xp);
  [523,659,784,1047].forEach((f,i)=>snd(f,.25,'triangle',.07,0,i*.12));
  if(P.tracked===q.id)P.tracked=null;
  const sideDone=QUESTS.filter(x=>!x.main&&!x.hidden&&!x.cls&&P.quests[x.id]?.done).length;if(sideDone>=6)unlockAcc('clans','astral');
  if((q.id==='murmures'||q.id==='dragon')&&P.race==='ange')unlockAcc('races','archange');
}
function stepStart(q){
  const s=curStep(q);if(!s)return;
  if(s.t==='collect')spawnPickups(s.item);
  if(s.t==='kill'&&s.kind==='roi'&&!P.cleared.roi&&!findEnt('roi'))spawn('roi',POI.camp[0]+3,POI.camp[1]+6,areas.world);
  if(s.t==='kill'&&s.kind==='dragon'&&!P.cleared.dragon&&!findEnt('dragon'))spawn('dragon',POI.peak[0],POI.peak[1],areas.world);
  if(s.t==='enter'&&area.id===s.area)questEvent('enter',s.area);
}
function questEvent(type,key){
  for(const q of QUESTS){const s=curStep(q);if(!s||s.t!==type)continue;if((s.kind||s.item||s.area)!==key)continue;
    const st=P.quests[q.id];st.n++;P.tracked=q.id;if(st.n>=(s.n||1))advanceQuest(q);else{hudDirty=true;if(type==='collect')toast(`${ITEMS[key]} (${st.n}/${s.n})`)}}
}
function activeQuests(){return QUESTS.filter(q=>curStep(q)).sort((a,b)=>(b.id===P.tracked)-(a.id===P.tracked)||(b.main||0)-(a.main||0))}
function questTarget(){
  const q=activeQuests()[0];if(!q)return null;const s=curStep(q);let a='world',x,z,y=3.2;
  if(s.t==='talk'){const n=npcs[s.npc];x=n.g.position.x;z=n.g.position.z;y=2.8*(n.def.scale||1)+.4}
  else if(s.t==='collect'){if(s.item==='lame'){x=STONE.x;z=STONE.z;y=3.4}else{a=s.item==='grimoire'?'cave2':s.item==='minerai'?'cave1':'world';
    if(a!=='world'&&area.id!==a){x=caveDoors[a].x;z=caveDoors[a].z;y=6.5;a='world'}else{const list=(areas[a]?.pickups||[]).filter(p=>p.item===s.item);if(!list.length)return null;list.sort((p1,p2)=>Math.hypot(p1.x-me.x,p1.z-me.z)-Math.hypot(p2.x-me.x,p2.z-me.z));x=list[0].x;z=list[0].z;y=2}}}
  else if(s.t==='enter'){x=caveDoors[s.area].x;z=caveDoors[s.area].z;y=6.5}
  else if(s.t==='kill'){
    if(s.kind==='reine'||s.kind==='liche'){const cv=s.kind==='reine'?'cave1':'cave2';if(area.id===cv){const b=findEnt(s.kind);if(!b)return null;a=cv;x=b.g.position.x;z=b.g.position.z;y=6}else{x=caveDoors[cv].x;z=caveDoors[cv].z;y=6.5}}
    else if(s.kind==='roi'||s.kind==='dragon'){const b=findEnt(s.kind);const pp=s.kind==='roi'?POI.camp:POI.peak;x=b?b.g.position.x:pp[0];z=b?b.g.position.z:pp[1];y=s.kind==='dragon'?12:7}
    else if(s.kind==='mannequin'){x=POI.arene[0];z=POI.arene[1];y=4}
    else{x=s.at[0];z=s.at[1];y=4}
  }
  if(a!==area.id){if(area.id!=='world')return {x:area.d.exit.x,z:area.d.exit.z,y:4.5};return null}
  return {x,z,y};
}

// ================= objets à ramasser =================
function addPickup(a,item,id,x,z){if(a.pickups.some(p=>p.id===id)||P.taken[id])return;const m=['farine','chat','minerai'].includes(item)?MD.moreModel(item):MD.pickupModel(item);m.position.set(x,ground(a,x,z),z);a.group.add(m);a.pickups.push({item,id,m,x,z})}
function spawnPickups(item){
  if(item==='lame'||item==='grimoire')return;
  if(item==='minerai'){const a=areas.cave1;if(!a)return;const rooms=a.d.rooms;for(let i=0;i<6;i++){const r=rooms[1+i%(rooms.length-1)],c=r.cells[(i*7)%r.cells.length];addPickup(a,'minerai','minerai'+i,c.x+1,c.z+1)}return}
  const spots=item==='bague'?[SPOTS.bague]:SPOTS[item];spots.forEach((s,i)=>addPickup(areas.world,item,item+i,s[0],s[1]))}
function collect(p){
  area.group.remove(p.m);area.pickups.splice(area.pickups.indexOf(p),1);P.taken[p.id]=1;P.items[p.item]=(P.items[p.item]||0)+1;
  burst(p.m.position.clone().setY(p.m.position.y+.5),0xffe8a0,40,3,-2);snd(880,.12,'triangle',.06);snd(1320,.2,'triangle',.06,0,.1);
  if(p.item==='grimoire'&&!P.quests.grimoire)P.quests.grimoire={s:0,n:0};
  questEvent('collect',p.item);
}

// ================= PNJ =================
const npcs={};
function makeLabel(text,color='#ffffff',w=512,sub=''){const c=document.createElement('canvas');c.width=w;c.height=sub?130:96;const x=c.getContext('2d');x.font='700 42px "Exo 2",Nunito,sans-serif';x.textAlign='center';x.lineWidth=8;x.strokeStyle='rgba(0,0,0,.7)';x.strokeText(text,w/2,58);x.fillStyle=color;x.fillText(text,w/2,58);
  if(sub){x.font='600 30px "Exo 2",Nunito,sans-serif';x.strokeText(sub,w/2,104);x.fillStyle='#ffd08a';x.fillText(sub,w/2,104)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false}));s.scale.set(w/256,c.height/256,1);return s}
const markTex={};for(const [k,c] of[['!','#ffb03a'],['?','#9fe8ff']]){const s=makeLabel(k,c,128);markTex[k]=s.material}
const RING=(r,off=0)=>Array.from({length:8},(_,i)=>[Math.cos(i/8*TAU+off)*r,Math.sin(i/8*TAU+off)*r]);
for(const [nid,def] of Object.entries(NPCS)){
  const L=def.look;const {g,legs,arms}=MD.human({...L,ghost:def.ghost,hat:L.hat==='chapeau'?h=>{MD.mk(new THREE.CylinderGeometry(.3,.3,.03,18),MD.std(0xc8a860),h,[0,.12,0]);MD.mk(new THREE.CylinderGeometry(.15,.16,.16,14),MD.std(0xc8a860),h,[0,.2,0])}:null});
  if(L.staff){const s=MD.makeStaff('druide');s.scale.setScalar(1.05);s.position.set(0,-.3,0);arms[1].add(s)}
  if(L.spear){const sp=new THREE.Group();MD.mk(new THREE.CylinderGeometry(.025,.025,2.4,6),MD.std(0x5a3a20),sp,[0,.6,0]);MD.mk(new THREE.ConeGeometry(.05,.25,4),MD.std(0xcfd6de,{metalness:.9,roughness:.3}),sp,[0,1.9,0]);sp.position.set(0,-.3,0);arms[1].add(sp);arms[1].rotation.x=-.2}
  if(def.job==='forge'){const hm=new THREE.Group();MD.mk(new THREE.CylinderGeometry(.02,.02,.4,6),MD.std(0x5a3a20),hm,[0,-.2,0]);MD.mk(new THREE.BoxGeometry(.14,.08,.08),MD.std(0x3a3a3e,{metalness:.9}),hm,[0,-.42,0]);hm.position.set(0,-.3,0);arms[0].children[1]?.add(hm)}
  if(def.scale)g.scale.setScalar(def.scale);
  const [x,z]=def.pos;g.position.set(x,H(x,z),z);worldGroup.add(g);
  const lab=makeLabel(def.name);lab.position.y=2.3;g.add(lab);
  const mark=new THREE.Sprite(markTex['!']);mark.position.y=2.75;mark.scale.set(.55,.42,1);mark.visible=false;g.add(mark);
  const route=def.route==='ring'?RING(27):def.route==='ring2'?RING(27,Math.PI).reverse():null;
  npcs[nid]={id:nid,def,g,legs,arms,head:g.userData.head,mark,idleI:0,t:Math.random()*9,home:V3(x,0,z),tgt:null,route,ri:0,wait:0};
}
function npcState(nid){
  for(const q of QUESTS){const s=curStep(q);if(s&&s.t==='talk'&&s.npc===nid)return '?'}
  if(QUESTS.some(q=>q.giver===nid&&questOk(q)&&(!q.reqItem||P.items[q.reqItem])&&(!q.minLvl||P.lvl>=q.minLvl)))return '!';
  return null;
}
function talkTo(n){
  const nid=n.id;
  for(const q of QUESTS){const s=curStep(q);if(s&&s.t==='talk'&&s.npc===nid)return openDlg(n,s.lines,()=>advanceQuest(q))}
  const av=QUESTS.find(q=>q.giver===nid&&questOk(q));
  if(av){if(av.reqItem&&!P.items[av.reqItem])return openDlg(n,NOREQ_LINES[nid]||['…']);
    if(av.minLvl&&P.lvl<av.minLvl)return openDlg(n,[nid==='kael'?`Tu es trop faible pour l'arène. Reviens au niveau ${av.minLvl}.`:`Tu n'es pas encore prêt. Reviens au niveau ${av.minLvl}.`]);
    return openDlg(n,av.intro,()=>startQuest(av))}
  const act=QUESTS.find(q=>q.giver===nid&&curStep(q));
  if(act){const s=curStep(act),st=P.quests[act.id];return openDlg(n,[`${s.txt}${s.n>1?` (${st.n}/${s.n})`:''}. Je compte sur toi !`])}
  if(nid==='kael'&&P.pvp)return openDlg(n,[`Victoires en duel : ${P.pvpWins}. Entre dans le cercle : là, les autres joueurs peuvent t'affronter, et toi eux.`]);
  const l=n.def.idle[n.idleI++%n.def.idle.length];
  openDlg(n,[l],n.def.heal?()=>{P.hp=S.maxHp;P.mana=S.maxMana;let t='Vie et mana restaurés';if(P.potions<3){P.potions++;t+=' · Lina t\'offre une potion'}toast(t);healP(0)}:null);
}

// ================= dialogues =================
let dlg=null;
const dCan=document.createElement('canvas');dCan.width=1024;dCan.height=320;const dctx=dCan.getContext('2d');
const dTex=new THREE.CanvasTexture(dCan);dTex.colorSpace=THREE.SRGBColorSpace;
const dPanel=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.81),new THREE.MeshBasicMaterial({map:dTex,transparent:true,fog:false}));dPanel.visible=false;scene.add(dPanel);
function wrap(x,text,px,py,maxW,lh){let line='',y=py;for(const w of String(text).split(' ')){const t=line?line+' '+w:w;if(x.measureText(t).width>maxW&&line){x.fillText(line,px,y);line=w;y+=lh}else line=t}if(line)x.fillText(line,px,y);return y}
function openDlg(n,lines,end){dlg={n,lines,i:0,end};showDlg();SFX.ui()}
function showDlg(){
  const l=dlg.lines[dlg.i],name=dlg.n.def.name;$('dname').textContent=name;$('dtext').textContent=l;$('dmore').textContent=dlg.i<dlg.lines.length-1?'▸ Suite : E ou clic':'▸ Fermer : E ou clic';$('dlg').style.display='block';
  const x=dctx;x.clearRect(0,0,1024,320);x.fillStyle='rgba(245,247,250,.94)';x.beginPath();x.roundRect(4,4,1016,312,18);x.fill();x.fillStyle='#f39c12';x.fillRect(4,4,1016,8);
  x.fillStyle='#2a3340';x.font='700 40px "Exo 2",sans-serif';x.fillText(name,32,64);x.fillStyle='#3a4450';x.font='500 34px "Exo 2",sans-serif';wrap(x,l,32,118,950,42);
  x.fillStyle='#8a94a0';x.font='600 24px "Exo 2",sans-serif';x.fillText('Grip ou gâchette : continuer',32,300);dTex.needsUpdate=true;dPanel.visible=renderer.xr.isPresenting;
}
function nextDlg(){if(!dlg)return;dlg.i++;if(dlg.i>=dlg.lines.length)closeDlg(true);else{showDlg();snd(520,.04,'triangle',.04)}}
function closeDlg(done){const d=dlg;dlg=null;$('dlg').style.display='none';dPanel.visible=false;if(done)d.end?.();hudDirty=true}

// ================= interactions =================
function interactTarget(){
  if(dead>0)return null;let best=null,bd=1e9;const cand=(d,max,text,fn)=>{if(d<max&&d<bd){bd=d;best={text,fn}}};
  const dist=(x,z)=>Math.hypot(me.x-x,me.z-z);
  for(const p of area.pickups)cand(dist(p.x,p.z),2.6,'Ramasser : '+ITEMS[p.item],()=>collect(p));
  if(area.id==='world'){
    for(const n of Object.values(npcs))cand(dist(n.g.position.x,n.g.position.z),3.4,'Parler à '+n.def.name,()=>talkTo(n));
    if(!P.items.lame)cand(dist(STONE.x,STONE.z),3.4,'Saisir l\'épée',takeLame);
    for(const k of['cave1','cave2'])cand(dist(caveDoors[k].x,caveDoors[k].z),5,'Entrer : '+CAVES[k].name,()=>enterCave(k));
  }else{
    cand(dist(area.d.exit.x,area.d.exit.z),3.4,'Sortir de la grotte',leaveCave);
    for(const c of area.d.chests)if(!P.taken[c.id])cand(dist(c.x,c.z),2.6,'Ouvrir le coffre',()=>openChest(c));
  }
  return best;
}
function interact(){if(menuOpen)return;if(dlg){nextDlg();return}interactTarget()?.fn()}
function takeLame(){
  const s=curStep(QBY.lame);if(!s||s.item!=='lame'){toast('L\'épée ne bouge pas d\'un pouce… Parle d\'abord à Bram, au village.');snd(120,.2,'square',.05);return}
  P.items.lame=1;stoneGroup.remove(stoneGroup.userData.sword);stoneGroup.userData.light.intensity=0;
  burst(V3(STONE.x,STONE.y+1.8,STONE.z),0x9ff6ff,120,6,2,1.2);pillar(V3(STONE.x,STONE.y,STONE.z),0x9ff6ff,20,1.2,1.2);SFX.holy();flash('#cff8ff');
  toast('Tu as la Lame d\'Eldor ! +20 % de dégâts');calcStats();buildWeapons();questEvent('collect','lame');
}
function openChest(c){P.taken[c.id]=1;c.mesh.userData.lid.rotation.x=-1.6;P.potions+=2;gainXp(60*S.xp);burst(V3(c.x,1,c.z),0xffd040,60,4,4);SFX.magic(660);toast('Coffre : 2 potions et 60 XP');save()}
function enterCave(cid){
  const a=getCave(cid);switchArea(a);rig.position.set(a.d.start.x,0,a.d.start.z);P.yaw=0;rig.rotation.y=0;
  for(const c of a.d.chests)if(P.taken[c.id])c.mesh.userData.lid.rotation.x=-1.6;
  populateCave(a);banner(a.name);questEvent('enter',cid);
}
function leaveCave(){const cid=area.id,dr=caveDoors[cid];switchArea(areas.world);rig.position.set(dr.x,0,dr.z+5);P.yaw=0;rig.rotation.y=0;banner(region(dr.x,dr.z))}
function switchArea(a){
  for(const p of projs)area.group.remove(p.m);projs.length=0;zones.length=0;
  for(const e of area.ents)if(e.team==='ally'){e.alive=false;area.group.remove(e.g)}area.ents=area.ents.filter(e=>e.alive&&!e.remote);
  area.group.visible=false;area=a;a.group.visible=true;P.area=a.id;
  const cave=a.id!=='world';sky.visible=!cave;stars.visible=!cave;moon.visible=!cave;
  if(cave){scene.background=new THREE.Color(0x030405);scene.fog.color.setHex(0x050607);scene.fog.near=4;scene.fog.far=42;sun.intensity=0;hemi.intensity=.18;hemi.color.setHex(0x9aa8c0);hemi.groundColor.setHex(0x2a2420);scene.environment=null;renderer.toneMappingExposure=1.05}
  else{scene.background=null;applyQuality();envTimer=0;hemi.groundColor.setHex(0x4d5a34)}
  for(const r of Object.values(remotes))r.e.a=null;
  hudDirty=true;
}

// ================= jour / nuit =================
const moon=new THREE.Mesh(new THREE.SphereGeometry(40,24,16),new THREE.MeshBasicMaterial({color:0xe8eeff,fog:false}));scene.add(moon);
let envTimer=0,night=0;
const FOG_DAY=new THREE.Color(0xbcd6e8),FOG_SET=new THREE.Color(0xe8a878),FOG_NIGHT=new THREE.Color(0x0c1424),_fc=new THREE.Color();
const playerLight=new THREE.PointLight(0xffc080,0,24,1.4);playerLight.position.set(0,2.2,0);rig.add(playerLight);
function dayNight(dt){
  P.time=(P.time+dt/720)%1;
  if(area.id!=='world'){playerLight.intensity=60;return}
  const el=-Math.cos(P.time*TAU)*62,az=P.time*360-90;setSun(el,az);
  const day=ss(el,-8,14);night=1-day;
  const moonDir=sunDir.clone().negate();moonDir.y=Math.abs(moonDir.y)+.15;moonDir.normalize();moon.position.copy(me).addScaledVector(moonDir,2600);
  const ld=el>-4?sunDir:moonDir;sun.position.copy(me).addScaledVector(ld,220);sun.target.position.copy(me);
  const warm=ss(el,-2,22);
  if(el>-4){sun.intensity=lerp(.15,2.7,ss(el,-4,18));sun.color.setRGB(1,lerp(.55,.95,warm),lerp(.35,.86,warm))}else{sun.intensity=.45;sun.color.setRGB(.6,.72,1)}
  hemi.intensity=lerp(.22,.95,day);hemi.color.setRGB(lerp(.45,.82,day),lerp(.55,.9,day),lerp(.85,1,day));scene.environmentIntensity=lerp(.12,1,day);
  _fc.copy(FOG_NIGHT).lerp(FOG_DAY,day);_fc.lerp(FOG_SET,Math.max(0,1-Math.abs(el-3)/10)*(1-night*.5)*.6);scene.fog.color.copy(_fc);
  stars.material.opacity=night*.9;renderer.toneMappingExposure=lerp(.75,.85,day);
  MD.windowMat.emissiveIntensity=night*1.8;MD.lanternMat.emissiveIntensity=.2+night*3;playerLight.intensity=night*14;
  envTimer-=dt;if(envTimer<=0){envTimer=25;updateEnv()}
}

// ================= avatar, armes, caméra =================
let avatar=null,avatarSc=1;
function buildAvatar(){
  if(avatar)avatar.g.parent?.remove(avatar.g);
  avatar=MD.avatar({race:RACES[P.race],cls:P.cls,look:P.look,clanColor:parseInt(CLANS[P.clan].color.slice(1),16)});avatarSc=avatar.sc;
  avatar.g.rotation.y=Math.PI;rig.add(avatar.g);avatar.g.traverse(m=>{if(m.isMesh)m.castShadow=true});
  placeWeapons();
}
const WP={R:null,L:null,kR:null,kL:null};
const DT={sword:[[.34,-.36,-.6],[-.45,.25,-.3]],dagger:[[.27,-.3,-.48],[-.95,.1,-.2]],daggerL:[[-.27,-.3,-.48],[-.95,-.1,.2]],staff:[[.4,-.74,-.82],[-.1,0,-.1]],shield:[[-.46,-.42,-.58],[0,.55,0]],bow:[[-.36,-.3,-.72],[0,.35,.3],.6],arrow:null};
const VT={sword:[[0,0,.04],[-Math.PI/2,0,0]],dagger:[[0,0,.03],[-Math.PI/2,0,0]],daggerL:[[0,0,.03],[-Math.PI/2,0,0]],staff:[[0,0,.02],[-1.25,0,0]],shield:[[.02,-.04,.08],[-.15,Math.PI,0]],bow:[[0,0,.17],[0,0,0]],arrow:[[0,-.01,-.15],[0,0,0]]};
const TT={sword:[[0,-.3,.03],[Math.PI/2,0,0]],dagger:[[0,-.3,.03],[Math.PI/2,0,0]],daggerL:[[0,-.3,.03],[Math.PI/2,0,0]],staff:[[0,-.3,0],[.15,0,0]],shield:[[.06,-.15,.05],[0,-Math.PI/2,0]],bow:[[0,-.3,.17],[0,0,0]],arrow:null};
function buildWeapons(){
  for(const k of['R','L'])if(WP[k]){WP[k].parent?.remove(WP[k]);WP[k]=null}
  const C=CLASSES[P.cls];
  const R={epee:()=>[MD.makeSword(P.items.lame?'legend':'fer'),'sword'],'epee-sainte':()=>[MD.makeSword('saint'),'sword'],dague:()=>[MD.makeSword('dague'),'dagger'],'baton-mage':()=>[MD.makeStaff('mage'),'staff'],'baton-necro':()=>[MD.makeStaff('necro'),'staff'],'baton-druide':()=>[MD.makeStaff('druide'),'staff'],arc:()=>[MD.makeArrow(),'arrow']}[C.weapon]();
  WP.R=R[0];WP.kR=R[1];
  if(C.weapon==='arc'){WP.L=MD.makeBow();WP.kL='bow'}else if(C.off==='bouclier'){WP.L=MD.makeShield('bois');WP.kL='shield'}else if(C.off==='bouclier-saint'){WP.L=MD.makeShield('saint');WP.kL='shield'}else if(C.off==='dague'){WP.L=MD.makeSword('dague');WP.kL='daggerL'}
  if(P.forge)WP.R.traverse(m=>{if(m.isMesh&&m.material.metalness>.8){m.material=m.material.clone();m.material.emissive=new THREE.Color(0x2a6aff);m.material.emissiveIntensity=.35}});
  placeWeapons();
}
function placeWeapons(){
  const vr=renderer.xr.isPresenting,t3=view3();
  if(avatar)avatar.g.visible=t3;$('cross').style.opacity=t3?.6:1;
  for(const k of['R','L']){const w=WP[k];if(!w)continue;const kind=WP['k'+k];let parent,T;
    if(vr){parent=ctrl(k==='R'?'right':'left');T=VT[kind]}
    else if(t3&&avatar){const arm=avatar.arms[k==='R'?0:1];parent=arm?.children[1];T=TT[kind]}
    else{parent=camera;T=DT[kind]}
    if(!T||!parent){w.parent?.remove(w);w.userData.base=null;continue}
    parent.add(w);w.position.set(...T[0]);w.rotation.set(...T[1]);w.scale.setScalar(vr||t3?1:(T[2]||1));w.userData.base=(vr||t3)?null:T;
    w.traverse(m=>{if(m.isMesh){m.castShadow=t3;m.receiveShadow=false}})}
}
let walkPh=0,walkAmt=0;
function animWeapons(dt){
  swingR=Math.max(0,swingR-dt*3.5);swingL=Math.max(0,swingL-dt*3.5);castT=Math.max(0,castT-dt);
  if(renderer.xr.isPresenting)return;
  const bob=Math.sin(walkPh)*.012*walkAmt;
  for(const [k,sw] of[['R',swingR],['L',swingL]]){const w=WP[k];if(!w||!w.userData.base)continue;const [p,r]=w.userData.base,kind=WP['k'+k],s=Math.sin((1-sw)*Math.PI)*(sw>0?1:0);
    w.position.set(p[0],p[1]+bob,p[2]);w.rotation.set(r[0],r[1],r[2]);
    if(kind==='sword'){w.rotation.x-=s*1.5;w.rotation.y+=s*.7;w.rotation.z+=s*1.1;w.position.x-=s*.25;w.position.z-=s*.12}
    else if(kind==='dagger'||kind==='daggerL'){w.position.z-=s*.35;w.rotation.x-=s*.5}
    else if(kind==='staff'){w.position.z-=s*.25;w.rotation.x-=s*.5}
    else if(kind==='shield'){w.position.x+=s*.2}
    else if(kind==='bow'){w.position.z+=s*.06}}
}
// animation d'un avatar humanoïde (joueur local et joueurs distants)
function animHuman(av,t,spd,sw,cast,air){
  const amp=Math.min(1,spd/4)*.7,ph=t*(2+spd*1.6);
  av.legs.forEach((l,i)=>l.rotation.x=air?(i?-.6:.4):Math.sin(ph+(i?Math.PI:0))*amp);
  const s=Math.sin((1-sw)*Math.PI)*(sw>0?1:0);
  av.arms[0].rotation.set(-Math.sin(ph)*amp*.7-s*2.4+(cast>0?-1.4:0),0,-.08-s*.5);
  av.arms[1].rotation.set(Math.sin(ph)*amp*.7+(cast>0?-1.4:0),0,.08);
  if(av.wings)av.wings.forEach(({w,s:sd,yo})=>{w.rotation.y=-sd*(.35+Math.sin(t*(air?12:2))*(air?.5:.08))});
  if(av.g.userData.head)av.g.userData.head.rotation.y=0;
}
function updateCamera(dt){
  if(renderer.xr.isPresenting)return;
  const sx=shakeT>0?(Math.random()-.5)*shakeT*.3:0,sy=shakeT>0?(Math.random()-.5)*shakeT*.3:0;
  if(view3()){
    let dist=4.2,lx,ly,lz,wx,wz,wy;const c=Math.cos(pitch),s=Math.sin(pitch);
    for(;dist>1.2;dist-=.4){lx=.55;ly=1.55*avatarSc-dist*s+sy;lz=dist*c;wy=rig.position.y+ly;wx=rig.position.x+(Math.cos(P.yaw)*lx+Math.sin(P.yaw)*lz);wz=rig.position.z+(-Math.sin(P.yaw)*lx+Math.cos(P.yaw)*lz);
      if(area.id==='world'){const [ax,az]=pushOut(wx,wz,.25);if(ax===wx&&az===wz)break}else if(area.d.walkR(wx,wz,.3))break}
    const gmin=ground(area,wx,wz)+.4;if(wy<gmin)ly+=gmin-wy;if(area.id!=='world')ly=Math.min(ly,6.8);
    camera.position.set(lx+sx,ly,lz);camera.rotation.set(pitch,0,0,'YXZ');
  }else{camera.position.set(sx,1.6+sy+Math.sin(walkPh*2)*.03*walkAmt,0);camera.rotation.set(pitch,0,0,'YXZ')}
}

// ================= VR =================
const ctrls=[0,1].map(i=>{
  const c=renderer.xr.getController(i);
  MD.mk(new THREE.SphereGeometry(.035,10,8),MD.std(0xe8b896),c,[0,0,.04],null,null,false);
  const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(),V3(0,0,-1)]),new THREE.LineBasicMaterial({color:0xffb03a,transparent:true,opacity:.6}));ray.scale.z=3;ray.visible=false;c.add(ray);c.userData.ray=ray;
  c.addEventListener('connected',e=>{c.userData.src=e.data;c.userData.hand=e.data.handedness;placeWeapons();placeWrist()});
  c.addEventListener('disconnected',()=>{c.userData.src=null});
  rig.add(c);return c;
});
const ctrl=h=>ctrls.find(c=>c.userData.hand===h&&c.userData.src);
function haptic(h,s,ms){try{ctrl(h)?.userData.src.gamepad?.hapticActuators?.[0]?.pulse(s,ms)}catch(e){}}
const wCan=document.createElement('canvas');wCan.width=512;wCan.height=380;const wctx=wCan.getContext('2d');
const wTex=new THREE.CanvasTexture(wCan);wTex.colorSpace=THREE.SRGBColorSpace;
const wrist=new THREE.Mesh(new THREE.PlaneGeometry(.2,.148),new THREE.MeshBasicMaterial({map:wTex,transparent:true,fog:false}));wrist.position.set(0,.08,.05);wrist.rotation.x=-.8;
function placeWrist(){const l=ctrl('left');if(l)l.add(wrist)}
function drawWrist(prompt){
  const x=wctx;x.clearRect(0,0,512,380);x.fillStyle='rgba(245,247,250,.93)';x.beginPath();x.roundRect(2,2,508,376,16);x.fill();x.fillStyle='#f39c12';x.fillRect(2,2,508,6);
  x.fillStyle='#2a3340';x.font='700 24px "Exo 2",sans-serif';x.fillText(`${P.name} · ${CLASSES[P.cls].name} niv. ${P.lvl}`,16,38);x.font='700 17px "Exo 2",sans-serif';x.fillStyle='#6a7480';x.fillText(`Potions ${P.potions} (stick droit ↓) · ${net.peers.length>1?net.peers.length+' en ligne':'solo'}`,16,62);
  const bar=(y,v,c,t)=>{x.fillStyle='#d8dde3';x.fillRect(16,y,480,20);x.fillStyle=c;x.fillRect(16,y,480*clamp(v,0,1),20);x.fillStyle='#fff';x.font='800 15px "Exo 2"';x.fillText(t,24,y+15)};
  const hv=P.hp/S.maxHp;bar(74,hv,hv>.5?'#5ac85a':hv>.25?'#e8c03a':'#e8433a',`Vie ${Math.ceil(P.hp)}/${S.maxHp}`);bar(100,P.mana/S.maxMana,'#3d8bff',`Mana ${Math.floor(P.mana)}/${S.maxMana}`);
  const keys=['A','B','X','G.g'];actives().forEach((n,i)=>{const bx=16+i*121;x.fillStyle=rank(n.id)?'#e8ecf0':'#c8ccd0';x.fillRect(bx,130,113,78);drawIcon(x,n.icon,bx+28,168,36,rank(n.id)?CLASSES[P.cls].color:'#999');
    x.fillStyle='#f39c12';x.font='800 15px "Exo 2"';x.fillText(keys[i],bx+58,152);x.fillStyle='#2a3340';x.font='700 12px "Exo 2"';x.fillText(n.name.slice(0,13),bx+52,180);
    if(cds[i]>0){x.fillStyle='rgba(0,0,0,.45)';x.fillRect(bx,130+78*(1-cds[i]/n.cd),113,78*cds[i]/n.cd)}});
  x.fillStyle='#3a4450';x.font='600 16px "Exo 2"';x.fillText(`Grip gauche : spéciale${cdx.special>0?' ('+Math.ceil(cdx.special)+' s)':''} · Stick gauche : race · Stick droit : clan`,16,232);
  x.font='600 18px "Exo 2"';const q=activeQuests()[0];wrap(x,q?q.title+' : '+curStep(q).txt:'Aucune quête active',16,262,480,22);
  x.fillStyle='#f39c12';x.font='800 18px "Exo 2"';x.fillText(prompt?'Grip droit : '+prompt:(toastNow||''),16,362);
  wTex.needsUpdate=true;
}
const prevB={};let snapLatch=false,potLatch=false,evLatch=false;const vrMove={x:0,y:0};
function vrInput(){
  const s=renderer.xr.getSession();if(!s)return;vrMove.x=vrMove.y=0;
  for(const src of s.inputSources){
    const gp=src.gamepad;if(!gp)continue;const h=src.handedness,pv=prevB[h]||(prevB[h]=[]),pr=i=>!!gp.buttons[i]?.pressed,ed=i=>pr(i)&&!pv[i];
    const ax=gp.axes.length>=4?gp.axes[2]:(gp.axes[0]||0),ay=gp.axes.length>=4?gp.axes[3]:(gp.axes[1]||0);
    if(h==='left'){
      if(Math.hypot(ax,ay)>.15){vrMove.x=ax;vrMove.y=ay}
      if(ed(5))toggleMenu();
      if(!menuOpen){if(ed(0))useSkill(3);if(ed(4))useSkill(2);if(ed(1))useSpecial();if(ed(3))useRace()}
    }else if(h==='right'){
      if(Math.abs(ax)>.7){if(!snapLatch){snapLatch=true;snapTurn(-Math.sign(ax)*Math.PI/6)}}else if(Math.abs(ax)<.3)snapLatch=false;
      if(ay>.8){if(!potLatch){potLatch=true;usePotion()}}else if(ay<.3)potLatch=false;
      if(ay<-.8){if(!evLatch){evLatch=true;useEveil()}}else if(ay>-.3)evLatch=false;
      if(menuOpen){if(ed(0))menuClick()}
      else{if(ed(0)){if(dlg)nextDlg();else basicAttack()}if(ed(1))interact();if(ed(4))useSkill(0);if(ed(5))useSkill(1);if(ed(3))useClan()}
    }
    for(let i=0;i<gp.buttons.length;i++)pv[i]=pr(i);
  }
}
function snapTurn(a){const b=camPos(V3());rig.rotation.y+=a;P.yaw=rig.rotation.y;rig.updateMatrixWorld(true);const af=camPos(V3());rig.position.x+=b.x-af.x;rig.position.z+=b.z-af.z}
let prevTip=null;
function vrSwing(dt){
  const C=CLASSES[P.cls];if(!renderer.xr.isPresenting||C.atk!=='melee'||!WP.R?.userData.tip){prevTip=null;return}
  const tip=WP.R.userData.tip.getWorldPosition(V3());
  if(prevTip&&dt>0){const sp=tip.distanceTo(prevTip)/dt;
    if(sp>3){const base=WP.R.getWorldPosition(V3()),seg=new THREE.Line3(base,tip),cl=V3();
      if(sp>5&&Math.random()<.5)burst(tip,0xdff6ff,2,.5,0,.3);
      for(const e of area.ents){if(!e.alive||e.team!=='mon')continue;const c=center(e);seg.closestPointToPoint(c,true,cl);
        if(cl.distanceTo(c)<e.def.r*e.sc+.45){if(playerHit(e,1+Math.min(.8,sp*.08),base,{kb:1.2,cd:.35}))haptic('right',.9,60)}}}}
  prevTip=tip;
}
function vrMsg(t){const el=$('vrMsg');el.textContent=t;el.style.display=t?'block':'none'}
function enterVR(){
  if(!navigator.xr){vrMsg('Ce navigateur n\'a pas la réalité virtuelle. Ouvre le jeu dans le navigateur de ton casque (Meta Quest Browser).');return}
  navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','hand-tracking']})
    .then(s=>renderer.xr.setSession(s)).then(()=>vrMsg(''))
    .catch(async e=>{let ok=false;try{ok=await navigator.xr.isSessionSupported('immersive-vr')}catch(_){}
      vrMsg(ok?'Impossible de lancer la VR : '+(e.message||e.name)+'. Réessaie, ou utilise la version installable.':'La VR est bloquée dans cette fenêtre (l\'aperçu de Claude ne donne pas l\'accès au casque). Utilise la version installable du jeu, ou ouvre le lien directement dans le navigateur du casque.')});
}
renderer.xr.addEventListener('sessionstart',()=>{pitch=0;camera.rotation.set(0,0,0);camera.position.set(0,0,0);placeWeapons();placeWrist();renderer.xr.setFoveation?.(1);applyQuality();if(dlg)dPanel.visible=true;document.body.classList.add('invr')});
renderer.xr.addEventListener('sessionend',()=>{camera.position.set(0,1.6,0);camera.rotation.set(0,0,0);placeWeapons();applyQuality();dPanel.visible=false;document.body.classList.remove('invr');if(menuOpen)toggleMenu(false)});

// ================= multijoueur et JcJ =================
const remotes={};let hitSeq=0,myHits=[],koCount=0;const seenHits={},seenKo={};
function sendHit(e,amt){myHits.push([e.peer,Math.round(amt),++hitSeq]);if(myHits.length>8)myHits.shift()}
const pvpActive=()=>P.pvp&&P.lvl>=5&&inArena(me)&&dead<=0;
function syncNet(dt){
  if(!net.ready)return;
  net.send({v:3,n:P.name.slice(0,16),ra:P.race,cl:P.clan,k:P.cls,lk:P.look,lv:P.lvl,a:area.id,p:[+rig.position.x.toFixed(2),+rig.position.y.toFixed(2),+rig.position.z.toFixed(2)],
    y:+(renderer.xr.isPresenting?camYaw():P.yaw).toFixed(2),hp:Math.round(P.hp),mh:S.maxHp,an:animSeq,ak:animKind,pv:pvpActive()?1:0,h:myHits,ko:pvpKiller?[pvpKiller,koCount]:null,vr:renderer.xr.isPresenting?1:0,d:dead>0?1:0});
  const alive=new Set();
  for(const peer of net.peers){
    if(peer.sameTab||peer.kind!=='viewer')continue;const pr=peer.presence||{};if(pr.v!==3||!Array.isArray(pr.p))continue;alive.add(peer.peer);
    let r=remotes[peer.peer];const key=[pr.ra,pr.cl,pr.k,JSON.stringify(pr.lk),pr.n].join('|');
    if(!r||r.key!==key){if(r)removeRemote(peer.peer);r=remotes[peer.peer]=makeRemote(peer.peer,pr,key)}
    const e=r.e;r.tp.set(pr.p[0],pr.p[1],pr.p[2]);r.ty=pr.y||0;e.hp=pr.hp??e.hp;e.max=pr.mh??e.max;r.lv=pr.lv;
    if(pr.an!==r.an){r.an=pr.an;if(pr.ak==='cast')r.cast=.4;else{r.sw=1;slash(V3(r.tp.x,r.tp.y+1.1,r.tp.z),r.ty+Math.PI,0xdff6ff,2.4,0,.25)}}
    const sameArea=pr.a===area.id;r.g.visible=sameArea&&!pr.d;
    const pvp=pr.pv&&pvpActive();e.team=sameArea&&pvp?'mon':'remote';e.bar.visible=sameArea;e.fg.material.color.setHex(pvp?0xff3a2a:0x5ac85a);
    if(sameArea&&!area.ents.includes(e)){area.ents.push(e);e.a=area}
    if(!sameArea&&e.a===area){area.ents.splice(area.ents.indexOf(e),1);e.a=null}
    for(const [t,d,s] of pr.h||[]){if(t===net.myPeer&&s>(seenHits[peer.peer]||0)){seenHits[peer.peer]=s;if(pvpActive()&&pr.pv)hurtPlayer(d,{pvp:1,from:peer.peer})}}
    if(pr.ko&&pr.ko[0]===net.myPeer&&pr.ko[1]>(seenKo[peer.peer]||0)){seenKo[peer.peer]=pr.ko[1];P.pvpWins++;toast(`Victoire contre ${pr.n||'un joueur'} ! (${P.pvpWins} victoire${P.pvpWins>1?'s':''})`);SFX.holy();if(P.pvpWins>=3)unlockAcc('clans','nelissen');save()}
  }
  for(const k of Object.keys(remotes))if(!alive.has(k))removeRemote(k);
  for(const r of Object.values(remotes)){const g=r.g;g.position.lerp(r.tp,Math.min(1,dt*10));let da=((r.ty-g.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI;g.rotation.y+=da*Math.min(1,dt*10);
    const sp=r.lastP?r.lastP.distanceTo(g.position)/Math.max(dt,1e-3):0;r.lastP=(r.lastP||V3()).copy(g.position);r.sw=Math.max(0,(r.sw||0)-dt*3.5);r.cast=Math.max(0,(r.cast||0)-dt);
    animHuman(r.av,performance.now()/1000,sp,r.sw,r.cast,false);const e=r.e;e.fg.scale.x=clamp(e.hp/e.max,0,1);e.bar.quaternion.copy(g.getWorldQuaternion(_q).invert().multiply(camQ))}
}
const camYaw=()=>{const d=camera.getWorldDirection(V3());return Math.atan2(-d.x,-d.z)};
function makeRemote(peerId,pr,key){
  const race=RACES[pr.ra]?pr.ra:'humain',cls=CLASSES[pr.k]?pr.k:'guerrier',clan=CLANS[pr.cl]?pr.cl:'nel';
  const lk=pr.lk&&typeof pr.lk==='object'?pr.lk:{};const look={skin:+lk.skin||0xe0b090,hair:+lk.hair||0,hairC:+lk.hairC||0x3a2a1a,outfit:+lk.outfit||0x5a6a8a,height:clamp(+lk.height||1,.85,1.15)};
  const av=MD.avatar({race:RACES[race],cls,look,clanColor:parseInt(CLANS[clan].color.slice(1),16)});
  const holder=new THREE.Group();av.g.rotation.y=Math.PI;holder.add(av.g);scene.add(holder);
  const C=CLASSES[cls];const w={epee:()=>MD.makeSword('fer'),'epee-sainte':()=>MD.makeSword('saint'),dague:()=>MD.makeSword('dague'),'baton-mage':()=>MD.makeStaff('mage'),'baton-necro':()=>MD.makeStaff('necro'),'baton-druide':()=>MD.makeStaff('druide'),arc:()=>MD.makeBow()}[C.weapon]();
  const kind=C.weapon==='arc'?'bow':C.weapon.startsWith('baton')?'staff':C.weapon==='dague'?'dagger':'sword';av.arms[kind==='bow'?1:0].children[1].add(w);w.position.set(...TT[kind][0]);w.rotation.set(...TT[kind][1]);
  const name=String(pr.n||'Joueur').replace(/[^\p{L}\p{N} _'-]/gu,'').slice(0,16)||'Joueur';
  const lab=makeLabel(name,'#ffffff',512,`${RACES[race].name} · ${C.name} · niv. ${+pr.lv||1}`);lab.position.y=2.45*av.sc;holder.add(lab);
  const e={remote:true,peer:peerId,kind:'joueur',def:{name,r:.45,cy:1,barY:2.15},g:holder,legs:[],arms:[],hp:+pr.hp||100,max:+pr.mh||100,team:'remote',a:null,sc:1,mats:[],kb:V3(),alive:true,hitCd:0,flash:0,stun:0};
  addBar(e,0x5ac85a,false);e.bar.position.y=2.15*av.sc;
  holder.position.set(pr.p[0],pr.p[1],pr.p[2]);
  return {key,g:holder,av,e,tp:V3(pr.p[0],pr.p[1],pr.p[2]),ty:pr.y||0,an:pr.an};
}
function removeRemote(k){const r=remotes[k];if(!r)return;scene.remove(r.g);r.e.alive=false;if(r.e.a){const i=r.e.a.ents.indexOf(r.e);if(i>=0)r.e.a.ents.splice(i,1)}delete remotes[k]}

// ================= menu (style holographique) =================
const mc=$('menu'),mx=mc.getContext('2d');const MW=1280,MH=820;
let menuOpen=false,menuTab='perso',menuSel=null,hoverKey=null,regions=[];
const mTex=new THREE.CanvasTexture(mc);mTex.colorSpace=THREE.SRGBColorSpace;
const mPanel=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.025),new THREE.MeshBasicMaterial({map:mTex,transparent:true,fog:false,depthTest:false}));mPanel.renderOrder=10;mPanel.visible=false;scene.add(mPanel);
const mCursor=new THREE.Mesh(new THREE.RingGeometry(.008,.014,20),new THREE.MeshBasicMaterial({color:0xf39c12,depthTest:false,fog:false}));mCursor.renderOrder=11;mPanel.add(mCursor);mCursor.position.z=.002;
const OR='#f39c12',INK='#2a3340',SOFT='#6a7480',PANEL='rgba(246,248,250,.95)';
const FONT=(w,s)=>`${w} ${s}px "Exo 2",Nunito,sans-serif`;
const tierLvl=[1,3,6];
function canLearn(n){const r=rank(n.id),max=n.type==='p'?n.max:1;if(r>=max)return 'Rang maximum atteint';if(P.lvl<tierLvl[n.y])return `Nécessite le niveau ${tierLvl[n.y]}`;
  const req=n.req||[];if(req.length&&!(n.any?req.some(q=>P.tree[q]):req.every(q=>P.tree[q])))return 'Nécessite : '+req.map(q=>CLASSES[P.cls].tree.find(t=>t.id===q).name).join(n.any?' ou ':' et ');
  if(points()<=0)return 'Aucun point disponible';return true}
function btn(x,y,w,h,label,fn,key,style='or'){const hov=hoverKey===key;mx.fillStyle=style==='or'?(hov?'#ffb03a':OR):(hov?'#e4e8ec':'#eef1f4');mx.beginPath();mx.roundRect(x,y,w,h,h/2);mx.fill();
  if(style!=='or'){mx.strokeStyle='#c8ced6';mx.lineWidth=2;mx.stroke()}mx.fillStyle=style==='or'?'#fff':INK;mx.font=FONT(700,21);mx.textAlign='center';mx.fillText(label,x+w/2,y+h/2+7);mx.textAlign='left';regions.push({x,y,w,h,fn,key})}
const TABS=[['perso','Personnage','heart'],['arbre','Compétences','star'],['quetes','Quêtes','fan'],['carte','Carte','orb'],['options','Options','eye']];
function drawMenu(){
  regions=[];const x=mx;x.clearRect(0,0,MW,MH);
  TABS.forEach(([k,l,ic],i)=>{const cx=70,cy=120+i*118,on=menuTab===k,hov=hoverKey==='tab'+k;
    x.beginPath();x.arc(cx,cy,44,0,TAU);x.fillStyle=on?OR:'rgba(246,248,250,.95)';x.fill();x.lineWidth=hov||on?4:2;x.strokeStyle=on?'#fff':hov?OR:'#c8ced6';x.stroke();
    drawIcon(x,ic,cx,cy,44,on?'#fff':SOFT);
    if(on||hov){x.fillStyle='rgba(42,51,64,.85)';x.beginPath();x.roundRect(124,cy-18,150,36,18);x.fill();x.fillStyle='#fff';x.font=FONT(700,18);x.fillText(l,140,cy+6)}
    regions.push({x:cx-46,y:cy-46,w:92,h:92,key:'tab'+k,fn:()=>{menuTab=k;menuSel=null;drawMenu()}})});
  const px=300,py=40,pw=MW-px-30,ph=MH-80;
  x.fillStyle=PANEL;x.beginPath();x.roundRect(px,py,pw,ph,14);x.fill();x.fillStyle=OR;x.fillRect(px,py,pw,6);
  x.strokeStyle='#d8dde3';x.lineWidth=1.5;x.beginPath();x.moveTo(px+24,py+70);x.lineTo(px+pw-24,py+70);x.stroke();
  x.fillStyle=INK;x.font=FONT(700,30);x.fillText(TABS.find(t=>t[0]===menuTab)[1],px+28,py+50);
  btn(px+pw-140,py+18,116,40,'Fermer',()=>toggleMenu(false),'close','light');
  const ctx={px:px+28,py:py+90,pw:pw-56,ph:ph-110};
  ({perso:drawPerso,arbre:drawTree,quetes:drawQuests,carte:drawMapTab,options:drawOptions})[menuTab](ctx);
  mTex.needsUpdate=true;
}
function drawPerso({px,py,pw}){
  const x=mx,C=CLASSES[P.cls],R=RACES[P.race],K=CLANS[P.clan];
  x.fillStyle=INK;x.font=FONT(800,34);x.fillText(P.name,px,py+30);x.fillStyle=SOFT;x.font=FONT(600,19);x.fillText(`${R.name} · clan ${K.name} · ${C.name} · niveau ${P.lvl}`,px,py+60);
  const st=[['Vie',S.maxHp,'#5ac85a'],['Mana',S.maxMana,'#3d8bff'],['Dégâts',S.dmg.toFixed(0),'#e8533a'],['Critique',Math.round(S.crit*100)+' %','#f39c12'],['Vitesse',S.speed.toFixed(1),'#6ad8ff'],['Résistance',Math.round(S.dr*100)+' %','#a06aff']];
  st.forEach(([l,v,c],i)=>{const bx=px+(i%3)*200,by=py+90+Math.floor(i/3)*64;x.fillStyle='#eef1f4';x.beginPath();x.roundRect(bx,by,188,54,10);x.fill();x.fillStyle=c;x.fillRect(bx,by+10,4,34);x.fillStyle=SOFT;x.font=FONT(600,15);x.fillText(l,bx+16,by+22);x.fillStyle=INK;x.font=FONT(800,22);x.fillText(String(v),bx+16,by+46)});
  x.fillStyle=SOFT;x.font=FONT(600,15);x.fillText(`Victoires JcJ : ${P.pvpWins} · Monstres vaincus : ${P.kills} · Potions : ${P.potions}`,px,py+250);
  const ab=[['Classe — '+C.name,C.desc,'5',P.special?SPECIALS[P.cls].name+' : '+SPECIALS[P.cls].desc:'Attaque spéciale verrouillée : fais l\'épreuve d\'Ysolde.',SPECIALS[P.cls].icon,C.color],
    ['Race — '+R.name,R.desc,'G',R.skill.name+' : '+R.skill.desc,R.skill.icon,'#c8a0ff'],
    ['Clan — '+K.name,K.desc,'F',K.skill.name+' : '+K.skill.desc,K.skill.icon,K.color],
    ['Capacité cachée — Éveil','Ta puissance intérieure s\'éveille : dégâts ×1,5 pendant 15 s.','T',P.lvl>=15?'Débloquée.':'Se débloque au niveau 15.','sun','#f39c12']];
  ab.forEach(([t,d,k,s,ic,col],i)=>{const by=py+270+i*84;x.fillStyle='#eef1f4';x.beginPath();x.roundRect(px,by,pw,76,12);x.fill();
    x.beginPath();x.arc(px+40,by+38,27,0,TAU);x.fillStyle=col;x.fill();drawIcon(x,ic,px+40,by+38,30,'#fff');
    x.fillStyle=INK;x.font=FONT(800,18);x.fillText(t,px+82,by+24);x.fillStyle=SOFT;x.font=FONT(600,14);x.fillText(d,px+82,by+45);x.fillStyle='#3a4450';x.font=FONT(600,14);x.fillText(s,px+82,by+65);
    x.fillStyle=OR;x.font=FONT(800,18);x.textAlign='right';x.fillText('Touche '+k,px+pw-18,by+28);x.textAlign='left'});
  x.fillStyle=SOFT;x.font=FONT(600,14);x.fillText('La classe est définitive. Pour en essayer une autre, crée un nouveau personnage dans un autre emplacement.',px,py+622);
  btn(px+pw-280,py+0,280,42,'Changer d\'emplacement',()=>{save();location.reload()},'slots','light');
}
function drawTree({px,py,pw}){
  const x=mx,C=CLASSES[P.cls],tr=C.tree;
  x.fillStyle=C.color;x.font=FONT(800,28);x.fillText(C.name,px,py+28);x.fillStyle=INK;x.font=FONT(700,20);x.fillText(`Points disponibles : ${points()}`,px,py+58);
  x.fillStyle=SOFT;x.font=FONT(600,15);x.fillText('Palier 1 : niv. 1 · Palier 2 : niv. 3 · Ultime : niv. 6',px,py+82);
  const pos=n=>[px+90+n.x*190,py+160+n.y*165];
  for(const n of tr)for(const r of n.req||[]){const a=pos(tr.find(t=>t.id===r)),b=pos(n);x.strokeStyle=P.tree[r]?OR:'#c8ced6';x.lineWidth=5;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}
  for(const n of tr){const [cx,cy]=pos(n),r=rank(n.id),cl=canLearn(n)===true,sel=menuSel===n.id,hov=hoverKey==='n'+n.id;
    x.beginPath();x.arc(cx,cy,44,0,TAU);x.fillStyle=r?C.color:cl?'#fff':'#e4e8ec';x.fill();x.lineWidth=sel?6:hov?5:3;x.strokeStyle=sel?OR:r?'#fff':cl?OR:'#c8ced6';x.stroke();
    if(n.type==='p'){x.setLineDash([6,6]);x.beginPath();x.arc(cx,cy,52,0,TAU);x.strokeStyle='#b8c0c8';x.lineWidth=2;x.stroke();x.setLineDash([])}
    drawIcon(x,n.icon,cx,cy,46,r?'#fff':cl?INK:'#9aa2aa');
    x.textAlign='center';x.fillStyle=INK;x.font=FONT(700,16);x.fillText(n.name,cx,cy+68);x.font=FONT(700,14);x.fillStyle=r?OR:SOFT;
    x.fillText(n.type==='p'?`${r}/${n.max}`:r?`Touche ${actives().indexOf(n)+1}`:P.lvl<tierLvl[n.y]?`Niv. ${tierLvl[n.y]}`:'',cx,cy+86);x.textAlign='left';
    regions.push({x:cx-50,y:cy-50,w:100,h:100,key:'n'+n.id,fn:()=>{menuSel=n.id;drawMenu()}})}
  const n=tr.find(t=>t.id===(menuSel||hoverKey?.slice(1)))||tr.find(t=>t.id===menuSel)||tr[0];
  const qx=px+590,qw=pw-590;x.fillStyle='#eef1f4';x.beginPath();x.roundRect(qx,py,qw,640,14);x.fill();
  x.beginPath();x.arc(qx+46,py+50,30,0,TAU);x.fillStyle=C.color;x.fill();drawIcon(x,n.icon,qx+46,py+50,36,'#fff');
  x.fillStyle=INK;x.font=FONT(800,24);wrap(x,n.name,qx+90,py+44,qw-110,26);x.fillStyle=SOFT;x.font=FONT(600,15);x.fillText(n.type==='a'?`Compétence active · touche ${actives().indexOf(n)+1}`:`Talent passif · ${rank(n.id)}/${n.max}`,qx+20,py+110);
  x.fillStyle='#3a4450';x.font=FONT(500,19);let y=wrap(x,n.desc,qx+20,py+146,qw-40,26);
  if(n.type==='a'){y+=40;x.fillStyle='#2a6ad8';x.font=FONT(700,17);x.fillText(`Mana : ${n.mana}   Recharge : ${n.cd} s`,qx+20,y)}
  const st=canLearn(n);y+=44;
  if(st===true)btn(qx+20,y,qw-40,50,'Apprendre (1 point)',()=>{P.tree[n.id]=(P.tree[n.id]|0)+1;calcStats();buildSkillBar();SFX.magic(784);burst(me,0xffe066,30,2,-2);save();drawMenu()},'learn');
  else{x.fillStyle=SOFT;x.font=FONT(600,16);wrap(x,rank(n.id)?'Déjà appris. '+(st!=='Rang maximum atteint'?st:''):st,qx+20,y+26,qw-40,22)}
  btn(qx+20,py+580,qw-40,44,'Réinitialiser l\'arbre',()=>{P.tree={};calcStats();buildSkillBar();save();drawMenu()},'reset','light');
}
function drawQuests({px,py,pw}){
  const x=mx;x.fillStyle=OR;x.font=FONT(800,22);x.fillText('EN COURS',px,py+24);
  let y=py+60;const act=activeQuests();if(!act.length){x.fillStyle=SOFT;x.font=FONT(600,18);x.fillText('Aucune quête en cours. Parle aux personnages marqués d\'un « ! ».',px,y)}
  for(const q of act.slice(0,6)){const st=P.quests[q.id],s=curStep(q);x.fillStyle='#eef1f4';x.beginPath();x.roundRect(px,y-26,560,88,10);x.fill();x.fillStyle=q.main?OR:q.cls?'#a06aff':'#2a8ad8';x.fillRect(px,y-26,5,88);
    x.fillStyle=INK;x.font=FONT(800,18);x.fillText((q.main?'Principale · ':q.cls?'Classe · ':q.hidden?'Secrète · ':'Secondaire · ')+q.title,px+18,y);
    x.fillStyle='#3a4450';x.font=FONT(500,16);wrap(x,`${s.txt}${s.n>1?` (${st.n}/${s.n})`:''}`,px+18,y+24,420,20);x.fillStyle=SOFT;x.font=FONT(600,13);x.fillText(`Étape ${st.s+1} / ${q.steps.length}`,px+18,y+52);
    if(q.id!==P.tracked)btn(px+450,y-4,96,34,'Suivre',()=>{P.tracked=q.id;hudDirty=true;drawMenu()},'tr'+q.id,'light');y+=100}
  const rx=px+600;x.fillStyle=OR;x.font=FONT(800,22);x.fillText('TERMINÉES',rx,py+24);
  let y2=py+60;for(const q of QUESTS.filter(q=>P.quests[q.id]?.done)){x.fillStyle='#3a4450';x.font=FONT(600,17);x.fillText('✓ '+q.title,rx,y2);y2+=28}
}
let mapImg=null;
function buildMapImg(){const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),E=WR+40;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const wx=(i/N*2-1)*E,wz=(j/N*2-1)*E,h=H(wx,wz),k=(j*N+i)*4;let r,g,b;
    if(Math.hypot(wx,wz)>WR+10){r=60;g=58;b=54}else if(h<WATER_Y&&Math.hypot(wx-LAKE.x,wz-LAKE.z)<LAKE.r+45){r=40;g=90;b=120}else if(pathDist(wx,wz)<3){r=150;g=125;b=85}else{const f=forestK(wx,wz);r=lerp(95,40,f)+h*.8;g=lerp(130,80,f)+h*.6;b=lerp(60,40,f)+h*.6;if(h>30){r=g=b=130+h}}
    im.data[k]=r;im.data[k+1]=g;im.data[k+2]=b;im.data[k+3]=255}
  x.putImageData(im,0,0);mapImg=c}
const PLACES=[['Bramont',0,0],['Grand chêne',36,-44],['Forêt de Sylve',230,-10],['Lac Miroir',LAKE.x,LAKE.z],['Camp gobelin',...POI.camp],['Ruines d\'Aldaron',...POI.ruins],['Grotte des Échos',...POI.cave1],['Grotte des Murmures',...POI.cave2],['Ermitage',...POI.hermit],['Ponton d\'Odo',...POI.odo],['Arène',...POI.arene],['Cimes de Vharzul',...POI.peak]];
function arrow(x,px,py,col='#fff'){const d=camera.getWorldDirection(V3());x.save();x.translate(px,py);x.rotate(Math.atan2(d.x,-d.z));x.fillStyle=col;x.strokeStyle='#000';x.lineWidth=2;x.beginPath();x.moveTo(0,-10);x.lineTo(7,8);x.lineTo(0,4);x.lineTo(-7,8);x.closePath();x.fill();x.stroke();x.restore()}
function drawHoloMap(x,ox,oy,S,full){
  x.save();x.beginPath();x.roundRect(ox,oy,S,S,12);x.clip();x.fillStyle='#0a1a2a';x.fillRect(ox,oy,S,S);
  if(area.id==='world'){if(!mapImg)buildMapImg();const E=WR+40,k=S/(2*E);x.globalAlpha=.75;x.drawImage(mapImg,ox,oy,S,S);x.globalAlpha=1;x.fillStyle='rgba(20,70,120,.38)';x.fillRect(ox,oy,S,S);
    x.strokeStyle='rgba(120,210,255,.22)';x.lineWidth=1;for(let i=0;i<=16;i++){const t=i/16*S;x.beginPath();x.moveTo(ox+t,oy);x.lineTo(ox+t,oy+S);x.stroke();x.beginPath();x.moveTo(ox,oy+t);x.lineTo(ox+S,oy+t);x.stroke()}
    if(full){x.font=FONT(700,14);x.textAlign='center';for(const [n,px2,pz] of PLACES){const sx=ox+(px2+E)*k,sy=oy+(pz+E)*k;x.save();x.translate(sx,sy);x.rotate(Math.PI/4);x.fillStyle='#fff';x.fillRect(-4,-4,8,8);x.restore();x.fillStyle='rgba(0,0,0,.6)';x.fillText(n,sx+1,sy-9);x.fillStyle='#dff4ff';x.fillText(n,sx,sy-10)}x.textAlign='left'}
    for(const r of Object.values(remotes))if(r.g.visible){x.fillStyle='#5ad8ff';x.beginPath();x.arc(ox+(r.g.position.x+E)*k,oy+(r.g.position.z+E)*k,5,0,TAU);x.fill()}
    const tq=questTarget();if(tq){x.strokeStyle=OR;x.lineWidth=3;x.beginPath();x.arc(ox+(tq.x+E)*k,oy+(tq.z+E)*k,9,0,TAU);x.stroke()}
    arrow(x,ox+(me.x+E)*k,oy+(me.z+E)*k,OR)}
  else{const d=area.d,N=d.N,c=S/N;x.fillStyle='rgba(120,210,255,.35)';for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(d.grid[j*N+i])x.fillRect(ox+i*c,oy+j*c,c+.5,c+.5);
    const toM=(wx,wz)=>[ox+(wx/d.C+N/2)*c,oy+(wz/d.C+N/2)*c];x.fillStyle='#6ad8ff';const [ex,ey]=toM(d.exit.x,d.exit.z);x.fillRect(ex-4,ey-4,8,8);
    for(const e of area.ents)if(e.alive&&e.team==='mon'&&!e.remote){const [a,b]=toM(e.g.position.x,e.g.position.z);x.fillStyle=e.def.boss?'#ff3a2a':'#ff7a6a';x.beginPath();x.arc(a,b,e.def.boss?6:3,0,TAU);x.fill()}
    const [pxx,pyy]=toM(me.x,me.z);arrow(x,pxx,pyy,OR)}
  x.restore();x.strokeStyle='rgba(120,210,255,.6)';x.lineWidth=2;x.beginPath();x.roundRect(ox,oy,S,S,12);x.stroke();
}
function drawMapTab({px,py,pw}){drawHoloMap(mx,px,py,640,true);const rx=px+670,w=pw-670;mx.fillStyle=INK;mx.font=FONT(800,24);wrap(mx,area.id==='world'?region(me.x,me.z):area.name,rx,py+28,w,28);
  mx.fillStyle='#3a4450';mx.font=FONT(500,17);wrap(mx,'Le cercle orange marque l\'objectif de la quête suivie. Les points bleus sont les autres joueurs. Les grottes se trouvent dans les Collines grises, au nord.',rx,py+70,w,24)}
function drawOptions({px,py,pw}){
  const x=mx;x.fillStyle=INK;x.font=FONT(800,20);x.fillText('Qualité graphique',px,py+24);
  [['bas','Fluide (bas)'],['moyen','Équilibré'],['haut','Beau (élevé)']].forEach(([k,l],i)=>btn(px+i*200,py+40,186,46,l+(ACC.quality===k?' ✓':''),()=>{ACC.quality=k;saveAcc();applyQuality();drawMenu()},'q'+k,ACC.quality===k?'or':'light'));
  x.fillStyle=SOFT;x.font=FONT(600,15);x.fillText(`Résolution actuelle : ${Math.round(renderer.getPixelRatio()*100)} % (ajustée automatiquement si le jeu ralentit)`,px,py+112);
  x.fillStyle=INK;x.font=FONT(800,20);x.fillText('Caméra (ordinateur)',px,py+164);
  [[1,'1re personne'],[3,'3e personne']].forEach(([v,l],i)=>btn(px+i*200,py+180,186,46,l+(ACC.view===v?' ✓':''),()=>{ACC.view=v;saveAcc();placeWeapons();drawMenu()},'v'+v,ACC.view===v?'or':'light'));
  x.fillStyle=SOFT;x.font=FONT(600,15);x.fillText('Touche C pour basculer en jeu.',px,py+250);
  x.fillStyle=INK;x.font=FONT(800,20);x.fillText('Multijoueur',px,py+300);
  x.fillStyle='#3a4450';x.font=FONT(600,17);const others=Object.values(remotes);
  x.fillText(`${net.status} · ${others.length} autre${others.length>1?'s':''} joueur${others.length>1?'s':''} connecté${others.length>1?'s':''}`,px,py+330);
  others.slice(0,8).forEach((r,i)=>{x.fillText(`• ${r.e.def.name} (niv. ${r.lv||1})${r.g.visible?'':' — ailleurs'}`,px+10,py+360+i*24)});
  x.fillStyle=SOFT;x.font=FONT(600,15);wrap(x,'PC et VR jouent ensemble sur cette même page. Les autres joueurs doivent être connectés à Claude et avoir accès à ce jeu. JcJ : niveau 5, épreuve de Kaël, puis entre dans le cercle de l\'arène.',px,py+580,pw,21);
}
function menuHover(cx,cy){const r=regions.find(r=>cx>=r.x&&cx<=r.x+r.w&&cy>=r.y&&cy<=r.y+r.h),k=r?.key||null;if(k!==hoverKey){hoverKey=k;drawMenu()}}
function menuClick(){const r=regions.find(r=>r.key===hoverKey);if(r){r.fn();SFX.ui()}}
function toggleMenu(open=!menuOpen){
  menuOpen=open;if(open){if(dlg)closeDlg(false);menuSel=null;drawMenu();try{document.exitPointerLock?.()}catch(e){}SFX.ui()}
  $('menuWrap').style.display=open&&!renderer.xr.isPresenting?'grid':'none';mPanel.visible=open&&renderer.xr.isPresenting;
  const rc=ctrl('right');if(rc)rc.userData.ray.visible=open;
  if(open&&renderer.xr.isPresenting){const d=camera.getWorldDirection(V3());d.y=0;d.normalize();mPanel.position.copy(camPos(V3())).addScaledVector(d,1.3);mPanel.position.y-=.1;mPanel.lookAt(camPos(V3()))}
}
mc.addEventListener('pointermove',e=>{const r=mc.getBoundingClientRect();menuHover((e.clientX-r.left)/r.width*MW,(e.clientY-r.top)/r.height*MH)});
mc.addEventListener('click',e=>{const r=mc.getBoundingClientRect();menuHover((e.clientX-r.left)/r.width*MW,(e.clientY-r.top)/r.height*MH);menuClick()});
$('menuWrap').addEventListener('click',e=>{if(e.target.id==='menuWrap')toggleMenu(false)});
const _ray=new THREE.Raycaster();
function vrMenuPointer(){const rc=ctrl('right');if(!rc||!mPanel.visible)return;const o=rc.getWorldPosition(V3()),d=V3(0,0,-1).applyQuaternion(rc.getWorldQuaternion(_q));_ray.set(o,d);
  const h=_ray.intersectObject(mPanel)[0];if(h){mCursor.visible=true;mCursor.position.set((h.uv.x-.5)*1.6,(h.uv.y-.5)*1.025,.002);menuHover(h.uv.x*MW,(1-h.uv.y)*MH)}else mCursor.visible=false}

// ================= interface HTML =================
let toastQ=[],toastT=0,toastNow='';
function toast(t){toastQ.push(t);if(toastQ.length>5)toastQ.shift()}
function banner(t){const b=$('banner');b.textContent=t;b.classList.remove('show');void b.offsetWidth;b.classList.add('show')}
function buildSkillBar(){
  const bar=$('skills');bar.innerHTML='';const C=CLASSES[P.cls];
  const slots=[{k:'Clic',name:'Attaque',icon:{guerrier:'sword',paladin:'sword',assassin:'dagger',mage:'orb',archer:'bow',necro:'bone',druide:'leaf'}[P.cls],fn:()=>basicAttack(),col:C.color},
    ...actives().map((n,i)=>({k:String(i+1),name:n.name,icon:n.icon,fn:()=>useSkill(i),col:C.color})),
    {k:'5',name:SPECIALS[P.cls].name,icon:SPECIALS[P.cls].icon,fn:useSpecial,col:'#f39c12',id:'skS'},{k:'G',name:RACES[P.race].skill.name,icon:RACES[P.race].skill.icon,fn:useRace,col:'#a06aff',id:'skG'},
    {k:'F',name:CLANS[P.clan].skill.name,icon:CLANS[P.clan].skill.icon,fn:useClan,col:CLANS[P.clan].color,id:'skF'},{k:'R',name:'Potion',icon:'potion',fn:usePotion,col:'#e8433a',id:'skP'}];
  slots.forEach((s,i)=>{const b=document.createElement('button');b.className='sk';b.id=s.id||'sk'+i;b.setAttribute('aria-label',s.name);
    const cv=document.createElement('canvas');cv.width=cv.height=96;drawIcon(cv.getContext('2d'),s.icon,48,48,70,s.col);
    b.innerHTML=`<kbd>${s.k}</kbd><i class="cd"></i><span>${esc(s.name)}</span>`;b.prepend(cv);if(s.id==='skP')b.insertAdjacentHTML('beforeend','<b id="potN"></b>');
    b.addEventListener('click',ev=>{ev.stopPropagation();if(started)s.fn()});bar.appendChild(b)});
  hudDirty=true;
}
let hudT=0,lastRegion='';
function updateHud(dt,prompt){
  hudT-=dt;if(hudT>0&&!hudDirty)return;hudT=.1;hudDirty=false;
  $('pname').textContent=P.name;$('lvl').textContent=`Nv ${P.lvl}`;$('pts').textContent=points()>0?`${points()} point${points()>1?'s':''} de compétence à dépenser (Tab)`:'';
  const hv=P.hp/S.maxHp,hb=$('hpb');hb.firstElementChild.style.width=(hv*100)+'%';hb.firstElementChild.style.background=hv>.5?'linear-gradient(90deg,#3ab84a,#8ae05a)':hv>.25?'linear-gradient(90deg,#d8a020,#f0d040)':'linear-gradient(90deg,#c8201a,#f05a3a)';
  $('hpt').textContent=`${Math.ceil(P.hp)} / ${S.maxHp}`;
  $('mpb').firstElementChild.style.width=(P.mana/S.maxMana*100)+'%';$('xpb').firstElementChild.style.width=(P.xp/xpNeed()*100)+'%';
  const buffs=[[B.cri,'Cri de guerre'],[B.poison,'Poison'],[B.invis,'Invisible'],[B.invuln,'Invulnérable'],[B.regenPal+B.regenDru,'Régénération'],[B.rollShot,'Tir chargé'],[B.ward,'Rempart'],[B.surp,'SURPUISSANCE'],[B.eveil,'Éveil'],[B.haste,'Hâte']].filter(b=>b[0]>0).map(b=>b[1]);
  $('buffs').textContent=buffs.join(' · ');
  $('online').textContent=pvpActive()?'Arène : JcJ actif':Object.keys(remotes).length?`${Object.keys(remotes).length+1} joueurs en ligne`:'';
  const act=activeQuests().slice(0,3);
  $('qlist').innerHTML=act.length?act.map(q=>{const s=curStep(q),st=P.quests[q.id];return `<li class="${q.id===act[0].id?'on':''}"><b>${esc(q.title)}</b><span>${esc(s.txt)}${s.n>1?` (${st.n}/${s.n})`:''}</span></li>`}).join(''):'<li><span>Parle aux personnages marqués d\'un « ! »</span></li>';
  const pr=$('prompt');if(prompt&&!dlg&&!menuOpen){pr.textContent='E · '+prompt;pr.style.display='block'}else pr.style.display='none';
  actives().forEach((n,i)=>{const el=$('sk'+(i+1));if(!el)return;el.classList.toggle('lock',!rank(n.id));el.querySelector('.cd').style.height=(Math.max(0,cds[i])/n.cd*100)+'%'});
  const setCd=(id,v,m,lock)=>{const el=$(id);if(!el)return;el.classList.toggle('lock',!!lock);el.querySelector('.cd').style.height=(Math.max(0,v)/m*100)+'%'};
  setCd('sk0',atkCd,S.atkCd);setCd('skS',cdx.special,SPECIALS[P.cls].cd,!P.special);setCd('skG',cdx.race,RACES[P.race].skill.cd);setCd('skF',cdx.clan,CLANS[P.clan].skill.cd);
  const pn=$('potN');if(pn)pn.textContent=P.potions;
  let boss=null;for(const e of area.ents)if(e.alive&&e.def.boss&&e.g.position.distanceTo(me)<50)boss=e;
  $('boss').style.display=boss?'block':'none';if(boss){$('bossName').textContent=boss.def.name;$('bossBar').style.width=(boss.hp/boss.max*100)+'%'}
  if(renderer.xr.isPresenting)drawWrist(prompt);
}
const mmc=$('mini').getContext('2d');
function drawMini(){
  const x=mmc,S2=180;x.clearRect(0,0,S2,S2);x.save();x.beginPath();x.arc(S2/2,S2/2,S2/2-2,0,TAU);x.clip();x.fillStyle='#0a1a2a';x.fillRect(0,0,S2,S2);
  if(area.id==='world'){if(!mapImg)buildMapImg();const E=WR+40,z=4,k=S2*z/(2*E);x.globalAlpha=.8;x.drawImage(mapImg,S2/2-(me.x+E)*k,S2/2-(me.z+E)*k,S2*z,S2*z);x.globalAlpha=1;x.fillStyle='rgba(20,70,120,.3)';x.fillRect(0,0,S2,S2);
    for(const e of area.ents){if(!e.alive)continue;const dx=(e.g.position.x-me.x)*k,dz=(e.g.position.z-me.z)*k;if(Math.abs(dx)>S2/2||Math.abs(dz)>S2/2)continue;x.fillStyle=e.remote?'#5ad8ff':e.team==='mon'?(e.def.boss?'#ff2a1a':'#ff6a5a'):e.team==='ally'?'#5ad8ff':'rgba(255,255,255,.6)';x.beginPath();x.arc(S2/2+dx,S2/2+dz,e.def.boss||e.remote?5:2.5,0,TAU);x.fill()}
    for(const n of Object.values(npcs)){const dx=(n.g.position.x-me.x)*k,dz=(n.g.position.z-me.z)*k;x.fillStyle='#ffd08a';x.beginPath();x.arc(S2/2+dx,S2/2+dz,3,0,TAU);x.fill()}
    const tq=questTarget();if(tq){let dx=(tq.x-me.x)*k,dz=(tq.z-me.z)*k;const l=Math.hypot(dx,dz);if(l>S2/2-10){dx*=(S2/2-10)/l;dz*=(S2/2-10)/l}x.strokeStyle=OR;x.lineWidth=3;x.beginPath();x.arc(S2/2+dx,S2/2+dz,6,0,TAU);x.stroke()}}
  else{const d=area.d,c=7,N=d.N,ox=S2/2-(me.x/d.C+N/2)*c,oy=S2/2-(me.z/d.C+N/2)*c;x.fillStyle='rgba(120,210,255,.35)';
    for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(d.grid[j*N+i])x.fillRect(ox+i*c,oy+j*c,c+.5,c+.5);
    for(const e of area.ents)if(e.alive&&e.team==='mon'&&!e.remote){x.fillStyle=e.def.boss?'#ff2a1a':'#ff6a5a';x.beginPath();x.arc(ox+(e.g.position.x/d.C+N/2)*c,oy+(e.g.position.z/d.C+N/2)*c,e.def.boss?5:2.5,0,TAU);x.fill()}
    x.fillStyle='#6ad8ff';x.fillRect(ox+(d.exit.x/d.C+N/2)*c-4,oy+(d.exit.z/d.C+N/2)*c-4,8,8)}
  arrow(x,S2/2,S2/2,OR);x.restore();
}

// ================= entrées =================
const keys={};
addEventListener('keydown',e=>{
  if(!started)return;
  if(e.code==='Tab'||e.code==='KeyM'||e.code==='KeyK'){e.preventDefault();toggleMenu();return}
  if(e.code==='Escape'&&menuOpen){toggleMenu(false);return}
  if(menuOpen)return;
  keys[e.code]=true;
  if(e.code==='Space'){e.preventDefault();if(jumpY<=.001&&!renderer.xr.isPresenting)vy=5.5}
  if(e.repeat)return;
  if(e.code==='KeyE'||e.code==='Enter')interact();
  const sk={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Numpad1:0,Numpad2:1,Numpad3:2,Numpad4:3}[e.code];if(sk!=null)useSkill(sk);
  if(e.code==='Digit5'||e.code==='Numpad5')useSpecial();
  if(e.code==='KeyG')useRace();if(e.code==='KeyF')useClan();if(e.code==='KeyT')useEveil();
  if(e.code==='KeyR')usePotion();
  if(e.code==='KeyC'){ACC.view=ACC.view===3?1:3;saveAcc();placeWeapons();toast(ACC.view===3?'Vue à la 3e personne':'Vue à la 1re personne')}
});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
const cv=renderer.domElement;let drag=null,locked=false,mouseDown=false;
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv});
function tryLock(){try{const r=cv.requestPointerLock?.();r?.catch?.(()=>{})}catch(e){}}
cv.addEventListener('pointerdown',e=>{
  if(!started||renderer.xr.isPresenting||menuOpen)return;audio();
  if(e.pointerType==='touch'){drag={id:e.pointerId,x:e.clientX,y:e.clientY,touch:true,moved:0};return}
  if(locked){if(e.button===0){if(dlg)nextDlg();else{mouseDown=true;basicAttack()}}if(e.button===2)useSkill(0);return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};
});
cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointermove',e=>{
  if(locked&&e.pointerType==='mouse'){look(e.movementX,e.movementY);return}
  if(drag&&drag.id===e.pointerId){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);look(dx*(drag.touch?1.4:1),dy*(drag.touch?1.4:1))}
});
addEventListener('pointerup',e=>{mouseDown=false;if(drag&&drag.id===e.pointerId){if(!drag.touch&&drag.moved<6){if(dlg)nextDlg();else basicAttack();tryLock()}drag=null}});
function look(dx,dy){P.yaw-=dx*.0026;pitch=clamp(pitch-dy*.0026,view3()?-1:-1.35,view3()?.9:1.35)}
const coarse=matchMedia('(pointer:coarse)').matches;
const touchMove={x:0,y:0};
if(coarse){document.body.classList.add('touch');
  const joy=$('joy'),knob=$('knob');let jid=null;
  const upd=e=>{const r=joy.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const l=Math.hypot(x,y),m=50;if(l>m){x*=m/l;y*=m/l}knob.style.transform=`translate(${x}px,${y}px)`;touchMove.x=x/m;touchMove.y=y/m};
  joy.addEventListener('pointerdown',e=>{jid=e.pointerId;joy.setPointerCapture(jid);upd(e)});joy.addEventListener('pointermove',e=>{if(e.pointerId===jid)upd(e)});
  const end=()=>{jid=null;touchMove.x=touchMove.y=0;knob.style.transform=''};joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);
  $('tAtk').addEventListener('click',()=>{if(dlg)nextDlg();else basicAttack()});$('tAct').addEventListener('click',interact);$('tJump').addEventListener('click',()=>{if(jumpY<=.001)vy=5.5});
}
$('menuBtn').addEventListener('click',e=>{e.stopPropagation();if(started)toggleMenu()});
$('vrBtn').addEventListener('click',e=>{e.stopPropagation();enterVR()});
$('dlg').addEventListener('click',()=>nextDlg());

// ================= déplacement du joueur =================
function movePlayer(dt){
  const vr=renderer.xr.isPresenting;let fx=0,fz=0;
  if(!vr){
    if(!menuOpen){if(keys.KeyW||keys.ArrowUp)fz+=1;if(keys.KeyS||keys.ArrowDown)fz-=1;if(keys.KeyA||keys.ArrowLeft)fx-=1;if(keys.KeyD||keys.ArrowRight)fx+=1}
    fx+=touchMove.x;fz-=touchMove.y;rig.rotation.y=P.yaw;
  }else{fx=vrMove.x;fz=-vrMove.y}
  let l=Math.hypot(fx,fz);
  const head=vr?camPos(V3()):V3(rig.position.x,0,rig.position.z),ox=rig.position.x-head.x,oz=rig.position.z-head.z;const prevHead=head.clone();
  const sprint=vr?l>.95:(keys.ShiftLeft||keys.ShiftRight);
  let px=head.x,pz=head.z;
  if(dash){dash.t-=dt;const step=dash.speed*dt;px+=dash.dir.x*step;pz+=dash.dir.z*step;if(Math.random()<.6)burst(V3(px,me.y-.8,pz),0xdff6ff,2,1,0,.3);
    if(dash.charge)for(const e of area.ents){if(!e.alive||e.team!=='mon'||dash.hit.has(e))continue;if(Math.hypot(e.g.position.x-px,e.g.position.z-pz)<2.2+e.def.r*e.sc){dash.hit.add(e);e.hitCd=0;playerHit(e,dash.mult||1.7,me,{kb:3,stun:1});slash(center(e),yawOf(dash.dir),0xffffff,2,0,.2)}}
    if(dash.t<=0)dash=null;l=0}
  if(l>.05){if(l>1){fx/=l;fz/=l}
    const sp=S.speed*(sprint?1.55:1)*(P.slowT>0?.5:1)*(B.haste>0?2:1)*(B.surp>0?1.5:1)*(B.eveil>0?1.3:1);
    let fwX,fwZ;if(vr){const d=camera.getWorldDirection(V3());d.y=0;d.normalize();fwX=d.x;fwZ=d.z}else{fwX=-Math.sin(P.yaw);fwZ=-Math.cos(P.yaw)}
    px+=(fwX*fz+(-fwZ)*fx)*sp*dt;pz+=(fwZ*fz+fwX*fx)*sp*dt;walkPh+=dt*sp*1.6;walkAmt=Math.min(1,walkAmt+dt*4);curSpd=sp}else{walkAmt=Math.max(0,walkAmt-dt*4);curSpd=dash?dash.speed:0}
  if(area.id==='world'){[px,pz]=pushOut(px,pz,.4);if(H(px,pz)<WATER_Y-.7&&Math.hypot(px-LAKE.x,pz-LAKE.z)<LAKE.r+45){px=prevHead.x;pz=prevHead.z}const d=Math.hypot(px,pz);if(d>WR-8){px*=(WR-8)/d;pz*=(WR-8)/d}}
  else{const W=area.d.walkR;if(!W(px,pz,.35)){if(W(px,prevHead.z,.35))pz=prevHead.z;else if(W(prevHead.x,pz,.35))px=prevHead.x;else{px=prevHead.x;pz=prevHead.z}}}
  rig.position.x=px+ox;rig.position.z=pz+oz;
  vy-=15*dt;const wasAir=jumpY>0;jumpY=Math.max(0,jumpY+vy*dt);if(jumpY===0){vy=Math.max(vy,0);if(wasAir&&airSlam){airSlam=false;angelSlam()}}
  rig.position.y=ground(area,px,pz)+(vr?0:jumpY);
}
let curSpd=0;

// ================= créatures =================
function updEnt(e,dt,T){
  if(e.remote)return;
  const d=e.def,gp=e.g.position,dx=me.x-gp.x,dz=me.z-gp.z,distP=Math.hypot(dx,dz);
  const far=distP>(area.id==='world'?Q.ent:60);e.g.visible=!far;if(far&&e.team!=='ally'&&!d.boss)return;
  if(e.poison){e.poison.t-=dt;e.pt=(e.pt||0)+dt;if(e.pt>.5){e.pt=0;dmgEnt(e,e.poison.dps*.5,null,{noCd:1,kb:0});burst(center(e),0x6aff4a,6,1.5,-1,.5)}if(e.poison&&e.poison.t<=0)e.poison=null}
  if(!e.alive)return;
  e.stun-=dt;e.atkCd-=dt;e.hitCd-=dt;e.t-=dt;
  if(e.team==='ally'){e.life-=dt;if(e.life<=0){kill(e);return}}
  let want=e.dir,spd=0;
  const wander=()=>{if(e.t<=0){e.moving=Math.random()<.55;e.dir=rnd(0,TAU);e.t=rnd(1.5,4.5)}want=e.dir;spd=e.moving?(d.speed||3)*.3:0};
  if(e.stun>0||d.dummy){spd=0}
  else if(e.team==='ani'){if(distP<(d.calm?5:10)&&started){want=Math.atan2(-dx,-dz);spd=d.speed*1.5}else wander()}
  else{
    let tgt=null,td=d.aggro*(night>.5&&e.kind==='loup'?1.4:1);
    if(e.team==='mon'){
      if(dead<=0&&B.invis<=0&&!inVillage(me)&&distP<td&&started){tgt=PLAYER;td=distP}
      for(const a of area.ents)if(a.alive&&a.team==='ally'){const dd=a.g.position.distanceTo(gp);if(dd<td){td=dd;tgt=a}}
    }else{
      for(const a of area.ents)if(a.alive&&a.team==='mon'&&!a.remote){const dd=a.g.position.distanceTo(gp);if(dd<td&&a.g.position.distanceTo(me)<26){td=dd;tgt=a}}
    }
    if(tgt){
      const tp=tgt===PLAYER?me:tgt.g.position,tdx=tp.x-gp.x,tdz=tp.z-gp.z,tdist=Math.hypot(tdx,tdz),tr=tgt===PLAYER?.4:tgt.def.r*tgt.sc;
      want=Math.atan2(tdx,tdz);
      if(d.ranged&&tdist<d.ranged.range&&!(e.kind==='dragon'&&!e.fly)){spd=tdist<d.ranged.range*.35?-d.speed*.6:0;
        if(e.atkCd<=0){e.atkCd=d.ranged.cd*rnd(.8,1.2);e.lunge=.3;e.breath=.5;const o=center(e).add(V3(0,.4*e.sc,0)),aimP=tgt===PLAYER?V3(me.x,me.y-.4,me.z):center(tgt);
          if(e.kind==='dragon')o.copy(e.head.getWorldPosition(V3()));
          const v=aimP.sub(o).normalize().multiplyScalar(d.ranged.speed);const k=d.ranged.kind;
          shoot(k==='arrow'?'arrowE':k==='fire'?'fire':'orb',o,v,{team:'e',dmg:d.dmg,col:d.ranged.col,r:.4,aoe:k==='fire'?3:0,trail:k==='orb'?0xb04aff:k==='fire'?0xff8a2a:0});snd(k==='fire'?120:k==='orb'?250:400,.2,'sawtooth',.03,80)}}
      else if(tdist>d.reach*.85+tr){spd=d.speed*(e.slow>0?.5:1)}
      if(tdist<d.reach+tr&&e.atkCd<=0&&(!d.ranged||e.kind==='dragon')){e.atkCd=d.boss?1.5:1.25;e.lunge=.3;if(tgt===PLAYER)hurtPlayer(d.dmg);else dmgEnt(tgt,d.dmg*(e.team==='ally'?S.summon:1),gp,{kb:.5,noCd:1});noiseSnd(.08,.05,600)}
      if(d.ranged&&e.kind!=='dragon'&&tdist<d.reach+tr&&e.atkCd<=0){e.atkCd=1.4;e.lunge=.3;if(tgt===PLAYER)hurtPlayer(d.dmg*.8);else dmgEnt(tgt,d.dmg,gp,{noCd:1})}
      if(d.boss)bossAbility(e,dt,tgt,tdist);
    }else if(e.team==='ally'){const fd=Math.hypot(me.x-gp.x,me.z-gp.z);if(fd>3.5){want=Math.atan2(me.x-gp.x,me.z-gp.z);spd=d.speed*(fd>10?1.3:.8)}}
    else{const hd=Math.hypot(gp.x-e.home.x,gp.z-e.home.z);if(hd>(d.boss?14:32)){want=Math.atan2(e.home.x-gp.x,e.home.z-gp.z);spd=d.speed*.6}else wander()}
  }
  let da=((want-e.g.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI;e.g.rotation.y+=da*Math.min(1,dt*7);
  let nx=gp.x+Math.sin(want)*spd*dt+e.kb.x*dt,nz=gp.z+Math.cos(want)*spd*dt+e.kb.z*dt;e.kb.multiplyScalar(Math.max(0,1-dt*6));
  if(area.id==='world'){[nx,nz]=pushOut(nx,nz,d.r*.6*e.sc);if(H(nx,nz)<WATER_Y-.2&&Math.hypot(nx-LAKE.x,nz-LAKE.z)<LAKE.r+45){nx=gp.x;nz=gp.z;e.dir+=Math.PI}
    if(e.team==='mon'&&!d.dummy&&Math.hypot(nx,nz)<38){const a=Math.atan2(nx,nz);nx=Math.sin(a)*38;nz=Math.cos(a)*38}
    const r=Math.hypot(nx,nz);if(r>WR-12){nx*=(WR-12)/r;nz*=(WR-12)/r;e.dir+=Math.PI}gp.x=nx;gp.z=nz}
  else{const rr=Math.min(.45,d.r*e.sc*.5);if(area.d.walkR(nx,gp.z,rr))gp.x=nx;if(area.d.walkR(gp.x,nz,rr))gp.z=nz}
  e.spd=lerp(e.spd,Math.abs(spd)+e.kb.length()*.2,.2);e.breath=Math.max(0,(e.breath||0)-dt);
  e.yOff=0;e.anim?.(e,T+e.ph,e.spd);
  gp.y=ground(area,gp.x,gp.z)+(d.fly?d.fly+Math.sin(T*3+e.ph)*.4:0)+e.yOff;
  const ph=T*(3+e.spd*1.4)+e.ph,amp=Math.min(1,e.spd/2)*.6;
  e.legs.forEach((l,i)=>l.rotation.x=Math.sin(ph+(i%2?Math.PI:0)+(i>1?Math.PI:0))*amp);
  if(e.arms.length){e.lunge=Math.max(0,(e.lunge||0)-dt);const lu=Math.sin(e.lunge/.3*Math.PI)*(e.lunge>0?1:0);e.arms[0].rotation.x=-Math.sin(ph)*amp*.6;e.arms[1].rotation.x=Math.sin(ph)*amp*.6-lu*1.6}
  if(e.flash>0||e.stun>0||e.frozen){e.flash-=dt;const fl=e.flash>0,fr=e.stun>0&&e.frozen;if(!(e.stun>0))e.frozen=false;
    for(const m of e.mats){if(fl){m.emissive.setHex(0xaa1111);m.emissiveIntensity=1}else if(fr){m.emissive.setHex(0x3a8aff);m.emissiveIntensity=.8}else{m.emissive.setHex(m.userData.e0);m.emissiveIntensity=m.userData.ei}}}
  if(e.bar?.visible){e.fg.scale.x=Math.max(0,e.hp/e.max);e.bar.quaternion.copy(e.g.getWorldQuaternion(_q).invert().multiply(camQ))}
}
const camQ=new THREE.Quaternion();
function bossAbility(e,dt,tgt,tdist){
  e.ab-=dt;e.ab2-=dt;const gp=e.g.position;
  if(e.kind==='reine'){
    if(e.ab<=0){e.ab=10;for(let k=0;k<2;k++){const a=Math.random()*TAU,x=gp.x+Math.cos(a)*3,z=gp.z+Math.sin(a)*3;if(area.d.walkR(x,z,.4))spawn('araignee',x,z,area)}snd(180,.4,'sawtooth',.05,90)}
    if(e.ab2<=0&&tgt===PLAYER){e.ab2=5;const o=center(e).add(V3(0,1,0)),v=V3(me.x,me.y-.5,me.z).sub(o).normalize().multiplyScalar(18);shoot('web',o,v,{team:'e',dmg:8,slow:1,col:0xffffff,r:.5,face:false})}
  }else if(e.kind==='roi'){
    if(e.ab<=0&&tdist<9){e.ab=7;const p=V3(gp.x,gp.y+.2,gp.z);ring(p,0xff8a3a,6.5,.5,.2);burst(p,0x8a6a4a,80,8,12);SFX.boom();shakeT=.4;if(Math.hypot(me.x-gp.x,me.z-gp.z)<6.5)hurtPlayer(30)}
    if(!e.called&&e.hp<e.max*.5){e.called=1;for(let k=0;k<3;k++){const [x,z]=randomSpot('camp');spawn(k?'gobelin':'gobarcher',x,z,area,{zone:'camp'})}toast('Le Roi Gobelin appelle sa garde !')}
  }else if(e.kind==='liche'){
    if(e.ab<=0){e.ab=12;for(let k=0;k<2;k++){const a=Math.random()*TAU,x=gp.x+Math.cos(a)*3,z=gp.z+Math.sin(a)*3;if(area.d.walkR(x,z,.4)){spawn('squelette',x,z,area);burst(V3(x,.5,z),0xb04aff,30,3,-2)}}SFX.dark()}
    if(e.ab2<=0){e.ab2=8;const room=area.d.rooms[area.d.rooms.length-1],c=room.cells[Math.floor(Math.random()*room.cells.length)];burst(center(e),0xb04aff,50,4,-1);gp.x=c.x;gp.z=c.z;burst(center(e),0xb04aff,50,4,-1);snd(1200,.3,'sine',.05,300)}
  }else if(e.kind==='dragon'){
    if(e.ab<=0){e.ab=e.fly?9:11;e.fly=!e.fly;if(!e.fly){const p=V3(gp.x,ground(area,gp.x,gp.z)+.2,gp.z);ring(p,0xff6a1a,9,.6,.3);burst(p,0x8a6a4a,120,10,12);SFX.boom();shakeT=.7;if(Math.hypot(me.x-gp.x,me.z-gp.z)<8)hurtPlayer(35)}else{sweep(1,.12,100,600,0,1);toast('Vharzul prend son envol !')}}
    if(e.ab2<=0&&!e.fly&&tdist<10){e.ab2=4;e.breath=.8;const f=V3(Math.sin(e.g.rotation.y),0,Math.cos(e.g.rotation.y)),o=e.head.getWorldPosition(V3());
      for(let k=0;k<14;k++)after(k*.04,()=>burst(o.clone().addScaledVector(f,k*.6),0xff6a1a,8,2,-1,.6));SFX.boom();
      const to=V3(me.x-gp.x,0,me.z-gp.z);if(to.length()<12&&to.normalize().dot(f)>.6)hurtPlayer(28)}
  }
}

// ================= marqueur de quête =================
const marker=new THREE.Group();{const m=new THREE.Mesh(new THREE.OctahedronGeometry(.35),new THREE.MeshBasicMaterial({color:0xf39c12,fog:false}));m.scale.y=1.6;marker.add(m)}scene.add(marker);

// ================= qualité et fluidité =================
const Q={ent:100,grassR:40};
function applyQuality(){
  if(!ACC.quality)ACC.quality=coarse?'bas':'moyen';
  const vr=renderer.xr.isPresenting,q=vr?'bas':ACC.quality;
  basePR={bas:1,moyen:1.25,haut:Math.min(devicePixelRatio,1.75)}[q];if(!vr){renderer.setPixelRatio(basePR);curPR=basePR}
  sun.castShadow=q!=='bas'&&!vr;sun.shadow.mapSize.set(q==='haut'?2048:1024,q==='haut'?2048:1024);sun.shadow.map?.dispose();sun.shadow.map=null;
  Q.ent={bas:75,moyen:95,haut:115}[q];Q.grassR=vr?24:{bas:24,moyen:34,haut:42}[q];grass.visible=true;
  if(area.id==='world'){scene.fog.near={bas:50,moyen:70,haut:90}[q];scene.fog.far={bas:230,moyen:300,haut:370}[q]}
  updateGrass(me.x,me.z,Q.grassR,true);
}
let basePR=1,curPR=1,frameAcc=0,frameN=0,frameIdx=0;
function dynRes(dt){if(renderer.xr.isPresenting)return;frameAcc+=dt;frameN++;if(frameAcc<1.5)return;const avg=frameAcc/frameN;frameAcc=0;frameN=0;
  if(avg>.026&&curPR>.6){curPR=Math.max(.6,curPR-.1);renderer.setPixelRatio(curPR)}else if(avg<.015&&curPR<basePR){curPR=Math.min(basePR,curPR+.05);renderer.setPixelRatio(curPR)}}
renderer.shadowMap.autoUpdate=false;

// ================= sauvegarde, emplacements, création =================
function snapshotP(){const s={...P};if(area.id!=='world'){const d=caveDoors[area.id];s.x=d.x;s.z=d.z+5}else{s.x=rig.position.x;s.z=rig.position.z}s.area='world';return s}
function save(){if(!started)return;lsSet(slotKey(P.slot),snapshotP())}
window.claude?.hot?.snapshot(()=>({slot:P.slot,started}));
let sel={race:'humain',clan:'nel',cls:'guerrier',look:{skin:0xe0b090,hair:0,hairC:0x3a2a1a,outfit:0x5a6a8a,height:1,eyes:0x3a5a7a},name:'',slot:0};
const SKINS=[0xf4d0b0,0xe0b090,0xc8906a,0x9a6a48,0x6a4630,0x4a3020],HAIRC=[0x1a1410,0x3a2a1a,0x7a4a2a,0xd8b070,0xe8e8e0,0xc83a2a,0x3a6ad8,0xe86ab8],OUTF=[0x5a6a8a,0x8a2a2a,0x2a6a3a,0x4a3a6a,0x2a2a32,0xd8c8a0,0x2a8a9a,0xb8762a];
const unlocked=(kind,k,o)=>!o.hidden||ACC[kind][k];
function renderSlots(){
  const w=$('slotList');w.innerHTML='';
  for(let i=0;i<3;i++){const s=lsGet(slotKey(i));const b=document.createElement('div');b.className='slot';
    if(s&&s.lvl){b.innerHTML=`<div><b>${esc(s.name||'Héros')}</b><span>${esc(RACES[s.race]?.name||'')} · clan ${esc(CLANS[s.clan]?.name||'')} · ${esc(CLASSES[s.cls]?.name||'')} · niveau ${+s.lvl}</span></div><div class="row"><button class="play">Jouer</button><button class="playvr">Jouer en VR</button><button class="del">Supprimer</button></div>`;
      b.querySelector('.play').onclick=()=>playSlot(i,false);b.querySelector('.playvr').onclick=()=>playSlot(i,true);
      const del=b.querySelector('.del');del.onclick=()=>{if(del.dataset.c){try{localStorage.removeItem(slotKey(i))}catch(e){}renderSlots()}else{del.dataset.c=1;del.textContent='Confirmer la suppression'}}}
    else{b.classList.add('empty');b.innerHTML=`<div><b>Emplacement ${i+1}</b><span>Libre</span></div><div class="row"><button class="play">Créer un personnage</button></div>`;b.querySelector('.play').onclick=()=>openCreate(i)}
    w.appendChild(b)}
}
function playSlot(i,vr){const s=lsGet(slotKey(i));if(!s)return;P=Object.assign(P0(),s);P.slot=i;begin(false);if(vr)enterVR()}
function chips(elId,order,defs,kind,key){
  const el=$(elId);el.innerHTML='';
  for(const k of order){const o=defs[k],ok=unlocked(kind,k,o),b=document.createElement('button');b.className='chip'+(sel[key]===k?' on':'')+(ok?'':' locked');
    b.innerHTML=`<b>${ok?esc(o.name):'??? '+(o.hidden?'(secret)':'')}</b><span>${esc(ok?o.desc:(o.unlock||o.hint||'Secret'))}</span>`;
    if(ok)b.onclick=()=>{sel[key]=k;renderCreate()};el.appendChild(b)}
}
function swatches(elId,list,field){const el=$(elId);el.innerHTML='';list.forEach(c=>{const b=document.createElement('button');b.className='sw'+(sel.look[field]===c?' on':'');b.style.background='#'+c.toString(16).padStart(6,'0');b.setAttribute('aria-label','Couleur');b.onclick=()=>{sel.look[field]=c;renderCreate()};el.appendChild(b)})}
function renderCreate(){
  chips('raceList',RACE_ORDER,RACES,'races','race');chips('clanList',CLAN_ORDER,CLANS,'clans','clan');
  chips('clsList',CLASS_ORDER,Object.fromEntries(CLASS_ORDER.map(k=>[k,{...CLASSES[k],unlock:CLASSES[k].hint}])),'classes','cls');
  swatches('skinList',SKINS,'skin');swatches('hairCList',HAIRC,'hairC');swatches('outList',OUTF,'outfit');
  const hs=$('hairList');hs.innerHTML='';MD.HAIR_STYLES.forEach((n,i)=>{const b=document.createElement('button');b.className='chip mini'+(sel.look.hair===i?' on':'');b.textContent=n;b.onclick=()=>{sel.look.hair=i;renderCreate()};hs.appendChild(b)});
  $('summary').textContent=`${RACES[sel.race].name} · clan ${CLANS[sel.clan].name} · ${CLASSES[sel.cls].name}`;
  buildPreview();
}
let preview=null;
function buildPreview(){if(preview)scene.remove(preview.g);preview=MD.avatar({race:RACES[sel.race],cls:sel.cls,look:sel.look,clanColor:parseInt(CLANS[sel.clan].color.slice(1),16)});preview.g.position.set(2.4,H(2.4,27.5),27.5);scene.add(preview.g)}
function openCreate(i){sel.slot=i;sel.name='';$('pname_in').value='';$('slotsView').hidden=true;$('createView').hidden=false;renderCreate()}
$('backSlots').onclick=()=>{$('createView').hidden=true;$('slotsView').hidden=false;if(preview){scene.remove(preview.g);preview=null}};
$('height').oninput=e=>{sel.look.height=+e.target.value;buildPreview()};
$('roll').onclick=()=>{
  const pick=(order,defs,kind)=>{const hid=order.filter(k=>defs[k].hidden),norm=order.filter(k=>!defs[k].hidden);for(const k of hid)if(Math.random()<.025){ACC[kind][k]=1;saveAcc();return k}return norm[Math.floor(Math.random()*norm.length)]};
  sel.race=pick(RACE_ORDER,RACES,'races');sel.clan=pick(CLAN_ORDER,CLANS,'clans');
  if(RACES[sel.race].hidden||CLANS[sel.clan].hidden){$('rollMsg').textContent='Destin exceptionnel ! Tu as tiré un secret.';SFX.holy()}else{$('rollMsg').textContent='Le destin a parlé. (Chance de secret : 2,5 %)';SFX.magic(660)}
  renderCreate();
};
$('create').onclick=()=>{
  const name=($('pname_in').value||'').replace(/[^\p{L}\p{N} _'-]/gu,'').trim().slice(0,16)||'Héros';
  P=P0();Object.assign(P,{slot:sel.slot,name,race:sel.race,clan:sel.clan,cls:sel.cls,look:{...sel.look}});
  if(preview){scene.remove(preview.g);preview=null}begin(true);
};
$('createVR').onclick=()=>{$('create').onclick();enterVR()};
function begin(fresh){
  if(started)return;started=true;$('start').style.display='none';$('ui').style.display='block';audio();
  calcStats();if(fresh||P.hp<=1){P.hp=S.maxHp;P.mana=S.maxMana}
  rig.position.set(P.x,0,P.z);rig.rotation.y=P.yaw;
  if(P.items.lame){stoneGroup.remove(stoneGroup.userData.sword);stoneGroup.userData.light.intensity=0}
  for(const q of QUESTS)if(curStep(q))stepStart(q);
  buildAvatar();buildWeapons();buildSkillBar();applyQuality();
  banner(region(P.x,P.z));
  if(!Object.keys(P.quests).length)toast(`Bienvenue, ${P.name} ! Va parler à Bram l'Ancien, près du feu de camp (« ! » orange).`);
  if(!coarse&&!renderer.xr.isPresenting)tryLock();
  save();
}
calcStats();populateWorld();rig.position.set(0,0,31);renderSlots();

// ================= boucle principale =================
const clock=new THREE.Clock();let regT=0,saveT=15,miniT=0,npcT=0,grassT=0;
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05),T=clock.elapsedTime,vr=renderer.xr.isPresenting;frameIdx++;
  if(vr)vrInput();
  if(started&&dead<=0)movePlayer(dt);
  else if(!started){rig.rotation.y=0;camera.position.set(.6,1.3,0);camera.rotation.set(-.05,0,0);rig.position.set(0,H(0,31),31);if(preview){preview.g.rotation.y+=dt*.5;animHuman(preview,T,0,0,0,false)}}
  playerPos();camera.getWorldQuaternion(camQ);
  if(started)updateCamera(dt);
  if(dead>0){dead-=dt;if(dead<=0){if(pvpKiller){rig.position.set(POI.arene[0],0,POI.arene[1]+24)}else{if(area.id!=='world')leaveCave();rig.position.set(0,0,9)}pvpKiller=null;P.yaw=0;P.hp=S.maxHp;P.mana=S.maxMana;hudDirty=true}}
  invul-=dt;atkCd-=dt;shakeT=Math.max(0,shakeT-dt);P.slowT=(P.slowT||0)-dt;for(let i=0;i<4;i++)cds[i]-=dt;for(const k in cdx)cdx[k]-=dt;for(const k in B)if(k!=='rollShot')B[k]=Math.max(0,B[k]-dt);
  if(started&&dead<=0){P.mana=Math.min(S.maxMana,P.mana+S.mregen*dt);let rg=S.regen+(inVillage(me)?6:0)+(B.regenPal>0?S.maxHp*.03*S.heal:0)+(B.regenDru>0?S.maxHp*.5/6:0)+(B.eveil>0?S.maxHp*.01:0);if(rg)P.hp=Math.min(S.maxHp,P.hp+rg*dt);hudDirty=true}
  if((B.surp>0||B.eveil>0)&&Math.random()<.5)burst(V3(me.x+rnd(-.5,.5),me.y-1+rnd(0,1.5),me.z+rnd(-.5,.5)),B.surp>0?0xffd34a:(RACES[P.race].glow||0xffffff),1,1,-3,.6);
  if(mouseDown&&locked&&CLASSES[P.cls].atk!=='melee')basicAttack();
  // créatures (les lointaines sont mises à jour moins souvent)
  for(let i=0;i<area.ents.length;i++){const e=area.ents[i];if(!e.remote&&e.team!=='ally'&&!e.def.boss&&(i+frameIdx)%2&&e.g.position.distanceTo(me)>45)continue;updEnt(e,dt*((e.g.position.distanceTo(me)>45&&!e.def.boss&&e.team!=='ally')?2:1),T)}
  if(area.ents.some(e=>!e.alive))area.ents=area.ents.filter(e=>e.alive);
  for(let i=respawns.length-1;i>=0;i--){const r=respawns[i];r.t-=dt;if(r.t<=0){const [x,z]=randomSpot(r.zone);if(area.id!=='world'||Math.hypot(x-me.x,z-me.z)>45||r.zone==='arene'){respawns.splice(i,1);spawn(r.kind,x,z,areas.world,{zone:r.zone})}else r.t=5}}
  updProjs(dt);vrSwing(dt);syncNet(dt);
  // joueur : avatar
  if(avatar&&view3()){const air=jumpY>.05;animHuman(avatar,T,curSpd,swingR,castT,air);avatar.g.rotation.y=Math.PI;if(avatar.g.userData.head)avatar.g.userData.head.rotation.x=-pitch*.4}
  // PNJ
  if(area.id==='world'){npcT-=dt;const upd=npcT<=0;if(upd)npcT=.5;
    for(const n of Object.values(npcs)){const g=n.g,dx=me.x-g.position.x,dz=me.z-g.position.z,d=Math.hypot(dx,dz);
      if(d>Q.ent){g.visible=false;continue}g.visible=true;let moving=false;const talking=dlg?.n===n;
      if((n.route||n.def.wander)&&!talking&&d>3){
        if(n.wait>0)n.wait-=dt;else{if(!n.tgt||Math.hypot(g.position.x-n.tgt.x,g.position.z-n.tgt.z)<.6){if(n.route){n.ri=(n.ri+1)%n.route.length;n.tgt=V3(n.route[n.ri][0],0,n.route[n.ri][1]);n.wait=n.ri%2?2:0}else{const a=Math.random()*TAU,r=4+Math.random()*7;n.tgt=V3(Math.cos(a)*r,0,Math.sin(a)*r);n.wait=rnd(0,3)}}
          const w=V3(n.tgt.x-g.position.x,0,n.tgt.z-g.position.z);if(w.length()>.3){w.normalize();const sp=n.route?1.6:2.2;const [nx,nz]=pushOut(g.position.x+w.x*sp*dt,g.position.z+w.z*sp*dt,.3);g.position.x=nx;g.position.z=nz;
            let da=((Math.atan2(w.x,w.z)-g.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI;g.rotation.y+=da*.15;moving=true}}}
      if(!moving){const tgtY=d<7?Math.atan2(dx,dz):(n.home?Math.sin(T*.2+n.t)*.5:0);let da=((tgtY-g.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI;g.rotation.y+=da*.06}
      const ph=T*7+n.t;n.legs.forEach((l,i)=>l.rotation.x=moving?Math.sin(ph+i*Math.PI)*.5:l.rotation.x*.9);
      n.arms[0].rotation.x=moving?-Math.sin(ph)*.4:n.def.job==='forge'&&d>2.5?-1.2-Math.abs(Math.sin(T*3.2))*1.1:talking?-.4-Math.sin(T*4)*.35:Math.sin(T*1.2+n.t)*.05;
      n.arms[1].rotation.x=moving?Math.sin(ph)*.4:talking?-.2+Math.sin(T*3+1)*.2:n.arms[1].rotation.x*.95;
      if(n.def.job==='forge'&&d<25&&Math.floor(T*3.2/Math.PI)!==Math.floor((T-dt)*3.2/Math.PI)&&Math.sin(T*3.2)<0){snd(1800,.08,'square',.03*(1-d/25),1200);burst(V3(-5,H(-5,-10)+.9,-9.5),0xffa040,6,2,6,.4)}
      if(n.head){const hl=d<6&&!moving?clamp(((Math.atan2(dx,dz)-g.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI,-.8,.8):0;n.head.rotation.y+=(hl-n.head.rotation.y)*.1}
      g.children[0]&&(g.scale.y=(n.def.scale||1)*(1+Math.sin(T*1.6+n.t)*.006));
      g.position.y=H(g.position.x,g.position.z);if(n.def.ghost)g.position.y+=.3+Math.sin(T*1.4)*.1;
      if(upd){const st=npcState(n.id);n.mark.visible=!!st;if(st)n.mark.material=markTex[st]}
      if(n.mark.visible)n.mark.position.y=2.75+Math.sin(T*3)*.08}
  }
  if(dlg){const n=dlg.n;if(Math.hypot(me.x-n.g.position.x,me.z-n.g.position.z)>6)closeDlg(false);else if(dPanel.visible){dPanel.position.copy(n.g.position).setY(n.g.position.y+3.3*(n.def.scale||1));dPanel.rotation.set(0,Math.atan2(me.x-n.g.position.x,me.z-n.g.position.z),0)}}
  for(const p of area.pickups){p.m.rotation.y+=dt*1.5;if(Math.random()<.05)burst(V3(p.x,p.m.position.y+.6,p.z),p.item==='champi'?0x5ad8ff:p.item==='fleur'?0xaac8ff:0xffe08a,1,.6,-1,1)}
  if(area.id!=='world'){const sw=area.d.portal.userData.sw;sw.material.opacity=.45+Math.sin(T*3)*.12;if(Math.random()<.3)burst(V3(area.d.exit.x+rnd(-1,1),rnd(.3,3),area.d.exit.z),area.cfg.portal,1,.5,-1,1);for(const f of area.d.flames)f.scale.y=1+Math.sin(T*13+f.id)*.18}
  else{for(const f of worldFlames)f.scale.y=1+Math.sin(T*12+f.id)*.15;for(const L of fireLights)L.intensity=(L.userData.i0??=L.intensity)*(1+Math.sin(T*11+L.id)*.18);
    if(stoneGroup.userData.sword?.parent)stoneGroup.userData.light.intensity=6+Math.sin(T*2.5)*2}
  const tq=started?questTarget():null;marker.visible=!!tq&&!dlg;if(tq){marker.position.set(tq.x,ground(area,tq.x,tq.z)+tq.y+Math.sin(T*3)*.15,tq.z);marker.rotation.y+=dt*2;if(Math.hypot(tq.x-me.x,tq.z-me.z)<3.5)marker.visible=false;marker.scale.setScalar(1+Math.min(3,Math.hypot(tq.x-me.x,tq.z-me.z)/40))}
  dayNight(dt);updateFx(dt);updateParticles(dt);windU.value=T;
  water.material.normalMap.offset.set(T*.012,T*.008);
  if(area.id==='world'){grassT-=dt;if(grassT<=0){grassT=.3;updateGrass(me.x,me.z,Q.grassR)}}
  regT-=dt;if(regT<=0&&started){regT=.6;if(area.id==='world'){const r=region(me.x,me.z);if(r!==lastRegion){if(lastRegion)banner(r);lastRegion=r}}}
  animWeapons(dt);
  toastT-=dt;if(toastT<=0){const el=$('toast');if(toastQ.length){toastNow=toastQ.shift();el.textContent=toastNow;el.classList.add('show');toastT=2.8;hudDirty=true}else if(el.classList.contains('show')){el.classList.remove('show');toastNow='';hudDirty=true}}
  const it=started&&!menuOpen?interactTarget():null;
  if(started)updateHud(dt,it?.text);
  miniT-=dt;if(!vr&&miniT<=0&&started){miniT=.12;drawMini()}
  if(menuOpen&&vr)vrMenuPointer();
  if(menuOpen&&menuTab==='carte'&&!vr&&Math.floor(T*3)!==Math.floor((T-dt)*3))drawMenu();
  saveT-=dt;if(saveT<=0&&started){saveT=15;save()}
  dynRes(dt);
  if(sun.castShadow)renderer.shadowMap.needsUpdate=frameIdx%2===0;
  renderer.render(scene,camera);
});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const boot=d=>{if(d&&d.started){const s=lsGet(slotKey(d.slot|0));if(s){P=Object.assign(P0(),s);P.slot=d.slot|0;begin(false)}}};
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
updateEnv();
window.__eldor={scene,camera,rig,get P(){return P},areas,enterCave:i=>enterCave(i),toggleMenu,setTab:t=>{menuTab=t;drawMenu()},look:(y,p)=>{P.yaw=y;pitch=p},tp:(x,z)=>{rig.position.x=x;rig.position.z=z},setTime:t=>{P.time=t;envTimer=0},
  learn:()=>{for(const n of CLASSES[P.cls].tree)P.tree[n.id]=1;P.lvl=16;P.special=1;calcStats();buildSkillBar()},skill:i=>useSkill(i),special:useSpecial,race:useRace,clan:useClan,view:v=>{ACC.view=v;placeWeapons()},create:o=>{Object.assign(sel,o);renderCreate()}};
}

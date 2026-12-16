import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
export {THREE};

export const TAU=Math.PI*2,clamp=THREE.MathUtils.clamp,ss=THREE.MathUtils.smoothstep,lerp=THREE.MathUtils.lerp;
export const rnd=(a,b)=>a+Math.random()*(b-a);
let seed=1337;
export const sr=()=>(seed=(seed*16807)%2147483647,(seed-1)/2147483646);
export const setSeed=s=>{seed=(s|0)||1};
export const hash2=(x,z)=>{let h=(x*374761393+z*668265263)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967295};

// ---------- bruit de Perlin (avec période, pour les textures qui se répètent) ----------
const perm=new Uint8Array(512);
{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(sr()*(i+1)),t=p[i];p[i]=p[j];p[j]=t}for(let i=0;i<512;i++)perm[i]=p[i&255]}
const fade=t=>t*t*t*(t*(t*6-15)+10);
export function noise(x,y,per=256){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  const X0=((xi%per)+per)%per,Y0=((yi%per)+per)%per,X1=(X0+1)%per,Y1=(Y0+1)%per,u=fade(xf),v=fade(yf);
  const g=(X,Y,dx,dy)=>{const h=perm[perm[X&255]+(Y&255)];return (h&1?-dx:dx)+(h&2?-dy:dy)};
  const a=g(X0,Y0,xf,yf),b=g(X1,Y0,xf-1,yf),c=g(X0,Y1,xf,yf-1),d=g(X1,Y1,xf-1,yf-1);
  const ab=a+(b-a)*u;return ab+((c+(d-c)*u)-ab)*v;
}
export function fbm(x,y,o=4,per=0){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*noise(x*f,y*f,per?per*f:256);a*=.5;f*=2}return s}

// ---------- rendu ----------
export const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled=true;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;
export const scene=new THREE.Scene();
export const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.05,5000);
export const rig=new THREE.Group();rig.add(camera);scene.add(rig);camera.position.set(0,1.6,0);

export const sky=new Sky();sky.scale.setScalar(4000);scene.add(sky);
const su=sky.material.uniforms;su.turbidity.value=5;su.rayleigh.value=1.5;su.mieCoefficient.value=.004;su.mieDirectionalG.value=.82;
export const sunDir=new THREE.Vector3(0,1,0);
export const hemi=new THREE.HemisphereLight(0xcfe6ff,0x4d5a34,.9);scene.add(hemi);
export const sun=new THREE.DirectionalLight(0xfff0d8,2.6);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
{const c=sun.shadow.camera;c.left=-75;c.right=75;c.top=75;c.bottom=-75;c.near=20;c.far=500}
sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;
scene.add(sun,sun.target);
scene.fog=new THREE.Fog(0xbcd6e8,80,360);

const pmrem=new THREE.PMREMGenerator(renderer);
const envScene=new THREE.Scene(),envSky=new Sky();envSky.scale.setScalar(100);envScene.add(envSky);
let envRT=null;
export function setSun(elev,azim){
  sunDir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-elev),THREE.MathUtils.degToRad(azim));
  su.sunPosition.value.copy(sunDir);
}
export function updateEnv(){
  const u=envSky.material.uniforms;u.sunPosition.value.copy(sunDir).y=Math.max(sunDir.y,.05);
  for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])u[k].value=su[k].value;
  const rt=pmrem.fromScene(envScene,0,.1,1000);envRT?.dispose();envRT=rt;scene.environment=rt.texture;
}

// étoiles
export const stars=(()=>{
  const n=2500,p=new Float32Array(n*3),v=new THREE.Vector3();
  for(let i=0;i<n;i++){v.randomDirection();v.y=Math.abs(v.y)+.02;v.normalize().multiplyScalar(3000);p.set([v.x,v.y,v.z],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const s=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:4,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));
  s.frustumCulled=false;scene.add(s);return s;
})();

// ---------- textures procédurales ----------
export function canvasTex(size,draw,rep=1,srgb=true){
  const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
export function noiseTex(size,fn,rep=1,srgb=true){
  return canvasTex(size,(x,s)=>{const im=x.createImageData(s,s);for(let j=0;j<s;j++)for(let i=0;i<s;i++){const [r,g,b]=fn(i/s,j/s);const k=(j*s+i)*4;im.data[k]=r;im.data[k+1]=g;im.data[k+2]=b;im.data[k+3]=255}x.putImageData(im,0,0)},rep,srgb);
}
export function normalTex(size,hfn,strength=3,rep=1){
  const h=new Float32Array(size*size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++)h[j*size+i]=hfn(i/size,j/size);
  const d=new Uint8Array(size*size*4),at=(i,j)=>h[((j+size)%size)*size+((i+size)%size)];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let nx=(at(i-1,j)-at(i+1,j))*strength,ny=(at(i,j-1)-at(i,j+1))*strength,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
    const k=(j*size+i)*4;d[k]=(nx*.5+.5)*255;d[k+1]=(ny*.5+.5)*255;d[k+2]=(nz*.5+.5)*255;d[k+3]=255;
  }
  const t=new THREE.DataTexture(d,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}
export const TEX={};
{
  const P=8;
  TEX.groundDetail=noiseTex(256,(u,v)=>{const n=fbm(u*P,v*P,5,P)*.5+.5,g=200+n*55;return [g,g,g]},1,false);
  TEX.groundNormal=normalTex(256,(u,v)=>fbm(u*P,v*P,5,P)+fbm(u*32,v*32,2,32)*.3,2.2);
  TEX.rock=noiseTex(256,(u,v)=>{const n=fbm(u*6,v*6,5,6)*.5+.5,c=fbm(u*24,v*24,2,24)*.15;const g=150+(n+c)*80;return [g,g*.97,g*.92]},1);
  TEX.rockNormal=normalTex(256,(u,v)=>Math.abs(fbm(u*6,v*6,5,6))*1.3+fbm(u*20,v*20,2,20)*.3,4);
  TEX.water=normalTex(256,(u,v)=>fbm(u*4,v*4,4,4)+fbm(u*12,v*12,2,12)*.4,1.4);
  TEX.bark=noiseTex(128,(u,v)=>{const n=noise(u*4,v*28,4)*.5+.5+noise(u*16,v*64,16)*.2;const g=90+n*70;return [g,g*.8,g*.6]},1);
  TEX.birch=noiseTex(128,(u,v)=>{const n=noise(u*3,v*24,3);const d=n>.35?60:235;return [d,d,d*.97]},1);
  TEX.wood=noiseTex(128,(u,v)=>{const n=noise(u*2,v*40,2)*.5+.5;const g=110+n*80;return [g,g*.72,g*.45]},1);
  TEX.plaster=noiseTex(128,(u,v)=>{const n=fbm(u*8,v*8,4,8)*.5+.5;const g=205+n*40;return [g,g*.95,g*.85]},1);
  TEX.roof=canvasTex(128,(x,s)=>{x.fillStyle='#8a3b24';x.fillRect(0,0,s,s);for(let r=0;r<8;r++){for(let c=0;c<8;c++){const o=r%2?8:0;x.fillStyle=`hsl(${10+Math.random()*10},${45+Math.random()*15}%,${26+Math.random()*12}%)`;x.fillRect(c*16+o-1,r*16,15,14)}x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,r*16+13,s,3)}});
  TEX.stoneWall=canvasTex(128,(x,s)=>{x.fillStyle='#55524c';x.fillRect(0,0,s,s);for(let r=0;r<6;r++)for(let c=0;c<4;c++){const o=r%2?16:0;const g=120+Math.random()*50;x.fillStyle=`rgb(${g},${g*.97},${g*.9})`;x.fillRect(c*32+o+2-16,r*21+2,28,17);x.fillRect(c*32+o+2+112,r*21+2,28,17)}});
}

// ---------- particules ----------
const PN=2500,pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*3),pVel=new Float32Array(PN*3),pLife=new Float32Array(PN),pGrav=new Float32Array(PN);
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const dot=canvasTex(64,(x,s)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
const pts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.22,map:dot,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
pts.frustumCulled=false;scene.add(pts);
for(let i=0;i<PN;i++)pPos[i*3+1]=-9999;
let pNext=0;const _c=new THREE.Color(),_v=new THREE.Vector3();
export function burst(pos,col,n=30,spd=4,grav=8,life=.8){
  _c.set(col);
  for(let k=0;k<n;k++){const i=pNext;pNext=(pNext+1)%PN;_v.randomDirection().multiplyScalar(spd*(.3+Math.random()*.8));
    pPos[i*3]=pos.x;pPos[i*3+1]=pos.y;pPos[i*3+2]=pos.z;pVel[i*3]=_v.x;pVel[i*3+1]=_v.y;pVel[i*3+2]=_v.z;
    pCol[i*3]=_c.r;pCol[i*3+1]=_c.g;pCol[i*3+2]=_c.b;pLife[i]=life*(.5+Math.random()*.7);pGrav[i]=grav}
  pGeo.attributes.color.needsUpdate=true;
}
export function updateParticles(dt){
  for(let i=0;i<PN;i++){if(pLife[i]<=0)continue;pLife[i]-=dt;const j=i*3;pPos[j]+=pVel[j]*dt;pPos[j+1]+=pVel[j+1]*dt;pPos[j+2]+=pVel[j+2]*dt;pVel[j+1]-=pGrav[i]*dt;if(pLife[i]<=0)pPos[j+1]=-9999}
  pGeo.attributes.position.needsUpdate=true;
}

// effets d'anneau / colonne
const fx=[];
export function ring(pos,col,maxR,dur=.45,thick=.08){
  const m=new THREE.Mesh(new THREE.TorusGeometry(1,thick,6,64),new THREE.MeshBasicMaterial({color:col,transparent:true,fog:false,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.rotation.x=Math.PI/2;m.position.copy(pos);m.userData={t:0,dur,f:(m,k)=>{m.scale.setScalar(.2+k*maxR);m.material.opacity=1-k}};scene.add(m);fx.push(m);
}
export function pillar(pos,col,h=12,r=.8,dur=.7){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,20,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,fog:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));
  m.position.copy(pos);m.position.y+=h/2;m.userData={t:0,dur,f:(m,k)=>{m.scale.set(1-k*.7,1,1-k*.7);m.material.opacity=1-k}};scene.add(m);fx.push(m);
}
export function beam(a,b,col,dur=.25,w=.06){
  const d=b.clone().sub(a),l=d.length();
  const m=new THREE.Mesh(new THREE.CylinderGeometry(w,w,l,6,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,fog:false,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  m.userData={t:0,dur,f:(m,k)=>{m.material.opacity=1-k}};scene.add(m);fx.push(m);
}
export function updateFx(dt){
  for(let i=fx.length-1;i>=0;i--){const m=fx[i];m.userData.t+=dt;const k=Math.min(1,m.userData.t/m.userData.dur);m.userData.f(m,k);
    if(k>=1){scene.remove(m);m.geometry.dispose();m.material.dispose();fx.splice(i,1)}}
}

// ---------- sons ----------
let actx=null,master=null;
export function audio(){if(!actx){try{actx=new AudioContext();master=actx.createGain();master.gain.value=.8;master.connect(actx.destination)}catch(e){return null}}if(actx.state==='suspended')actx.resume();return actx}
export function snd(f,d=.12,type='square',vol=.06,slide=0,delay=0){
  const a=audio();if(!a)return;
  try{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+delay;
    o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.02)}catch(e){}
}
export function noiseSnd(d=.2,vol=.08,f=1200,delay=0){
  const a=audio();if(!a)return;
  try{const n=a.sampleRate*d,b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n);
    const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=f;g.gain.value=vol;
    s.connect(fl).connect(g).connect(master);s.start(a.currentTime+delay)}catch(e){}
}

// ---------- v3 : effets supplémentaires ----------
export function sweep(d=.25,vol=.08,f0=400,f1=3000,delay=0,q=2){
  const a=audio();if(!a)return;
  try{const n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);
    const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime+delay;s.buffer=b;fl.type='bandpass';fl.Q.value=q;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.value=vol;
    s.connect(fl).connect(g).connect(master);s.start(t)}catch(e){}
}
export const SFX={
  slash:()=>{sweep(.18,.12,600,4000);snd(180,.08,'triangle',.03,90)},
  heavy:()=>{sweep(.3,.16,300,2200);snd(90,.2,'sawtooth',.05,45)},
  hit:()=>{noiseSnd(.08,.12,900);snd(140,.1,'sine',.12,55)},
  crit:()=>{noiseSnd(.1,.14,2400);snd(1600,.12,'triangle',.05,600);snd(110,.15,'sine',.12,40)},
  boom:()=>{noiseSnd(.6,.2,180);snd(60,.7,'sine',.2,25);sweep(.5,.08,2000,200)},
  magic:(f=660)=>{[1,1.25,1.5,2].forEach((k,i)=>snd(f*k,.35,'sine',.045,f*k*1.01,i*.05));sweep(.4,.05,1200,5000)},
  thunder:()=>{noiseSnd(.9,.22,250);noiseSnd(.2,.15,3000);snd(45,.9,'sawtooth',.1,30)},
  dark:()=>{snd(110,.8,'sawtooth',.06,55);snd(165,.8,'sawtooth',.05,80);sweep(.8,.06,1500,150)},
  holy:()=>{[523,659,784,1047,1319].forEach((f,i)=>snd(f,.6,'sine',.05,0,i*.06))},
  whoosh:()=>sweep(.35,.1,200,1800,0,1),
  ui:()=>snd(880,.05,'sine',.04,1200)
};
export function slash(pos,yaw,col,r=2.6,tilt=0,dur=.28,arc=Math.PI*.9){
  const g=new THREE.RingGeometry(r*.72,r,40,1,-arc/2,arc);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  const piv=new THREE.Group();piv.position.copy(pos);piv.rotation.set(0,yaw,0);m.rotation.set(-Math.PI/2+tilt,0,Math.PI/2);piv.add(m);
  piv.userData={t:0,dur,f:(o,k)=>{m.material.opacity=(1-k)*.9;m.rotation.z=Math.PI/2+(k-.5)*.6;o.scale.setScalar(.85+k*.3)}};
  scene.add(piv);fx.push(piv);piv.geometry=g;piv.material=m.material;
}

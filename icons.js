// Petites icônes vectorielles dessinées sur canvas (barre de sorts, arbre de compétences)
export function drawIcon(x,key,cx,cy,s,col='#fff'){
  x.save();x.translate(cx,cy);x.scale(s/48,s/48);x.strokeStyle=col;x.fillStyle=col;x.lineWidth=3.2;x.lineCap='round';x.lineJoin='round';
  const P=(pts,close,fill)=>{x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));if(close)x.closePath();fill?x.fill():x.stroke()};
  const C=(a,b,r,fill)=>{x.beginPath();x.arc(a,b,r,0,Math.PI*2);fill?x.fill():x.stroke()};
  switch(key){
    case 'sword':P([[-14,14],[12,-12]]);P([[12,-12],[16,-16]]);P([[-8,4],[-4,8]]);P([[-18,18],[-14,14]]);P([[-12,2],[-2,12]]);break;
    case 'dagger':P([[-10,10],[10,-10]]);P([[-14,4],[-4,14]]);P([[10,-10],[14,-14]]);break;
    case 'staff':P([[-14,16],[10,-8]]);C(13,-11,6,true);break;
    case 'bow':x.beginPath();x.arc(-6,0,18,-1.2,1.2);x.stroke();P([[1,-17],[1,17]]);P([[-12,0],[16,0]]);P([[16,0],[11,-4]]);P([[16,0],[11,4]]);break;
    case 'spin':x.beginPath();x.arc(0,0,15,.3,Math.PI*1.7);x.stroke();P([[13,-9],[14,-2],[7,-4]]);x.beginPath();x.arc(0,0,7,Math.PI*.8,Math.PI*2.4);x.stroke();break;
    case 'heart':x.beginPath();x.moveTo(0,15);x.bezierCurveTo(-22,0,-12,-18,0,-6);x.bezierCurveTo(12,-18,22,0,0,15);x.fill();break;
    case 'fist':P([[-14,6],[0,-10],[14,6]]);P([[-14,16],[0,0],[14,16]]);break;
    case 'dash':P([[-18,-8],[-4,-8]]);P([[-20,0],[0,0]]);P([[-18,8],[-4,8]]);P([[4,-12],[16,0],[4,12]],false,false);break;
    case 'horn':P([[-16,-6],[-16,6],[2,14],[2,-14]],true,true);x.beginPath();x.arc(4,0,8,-.9,.9);x.stroke();x.beginPath();x.arc(4,0,15,-.8,.8);x.stroke();break;
    case 'quake':P([[-18,14],[18,14]]);P([[-2,-16],[4,-4],[-4,2],[3,13]]);P([[-14,8],[-10,0]]);P([[14,8],[10,0]]);break;
    case 'eye':x.beginPath();x.moveTo(-18,0);x.quadraticCurveTo(0,-16,18,0);x.quadraticCurveTo(0,16,-18,0);x.stroke();C(0,0,5,true);break;
    case 'wind':x.beginPath();x.moveTo(-18,-8);x.lineTo(8,-8);x.arc(8,-12,4,Math.PI/2,-Math.PI/2,true);x.stroke();x.beginPath();x.moveTo(-18,0);x.lineTo(14,0);x.stroke();x.beginPath();x.moveTo(-18,8);x.lineTo(4,8);x.arc(4,12,4,-Math.PI/2,Math.PI/2);x.stroke();break;
    case 'fan':for(let i=-2;i<=2;i++){const a=-Math.PI/2+i*.38;P([[0,16],[Math.cos(a)*20,16+Math.sin(a)*30]])}break;
    case 'drop':x.beginPath();x.moveTo(0,-18);x.bezierCurveTo(14,0,12,16,0,16);x.bezierCurveTo(-12,16,-14,0,0,-18);x.fill();break;
    case 'mask':x.beginPath();x.ellipse(0,0,18,11,0,0,Math.PI*2);x.fill();x.globalCompositeOperation='destination-out';C(-7,-1,4,true);C(7,-1,4,true);x.globalCompositeOperation='source-over';break;
    case 'fire':x.beginPath();x.moveTo(0,-18);x.bezierCurveTo(14,-4,14,10,0,16);x.bezierCurveTo(-14,10,-12,-2,-4,-8);x.bezierCurveTo(-4,0,0,2,2,0);x.bezierCurveTo(4,-6,2,-12,0,-18);x.fill();break;
    case 'star':{const p=[];for(let i=0;i<10;i++){const r=i%2?7:17,a=-Math.PI/2+i*Math.PI/5;p.push([Math.cos(a)*r,Math.sin(a)*r])}P(p,true,true);break}
    case 'snow':for(let i=0;i<3;i++){x.save();x.rotate(i*Math.PI/3);P([[0,-17],[0,17]]);P([[-5,-12],[0,-8],[5,-12]]);P([[-5,12],[0,8],[5,12]]);x.restore()}break;
    case 'bolt':P([[4,-18],[-10,2],[0,2],[-4,18],[10,-4],[0,-4]],true,true);break;
    case 'meteor':C(6,6,9,true);P([[-2,-2],[-16,-16]]);P([[4,-4],[-6,-18]]);P([[-4,4],[-18,-6]]);break;
    case 'rain':for(let i=0;i<5;i++){const a=-14+i*7;P([[a,-16+(i%2)*6],[a-4,2+(i%2)*6]]);P([[a-4,2+(i%2)*6],[a-7,-1+(i%2)*6]])}P([[-18,16],[18,16]]);break;
    case 'hammer':x.fillRect(-14,-16,28,12);P([[0,-4],[0,18]]);break;
    case 'shield':x.beginPath();x.moveTo(0,-17);x.lineTo(15,-11);x.quadraticCurveTo(14,8,0,17);x.quadraticCurveTo(-14,8,-15,-11);x.closePath();x.fill();break;
    case 'sun':C(0,0,8,true);for(let i=0;i<8;i++){const a=i*Math.PI/4;P([[Math.cos(a)*12,Math.sin(a)*12],[Math.cos(a)*18,Math.sin(a)*18]])}break;
    case 'skull':C(0,-3,13,true);x.fillRect(-7,6,14,10);x.globalCompositeOperation='destination-out';C(-5,-3,4,true);C(5,-3,4,true);x.fillRect(-1,10,2,6);x.globalCompositeOperation='source-over';break;
    case 'bone':P([[-10,10],[10,-10]]);C(-13,9,4,true);C(-9,13,4,true);C(13,-9,4,true);C(9,-13,4,true);break;
    case 'leaf':x.beginPath();x.moveTo(-14,14);x.quadraticCurveTo(-16,-14,16,-16);x.quadraticCurveTo(14,14,-14,14);x.fill();x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=2;P([[-12,12],[10,-10]]);break;
    case 'wolf':P([[-14,-16],[-6,-4],[6,-4],[14,-16],[12,4],[0,16],[-12,4]],true,true);break;
    case 'orb':C(0,0,10,true);x.beginPath();x.arc(0,0,16,0,Math.PI*2);x.globalAlpha=.4;x.stroke();x.globalAlpha=1;break;
    case 'potion':x.beginPath();x.moveTo(-5,-16);x.lineTo(5,-16);x.lineTo(5,-6);x.quadraticCurveTo(16,0,12,12);x.quadraticCurveTo(0,20,-12,12);x.quadraticCurveTo(-16,0,-5,-6);x.closePath();x.stroke();x.beginPath();x.moveTo(-12,4);x.quadraticCurveTo(0,0,12,4);x.quadraticCurveTo(10,14,0,15);x.quadraticCurveTo(-10,14,-12,4);x.fill();break;
    default:C(0,0,12,true);
  }
  x.restore();
}

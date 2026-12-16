// Multijoueur : présence partagée (salle « room » de l'artifact). Fonctionne pour les joueurs connectés à Claude
// qui ont accès à l'artifact. Sans salle disponible, le jeu reste jouable en solo.
export function createNet(){
  const st={room:null,peers:[],myPeer:null,ready:false,status:'Connexion…',last:0};
  (async()=>{
    try{
      const use=window.claude?.use;if(!use){st.status='Solo (multijoueur indisponible ici)';return}
      const r=await window.claude.use('room');
      if(!r){st.status='Solo (multijoueur indisponible pour ce compte)';return}
      st.room=r;st.ready=true;st.status='En ligne';
      r.onPeers(ch=>{st.peers=ch.peers;const m=ch.peers.find(p=>p.sameTab);if(m)st.myPeer=m.peer},e=>{st.status='Solo (salle fermée)';st.ready=false});
      r.onConnection?.(c=>{st.connected=c});
    }catch(e){st.status='Solo (multijoueur indisponible)'}
  })();
  st.send=(obj)=>{if(!st.ready)return;const now=performance.now();if(now-st.last<95)return;st.last=now;st.room.presence(obj).catch(()=>{})};
  return st;
}

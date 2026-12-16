// ================= classes =================
// type a = compétence active (dans l'ordre : touches 1, 2, 3, 4), p = passive (jusqu'à 3 rangs)
// x/y = position dans l'arbre (colonne 0-2, palier 0-2). Palier 1 : niv. 3, palier 2 : niv. 6.
export const CLASSES={
  guerrier:{name:'Guerrier',color:'#e8533a',desc:'Épée et bouclier. Encaisse les coups et frappe fort au corps à corps.',hp:150,mana:60,dmg:16,speed:5,atk:'melee',range:3.2,cd:.5,weapon:'epee',off:'bouclier',block:.2,
    tree:[
      {id:'tourbillon',name:'Tourbillon',type:'a',mana:20,cd:5,icon:'spin',x:0,y:0,desc:'Tu tournoies et frappes tous les ennemis autour de toi.'},
      {id:'robuste',name:'Robustesse',type:'p',max:3,icon:'heart',x:2,y:0,desc:'+15 % de vie maximale par rang.'},
      {id:'force',name:'Force',type:'p',max:3,icon:'fist',x:1,y:1,req:['tourbillon'],desc:'+10 % de dégâts par rang.'},
      {id:'charge',name:'Charge',type:'a',mana:18,cd:7,icon:'dash',x:0,y:1,req:['tourbillon'],desc:'Fonce droit devant et renverse les ennemis sur ton passage.'},
      {id:'cri',name:'Cri de guerre',type:'a',mana:25,cd:20,icon:'horn',x:2,y:1,req:['robuste'],desc:'Pendant 8 s : +50 % de dégâts et 30 % de dégâts subis en moins.'},
      {id:'seisme',name:'Frappe sismique',type:'a',mana:40,cd:16,icon:'quake',x:1,y:2,req:['charge','cri'],any:true,desc:'Ultime. Fracasse le sol : énormes dégâts et étourdit les ennemis proches.'}
    ]},
  assassin:{name:'Assassin',color:'#9a6aff',desc:'Deux dagues, des coups rapides et des critiques dévastateurs.',hp:100,mana:70,dmg:10,speed:6,atk:'melee',range:2.5,cd:.28,crit:.2,critMult:2.5,weapon:'dague',off:'dague',
    tree:[
      {id:'ombre',name:'Pas de l\'ombre',type:'a',mana:15,cd:6,icon:'dash',x:0,y:0,desc:'Te téléporte derrière l\'ennemi le plus proche et le frappe d\'un coup critique.'},
      {id:'critique',name:'Instinct',type:'p',max:3,icon:'eye',x:2,y:0,desc:'+8 % de chances de coup critique par rang.'},
      {id:'vitesse',name:'Agilité',type:'p',max:3,icon:'wind',x:1,y:1,req:['ombre'],desc:'+8 % de vitesse de déplacement et d\'attaque par rang.'},
      {id:'eventail',name:'Éventail de dagues',type:'a',mana:20,cd:5,icon:'fan',x:0,y:1,req:['ombre'],desc:'Lance 7 dagues en éventail devant toi.'},
      {id:'poison',name:'Lames empoisonnées',type:'a',mana:20,cd:14,icon:'drop',x:2,y:1,req:['critique'],desc:'Pendant 8 s, tes coups empoisonnent : dégâts continus pendant 4 s.'},
      {id:'voile',name:'Voile de nuit',type:'a',mana:35,cd:22,icon:'mask',x:1,y:2,req:['eventail','poison'],any:true,desc:'Ultime. Invisible 7 s : les monstres te perdent de vue et tes coups font double dégâts.'}
    ]},
  mage:{name:'Mage',color:'#4aa8ff',desc:'Bâton de cristal. Projectiles arcaniques et sorts de zone puissants.',hp:85,mana:140,dmg:13,speed:4.9,atk:'bolt',cd:.42,weapon:'baton-mage',
    tree:[
      {id:'feu',name:'Boule de feu',type:'a',mana:18,cd:1.5,icon:'fire',x:0,y:0,desc:'Projette une boule de feu qui explose au contact.'},
      {id:'sagesse',name:'Sagesse',type:'p',max:3,icon:'star',x:2,y:0,desc:'+25 de mana maximum et +20 % de régénération par rang.'},
      {id:'puissance',name:'Puissance arcanique',type:'p',max:3,icon:'fist',x:1,y:1,req:['feu'],desc:'+12 % de dégâts des sorts par rang.'},
      {id:'glace',name:'Nova de glace',type:'a',mana:28,cd:9,icon:'snow',x:0,y:1,req:['feu'],desc:'Gèle tous les ennemis proches pendant 3 s.'},
      {id:'eclair',name:'Éclair en chaîne',type:'a',mana:24,cd:4,icon:'bolt',x:2,y:1,req:['sagesse'],desc:'Un éclair frappe un ennemi puis rebondit sur 4 autres.'},
      {id:'meteore',name:'Météore',type:'a',mana:50,cd:18,icon:'meteor',x:1,y:2,req:['glace','eclair'],any:true,desc:'Ultime. Fait tomber un météore là où tu vises.'}
    ]},
  archer:{name:'Archer',color:'#5ac85a',desc:'Arc long. Tire de loin et garde les monstres à distance.',hp:100,mana:80,dmg:15,speed:5.4,atk:'arrow',cd:.55,crit:.1,weapon:'arc',
    tree:[
      {id:'multi',name:'Tir multiple',type:'a',mana:15,cd:3,icon:'fan',x:0,y:0,desc:'Tire 5 flèches en éventail.'},
      {id:'precision',name:'Précision',type:'p',max:3,icon:'eye',x:2,y:0,desc:'+7 % de critique et +8 % de dégâts par rang.'},
      {id:'agilite',name:'Pieds légers',type:'p',max:3,icon:'wind',x:1,y:1,req:['multi'],desc:'+8 % de vitesse de déplacement et de tir par rang.'},
      {id:'roulade',name:'Roulade',type:'a',mana:10,cd:4,icon:'dash',x:0,y:1,req:['multi'],desc:'Bondis en arrière. Ta prochaine flèche fait triple dégâts.'},
      {id:'explosive',name:'Flèche explosive',type:'a',mana:22,cd:5,icon:'fire',x:2,y:1,req:['precision'],desc:'Une flèche qui explose et brûle tout autour de l\'impact.'},
      {id:'pluie',name:'Pluie de flèches',type:'a',mana:40,cd:16,icon:'rain',x:1,y:2,req:['roulade','explosive'],any:true,desc:'Ultime. Une pluie de flèches s\'abat 4 s sur la zone visée.'}
    ]},
  paladin:{name:'Paladin',color:'#ffd34a',hidden:true,hint:'Un chevalier fantôme attend celui qui porte la Lame d\'Eldor…',desc:'Classe cachée. Lame sainte, bouclier et magie de lumière.',hp:170,mana:100,dmg:17,speed:4.9,atk:'melee',range:3.2,cd:.55,weapon:'epee-sainte',off:'bouclier-saint',block:.25,lifeHit:3,
    tree:[
      {id:'marteau',name:'Marteau sacré',type:'a',mana:18,cd:4,icon:'hammer',x:0,y:0,desc:'Lance un marteau de lumière qui explose à l\'impact.'},
      {id:'foi',name:'Foi',type:'p',max:3,icon:'star',x:2,y:0,desc:'+20 % de soins et de mana par rang.'},
      {id:'armure',name:'Armure bénie',type:'p',max:3,icon:'shield',x:1,y:1,req:['marteau'],desc:'−8 % de dégâts subis par rang.'},
      {id:'aura',name:'Aura de soin',type:'a',mana:30,cd:14,icon:'heart',x:0,y:1,req:['marteau'],desc:'Rend 35 % de ta vie, puis te soigne encore pendant 6 s.'},
      {id:'bouclier',name:'Bouclier divin',type:'a',mana:30,cd:25,icon:'shield',x:2,y:1,req:['foi'],desc:'Tu es invulnérable pendant 4 s.'},
      {id:'jugement',name:'Jugement',type:'a',mana:50,cd:18,icon:'sun',x:1,y:2,req:['aura','bouclier'],any:true,desc:'Ultime. Des colonnes de lumière frappent tous les ennemis autour de toi.'}
    ]},
  necro:{name:'Nécromancien',color:'#c06aff',hidden:true,hint:'Un grimoire maudit dort au fond de la Grotte des Murmures…',desc:'Classe cachée. Lève des squelettes et vole la vie de ses ennemis.',hp:95,mana:130,dmg:12,speed:4.9,atk:'bone',cd:.45,weapon:'baton-necro',lifeSteal:.15,
    tree:[
      {id:'squelettes',name:'Lever les morts',type:'a',mana:30,cd:12,icon:'skull',x:0,y:0,desc:'Invoque 2 squelettes qui se battent pour toi pendant 25 s.'},
      {id:'tenebres',name:'Ténèbres',type:'p',max:3,icon:'fist',x:2,y:0,desc:'+12 % de dégâts par rang.'},
      {id:'pacte',name:'Pacte des os',type:'p',max:3,icon:'bone',x:1,y:1,req:['squelettes'],desc:'Tes serviteurs ont +30 % de vie et de dégâts par rang.'},
      {id:'drain',name:'Drain de vie',type:'a',mana:20,cd:5,icon:'drop',x:0,y:1,req:['squelettes'],desc:'Aspire la vie des 3 ennemis les plus proches et te soigne d\'autant.'},
      {id:'nuee',name:'Nuée d\'os',type:'a',mana:24,cd:6,icon:'fan',x:2,y:1,req:['tenebres'],desc:'Projette une nuée d\'éclats d\'os devant toi.'},
      {id:'armee',name:'Armée des morts',type:'a',mana:60,cd:30,icon:'skull',x:1,y:2,req:['drain','nuee'],any:true,desc:'Ultime. Lève 6 squelettes pendant 20 s.'}
    ]},
  druide:{name:'Druide',color:'#6ad86a',hidden:true,hint:'Une ermite de la forêt cherche quelqu\'un qui sache écouter les fleurs…',desc:'Classe cachée. Ronces, esprits animaux et tornades.',hp:120,mana:110,dmg:13,speed:5.2,atk:'thorn',cd:.45,weapon:'baton-druide',
    tree:[
      {id:'ronces',name:'Ronces',type:'a',mana:20,cd:7,icon:'leaf',x:0,y:0,desc:'Des ronces jaillissent devant toi : dégâts et ennemis immobilisés 3 s.'},
      {id:'nature',name:'Sève',type:'p',max:3,icon:'heart',x:2,y:0,desc:'+12 % de vie et +2 vie/s par rang.'},
      {id:'ecorce',name:'Peau d\'écorce',type:'p',max:3,icon:'shield',x:1,y:1,req:['ronces'],desc:'−8 % de dégâts subis et +8 % de dégâts par rang.'},
      {id:'loup',name:'Esprit-loup',type:'a',mana:30,cd:20,icon:'wolf',x:0,y:1,req:['ronces'],desc:'Invoque deux loups spectraux pendant 30 s.'},
      {id:'regen',name:'Régénération',type:'a',mana:25,cd:12,icon:'leaf',x:2,y:1,req:['nature'],desc:'Te soigne de 50 % de ta vie en 6 s.'},
      {id:'tornade',name:'Tornade',type:'a',mana:45,cd:15,icon:'spin',x:1,y:2,req:['loup','regen'],any:true,desc:'Ultime. Une tornade avance et broie tout sur son passage.'}
    ]}
};
export const CLASS_ORDER=['guerrier','assassin','mage','archer','paladin','necro','druide'];

// ================= monstres =================
export const MON={
  lapin:{name:'Lapin',cy:.2,animal:1,speed:4.5,r:.3},
  cerf:{name:'Cerf',animal:1,speed:6,r:.6},
  mouton:{name:'Mouton',animal:1,speed:2,r:.6,calm:1},
  slime:{name:'Slime',cy:.45,hp:35,dmg:7,speed:3,xp:14,reach:1.3,aggro:13,r:.6,barY:1.3},
  loup:{name:'Loup',hp:55,dmg:11,speed:6.2,xp:24,reach:1.6,aggro:18,r:.6,barY:1.5,pack:1},
  gobelin:{name:'Gobelin',hp:80,dmg:14,speed:4.2,xp:30,reach:1.7,aggro:16,r:.55,barY:2.1},
  gobarcher:{name:'Gobelin archer',build:'gobelin',hp:60,dmg:10,speed:4,xp:30,reach:1.5,aggro:22,r:.55,barY:2.1,ranged:{range:18,cd:2.2,speed:26,col:0xc8a040,kind:'arrow'}},
  squelette:{name:'Squelette',hp:70,dmg:13,speed:3.8,xp:28,reach:1.7,aggro:16,r:.5,barY:2.1},
  squelarcher:{name:'Squelette archer',build:'squelette',hp:55,dmg:11,speed:3.6,xp:30,reach:1.5,aggro:22,r:.5,barY:2.1,ranged:{range:18,cd:2.4,speed:26,col:0xff6a3a,kind:'arrow'}},
  araignee:{name:'Araignée',hp:50,dmg:10,speed:5.2,xp:22,reach:1.5,aggro:15,r:.7,barY:1.3},
  chauvesouris:{name:'Chauve-souris',cy:0,hp:25,dmg:6,speed:6,xp:12,reach:1.3,aggro:16,r:.4,barY:.5,fly:2.2},
  reine:{name:'Reine des araignées',build:'araignee',boss:1,hp:900,dmg:22,speed:4.2,xp:400,reach:3.2,aggro:30,r:1.9,barY:1.6,scale:2.8},
  roi:{name:'Roi Gobelin',build:'gobelin',boss:1,hp:1200,dmg:28,speed:3.8,xp:500,reach:3.4,aggro:30,r:1.4,barY:2.3,scale:2.4},
  liche:{name:'Liche des Murmures',boss:1,hp:1600,dmg:24,speed:3,xp:800,reach:2.5,aggro:34,r:1,barY:2.6,scale:1.6,ranged:{range:24,cd:1.6,speed:20,col:0xb04aff,kind:'orb'}}
};

// ================= personnages =================
export const NPCS={
  bram:{name:'Bram l\'Ancien',pos:[-9,4],look:{shirt:0x4a5f8a,robe:0x3d4f78,hair:0xe8e8e0,beard:0xf0f0ea,belt:0x6a4a2a,staff:1},idle:['Les anciens disaient que la plaine chantait autrefois. Peut-être chantera-t-elle de nouveau.','Repose-toi près du feu quand tu veux, voyageur.']},
  lina:{name:'Lina l\'herboriste',pos:[9,3.6],heal:1,look:{shirt:0xb83a4a,pants:0x5a3a2a,hair:0x7a3a1a,longHair:1,skin:0xe0b090},idle:['Tiens, une infusion de camomille des prés. Ça va mieux ?','Mes potions te remettent sur pied, reviens quand tu veux.']},
  tom:{name:'Tom le garde',pos:[-1,-24],look:{shirt:0x5a6070,pants:0x3a3e46,armor:0x9aa0a8,hair:0x4a3020,cape:0x8a2a2a,spear:1},idle:['Les monstres n\'entrent jamais dans le village : ici, tu es en sécurité.','La nuit, les loups de Sylve deviennent plus hardis. Méfie-toi.','Les gobelins archers tirent de loin. Fonce-leur dessus ou abrite-toi derrière un arbre.','Tu montes de niveau en battant des monstres. Chaque niveau te donne un point de compétence.']},
  marthe:{name:'Marthe la boulangère',pos:[-12,-7],look:{shirt:0xe8d8b8,robe:0x8a6a4a,hair:0x5a3a2a,skin:0xf0c8a0},idle:['Le pain est chaud, mais les slimes ont mangé toute ma farine !','On raconte qu\'une ermite vit au fond de la forêt de Sylve.']},
  pip:{name:'Pip',pos:[5,-8],scale:.68,wander:1,look:{shirt:0x4aa84a,pants:0x6a5a3a,hair:0xd8a040,skin:0xf4c8a0},idle:['Un jour, moi aussi je retirerai une épée d\'une pierre !','Tu as vu les ruines au sud-est ? Grand-père dit qu\'un fantôme y vit !','Le vieux pêcheur Odo a perdu sa bague. Il pleure tout le temps…']},
  odo:{name:'Odo le pêcheur',pos:[-104,100],look:{shirt:0x3a6a8a,pants:0x4a4a3a,hair:0x9a9a9a,beard:0xbababa,hat:'chapeau'},idle:['Le lac est calme aujourd\'hui. Les poissons mordent bien.']},
  sylve:{name:'Sylve l\'ermite',pos:[296,-54],look:{shirt:0x3a5a2a,robe:0x4a6a2a,hair:0xd8d8c8,longHair:1,hood:0x2f4a22},idle:['Écoute… la forêt respire.']},
  aldric:{name:'Sire Aldric',pos:[195,209],ghost:1,look:{shirt:0x5a6a8a,armor:0xc8d0d8,hair:0x8a8a8a,cape:0x2a4a8a},idle:['Mon serment est accompli. Que la lumière te guide.']}
};

// ================= quêtes =================
// étapes : kill {kind,n,at}, talk {npc,lines}, collect {item,n}, enter {area}
export const QUESTS=[
  {id:'eveil',title:'Le réveil d\'Eldor',giver:'bram',main:1,
    intro:['Ah, un voyageur ! Je suis Bram, l\'ancien du village de Bramont.','Depuis des semaines, des monstres envahissent la plaine d\'Eldor. D\'abord des slimes… puis bien pire.','Montre-moi ce que tu vaux : élimine 5 slimes autour du village.'],
    steps:[{t:'kill',kind:'slime',n:5,txt:'Élimine 5 slimes dans la plaine',at:[50,40]},{t:'talk',npc:'bram',txt:'Retourne voir Bram',lines:['Bien joué ! Tu as l\'étoffe d\'un héros.','Tiens, prends ce point de compétence. Ouvre ton menu (touche Tab) pour choisir tes talents.']}],
    reward:{xp:120,sp:1}},
  {id:'lame',title:'La Lame d\'Eldor',giver:'bram',main:1,req:['eveil'],
    intro:['Il est temps que tu entendes la légende de la Lame d\'Eldor.','Au nord-est du village, près du grand chêne, une épée est plantée dans une pierre depuis mille ans.','On dit qu\'elle choisit son porteur. Va la voir.'],
    steps:[{t:'collect',item:'lame',n:1,txt:'Retire la Lame d\'Eldor de la pierre, près du grand chêne (nord-est)'},{t:'talk',npc:'bram',txt:'Montre la Lame à Bram',lines:['Par les anciens… elle t\'a choisi !','La Lame d\'Eldor renforce chacun de tes coups, quelle que soit ta voie.','Garde-la précieusement. Certains esprits anciens la reconnaîtront.']}],
    reward:{xp:180,sp:1}},
  {id:'echos',title:'La Grotte des Échos',giver:'bram',main:1,req:['lame'],
    intro:['Les éclaireurs disent que les araignées sortent d\'une grotte dans les Collines grises, au nord.','Une reine gigantesque y pondrait ses œufs. Si on ne l\'arrête pas, la forêt sera envahie.','Prends des potions chez Lina et pars à la Grotte des Échos.'],
    steps:[{t:'enter',area:'cave1',txt:'Entre dans la Grotte des Échos, dans les Collines grises au nord'},{t:'kill',kind:'reine',n:1,txt:'Terrasse la Reine des araignées au fond de la grotte'},{t:'talk',npc:'bram',txt:'Retourne voir Bram',lines:['La Reine est morte ? Tu es plus fort que je ne l\'imaginais.','Voici des potions et un point de compétence. Tu en auras besoin.']}],
    reward:{xp:400,sp:1,potions:3}},
  {id:'roi',title:'Le Roi Gobelin',giver:'bram',main:1,req:['echos'],
    intro:['Le Roi Gobelin a rassemblé une armée dans son camp, au nord-ouest.','S\'il attaque le village, nous ne tiendrons pas. Frappe le premier.'],
    steps:[{t:'kill',kind:'roi',n:1,txt:'Terrasse le Roi Gobelin dans son camp, au nord-ouest'},{t:'talk',npc:'bram',txt:'Annonce la nouvelle à Bram',lines:['Le Roi Gobelin est tombé ! Le village te doit tout.','Mais j\'ai un mauvais pressentiment… des murmures montent des profondeurs.']}],
    reward:{xp:500,sp:1,potions:2}},
  {id:'murmures',title:'Les Murmures',giver:'bram',main:1,req:['roi'],
    intro:['La nuit, on entend des voix sous les collines. Une liche s\'est éveillée dans la Grotte des Murmures, tout au nord.','C\'est elle qui a corrompu la plaine. Mets fin à ce cauchemar.'],
    steps:[{t:'enter',area:'cave2',txt:'Entre dans la Grotte des Murmures, tout au nord'},{t:'kill',kind:'liche',n:1,txt:'Détruis la Liche des Murmures'},{t:'talk',npc:'bram',txt:'Retourne au village',lines:['Tu l\'as fait… La plaine respire enfin.','Les bardes chanteront ton nom pendant des siècles. Merci, héros d\'Eldor.']}],
    reward:{xp:900,sp:2,potions:3}},
  {id:'herbes',title:'Champignons lumineux',giver:'lina',
    intro:['J\'ai besoin de champignons lumineux pour mes potions. Ils poussent dans la Forêt de Sylve, à l\'est.','Ils brillent en bleu, tu ne peux pas les rater. Rapporte-m\'en 5 !'],
    steps:[{t:'collect',item:'champi',n:5,txt:'Cueille 5 champignons lumineux dans la Forêt de Sylve (est)'},{t:'talk',npc:'lina',txt:'Rapporte les champignons à Lina',lines:['Magnifiques ! Voilà trois potions de soin toutes fraîches.']}],
    reward:{xp:120,potions:3}},
  {id:'loups',title:'La meute de Sylve',giver:'tom',req:['eveil'],
    intro:['Une meute de loups attaque les voyageurs sur la route de l\'est.','Chasse-en 4 dans la Forêt de Sylve et je te donnerai un conseil de vétéran… et une récompense.'],
    steps:[{t:'kill',kind:'loup',n:4,txt:'Chasse 4 loups dans la Forêt de Sylve',at:[200,-10]},{t:'talk',npc:'tom',txt:'Retourne voir Tom',lines:['Beau travail ! Voici mon conseil : utilise ton ultime contre les grands monstres. Et ça, c\'est pour toi.']}],
    reward:{xp:180,sp:1}},
  {id:'bague',title:'La bague d\'Odo',giver:'odo',
    intro:['Ah… ma bague de mariage. Je l\'ai perdue près des vieilles colonnes, à l\'ouest du lac.','Mes jambes ne me portent plus si loin. Tu veux bien la chercher ?'],
    steps:[{t:'collect',item:'bague',n:1,txt:'Retrouve la bague d\'Odo près des colonnes à l\'ouest du lac'},{t:'talk',npc:'odo',txt:'Rapporte la bague à Odo',lines:['Ma bague ! Merci, merci mille fois. Prends ces potions, elles étaient pour mes vieux os.']}],
    reward:{xp:140,potions:2}},
  {id:'druide',title:'Le chant de la forêt',giver:'sylve',hidden:1,
    intro:['Tu m\'as trouvée… peu de gens savent marcher jusqu\'ici.','Trois fleurs lunaires poussent dans cette forêt. Rapporte-les-moi, et je t\'enseignerai la voie du Druide.'],
    steps:[{t:'collect',item:'fleur',n:3,txt:'Trouve les 3 fleurs lunaires cachées dans la Forêt de Sylve'},{t:'talk',npc:'sylve',txt:'Rapporte les fleurs à Sylve',lines:['Tu as entendu leur chant. La forêt t\'accepte.','La voie du Druide est débloquée : tu pourras la choisir en créant un nouveau personnage.']}],
    reward:{xp:250,unlock:'druide'}},
  {id:'paladin',title:'Le serment d\'Aldric',giver:'aldric',hidden:1,reqItem:'lame',
    intro:['Cette lame… la Lame d\'Eldor ! Je suis Sire Aldric, dernier paladin d\'Aldaron.','Mes frères d\'armes errent encore dans ces ruines, réduits à l\'état de squelettes.','Libère 6 d\'entre eux, et je te transmettrai mon serment.'],
    steps:[{t:'kill',kind:'squelette',n:6,txt:'Libère 6 squelettes errant dans les ruines d\'Aldaron',at:[195,215]},{t:'talk',npc:'aldric',txt:'Retourne voir Sire Aldric',lines:['Ils reposent enfin. Je te transmets mon serment.','La voie du Paladin est débloquée : tu pourras la choisir en créant un nouveau personnage.']}],
    reward:{xp:300,unlock:'paladin'}},
  {id:'grimoire',title:'Le Grimoire noir',hidden:1,auto:1,intro:[],steps:[{t:'collect',item:'grimoire',n:1,txt:'Prends le Grimoire noir'}],reward:{xp:250,unlock:'necro'}}
];
export const NOREQ_LINES={aldric:['Une lame légendaire dort non loin d\'un village… Reviens quand elle t\'aura choisi.']};
export const ITEMS={lame:'Lame d\'Eldor',champi:'Champignon lumineux',fleur:'Fleur lunaire',bague:'Bague d\'Odo',grimoire:'Grimoire noir'};

// ================= v3 : races, clans, attaques spéciales =================
export const RACES={
  humain:{name:'Humain',desc:'Polyvalent et tenace. +10 % d\'expérience et +5 % à tout.',bonus:{xp:.1,dmg:.05,hp:.05},skill:{name:'Volonté',desc:'Rend 30 % de vie et 30 % de mana.',cd:40,icon:'heart'}},
  ange:{name:'Ange',desc:'Ailes blanches et auréole. +15 % de soins et de mana.',bonus:{mana:.15,heal:.15},wings:'ange',halo:1,skill:{name:'Envol',desc:'Bondit dans les airs puis s\'écrase en frappant le sol.',cd:16,icon:'wind'}},
  demon:{name:'Démon',desc:'Cornes et queue. +15 % de dégâts, −5 % de vie.',bonus:{dmg:.15,hp:-.05},horns:1,tail:1,tint:0xd07a6a,skill:{name:'Flammes infernales',desc:'Un cercle de feu brûle tout autour de toi.',cd:16,icon:'fire'}},
  lutin:{name:'Lutin',desc:'Petit et vif. +15 % de vitesse, +8 % de critique.',bonus:{speed:.15,crit:.08},scale:.8,ears:1,skill:{name:'Malice',desc:'Invisible 4 s et vitesse doublée.',cd:22,icon:'mask'}},
  fee:{name:'Fée',desc:'Ailes de papillon lumineuses. +25 % de mana et régénération.',bonus:{mana:.25,mregen:.4},scale:.86,ears:1,wings:'fee',glow:0xffa8ff,skill:{name:'Poussière de fée',desc:'Endort les ennemis proches 4 s et te soigne.',cd:20,icon:'star'}},
  gobelin:{name:'Gobelin',desc:'Malin et débrouillard. +25 % de chances de butin, +10 % de vitesse d\'attaque.',bonus:{atk:.1,loot:.25},scale:.86,ears:'gob',skinFixed:0x7a9a3a,skill:{name:'Bombe artisanale',desc:'Lance une bombe qui explose fort.',cd:10,icon:'meteor'}},
  roidemon:{hidden:1,name:'Roi démon',desc:'Race cachée. +35 % de dégâts, +20 % de vie. Grandes ailes et couronne.',bonus:{dmg:.35,hp:.2},horns:'roi',tail:1,crown:1,tint:0x9a5a6a,wings:'demon',glow:0xff3a3a,skill:{name:'Règne de terreur',desc:'Les ennemis proches sont étourdis et subissent de lourds dégâts.',cd:22,icon:'skull'},unlock:'Bats 3 boss avec un Démon.'},
  deesse:{hidden:1,name:'Déesse suprême',desc:'Race cachée. +30 % à toutes les statistiques. Ailes d\'or.',bonus:{dmg:.3,hp:.3,mana:.3,heal:.3},halo:'grand',wings:'or',glow:0xffe08a,skill:{name:'Grâce divine',desc:'Soin complet et invulnérable 5 s.',cd:45,icon:'sun'},unlock:'Atteins le niveau 20.'},
  archange:{hidden:1,name:'Archange',desc:'Race cachée. Six ailes. +25 % de dégâts et de soins, +10 % de vie.',bonus:{dmg:.25,heal:.25,hp:.1},wings:'archange',halo:1,glow:0xbfe8ff,skill:{name:'Lance de lumière',desc:'Une lance géante transperce tout en ligne droite.',cd:14,icon:'bolt'},unlock:'Termine l\'histoire principale avec un Ange.'}
};
export const RACE_ORDER=['humain','ange','demon','lutin','fee','gobelin','roidemon','deesse','archange'];
export const CLANS={
  nel:{name:'Nel',desc:'Clan des lames. +10 % de dégâts.',bonus:{dmg:.1},color:'#e8533a',skill:{name:'Croissant Nel',desc:'Une immense entaille rouge en arc devant toi.',cd:9,icon:'sword'}},
  ben:{name:'Ben',desc:'Clan des remparts. −10 % de dégâts subis.',bonus:{dr:.1},color:'#4a8aff',skill:{name:'Rempart Ben',desc:'Une barrière absorbe 60 % des dégâts pendant 6 s.',cd:20,icon:'shield'}},
  tha:{name:'Tha',desc:'Clan des tempêtes. +10 % de vitesse.',bonus:{speed:.1},color:'#6ad8ff',skill:{name:'Foudre Tha',desc:'La foudre frappe les 5 ennemis les plus proches.',cd:11,icon:'bolt'}},
  sfr:{name:'Sfr',desc:'Clan des ombres. +10 % de critique.',bonus:{crit:.1},color:'#a06aff',skill:{name:'Éclair d\'ombre',desc:'Un bond fulgurant vers l\'avant qui tranche tout sur le passage.',cd:7,icon:'dash'}},
  nat:{name:'Nat',desc:'Clan de la nature. +3 vie par seconde.',bonus:{regen:3},color:'#5ac85a',skill:{name:'Racines Nat',desc:'Immobilise les ennemis proches 3 s.',cd:13,icon:'leaf'}},
  astral:{hidden:1,name:'Astral',desc:'Clan caché. Maîtres de l\'espace : une barrière invisible t\'entoure (−35 % de dégâts subis, +20 % de dégâts).',bonus:{dr:.35,dmg:.2},color:'#bfe8ff',skill:{name:'Sphère du néant',desc:'Une sphère violette efface tout sur sa ligne.',cd:14,icon:'orb'},unlock:'Termine 6 quêtes secondaires.'},
  nelissen:{hidden:1,name:'Nelissen',desc:'Clan caché. Puissance démesurée : +100 % de dégâts, de vie et de mana, +40 % de vitesse.',bonus:{dmg:1,hp:1,mana:1,speed:.4},color:'#ffd34a',skill:{name:'Surpuissance',desc:'10 s : dégâts ×3, vitesse ×1,5 et invulnérable.',cd:40,icon:'star'},unlock:'Terrasse le dragon des cimes ou gagne 3 duels.'}
};
export const CLAN_ORDER=['nel','ben','tha','sfr','nat','astral','nelissen'];
export const SPECIALS={
  guerrier:{name:'Lame tempête',desc:'Tu bondis et frappes le sol : onde de choc et foudre tout autour.',icon:'quake',cd:24},
  assassin:{name:'Danse des mille lames',desc:'Tu frappes en éclair jusqu\'à 7 ennemis, l\'un après l\'autre.',icon:'fan',cd:24},
  mage:{name:'Cataclysme',desc:'Huit météores s\'abattent autour du point visé.',icon:'meteor',cd:28},
  archer:{name:'Flèche céleste',desc:'Un rayon géant transperce tout en ligne droite.',icon:'bow',cd:22},
  paladin:{name:'Châtiment divin',desc:'Une colonne de lumière géante, et tu es soigné.',icon:'sun',cd:26},
  necro:{name:'Faucheuse',desc:'Une faux spectrale tournoie et vole la vie de tous.',icon:'skull',cd:24},
  druide:{name:'Colère de la forêt',desc:'Des ronces géantes jaillissent dans une vaste zone.',icon:'leaf',cd:24}
};
Object.assign(MON,{
  dragon:{name:'Vharzul, dragon des cimes',boss:1,hp:3000,dmg:30,speed:5,xp:1800,reach:4.5,aggro:42,r:2.6,barY:3,scale:2.2,cy:1.4,ranged:{range:30,cd:2.6,speed:22,col:0xff6a1a,kind:'fire'}},
  mannequin:{name:'Mannequin',hp:120,dmg:0,speed:0,xp:6,reach:0,aggro:0,r:.5,barY:2.1,dummy:1}
});
Object.assign(NPCS,{
  ysolde:{name:'Ysolde, maîtresse des voies',pos:[7,-11],look:{shirt:0x5a3a7a,robe:0x4a2a6a,hair:0x1a1410,longHair:1,cape:0x2a1a3a,skin:0xd8a880},idle:['Chaque voie a sa force. Trouve la tienne.','Reviens me voir quand tu seras prêt pour ton épreuve.']},
  kael:{name:'Kaël l\'Invaincu',pos:[-33,-45],look:{shirt:0x7a1a1a,armor:0x2a2a2e,hair:0xe8e0d0,cape:0x1a1a1a,skin:0xe0b090},idle:['L\'arène t\'attend. Entre dans le cercle pour affronter les autres héros.']},
  brom:{name:'Brom le forgeron',pos:[-3,-7.5],job:'forge',look:{shirt:0x6a4a3a,pants:0x3a2a1a,hair:0x2a1a10,beard:0x3a2a1a,skin:0xd09070},idle:['Rien ne vaut le chant du marteau sur l\'enclume.']},
  garde1:{name:'Garde de Bramont',pos:[22,0],route:'ring',look:{shirt:0x5a6070,armor:0xa0a6ae,cape:0x8a2a2a,hair:0x3a2a1a,spear:1},idle:['Tout est calme. Pour l\'instant.','Ne t\'éloigne pas trop la nuit.']},
  garde2:{name:'Garde de Bramont',pos:[-22,0],route:'ring2',look:{shirt:0x5a6070,armor:0xa0a6ae,cape:0x2a4a8a,hair:0x8a5a2a,spear:1},idle:['On raconte qu\'un dragon dort sur les cimes du nord.']},
  elise:{name:'Élise la marchande',pos:[4,14],look:{shirt:0x3a7a6a,robe:0x2a5a4a,hair:0xd8b070,longHair:1},idle:['Des herbes, des épices, des rubans… Regarde, ça ne coûte rien !']}
});
NPCS.pip.idle.push('Mon chat Moustache s\'est enfui dans la forêt…');
QUESTS.push(
  {id:'dragon',title:'Le dragon des cimes',giver:'bram',main:1,req:['murmures'],minLvl:10,
    intro:['La liche est tombée, mais sa mort a réveillé quelque chose : Vharzul, le dragon des cimes.','Il dort tout au nord-est, au-dessus des Collines grises. S\'il descend, la plaine brûlera.','Tu es le seul à pouvoir l\'arrêter. Prépare-toi bien.'],
    steps:[{t:'kill',kind:'dragon',n:1,txt:'Terrasse Vharzul sur les cimes, au nord-est des Collines grises',at:[170,-300]},{t:'talk',npc:'bram',txt:'Retourne voir Bram',lines:['Le dragon… tu l\'as vaincu. Tu es désormais une légende d\'Eldor.']}],
    reward:{xp:2000,sp:3,potions:5}},
  {id:'farine',title:'La farine volée',giver:'marthe',
    intro:['Les gobelins ont volé mes sacs de farine ! Ils les ont emportés dans leur camp, au nord-ouest.','Rapporte-m\'en 3 et je te ferai le meilleur pain d\'Eldor.'],
    steps:[{t:'collect',item:'farine',n:3,txt:'Récupère 3 sacs de farine dans le camp gobelin (nord-ouest)'},{t:'talk',npc:'marthe',txt:'Rapporte la farine à Marthe',lines:['Merci ! Tiens, des petits pains tout chauds… et des potions que je gardais.']}],
    reward:{xp:200,potions:3}},
  {id:'chat',title:'Où est Moustache ?',giver:'pip',
    intro:['Mon chat Moustache s\'est perdu dans la Forêt de Sylve !','Il est roux avec une tache blanche. Tu peux le retrouver ? S\'il te plaît !'],
    steps:[{t:'collect',item:'chat',n:1,txt:'Retrouve Moustache, le chat de Pip, dans la Forêt de Sylve'},{t:'talk',npc:'pip',txt:'Ramène Moustache à Pip',lines:['MOUSTACHE ! Merci merci merci ! Tu es mon héros préféré !']}],
    reward:{xp:180,sp:1}},
  {id:'archers',title:'Les tireurs des collines',giver:'tom',req:['loups'],
    intro:['Des gobelins archers harcèlent les marchands sur la route du nord.','Élimine-en 5. Approche-toi vite, ils sont faibles au corps à corps.'],
    steps:[{t:'kill',kind:'gobarcher',n:5,txt:'Élimine 5 gobelins archers dans les Collines grises',at:[0,-200]},{t:'talk',npc:'tom',txt:'Retourne voir Tom',lines:['La route est plus sûre grâce à toi. Bien joué, soldat.']}],
    reward:{xp:300,sp:1}},
  {id:'forge',title:'Le minerai d\'étoile',giver:'brom',req:['eveil'],
    intro:['J\'ai besoin de minerai d\'étoile pour forger une lame digne de toi.','On en trouve dans la Grotte des Échos, au nord. Rapporte-m\'en 4 morceaux.'],
    steps:[{t:'collect',item:'minerai',n:4,txt:'Récupère 4 minerais d\'étoile dans la Grotte des Échos'},{t:'talk',npc:'brom',txt:'Rapporte le minerai à Brom',lines:['Magnifique ! Je renforce ton arme : tes coups seront plus puissants désormais.']}],
    reward:{xp:350,sp:1,forge:1}},
  {id:'lac',title:'Les slimes du lac',giver:'odo',req:['bague'],
    intro:['Depuis peu, des slimes viennent salir mon lac. Chasse-en 8, tu veux ?'],
    steps:[{t:'kill',kind:'slime',n:8,txt:'Élimine 8 slimes',at:[-120,60]},{t:'talk',npc:'odo',txt:'Retourne voir Odo',lines:['L\'eau est redevenue claire. Merci, l\'ami.']}],
    reward:{xp:220,potions:2}},
  {id:'arene',title:'L\'épreuve de l\'arène',giver:'kael',minLvl:5,
    intro:['Je suis Kaël l\'Invaincu. Personne n\'entre dans mon arène sans faire ses preuves.','Détruis les 3 mannequins d\'entraînement au centre du cercle.'],
    steps:[{t:'kill',kind:'mannequin',n:3,txt:'Détruis 3 mannequins dans l\'arène, à l\'ouest du village'},{t:'talk',npc:'kael',txt:'Retourne voir Kaël',lines:['Pas mal. Le mode JcJ est débloqué !','Dans le cercle de l\'arène, tu peux affronter les autres joueurs présents. Que le meilleur gagne.']}],
    reward:{xp:250,pvp:1}}
);
const VOIES={guerrier:['gobelin',8,'Élimine 8 gobelins dans les Collines grises',[0,-200]],assassin:['loup',6,'Élimine 6 loups dans la Forêt de Sylve',[200,-10]],mage:['slime',10,'Élimine 10 slimes avec ta magie',[50,40]],archer:['gobarcher',4,'Élimine 4 gobelins archers',[0,-200]],paladin:['squelette',8,'Purifie 8 squelettes dans les ruines',[195,215]],necro:['squelette',8,'Soumets 8 squelettes dans les ruines',[195,215]],druide:['loup',6,'Apaise 6 loups dans la Forêt de Sylve',[200,-10]]};
for(const [c,[kind,n,txt,at]] of Object.entries(VOIES))QUESTS.push({id:'voie_'+c,title:'L\'épreuve de la voie',giver:'ysolde',cls:c,req:['eveil'],
  intro:['Je vois en toi la voie de ta classe. Mais une voie se mérite.',`Voici ton épreuve : ${txt.toLowerCase()}.`,'Réussis, et je t\'enseignerai ton attaque spéciale.'],
  steps:[{t:'kill',kind,n,txt,at},{t:'talk',npc:'ysolde',txt:'Retourne voir Ysolde',lines:['Tu as prouvé ta valeur. Voici ton attaque spéciale (touche 5, ou grip gauche en VR).']}],
  reward:{xp:300,sp:1,special:1}});
Object.assign(ITEMS,{farine:'Sac de farine',chat:'Moustache le chat',minerai:'Minerai d\'étoile'});
// les quêtes des classes cachées débloquent la classe pour les prochains personnages
for(const q of QUESTS)if(q.reward?.unlock)q.reward.unlockAcc=1;

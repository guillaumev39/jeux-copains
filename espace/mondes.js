// Les cinq mondes, leurs ennemis et leurs boss.
// Un comportement reçoit (e, dt). Les attaques des boss sont des fonctions* : « yield 0.5 » = attendre une demi-seconde.
const VAISSEAUX = [
  { id:'faucon',  nom:'Faucon Bleu',   trait:'Bon partout',                    prix:0,   coeurs:0, vit:1,    cad:1,    deg:1,    c:[.25,.75,1.6], son:'laser1', barres:[3,3,3], moteur:[.2,.8,1.6] },
  { id:'titan',   nom:'Titan Rouge',   trait:'Costaud : un cœur de plus',      prix:0,   coeurs:1, vit:.84,  cad:.78,  deg:1.5,  c:[1.7,.62,.14], son:'laser2', barres:[2,5,4], moteur:[1.7,.6,.15] },
  { id:'eclair',  nom:'Éclair Violet', trait:'Très rapide, tire en rafale',    prix:0,   coeurs:0, vit:1.28, cad:1.38, deg:.76,  c:[1.4,.4,1.7],  son:'laser3', barres:[5,2,3], moteur:[1.4,.3,1.5] },
  { id:'comete',  nom:'Comète d’Or',   trait:'Porte-bonheur : cristaux doublés', prix:350, coeurs:0, vit:1.08, cad:1.1, deg:1,   c:[1.7,1.2,.25], son:'laser1', barres:[4,3,3], moteur:[1.7,.8,.2], chance:2 },
  { id:'dragon',  nom:'Dragon Vert',   trait:'Ses boules de feu traversent tout', prix:800, coeurs:1, vit:1.05, cad:.86, deg:1.25, c:[.45,1.6,.35], son:'laser2', barres:[4,4,5], moteur:[.4,1.6,.4], perce:true },
];
const AMELIO = [
  { id:'canon',   nom:'Canon',   effet:'Tirs plus forts',            prix:[60,140,280] },
  { id:'coque',   nom:'Coque',   effet:'Un cœur de plus',            prix:[80,180,320] },
  { id:'missile', nom:'Missile', effet:'Se recharge plus vite',      prix:[60,140,280] },
  { id:'aimant',  nom:'Aimant',  effet:'Attire les cristaux de loin', prix:[40,100,200] },
];
const NIVEAUX = {
  petit:  { nom:'Petit pilote', coeurs:6, balles:.62, pv:.62, boss:.95, dens:.72, vit:.8 },
  pilote: { nom:'Pilote',       coeurs:4, balles:.85, pv:1, boss:1.15, dens:1,   vit:1 },
  as:     { nom:'As',           coeurs:3, balles:1.12, pv:1.35, boss:1.45, dens:1.32, vit:1.14 },
};
const TAU = Math.PI*2, alea = (a = 1, b) => b===undefined ? Math.random()*a : a+Math.random()*(b-a), pioche = l => l[Math.random()*l.length|0], borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (a, b, k, dt) => b+(a-b)*Math.exp(-k*dt);

const MONDES = [
  { nom:'La ceinture d’astéroïdes', court:'Ceinture', boss:'roc', event:'champ', graine:3.2, neb:['#03040e','#152a63','#3b62c9','#e0a060'], cle:'#fff0d8', contre:'#5f9dff', soleil:[-.45,.75,.6], teinteRoc:[1.05,.98,.92], pastille:['#e9b072','#8a4a38'],
    planetes:[{ r:17, pos:[36,10,-72], c:['#c98a55','#f0d2a0','#8a4a38'], genre:0, atm:'#ffb878', anneau:'#e8c69a', par:.02 },{ r:3, pos:[-30,-13,-95], c:['#4a4f63','#8f96ac','#c9cfe0'], genre:1, atm:'#6d86c9', par:.012, graine:4 }],
    vagues:[['roc',5],['roc',5],['file',4,'drone'],['v',2,'drone']], tir:0 },
  { nom:'La nébuleuse des méduses', court:'Nébuleuse', boss:'meduse', event:'brume', graine:11.7, neb:['#0b0322','#5a1a8c','#d93fa8','#39c9d9'], cle:'#ffd9f4', contre:'#46e0ff', soleil:[-.5,.6,.7], teinteRoc:[.85,.62,1.15], pastille:['#e05bc4','#4a1a8c'],
    planetes:[{ r:9, pos:[24,13,-80], c:['#3a1f78','#b04fd0','#ffb3e6'], genre:0, atm:'#ff7ae0', par:.016, graine:8 }],
    vagues:[['nuee',5,'bebemeduse'],['nuee',4,'bebemeduse'],['file',4,'drone'],['roc',2],['duo',3,'canonnier'],['v',2,'flecheur']], tir:.5 },
  { nom:'La planète de glace', court:'Glace', boss:'crabe', event:'cometes', balle:[2,.25,.85], graine:23.1, neb:['#020b1c','#0f4a78','#58b8e8','#d8f4ff'], cle:'#f0faff', contre:'#6fd0ff', soleil:[-.3,.85,.45], teinteRoc:[.72,1.0,1.3], pastille:['#d8f4ff','#2f86bf'],
    planetes:[{ r:27, pos:[24,-31,-78], c:['#2f7fb5','#a9dcf2','#0d3f73'], genre:2, atm:'#8fe0ff', par:.012, graine:3 }],
    vagues:[['comete',4],['comete',3],['mines',3],['v',3,'flecheur'],['duo',2,'canonnier'],['roc',3],['sinus',3,'drone']], tir:.75 },
  { nom:'Le soleil rouge', court:'Soleil', boss:'serpent', event:'eruption', balle:[1.35,.35,2.1], graine:31.9, neb:['#140302','#7a1a08','#e8501a','#ffcf5a'], cle:'#ffd29a', contre:'#ff5a2a', soleil:[.55,.55,.3], teinteRoc:[.62,.4,.36], pastille:['#ffc23a','#d9360f'], teinte:[1.04,.98,.93],
    planetes:[{ r:25, pos:[40,15,-86], c:['#c22806','#ff8a1c','#fff0a0'], genre:3, atm:'#ff7a22', par:.01, tour:.006 },{ r:3.4, pos:[-24,12,-90], c:['#2a1512','#6b2a1c','#ff8a3a'], genre:1, atm:'#ff6a3a', par:.016, graine:9 }],
    vagues:[['roc',3],['mines',3],['v',4,'flecheur'],['sinus',3,'drone'],['duo',3,'canonnier'],['mur',2,'drone'],['cargo',1]], tir:1 },
  { nom:'L’usine des robots', court:'Usine', boss:'maxitron', event:'lasers', graine:44.4, neb:['#02060a','#0d3038','#1c7a74','#ff4a3a'], cle:'#d9fff4', contre:'#ff5a4a', soleil:[-.4,.7,.6], teinteRoc:[.7,.78,.85], pastille:['#5fd6c4','#16333a'], usine:true,
    planetes:[{ r:20, pos:[34,9,-80], c:['#1c2733','#44566a','#ffb04a'], genre:4, atm:'#ff6a4a', par:.014, graine:5 }],
    vagues:[['sinus',4,'drone'],['mur',3,'drone'],['v',4,'flecheur'],['duo',4,'canonnier'],['tourelles',4],['mines',2],['cargo',1]], tir:1.2 },
];
const ACCUEIL = { graine:52.3, neb:['#030716','#1a2f78','#7a3fc0','#ff9a5a'], cle:'#fff3dc', contre:'#6f9dff', soleil:[-.5,.7,.65], teinteRoc:[1,1,1], planetes:[{ r:20, pos:[30,-20,-75], c:['#0d4fae','#2f9e4a','#c9b56a'], genre:5, atm:'#7fc4ff', par:.004, graine:21, tour:.008 },{ r:3.6, pos:[-27,15,-90], c:['#5c5f70','#a5a9ba','#d8dbe8'], genre:1, atm:'#8fa6e0', par:.002, graine:2 }] };

// ───── Ennemis ─────
const ENNEMIS = {
  gros:   { m:['roc1','roc2'], s:1.75, r:1.6, pv:5, pts:40, roc:1, casse:['moyen',2,3], deb:16 },
  moyen:  { m:['roc3','roc4'], s:1.05, r:.98, pv:2, pts:25, roc:1, casse:['mini',2,2], deb:10 },
  mini:   { m:['roc3','roc4'], s:.58, r:.56, pv:1, pts:10, roc:1, deb:5 },
  drone:  { m:'drone', s:1.05, r:.95, pv:2, pts:30, lacet:.7, cr:1 },
  flecheur:{ m:'flecheur', s:1.05, r:.8, pv:2, pts:50, lacet:.55, cr:1 },
  canonnier:{ m:'canonnier', s:1.15, r:1.2, pv:7, pts:80, lacet:.65, cr:2 },
  mine:   { m:'mine', s:.95, r:.95, pv:3, pts:40, cr:1 },
  cargo:  { m:'cargo', s:1.35, r:1.6, pv:14, pts:120, lacet:.7, cr:4, bonus:1 },
  bebemeduse:{ m:'bebemeduse', s:1.15, r:.8, pv:1.5, pts:25, lacet:.7, cr:1, c:[1.3,.4,1.6] },
  glacon: { m:'glacon', s:.95, r:.95, pv:3, pts:35, roc:1, glace:1, deb:8, c:[.5,1.2,1.7] },
  tourelle:{ m:'tourelle', s:1.05, r:1, pv:6, pts:70, cr:2 },
};
const COMPORT = {
  derive(e, dt) { e.x += e.vx*dt; e.y += e.vy*dt; },
  drone(e, dt) { e.x += e.vx*dt; e.y = e.y0+Math.sin(e.t*2.3+e.ph)*e.amp; e.rz = Math.cos(e.t*2.3+e.ph)*.25; },
  meduse(e, dt) { const p = (Math.sin(e.t*4.4+e.ph)+1)/2; e.pul = p; e.x += e.vx*(.5+1.1*p)*dt; e.y = e.y0+Math.sin(e.t*1.3+e.ph)*e.amp; },
  flecheur(e, dt) {
    if (e.et===0) { e.x = lisse(e.x, e.xv, 3.2, dt); const c = J.cible(e); if (c) e.y = lisse(e.y, c.y+e.dy, 1.6, dt); if (e.t > e.att) { e.et = 1; e.t2 = 0; } }
    else if (e.et===1) { e.t2 += dt; e.x += dt*1.6; e.tremble = 1; if (e.t2 > .62) { e.et = 2; J.son('missile', e.x, .35, 1.6); } }
    else { e.vx = Math.min(e.vx+70*dt, 34*e.vit); e.x -= e.vx*dt; if (Math.random() < dt*60) FX.trait(e.x+1.4, e.y, alea(6,12), 0, .4, .22, 1.8,.7,.2); }
  },
  canonnier(e, dt) {
    if (e.t < 11) { e.x = lisse(e.x, e.xv, 1.6, dt); e.y = e.y0+Math.sin(e.t*.9+e.ph)*e.amp; } else e.x -= 7*dt;
    e.rech -= dt; if (e.rech < .35) e.charge = 1; if (e.rech < 0 && e.x < R.HW-1) { e.rech = e.cad; e.charge = 0; e.recul = 1; J.vise(e.x-1.7, e.y, e.salve||1, .2, 8.5, [1.8,.35,1.5]); }
  },
  mine(e, dt) { e.x += e.vx*dt; e.y = e.y0+Math.sin(e.t*.8+e.ph)*.8; const c = J.cible(e); if (c && Math.hypot(c.x-e.x, c.y-e.y) < 4.2) { e.arme = (e.arme||0)+dt; if (e.arme > .8) J.tue(e, null, true); } },
  tourelle(e, dt) { e.x += e.vx*dt; e.rech -= dt; const c = J.cible(e); if (c) e.ang = Math.atan2(c.y-e.y, c.x-e.x); if (e.rech < .3) e.charge = 1; if (e.rech < 0 && e.x < R.HW && e.x > -R.HW*.3) { e.rech = e.cad; e.charge = 0; J.vise(e.x+Math.cos(e.ang)*1.4, e.y+Math.sin(e.ang)*1.4, 1, 0, 9, [1.9,.5,.2]); } },
};
// ───── Formations : chacune pose une vague au bord droit ─────
const VAGUES = {
  roc(n, G) { const k = 2+Math.round(alea(1,2.4)*G.dens+G.dur*1.5); for (let i = 0; i < k; i++) J.ennemi(pioche(['gros','gros','moyen','moyen','mini']), { x:R.HW+3+alea(9), y:alea(-1,1)*G.hy, vx:-alea(5,8.5)*G.vit, vy:alea(-1,1) }); },
  file(n, G, t) { const k = 4+Math.round(G.dur*3), y = alea(-.6,.6)*G.hy; for (let i = 0; i < k; i++) J.ennemi(t, { x:R.HW+2+i*2.6, y0:y, y, amp:2.4, ph:-i*.62, vx:-7.5*G.vit }); },
  sinus(n, G, t) { const k = 5+Math.round(G.dur*3); for (const s of [1,-1]) for (let i = 0; i < k/2; i++) J.ennemi(t, { x:R.HW+2+i*3, y0:s*G.hy*.42, amp:G.hy*.38, ph:-i*.6+(s>0?0:Math.PI), vx:-7*G.vit }); },
  v(n, G, t) { const k = 3+Math.round(G.dur*2)|1, y = alea(-.4,.4)*G.hy; for (let i = 0; i < k; i++) { const d = i-(k-1)/2; J.ennemi(t, { x:R.HW+2+Math.abs(d)*1.8, y0:y+d*2.4, y:y+d*2.4, dy:d*2.1, amp:.6, ph:0, vx:t==='flecheur'?0:-7*G.vit, xv:R.HW-3-Math.abs(d)*1.3, att:1.5+Math.abs(d)*.35, vit:G.vit }); } },
  mur(n, G, t) { const k = 6, trou = 1+(Math.random()*(k-2)|0); for (let i = 0; i < k; i++) if (i!==trou && i!==trou+1) J.ennemi(t, { x:R.HW+2, y0:(-1+2*(i+.5)/k)*G.hy, amp:.3, ph:0, vx:-6.2*G.vit }); },
  nuee(n, G, t) { const k = 5+Math.round(3*G.dens+G.dur*3), y = alea(-.5,.5)*G.hy; for (let i = 0; i < k; i++) J.ennemi(t, { x:R.HW+2+alea(7), y0:borne(y+alea(-4,4), -G.hy, G.hy), amp:alea(.6,1.8), ph:alea(TAU), vx:-alea(5,7.5)*G.vit }); },
  duo(n, G, t) { const k = 1+(Math.random() < .4+G.dur*.6 ? 1 : 0); for (let i = 0; i < k; i++) { const y = k>1 ? (i?-1:1)*G.hy*.52 : alea(-.5,.5)*G.hy; J.ennemi(t, { x:R.HW+3+i, y0:y, amp:1.6, ph:alea(TAU), xv:R.HW-alea(3,6), rech:1.6+i*.7, cad:2.5/Math.max(.6,G.tir), salve:G.dur > .6 ? 3 : 1 }); } },
  mines(n, G) { const k = 2+Math.round(2*G.dens); for (let i = 0; i < k; i++) J.ennemi('mine', { x:R.HW+2+i*3.4, y0:alea(-.85,.85)*G.hy, ph:alea(TAU), vx:-4.2*G.vit }); },
  comete(n, G) { const k = 2+Math.round(1.5*G.dens+G.dur), s = pioche([1,-1]); for (let i = 0; i < k; i++) J.ennemi('glacon', { x:R.HW+2+i*3.5+alea(2), y:s*alea(.2,1.1)*G.hy, vx:-alea(9,12)*G.vit, vy:-s*alea(1.5,4.5) }); },
  tourelles(n, G) { for (const s of Math.random()<.5 ? [1] : [1,-1]) J.ennemi('tourelle', { x:R.HW+2, y:s*(G.hy-.2), haut:s, vx:-3.6*G.vit, rech:1.4+alea(1), cad:2.3/Math.max(.6,G.tir) }); },
  cargo(n, G) { J.ennemi('cargo', { x:R.HW+3, y0:alea(-.5,.5)*G.hy, amp:1, ph:alea(TAU), vx:-4.4*G.vit }); },
};
// ───── Moments forts, un par monde ─────
const EVENEMENTS = {
  *champ(G) { A.voix('champ', 3); UI.annonce('Champ d’astéroïdes !'); yield 1.6; for (let i = 0; i < 26*G.dens; i++) { J.ennemi(pioche(['gros','moyen','moyen','mini','mini']), { x:R.HW+3, y:alea(-1,1)*G.hy, vx:-alea(8,12)*G.vit, vy:alea(-1.4,1.4) }); yield .36; } yield 2; },
  *brume(G) { A.voix('brume', 3); UI.annonce('Banc de méduses !'); yield 1.4; for (let i = 0; i < 30*G.dens; i++) { const y = Math.sin(i*.45)*G.hy*.8; J.ennemi('bebemeduse', { x:R.HW+2, y0:y, amp:.8, ph:i*.4, vx:-8*G.vit }); yield .3; } yield 2; },
  *cometes(G) { A.voix('cometes', 3); UI.annonce('Pluie de comètes !'); yield 1.2; for (let i = 0; i < 9*G.dens; i++) { const a = alea(-.22,.22), c = J.cible({ x:0, y:0 }), y = borne((c?c.y:0)+alea(-3,3), -G.hy*.8, G.hy*.8)-(c?c.x:0)*Math.tan(a); J.alerte(y, .95, a, 1.5); yield .75; J.ennemi('glacon', { x:R.HW+3, y:y+(R.HW+3)*Math.tan(a), vx:-21*G.vit, vy:-21*G.vit*Math.tan(a), grand:1.6, lance:1 }); yield .45; } yield 1.6; },
  *eruption(G) { A.voix('eruption', 3); UI.annonce('Éruption solaire !'); yield 1.4; for (let i = 0; i < 6; i++) { const c = J.cible({ x:0, y:0 }), y = c ? borne(c.y, -G.hy, G.hy) : 0; J.rayon(y, 1.45, .75, 1.25, [2,.7,.12]); if (i > 1) J.rayon(borne(y+(y>0?-1:1)*G.hy*.75, -G.hy, G.hy), 1.45, .75, 1.25, [2,.7,.12]); yield 2.1; } yield .8; },
  *lasers(G) { A.voix('lasers', 3); UI.annonce('Barrières laser !'); yield 1.4; for (let i = 0; i < 6; i++) { const libre = Math.random()*4|0; for (let k = 0; k < 4; k++) if (k!==libre) J.rayon((-1+2*(k+.5)/4)*(G.hy+.8), 1.35, .6, G.hy*.2, [2,.25,.2]); yield 2.5; } yield .8; },
};

// ───── Boss ─────
const oeil = (x, y, z, s, vx, vy, col, ferme, fache, b) => { R.pose('oeil', x, y, z, 0, Math.PI*.33+vx*.35, vy*.4, s, { teinte:col, flash:b.flash*.5 }); };
const BOSS = {
  roc: { nom:'Roc le Grognon', titre:'Le caillou qui n’aime personne', pv:300, r:3.5, x:.58, voix:'boss1', c:[2,.7,.15],
    parties:b => [[0,0,3.3]],
    dessine(b, dt) {
      const s = 3.7+Math.sin(b.t*1.7)*.07, ry = .92+Math.sin(b.t*.6)*.16, f = { flash:b.flash, lum:.75+.35*Math.sin(b.t*3)+(b.furie?1.1:0) }; R.pose('roc', b.x, b.y, 0, Math.sin(b.t*.9)*.06, ry, b.rz||0, s, f);
      const m = R.matrice(b.x, b.y, 0, Math.sin(b.t*.9)*.06, ry, b.rz||0, s).clone(), c = J.cible(b)||b, v = borne((c.y-b.y)/8, -1, 1), cli = (b.t%3.7) < .12;
      for (const z of [1,-1]) { m2.copy(m).multiply(R.matrice(-.74, .24, .39*z, 0, -.42*z, v*.35, .215, cli ? .03 : .215, .215)); R.poseM('oeil', m2, { teinte:b.furie ? [1,.35,.2] : [1,1,1], flash:b.flash }); m2.copy(m).multiply(R.matrice(-.8, .41, .4*z, -.55*z, -.42*z, -.12, .24, .075, .28)); R.poseM('paupiere', m2, { flash:b.flash }); }
      b.poings.forEach((p, i) => { const a = b.t*1.1+i*Math.PI; if (!p.vol) { p.x = lisse(p.x, b.x-1+Math.cos(a)*1.4, 7, dt); p.y = lisse(p.y, b.y+(i?-1:1)*(4.5+Math.sin(b.t*2+i)*.5), 7, dt); } p.a += dt*(p.vol?9:.8); R.pose('poing', p.x, p.y, 1, p.a, p.a*.7, 0, 1.3, { flash:b.flash*.5, lum:p.vol?2:1 }); });
    },
    debut(b) { b.poings = [0,1].map(() => ({ x:b.x, y:b.y, a:0, vol:0 })); }, dangers:b => b.poings.map(p => [p.x, p.y, 1.15]),
    bouge(b, dt) { if (!b.fixe) { b.y = lisse(b.y, Math.sin(b.t*.7)*J.G.hy*.5, 1.6, dt); b.x = lisse(b.x, b.xv+Math.sin(b.t*.43)*1.3, 1.6, dt); } },
    attaques:[
      function*(b) { for (let i = 0; i < (b.furie?6:4); i++) { const c = J.cible(b); J.ennemi(pioche(['moyen','mini']), { x:b.x-3, y:b.y+alea(-1.5,1.5), vx:-alea(9,12)*J.G.vit, vy:c ? borne((c.y-b.y)*.55, -6, 6)+alea(-1,1) : 0, lance:1 }); J.son('roche', b.x, .7); b.rz = .16; yield .42; b.rz = 0; } },
      function*(b) { for (const p of b.poings) { const c = J.cible(b); if (!c) return; const y = c.y; J.alerte(y, .75); p.vol = 1; const x0 = p.x; for (let t = 0; t < .75; t += .016) { p.x = lisse(p.x, b.x-1, 5, .016); p.y = lisse(p.y, y, 9, .016); yield .016; } J.son('missile', p.x, .8, .7); while (p.x > -R.HW-2) { p.x -= 27*J.G.vit*.016; if (Math.random()<.6) FX.fumee(p.x+1, p.y, .8, [.9,.3,.1]); yield .016; } p.x = R.HW+4; p.vol = 0; if (!b.furie) yield .7; } },
      function*(b) { for (let k = 0; k < (b.furie?3:2); k++) { J.cercle(b.x-1, b.y, b.furie?16:12, 7, [2,.7,.12], k*.15); b.rz = -.14; yield .75; b.rz = 0; } },
      function*(b) { if (!b.furie) return; b.fixe = 1; const c = J.cible(b), y = c ? borne(c.y, -6, 6) : 0; for (let t = 0; t < .8; t += .016) { b.y = lisse(b.y, y, 6, .016); b.x = lisse(b.x, b.xv+1.6, 4, .016); yield .016; } J.alerte(y, .7, 0, 3.2); yield .7; J.son('rugit', b.x, .7, 1.3); while (b.x > -R.HW+5) { b.x -= 24*J.G.vit*.016; R.etat.secousse = .35; yield .016; } J.cercle(b.x, b.y, 14, 7, [2,.7,.12]); J.son('grand', b.x, .8); yield .3; b.fixe = 0; yield 1.6; },
    ] },
  meduse: { nom:'La Reine Méduse', titre:'Elle danse, elle pique', pv:390, r:3, x:.55, voix:'boss2', c:[1.7,.4,1.7],
    parties:b => [[0,1.2,3.1]],
    dessine(b, dt) {
      const p = Math.sin(b.t*3.1), s = 3.1, f = { flash:b.flash, lum:.55+.25*p+(b.furie?.5:0), sx:1+.06*p, sz:1+.06*p, sy:1-.09*p }; R.pose('meduse', b.x, b.y, 0, .16, b.t*.25, Math.sin(b.t*1.1)*.1, s, f);
      const c = J.cible(b)||b, v = borne((c.y-b.y)/8, -1, 1), cli = (b.t%4.1) < .13; for (const z of [1,-1]) R.pose('oeil', b.x-1.85+(z>0?1.25:-.25), b.y+.9, 2.55+(z>0?.25:-.35), 0, .95, v*.35, .66, { sy:cli?.12:1, teinte:b.furie?[1,.4,.7]:[1,1,1], flash:b.flash });
      for (let i = 0; i < 9; i++) { const a = i/9*TAU+b.t*.25, bx = b.x+Math.cos(a)*2.3, bz = Math.sin(a)*2.3; for (let k = 0; k < 9; k++) { const u = k/9, w = Math.sin(b.t*2.6-k*.62+i*1.3)*(.25+u*1.5); R.pose('tentacule', bx+w*.8+Math.cos(a)*u*.8+(b.elan||0)*u*2.4, b.y-.5-k*.62*(1+.05*p), bz*(1-u*.35), 0, 0, Math.cos(b.t*2.6-k*.62+i*1.3)*.35, .5*(1-u*.66), { lum:1+(k%3===((b.t*8|0)%3)?2.2:0), flash:b.flash }); } }
    },
    bouge(b, dt) { const p = Math.max(0, Math.sin(b.t*3.1)); b.elan = lisse(b.elan||0, 0, 3, dt); b.y = lisse(b.y, 1.4+Math.sin(b.t*.55)*J.G.hy*.42+p*.5, 2, dt); b.x = lisse(b.x, b.xv+Math.sin(b.t*.38)*2.6, 1.4, dt); },
    attaques:[
      function*(b) { const n = b.furie?34:24, s = pioche([1,-1]); for (let i = 0; i < n; i++) { const a = Math.PI+Math.sin(i*.33)*1.05*s; J.balle(b.x-1.5, b.y+.4, Math.cos(a)*7.4, Math.sin(a)*7.4, [1.8,.4,1.6]); if (i%3===0) J.son('tirennemi', b.x, .4, 1.3); yield .1; } },
      function*(b) { for (let i = 0; i < (b.furie?9:6); i++) { J.ennemi('bebemeduse', { x:b.x-alea(0,2), y0:b.y+alea(-4,2), amp:1.2, ph:alea(TAU), vx:-alea(6,8)*J.G.vit }); yield .28; } },
      function*(b) { for (let k = 0; k < 3; k++) { J.cercle(b.x-.5, b.y, b.furie?18:14, 6+k*.6, k%2?[.4,1.5,1.8]:[1.8,.4,1.6], k*.2); yield .55; } },
      function*(b) { if (!b.furie) return; for (let k = 0; k < 3; k++) { J.vise(b.x-1.5, b.y, 5, .2, 9, [.4,1.5,1.8]); b.elan = -1; yield .6; } },
    ] },
  crabe: { nom:'Krabulon', titre:'Le pinceur des glaces', pv:470, r:3.2, x:.6, voix:'boss3', c:[.5,1.4,1.9],
    parties:b => [[-.4,0,2.9]],
    debut(b) { b.pinces = [1,-1].map(s => ({ s, x:b.x, y:b.y, o:.3, vol:0 })); }, dangers:b => b.pinces.map(p => [p.x-.8, p.y, 1.5]),
    dessine(b, dt) {
      const s = 2.7, by = b.y+Math.sin(b.t*4)*.08, f = { flash:b.flash, lum:.6+(b.furie?.7:0), teinte:b.furie ? [1,.62,.7] : [.62,.82,.95] }; R.pose('crabe', b.x, by, 0, .22, .82+Math.sin(b.t*.7)*.12, Math.sin(b.t*1.3)*.05, s, f); const c = J.cible(b)||b, v = borne((c.y-b.y)/8, -1, 1), cli = (b.t%3.3) < .12;
      m2.copy(R.matrice(b.x, by, 0, .22, .82+Math.sin(b.t*.7)*.12, Math.sin(b.t*1.3)*.05, s)); for (const z of [1,-1]) { m3.copy(m2).multiply(R.matrice(-.86, 1.12, .5*z, 0, 0, v*.4, .24, cli?.04:.24, .24)); R.poseM('oeil', m3, { teinte:b.furie?[1,.4,.3]:[1,1,1], flash:b.flash }); }
      for (const z of [1,-1]) for (let i = 0; i < 4; i++) { const a = Math.sin(b.t*5+i*1.6+(z>0?0:2))*.22; m3.copy(m2).multiply(R.matrice(.05+i*.3, -.15, z*(1.15), z*(-.75-i*.05)+a, 0, -.2+i*.22, .85)); R.poseM('patte', m3, f); m3.multiply(R.matrice(0, -1, 0, z*1.15, 0, 0, .9)); R.poseM('patte', m3, f); }
      for (const p of b.pinces) { if (!p.vol) { p.x = lisse(p.x, b.x-3.3+Math.sin(b.t*1.9+p.s)*.4, 6, dt); p.y = lisse(p.y, b.y+p.s*3.5+Math.cos(b.t*1.6+p.s)*.4, 6, dt); p.o = .3+.24*Math.sin(b.t*3.4+p.s); }
        const n = 5; for (let i = 1; i < n; i++) { const u = i/n; R.pose('tentacule', b.x-1.2+(p.x+1.2-b.x+1.2)*u, b.y+(p.y-b.y)*u+Math.sin(u*Math.PI)*p.s*.6, .9, 0, 0, 0, .48, { teinte:[.4,1.1,1.5], flash:b.flash }); }
        R.pose('pinceH', p.x, p.y, 1, 0, .42, -p.o, 1.75, f); R.pose('pinceB', p.x, p.y, 1, 0, .42, p.o, 1.75, f); }
    },
    bouge(b, dt) { b.y = lisse(b.y, Math.sin(b.t*.85)*J.G.hy*.5, 1.8, dt); b.x = lisse(b.x, b.xv+Math.sin(b.t*.5)*1.2, 1.5, dt); },
    attaques:[
      function*(b) { for (const p of b.pinces) { const c = J.cible(b); if (!c) return; const y = c.y; p.vol = 1; J.alerte(y, .8, 0, 1.5); for (let t = 0; t < .8; t += .016) { p.x = lisse(p.x, b.x-1.5, 5, .016); p.y = lisse(p.y, y, 8, .016); p.o = lisse(p.o, .75, 8, .016); yield .016; } J.son('missile', p.x, .9, .8); while (p.x > -R.HW+3) { p.x -= 34*J.G.vit*.016; yield .016; } p.o = 0; J.son('blinde', p.x, 1, .6); R.etat.secousse = .5; J.eclats(p.x-1, p.y, b.furie?8:5, [.5,1.4,1.9]); yield .25; for (let t = 0; t < .7; t += .016) { p.x = lisse(p.x, b.x-3, 5, .016); yield .016; } p.vol = 0; } },
      function*(b) { for (let k = 0; k < (b.furie?4:3); k++) { J.vise(b.x-3, b.y, b.furie?7:5, .19, 8.5, [.5,1.4,1.9]); J.son('glace', b.x, .5); yield .62; } },
      function*(b) { for (let i = 0; i < (b.furie?8:5); i++) { J.ennemi('glacon', { x:b.x-2, y:b.y+alea(-3,3), vx:-alea(10,14)*J.G.vit, vy:alea(-4,4), lance:1 }); yield .32; } },
      function*(b) { if (!b.furie) return; for (let k = 0; k < 16; k++) { const y = (k%2?-1:1)*(1-(k/16))*J.G.hy; J.balle(R.HW, y, -11, 0, [.5,1.4,1.9]); yield .13; } },
    ] },
  serpent: { nom:'Volcanor', titre:'Le serpent de lave', pv:560, r:2.4, x:.5, voix:'boss4', c:[2.1,.8,.12],
    parties:b => [[0,.3,2.3], ...b.seg.slice(1).map(s => [s.x-b.x, s.y-b.y, 1.2, .35])],
    debut(b) { b.seg = Array.from({ length:11 }, (_, i) => ({ x:b.x+2+i*1.6, y:b.y, a:0 })); b.ph = 0; b.lent = 1; b.g = 0; },
    dangers:b => b.seg.map(s => [s.x, s.y, 1.1]),
    dessine(b, dt) {
      const f = { flash:b.flash, lum:.8+.3*Math.sin(b.t*4)+(b.furie?1.2:0) }, a = b.ang||0, g = b.g; m2.copy(R.matrice(b.x, b.y, 0, .12, .62, a, 1.75)); R.poseM('serpent', m2, f); m3.copy(m2).multiply(R.matrice(.35, 0, 0, 0, 0, .08+g*.5, 1)); R.poseM('machoire', m3, f);
      b.seg.forEach((s, i) => { const k = 1.36*(1-i/b.seg.length*.62); R.pose('anneau', s.x, s.y, -.4-i*.12, .1, .5, s.a, k, { flash:b.flash*.5, lum:.8+.9*Math.max(0, Math.sin(b.t*6-i*.7))+(b.furie?.8:0) }); });
      if (Math.random() < dt*30) FX.braise(b.x-2.6, b.y, 1);
    },
    bouge(b, dt) {
      b.g = lisse(b.g, b.gueule?1:.12+.1*Math.sin(b.t*3), 9, dt); b.ph += dt*(b.furie?.92:.7)*b.lent; const p = b.ph, ox = b.x, oy = b.y;
      if (!b.fixe) { const tx = R.HW*(.36+.36*Math.cos(p*.9)), ty = Math.sin(p*1.8)*J.G.hy*.72; b.x = lisse(b.x, tx, 2.6, dt); b.y = lisse(b.y, ty, 2.6, dt); }
      const vy = (b.y-oy)/dt; b.ang = lisse(b.ang||0, borne(-vy*.035, -.6, .6), 5, dt); let px = b.x+1.5, py = b.y; for (const s of b.seg) { const dx = s.x-px, dy = s.y-py, d = Math.hypot(dx, dy)||1, l = 1.42; const nx = px+dx/d*l, ny = py+dy/d*l; s.x = nx+dt*5*(nx < px+l ? 1 : 0); s.y = ny+Math.sin(b.t*3+s.x)*dt*.8; s.a = Math.atan2(s.y-py, s.x-px); px = s.x; py = s.y; }
    },
    attaques:[
      function*(b) { b.gueule = 1; b.lent = .45; J.son('charge', b.x, .5, 1.3); yield .7; for (let i = 0; i < (b.furie?26:18); i++) { const c = J.cible(b), a = c ? Math.atan2(c.y-b.y, c.x-b.x+2) : Math.PI, q = a+Math.sin(i*.9)*.28; J.balle(b.x-2.8, b.y-.3, Math.cos(q)*11, Math.sin(q)*11, [2.1,.8,.12], .42); if (i%2) J.son('tirennemi', b.x, .4, .7); yield .1; } b.gueule = 0; b.lent = 1; },
      function*(b) { for (let k = 0; k < (b.furie?3:2); k++) { const c = J.cible(b); J.rayon(c ? c.y : 0, 1.3, .7, 1.2, [2.1,.8,.12]); yield 1.5; } },
      function*(b) { for (const i of [2,5,8]) { const s = b.seg[i]; if (s) J.cercle(s.x, s.y, b.furie?12:9, 6.5, [2.1,.6,.1], i); yield .45; } },
      function*(b) { for (let i = 0; i < 5; i++) { J.ennemi(pioche(['moyen','mini']), { x:R.HW+2, y:alea(-1,1)*J.G.hy, vx:-alea(9,13)*J.G.vit, vy:alea(-2,2), lance:1 }); yield .3; } },
    ] },
  maxitron: { nom:'Maxitron', titre:'Le chef de tous les robots', pv:820, r:3.6, x:.56, voix:'boss5', c:[1.9,.5,.2],
    parties:b => [[0,0,3.5]],
    debut(b) { b.tour = [1,-1].map(s => ({ s, pv:b.pvMax*.13, x:0, y:0, a:Math.PI, flash:0, rech:1+s*.4 })); b.oy = 0; },
    annexes:b => b.tour.filter(t => t.pv > 0),
    dessine(b, dt) {
      const f = { flash:b.flash, lum:1+(b.furie?.9*(1+Math.sin(b.t*12)):0) }, ry = .74+Math.sin(b.t*.5)*.14, s = 3; m2.copy(R.matrice(b.x, b.y, 0, Math.sin(b.t*.8)*.05, ry, 0, s)); R.poseM('maxitron', m2, f); const c = J.cible(b)||b; b.oy = lisse(b.oy, borne((c.y-b.y)/9, -1, 1), 4, dt);
      const q = b.charge||0; for (const z of [1,-1]) { m3.copy(m2).multiply(R.matrice(-1.12, .24, .4*z, 0, -.36*z, b.oy*.4, .215)); R.poseM('oeil', m3, { teinte:q||b.furie ? [1.4,.2,.15] : [.5,1.2,1.4], lum:2+q*8, flash:b.flash*.6+q*.4 }); }
      for (const t of b.tour) { t.x = b.x-1.2; t.y = b.y+t.s*4.9+Math.sin(b.t*1.7+t.s)*.3; if (t.pv > 0) { R.pose('tourelle', t.x, t.y, 0, 0, .25, t.a-Math.PI, 1.5, { flash:t.flash, lum:t.rech<.4?4:1 }); t.flash = Math.max(0, t.flash-dt*7); } else if (Math.random() < dt*14) FX.fumee(t.x, b.y+t.s*3, .9, [.3,.3,.35]); for (let i = 1; i < 4; i++) R.pose('tentacule', b.x+(t.x-b.x)*i/4, b.y+t.s*(2.6+i*.5), -.4, 0, 0, 0, .55, { teinte:[.5,.55,.65] }); }
      if (q) R.quad(R.K.eclat, b.x-3.4, b.y+.7, 3, 5*q, 5*q, b.t*3, 2, .4, .3, q);
    },
    bouge(b, dt) { if (!b.fixe) { b.y = lisse(b.y, Math.sin(b.t*.62)*J.G.hy*.36, 1.5, dt); b.x = lisse(b.x, b.xv+Math.sin(b.t*.4)*1.4, 1.5, dt); }
      for (const t of b.tour) if (t.pv > 0 && b.actif) { const c = J.cible(t); if (c) t.a = Math.atan2(c.y-t.y, c.x-t.x); t.rech -= dt; if (t.rech < 0) { t.rech = b.furie?1.5:2.1; J.vise(t.x+Math.cos(t.a)*2, t.y+Math.sin(t.a)*2, 1, 0, 9.5, [1.9,.5,.2]); } } },
    attaques:[
      function*(b) { J.son('charge', b.x, .9); b.fixe = 1; const c = J.cible(b), y0 = c ? c.y : 0; for (let t = 0; t < 1.3; t += .03) { b.charge = t/1.3; b.y = lisse(b.y, borne(y0, -6, 6)-.7, 4, .03); yield .03; } J.rayon(b.y+.7, .35, b.furie?1.5:1, 1.3, [2,.35,.25], b); yield .5; b.charge = 0; for (let t = 0; t < (b.furie?1.2:.6); t += .03) { const d = J.cible(b); if (d && b.furie) b.y += borne(d.y-b.y-.7, -1, 1)*.03*3.4; yield .03; } b.fixe = 0; yield .5; },
      function*(b) { const n = b.furie?3:2; for (let k = 0; k < n; k++) { J.cercle(b.x-1, b.y, b.furie?20:16, 7+k, k%2?[.4,1.4,1.8]:[1.9,.5,.2], k*.12); yield .6; } },
      function*(b) { VAGUES[b.furie?'sinus':'file'](0, J.G, 'drone'); yield 1; if (b.furie) VAGUES.v(0, J.G, 'flecheur'); yield 1.2; },
      function*(b) { for (let i = 0; i < 28; i++) { const a = Math.PI+Math.sin(i*.42)*.95; J.balle(b.x-3, b.y-1.4, Math.cos(a)*9, Math.sin(a)*9, [1.9,.9,.2]); if (i%3===0) J.son('tirennemi', b.x, .4); yield b.furie?.07:.1; } },
    ] },
};
const m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4();

// Règles du jeu : pilotes, tirs, collisions, déroulé des niveaux. L'affichage passe par R (rendu.js) et UI (interface.js).
const CLE = 'copains-espace3';
const S = (() => {
  const base = { v:1, cristaux:0, mondes:[0,0,0,0,0], ouvert:0, vaisseaux:['faucon','titan','eclair'], amelio:{ canon:0, coque:0, missile:0, aimant:0 }, choix:[0,1], niveau:'petit', records:[], succes:[], pseudo:'', vus:{},
    stats:{ parties:0, detruits:0, boss:0, cristaux:0, bonus:0, temps:0, sansfin:0, combo:0, duo:0, sauvetages:0 }, regl:{ musique:7, effets:8, voix:10, bande:'jeu', auto:null, vibre:true, image:'auto', secousse:true } };
  let d = structuredClone(base); const nb = (v, m = 1e9) => Number.isFinite(v) ? Math.max(0, Math.min(m, v)) : 0;
  try { const l = JSON.parse(localStorage.getItem(CLE)||'null'); if (l && typeof l==='object') { d = { ...d, ...l, amelio:{ ...base.amelio, ...l.amelio }, stats:{ ...base.stats, ...l.stats }, regl:{ ...base.regl, ...l.regl }, vus:{ ...l.vus } }; }
    else { d.pseudo = (localStorage.getItem('copains-espacePseudo')||'').slice(0,12); d.regl.bande = ['jeu','marseillaise','usa'][+localStorage.getItem('copains-espaceMusic')||0]||'jeu'; } } catch {}
  d.cristaux = nb(d.cristaux); d.ouvert = nb(d.ouvert, 5)|0; if (!Array.isArray(d.mondes) || d.mondes.length!==5) d.mondes = [0,0,0,0,0]; if (!Array.isArray(d.records)) d.records = []; if (!Array.isArray(d.succes)) d.succes = []; if (!Array.isArray(d.vaisseaux)) d.vaisseaux = [...base.vaisseaux]; if (!NIVEAUX[d.niveau]) d.niveau = 'petit';
  if (!Array.isArray(d.choix)) d.choix = [0,1]; d.choix = [0,1].map(i => d.vaisseaux.includes(VAISSEAUX[d.choix[i]]?.id) ? d.choix[i] : i); for (const a of AMELIO) d.amelio[a.id] = nb(d.amelio[a.id], 3)|0;
  return { d, sauve() { try { localStorage.setItem(CLE, JSON.stringify(d)); } catch {} }, efface() { try { localStorage.removeItem(CLE); } catch {} } };
})();
const TACTILE = matchMedia('(hover:none) and (pointer:coarse)').matches, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SUCCES = [
  { id:'premier', nom:'Premier vol', but:'Finir le premier monde', ok:() => S.d.mondes[0] > 0 },
  { id:'parfait', nom:'Sans une rayure', but:'Finir un monde sans être touché', ok:p => p?.gagne && p.touches===0 },
  { id:'combo', nom:'Enchaînement', but:'Atteindre le combo ×5', ok:() => S.d.stats.combo >= 5 },
  { id:'cent', nom:'Tireur d’élite', but:'Détruire 500 ennemis', ok:() => S.d.stats.detruits >= 500 },
  { id:'mille', nom:'Légende', but:'Détruire 3 000 ennemis', ok:() => S.d.stats.detruits >= 3000 },
  { id:'tresor', nom:'Trésor', but:'Ramasser 1 000 cristaux', ok:() => S.d.stats.cristaux >= 1000 },
  { id:'chasseur', nom:'Chasseur de boss', but:'Vaincre 10 boss', ok:() => S.d.stats.boss >= 10 },
  { id:'galaxie', nom:'Héros de la galaxie', but:'Vaincre Maxitron', ok:() => S.d.mondes[4] > 0 },
  { id:'etoiles', nom:'Ciel étoilé', but:'Gagner les 15 étoiles', ok:() => S.d.mondes.reduce((a, b) => a+b, 0)===15 },
  { id:'duo', nom:'Meilleurs copains', but:'Finir un monde à deux', ok:p => p?.gagne && p.duo },
  { id:'sauveur', nom:'Sauveur', but:'Secourir 5 fois ton copain', ok:() => S.d.stats.sauvetages >= 5 },
  { id:'loin', nom:'Très, très loin', but:'Battre 5 boss dans un voyage sans fin', ok:() => S.d.stats.sansfin >= 5 },
  { id:'garage', nom:'Collectionneur', but:'Posséder les 5 vaisseaux', ok:() => S.d.vaisseaux.length >= 5 },
  { id:'as', nom:'As des as', but:'Finir un monde en niveau As', ok:p => p?.gagne && p.niveau==='as' },
];

// ───── Particules ─────
const FX = (() => {
  const l = [], libre = []; const max = () => [420,800,1300][R.qual];
  function p(k, x, y, z, vx, vy, w, h, vie, r, g, b, a = 1, o) { if (l.length > max()) return null; const q = libre.pop()||{}; q.k=k; q.x=x; q.y=y; q.z=z; q.vx=vx; q.vy=vy; q.w=w; q.h=h; q.vie=q.max=vie; q.r=r; q.g=g; q.b=b; q.a=a; q.rot=0; q.vr=0; q.gr=0; q.fr=0; q.s=Math.random(); q.suit=0; q.mode=0; if (o) Object.assign(q, o); l.push(q); return q; }
  const trait = (x, y, vx, vy, vie, t, r, g, b) => p(R.K.trait, x, y, .3, vx, vy, t*3, t*.5, vie, r, g, b, 1, { suit:1, fr:2.2 });
  const fumee = (x, y, s, c, v = 1) => p(R.K.fumee, x+alea(-.2,.2), y+alea(-.2,.2), -.5, alea(-1,1)*v-1, alea(-1,1)*v, s, s, alea(.5,1), c[0], c[1], c[2], .8, { rot:alea(TAU), vr:alea(-1,1), gr:1.7, fr:1.4 });
  const braise = (x, y, s) => p(R.K.halo, x, y, .3, alea(-3,1), alea(-1,3), .22*s, .22*s, alea(.4,.9), 2.2, .8, .15, 1, {});
  const onde = (x, y, s, c, vie = .5) => p(R.K.onde, x, y, .2, 0, 0, s*.25, s*.25, vie, c[0], c[1], c[2], 1, { mode:1, but:s });
  const flash = (x, y, s, c, vie = .14) => p(R.K.eclat, x, y, .6, 0, 0, s, s, vie, c[0], c[1], c[2], 1, { rot:alea(TAU), gr:-.6 });
  function impact(x, y, c, n = 5) { flash(x, y, 1.1, c, .1); for (let i = 0; i < n; i++) { const a = alea(TAU), v = alea(4,13); trait(x, y, Math.cos(a)*v, Math.sin(a)*v, alea(.12,.3), .22, ...c); } }
  function boum(x, y, s, c = [2,.8,.2]) {
    const g = 1/Math.max(1, s*.55); flash(x, y, Math.min(7, s*3.4), [c[0]*.6+g, c[1]*.6+g, c[2]*.6+g*.8], .16); p(R.K.halo, x, y, .4, 0, 0, Math.min(8.5, s*4.2), Math.min(8.5, s*4.2), .42, c[0], c[1], c[2], .3+g); onde(x, y, s*2.7, c, .3+s*.1); R.eclaire(x, y, c[0], c[1], c[2], Math.min(3.4, .8+s*.7));
    const n = Math.round(7+s*7); for (let i = 0; i < n; i++) { const a = alea(TAU), v = alea(5,17)*(.6+s*.35); trait(x, y, Math.cos(a)*v, Math.sin(a)*v, alea(.25,.65), alea(.25,.45)*(.7+s*.25), c[0]+.3, c[1]+.2, c[2]+.1); }
    for (let i = 0; i < 3+s*3; i++) { const a = alea(TAU), v = alea(1,4)*s*.7; p(R.K.fumee, x+Math.cos(a)*s*.3, y+Math.sin(a)*s*.3, .1, Math.cos(a)*v-1, Math.sin(a)*v, s*alea(.5,1), s*alea(.5,1), alea(.35,.75), c[0]*(.5+1.1*g), c[1]*(.4+g), c[2]*(.4+.8*g), 1, { rot:alea(TAU), vr:alea(-2,2), gr:1.5, fr:2, feu:1 }); }
  }
  function maj(dt) { for (let i = l.length-1; i >= 0; i--) { const q = l[i]; q.vie -= dt; if (q.vie <= 0) { libre.push(q); l[i] = l[l.length-1]; l.pop(); continue; } const f = Math.exp(-q.fr*dt); q.vx *= f; q.vy *= f; q.x += q.vx*dt; q.y += q.vy*dt; q.rot += q.vr*dt; if (q.gr) { const g = 1+q.gr*dt; q.w *= g; q.h *= g; } } }
  function dessine() { for (const q of l) { const u = q.vie/q.max; let a = q.a*u, w = q.w, h = q.h, r = q.r, g = q.g, b = q.b; if (q.mode===1) { const e = 1-u*u*u; w = h = q.but*e; a = u; } else if (q.feu) { const k = u*u; r = r*k+.05; g = g*k*k+.04; b = b*k*k+.05; a = Math.min(1, u*2)*.9; } R.quad(q.k, q.x, q.y, q.z, w, h, q.suit ? Math.atan2(q.vy, q.vx) : q.rot, r, g, b, a, q.s*9); } }
  return { p, trait, fumee, braise, onde, flash, impact, boum, maj, dessine, vide(){ libre.push(...l.splice(0)); }, get n(){ return l.length; } };
})();

const J = (() => {
  let etat = 'menu', mode = 'aventure', M = MONDES[0], im = 0, joueurs = [], ennemis = [], tirs = [], balles = [], objets = [], alertes = [], rayons = [], popups = [], boss = null, scr = null, temps = 0, lent = 1, lentT = 0, deco = [], partie = null, comboN = 0, comboT = 0, bonusT = 0, avance = 0, intro = 0, fin = null, tour = 0;
  const G = { hy:8.6, dens:1, dur:0, vit:1, tir:0, nb:NIVEAUX.petit }, cibles = [];
  const pan = x => x/R.HW*.7, son = (n, x = 0, v = 1, p = alea(.94,1.07)) => A.son(n, v, p, pan(x));
  const vibre = (ms, i) => { if (!S.d.regl.vibre) return; try { navigator.vibrate?.(ms); } catch {} for (const [k, p] of joueurs.entries()) if (i===undefined || i===k) try { p.pad?.vibrationActuator?.playEffect('dual-rumble', { duration:ms*3, strongMagnitude:.7, weakMagnitude:.5 }); } catch {} };
  const secoue = v => { if (S.d.regl.secousse && !CALME) R.etat.secousse = Math.min(1.1, Math.max(R.etat.secousse, v)); };
  const cible = e => { let m = null, d = 1e9; for (const p of joueurs) if (!p.bulle) { const k = (p.x-e.x)**2+(p.y-e.y)**2; if (k < d) { d = k; m = p; } } return m; };

  // ───── Création ─────
  function ennemi(type, o) {
    const T = ENNEMIS[type], n = Array.isArray(T.m) ? pioche(T.m) : T.m, e = { type, T, m:n, x:0, y:o.y0??0, vx:0, vy:0, t:0, amp:0, ph:0, flash:0, rx:T.roc?alea(TAU):0, ry:T.roc?alea(TAU):(T.lacet||0), rz:0, wx:T.roc?alea(-1.4,1.4):0, wy:T.roc?alea(-1.4,1.4):0, et:0, rech:9, cad:3, s:T.s*(o.grand||1), r:T.r*(o.grand||1), vit:G.vit, ...o };
    e.pvMax = e.pv = Math.max(.8, T.pv*G.nb.pv*(1+tour*.35)*(joueurs.length > 1 ? 1.25 : 1)); if (T.bonus) e.bonus = 1; if (!o.lance && type!=='mini') partie.vus++; ennemis.push(e); return e;
  }
  const COMP = { gros:'derive', moyen:'derive', mini:'derive', glacon:'derive', cargo:'drone', bebemeduse:'meduse' };
  function balle(x, y, vx, vy, c, r = .3) { if (balles.length > 260) return; const k = G.nb.balles*(1+tour*.05); c = M.balle||c; balles.push({ x, y, vx:vx*k, vy:vy*k, c, r, t:0, s:Math.random() }); }
  function vise(x, y, n, ec, v, c) { const p = cible({ x, y }); if (!p || p.x > x+1) return; const a = Math.atan2(p.y-y, p.x-x); for (let i = 0; i < n; i++) { const b = a+(i-(n-1)/2)*ec; balle(x, y, Math.cos(b)*v, Math.sin(b)*v, c); } FX.flash(x, y, 1.6, c, .1); son('tirennemi', x, .55); }
  function cercle(x, y, n, v, c, d = 0) { for (let i = 0; i < n; i++) { const a = (i/n)*TAU+d; balle(x, y, Math.cos(a)*v, Math.sin(a)*v, c); } FX.onde(x, y, 3, c, .3); son('tirennemi', x, .9, .7); }
  function eclats(x, y, n, c) { for (let i = 0; i < n; i++) { const a = alea(-1.2,1.2); balle(x, y, Math.cos(a)*alea(6,10), Math.sin(a)*alea(6,10), c); } FX.impact(x, y, c, 14); son('glace', x, .9); }
  const alerte = (y, d, a = 0, h = 1.2) => alertes.push({ y, t:0, d, a, h });
  const rayon = (y, av, d, h, c, src) => { rayons.push({ y, av, d, h, c, src, t:0 }); if (!src) alerte(y, av, 0, h); };
  function objet(type, x, y, o) { objets.push({ type, x, y, vx:alea(-5,3), vy:alea(-4,4), t:0, ph:alea(TAU), ...o }); }
  function cristaux(x, y, n) { for (let i = 0; i < n; i++) objet('cristal', x, y, { vx:alea(-7,5), vy:alea(-6,6) }); }

  // ───── Points, dégâts ─────
  const mult = () => Math.min(5, 1+(comboN/6|0));
  function points(n, x, y) { const g = Math.round(n*mult()); partie.score += g; return g; }
  function abat(e, p, boum) {
    if (e.mort) return; e.mort = 1; const T = e.T, c = T.c||(e.glace||T.glace ? [.5,1.3,1.9] : T.roc ? [1.9,.95,.35] : [2,.75,.2]); FX.boum(e.x, e.y, e.r*1.05, c);
    if (T.roc) { son(T.glace ? 'glace' : 'roche', e.x, .5+e.r*.25); for (let i = 0; i < 4; i++) { const a = alea(TAU), v = alea(3,9); objets.push({ type:'debris', m:T.glace?'glacon':'roc4', s:alea(.1,.24)*e.r, x:e.x, y:e.y, vx:Math.cos(a)*v-3, vy:Math.sin(a)*v, t:0, vie:alea(.5,1.1), ph:alea(TAU) }); } } 
    son(e.r > 1.4 ? 'moyen' : 'petit', e.x, .8); secoue(.12+e.r*.14);
    if (T.casse) { const [q, a, b] = T.casse, n = Math.round(alea(a,b)); for (let i = 0; i < n; i++) { const w = alea(TAU); ennemi(q, { x:e.x+Math.cos(w)*.6, y:e.y+Math.sin(w)*.6, vx:e.vx*.8+Math.cos(w)*2.6, vy:Math.sin(w)*3.4, lance:1 }); } }
    if (boum && e.type==='mine') { cercle(e.x, e.y, 8, 7, [1.9,.4,.2]); }
    if (p===null) return;
    partie.abattus += e.lance ? 0 : 1; S.d.stats.detruits++; comboN++; comboT = 2.6; const k = mult(); if (k > partie.mult) { partie.mult = k; S.d.stats.combo = Math.max(S.d.stats.combo, k); } if (comboN%6===0 && comboN <= 24) { son('combo', 0, .8, .85+k*.08); UI.combo(k); if (k===3 || k===5) A.voix(pioche(['bravo1','bravo2','bravo3','bravo4']), 1); }
    const g = points(T.pts, e.x, e.y); if (T.pts >= 80) UI.bulle('+'+g, e.x, e.y); cristaux(e.x, e.y, T.cr ?? (Math.random() < .28 ? 1 : 0));
    if (e.bonus) bonus(e.x, e.y, 'laser'); else if (bonusT > 11+3*(1-G.dur) && !boss) bonus(e.x, e.y);
  }
  function bonus(x, y, force) {
    bonusT = 0; const v = joueurs.filter(p => !p.bulle), blesse = v.some(p => p.pv < p.pvMax*.6), l = []; const aj = (t, n) => { while (n-- > 0) l.push(t); };
    aj('coeur', blesse ? 5 : 1); aj('laser', v.some(p => p.laser < 5) ? 5 : 0); aj('rapide', 2); aj('bouclier', 3); aj('missile', 2); aj('copain', v.some(p => !p.copain) ? 2 : 0); objet(force||pioche(l), x, y, { vx:-1, vy:0, y0:y });
  }
  function prend(p, o) {
    if (o.type==='cristal') { const n = VAISSEAUX[p.v].chance||1; partie.cristaux += n; S.d.cristaux += n; S.d.stats.cristaux += n; partie.score += 5; son('cristal', o.x, .55, 1+Math.min(.5, (partie.suite = (temps-(partie.tc||0) < .6 ? (partie.suite||0)+.04 : 0)))); partie.tc = temps; FX.flash(o.x, o.y, .9, [.3,1.4,1.7], .12); return; }
    S.d.stats.bonus++; points(50, o.x, o.y); FX.onde(p.x, p.y, 3.4, [.6,1.5,1.2], .4); FX.flash(o.x, o.y, 2.4, [1.4,1.4,1], .2); const nom = { coeur:'Un cœur de plus !', laser:'Laser plus puissant !', rapide:'Tir rapide !', bouclier:'Bouclier !', missile:'Méga missile !', copain:'Copain robot !' }[o.type]; let vx = o.type;
    if (o.type==='coeur') { p.pv = Math.min(p.pvMax, p.pv+1); son('vie', p.x); } else if (o.type==='bouclier') { p.bouc = 14; son('bouclier', p.x); } else if (o.type==='laser') { if (p.laser < 5) p.laser++; if (p.laser===5) vx = 'laserMax'; son('montee', p.x); } else if (o.type==='rapide') { p.rapide = 11; son('bonus', p.x); } else if (o.type==='missile') { p.mega = Math.min(3, p.mega+1); son('bonus', p.x); } else { p.copain = 22; son('bonus', p.x); }
    UI.bulle(o.type==='laser' && p.laser===5 ? 'Laser au maximum !' : nom, p.x, p.y+1.6, 1); A.voix(vx, 2); vibre(18);
  }
  function blesse(p) {
    if (p.inv > 0 || p.bulle || etat!=='jeu' || fin) return; if (p.bouc > 0) { p.bouc = 0; p.inv = 1.1; son('bouclier', p.x, 1, .7); FX.onde(p.x, p.y, 4, [.3,1.3,1.8], .4); secoue(.3); return; }
    p.pv--; p.inv = 2.1; partie.touches++; comboN = 0; comboT = 0; if (S.d.niveau!=='petit' && p.laser > 1) p.laser--; son('aie', p.x); secoue(.75); if (!CALME) R.etat.aberration = 1; UI.aie(); vibre(90, joueurs.indexOf(p)); FX.boum(p.x, p.y, .8, [2,.6,.3]); lenteur(.35, .12);
    if (p.pv <= 0) {
      FX.boum(p.x, p.y, 2.1, [2,.7,.2]); son('moyen', p.x); const autre = joueurs.find(q => q!==p && !q.bulle);
      if (autre) { p.bulle = 1; p.pv = 0; p.bouc = 0; A.voix('sauve', 3); UI.annonce('Touche la bulle pour sauver ton copain !'); } else perdu(p);
    } else if (p.pv===1) A.voix('faible', 2);
  }
  const lenteur = (v, d) => { if (CALME) return; lent = v; lentT = d; };
  function explose(x, y, r, d, p) { for (const e of ennemis) if (!e.mort && Math.hypot(e.x-x, e.y-y) < r+e.r) toucheE(e, d, p); if (boss?.actif) { if (boss.D.parties(boss).some(([a,b,q]) => Math.hypot(boss.x+a-x, boss.y+b-y) < r+q)) toucheB(d*.6, x, y); for (const t of boss.D.annexes?.(boss)||[]) if (Math.hypot(t.x-x, t.y-y) < r+1.2) toucheT(t, d); } balles = balles.filter(b => { if (Math.hypot(b.x-x, b.y-y) < r) { FX.flash(b.x, b.y, .8, b.c, .1); return false; } return true; }); }
  function toucheE(e, d, p) { if (e.x > R.HW+.9) return; e.pv -= d; e.flash = 1; if (e.pv <= 0) abat(e, p||undefined); else son(e.T.roc ? 'blinde' : 'touche', e.x, .55); }
  function toucheB(d, x, y) { if (!boss?.actif) return; boss.pv -= d; boss.flash = Math.max(boss.flash, Math.min(.42, boss.flash+.15)); partie.score += Math.round(d*2); son('touche', x, .4, alea(.7,.85)); if (boss.pv <= 0) return tueBoss(); if (!boss.furie && boss.pv < boss.pvMax*.5) furie(); }
  function toucheT(t, d) { t.pv -= d; t.flash = 1; son('blinde', t.x, .5); if (t.pv <= 0) { FX.boum(t.x, t.y, 2, [2,.7,.2]); son('moyen', t.x); points(300); cristaux(t.x, t.y, 6); bonus(t.x, t.y); } }

  // ───── Boss ─────
  function faitBoss(id) {
    const D = BOSS[id], pv = D.pv*G.nb.boss*(joueurs.length > 1 ? 1.45 : 1)*(1+tour*.4)*Math.max(.55, 1-.15*(partie.essais||0)); boss = { id, D, nom:D.nom, x:R.HW+8, y:0, xv:Math.max(R.HW*D.x, R.HW-6.8), t:0, pv, pvMax:pv, flash:0, r:D.r }; D.debut?.(boss); return boss;
  }
  function* combat(b) { let der = -1; const L = b.D.attaques; while (true) { let i; do i = Math.random()*L.length|0; while (i===der || (i===3 && !b.furie && /if \(!b\.furie\) return/.test(L[3]))); der = i; yield* L[i](b); b.fixe = 0; yield b.furie ? .75 : 1.25; } }
  function furie() { const b = boss; b.furie = 1; b.gen = combat(b); b.att = 1.5; b.fixe = 0; b.charge = 0; b.gueule = 0; b.lent = 1; b.poings?.forEach(p => { p.vol = 0; }); b.pinces?.forEach(p => { p.vol = 0; }); son('rugit', b.x, 1, .85); A.voix('furie', 3); UI.annonce('Il est en colère !'); secoue(.9); FX.onde(b.x, b.y, 14, b.D.c, .8); lenteur(.3, .35); balles = []; bonus(b.x-3, b.y); }
  function tueBoss() {
    const b = boss; b.actif = 0; b.mort = .001; b.gen = null; balles = []; rayons = []; alertes = []; for (const e of ennemis) if (!e.mort) { e.mort = 1; FX.boum(e.x, e.y, e.r); } ennemis = []; points(2000+im*500); S.d.stats.boss++; partie.boss = (partie.boss||0)+1; if (mode==='sansfin') S.d.stats.sansfin = Math.max(S.d.stats.sansfin, partie.boss); son('mortboss', b.x); A.silence(); lenteur(.22, .9); secoue(1); if (!CALME) R.etat.aberration = 1.4; vibre(200); S.sauve();
    for (const p of joueurs) p.inv = 99;
  }
  function majBoss(dt) {
    const b = boss; b.t += dt; b.flash = Math.max(0, b.flash-dt*6);
    if (b.mort) {
      const u = b.mort += dt; b.x += Math.sin(u*70)*dt*3; b.y -= dt*.8*u; b.rz = (b.rz||0)+dt*.12; b.flash = .22+.18*Math.sin(u*11);
      if (Math.random() < dt*16) { const a = alea(TAU), r = alea(b.r); FX.boum(b.x+Math.cos(a)*r, b.y+Math.sin(a)*r, alea(.7,1.7), b.D.c); if (Math.random() < .5) son('petit', b.x, .7); }
      if (u > 2.3) { FX.boum(b.x, b.y, 5.5, b.D.c); for (let i = 0; i < 5; i++) FX.onde(b.x, b.y, 8+i*5, i%2 ? [1.6,1.6,1.4] : b.D.c, .6+i*.18); son('mega', b.x); R.etat.blanc = CALME ? .1 : .4; secoue(1.1); cristaux(b.x, b.y, 26+im*6); for (let i = 0; i < 10; i++) FX.p(R.K.eclat, b.x+alea(-4,4), b.y+alea(-3,3), 1, 0, 0, 3, 3, alea(.4,1.2), 1.6, 1.4, .8); boss = null; UI.boss(null); }
      return;
    }
    b.D.bouge(b, dt); if (b.actif) { if (b.att > 0) b.att -= dt; else { b.co = (b.co||0)-dt; let n = 0; while (b.co <= 0 && b.gen && n++ < 40) { const r = b.gen.next(); if (r.done) break; b.co += Math.max(.004, r.value); } } }
    for (const p of joueurs) if (!p.bulle && b.actif) for (const [x, y, r] of [...b.D.parties(b).map(([a, c, r]) => [b.x+a, b.y+c, r*.86]), ...(b.D.dangers?.(b)||[])]) if (Math.hypot(p.x-x, p.y-y) < r+.55) { blesse(p); const a = Math.atan2(p.y-y, p.x-x-1); p.vx += Math.cos(a)*16; p.vy += Math.sin(a)*16; }
    UI.boss(b);
  }

  // ───── Déroulé d'un monde ─────
  function* deroule() {
    if (!partie.auBoss) {
      yield partie.etape ? .7 : 2.1; UI.monde(im, M, tour); A.voix(mode==='sansfin' && tour===0 && partie.boss===undefined ? 'infini' : 'monde'+(im+1), 3); yield 2.6; if (!S.d.vus.tuto) { UI.tuto(); S.d.vus.tuto = 1; S.sauve(); }
      const duree = mode==='sansfin' ? 30 : 62, moit = duree*.5; let fait = false; const t0 = temps; let der = null;
      while (temps-t0 < duree) { const u = (temps-t0)/duree; G.dur = Math.min(1, u*.8+im*.1+tour*.2); avance = u*.92; if (!fait && temps-t0 > moit) { fait = true; if (mode!=='sansfin' || Math.random() < .5) yield* EVENEMENTS[M.event](G); } let w; const tot = M.vagues.reduce((a, v) => a+v[1], 0); do { let r = Math.random()*tot; w = M.vagues.find(v => (r -= v[1]) < 0); } while (w===der && M.vagues.length > 2 && Math.random() < .7); der = w; VAGUES[w[0]](0, G, w[2]); yield alea(2.1,2.9)/(.72+G.dens*.28)/(1+G.dur*.35); }
      avance = .95; let k = 0; while (ennemis.length && k++ < 60) yield .1; yield .6; partie.auBoss = 1; 
    } else yield 2.1;
    avance = 1; UI.point(); A.musique(bande('boss')); A.voix('attention', 4); son('alarme', 0, .9, 1); UI.alarme(M.boss); for (const p of joueurs) if (!p.bulle) p.pv = Math.min(p.pvMax, p.pv+1); yield 2.3;
    const b = faitBoss(M.boss); intro = 1; UI.carte(b.D); yield .8; A.voix(b.D.voix, 4); son('rugit', b.x, .9); secoue(.6); yield 2.3; intro = 0; b.actif = 1; b.gen = combat(b); b.att = .5; if (partie.essais) bonus(0, 0);
    while (boss) yield .1; yield .9; son('victoire', 0, 1, 1); A.voix(im===4 && mode!=='sansfin' ? 'galaxie' : 'gagne', 4); yield 2.2;
    if (mode==='sansfin') { UI.annonce('Monde suivant !'); son('saut', 0, .9, 1); for (let t = 0; t < 1.2; t += .03) { R.etat.vitesse = 1+t*t*14; R.etat.blanc = Math.max(0, t-.8)*2.4; yield .03; } im = (im+1)%5; if (!im) tour++; M = MONDES[im]; decor(); for (const p of joueurs) { p.inv = 2; if (p.bulle) releve(p); } partie.auBoss = 0; partie.etape++; A.musique(bande('monde'+(im+1))); scr = deroule(); yield 0; }
    else gagne();
  }
  const bande = n => S.d.regl.bande==='jeu' ? n : S.d.regl.bande;
  function decor() { R.monde(M); deco = []; for (let i = 0; i < 9; i++) deco.push(faitDeco(alea(-1,1.6))); }
  function faitDeco(u) { const z = -alea(12,44), usine = M.usine; return usine && Math.random() < .6 ? { m:'station', x:u*(R.HW+18), y:pioche([1,-1])*alea(8,15), z:-alea(7,18), s:alea(1.6,3.2), rx:0, ry:alea(-.5,.5)+pioche([0,Math.PI]), rz:0, w:0, c:[.55,.65,.7] } : { m:pioche(['roc3','roc4']), x:u*(R.HW+22), y:alea(-1,1)*(R.HH+6), z, s:alea(.5,2.3), rx:alea(TAU), ry:alea(TAU), rz:0, w:alea(-.4,.4), c:M.teinteRoc.map(v => v*.42) }; }

  // ───── Partie ─────
  function commence(md, monde, nb, suite) {
    mode = md; im = monde; M = MONDES[im]; tour = 0; etat = 'jeu'; fin = null; intro = 0; vide(); const n = NIVEAUX[S.d.niveau]; G.nb = n; G.dens = n.dens; G.vit = n.vit; G.tir = 0; G.dur = im*.1; temps = 0; comboN = comboT = 0; bonusT = 4; avance = 0; lent = 1;
    const essais = suite ? (partie.essais||0)+1 : 0; partie = { mode:md, monde:im, niveau:S.d.niveau, duo:nb > 1, score:suite?.score||0, cristaux:0, touches:0, abattus:suite?.abattus||0, vus:suite?.vus||0, mult:1, essais, auBoss:suite?.auBoss||0, etape:0 };
    joueurs = Array.from({ length:nb }, (_, i) => { const v = S.d.choix[i], V = VAISSEAUX[v], pv = n.coeurs+V.coeurs+S.d.amelio.coque; return { i, v, V, x:-R.HW-6-i*2, y:nb > 1 ? (i ? -2.6 : 2.6) : 0, vx:0, vy:0, roul:0, tang:0, pv, pvMax:pv, inv:3.4, laser:Math.min(4, 1+essais+(partie.auBoss?1:0)), rapide:0, mega:1, bouc:essais ? 14 : 0, copain:essais > 1 ? 30 : 0, tir:0, mis:0, recul:0, entree:1.5, bulle:0, ca:0 }; });
    if (essais) { A.voix('renfort', 4); setTimeout(() => etat==='jeu' && UI.annonce('Renforts : bouclier et laser !'), 900); } S.d.stats.parties++; S.sauve(); decor(); scr = deroule(); scr.t = 0; R.etat.vitesse = 5; R.etat.blanc = 0; UI.partie(joueurs, md); A.musique(bande(partie.auBoss ? 'boss' : 'monde'+(im+1))); A.precharge(bande('boss')); son('saut', 0, .7, 1); E.remet();
  }
  function vide() { ennemis = []; tirs = []; balles = []; objets = []; alertes = []; rayons = []; boss = null; scr = null; FX.vide(); UI.boss(null); }
  function gagne() {
    const p = partie; p.gagne = 1; p.temps = temps; const e = 1+(p.touches <= 3 ? 1 : 0)+(p.vus && p.abattus/p.vus >= .7 ? 1 : 0); p.etoiles = e; p.avant = S.d.mondes[im]; S.d.mondes[im] = Math.max(e, S.d.mondes[im]); p.nouveau = S.d.ouvert < im+1; S.d.ouvert = Math.max(S.d.ouvert, im+1); if (p.duo) S.d.stats.duo++; p.prime = 20+e*15+im*10; S.d.cristaux += p.prime; S.d.stats.cristaux += p.prime; S.d.stats.temps += temps; fin = { t:0, ok:1 }; son('saut', 0, .8, 1); S.sauve();
  }
  function perdu(p) { p.mort = 1; fin = { t:0, ok:0 }; lenteur(.2, 1.1); A.silence(); son('defaite', 0, .9, 1); S.d.stats.temps += temps; S.sauve(); }
  const releve = p => { p.bulle = 0; p.pv = 2; p.inv = 3; FX.onde(p.x, p.y, 5, [.5,1.5,1.8], .5); };
  const verifieSucces = p => { const l = SUCCES.filter(s => !S.d.succes.includes(s.id) && s.ok(p)); if (l.length) { S.d.succes.push(...l.map(s => s.id)); S.sauve(); } return l; };

  // ───── Pilotes ─────
  function majJoueur(p, dt) {
    const c = E.lis(p.i), V = p.V; p.inv = Math.max(0, p.inv-dt); p.bouc = Math.max(0, p.bouc-dt); p.rapide = Math.max(0, p.rapide-dt); p.copain = Math.max(0, p.copain-dt); p.recul = lisse(p.recul, 0, 12, dt); p.tir -= dt; if (p.mis > 0) { p.mis -= dt; if (p.mis <= 0) { son('pretmissile', p.x, .7, 1); UI.pret(p.i); } }
    if (fin) { if (fin.ok) { p.vx = lisse(p.vx, fin.t > .7 ? 60 : -5, 2.4, dt); p.x += p.vx*dt; p.y = lisse(p.y, p.i ? -1.6 : p===joueurs[0] && joueurs.length > 1 ? 1.6 : 0, 2, dt); } p.roul = lisse(p.roul, 0, 4, dt); return; }
    if (p.entree > 0) { p.entree -= dt; p.x = lisse(p.x, -R.HW*.62, 3.2, dt); return; }
    if (p.bulle) { p.bt = (p.bt||0)+dt; p.x = lisse(p.x, -R.HW*.45, .7, dt); p.y = Math.sin(p.bt*.9)*G.hy*.45; const o = joueurs.find(q => q!==p); if (o && !o.bulle && Math.hypot(o.x-p.x, o.y-p.y) < 2.5) { releve(p); son('vie', p.x); A.voix('retour', 3); S.d.stats.sauvetages++; } return; }
    const vm = 15.5*V.vit; let ax = c.x*vm, ay = c.y*vm; const oy = p.y;
    if (c.pointe) { const dx = c.px-p.x, dy = c.py-p.y, d = Math.hypot(dx, dy), v = Math.min(vm*2, d*15); ax = d > .02 ? dx/d*v : 0; ay = d > .02 ? dy/d*v : 0; p.vx = ax; p.vy = ay; } else { p.vx = lisse(p.vx, ax, 13, dt); p.vy = lisse(p.vy, ay, 13, dt); }
    if (c.dx || c.dy) { p.x += c.dx*(.9+.25*V.vit); p.y += c.dy*(.9+.25*V.vit); p.vy = lisse(p.vy, c.dy/dt, 8, dt); p.vx = lisse(p.vx, c.dx/dt, 8, dt); } p.x = borne(p.x+(c.dx||c.dy ? 0 : p.vx*dt), -R.HW+1.5, R.HW*.72); p.y = borne(p.y+(c.dx||c.dy ? 0 : p.vy*dt), -G.hy, G.hy-.9);
    p.roul = lisse(p.roul, borne((p.y-oy)/dt/13, -1, 1), 9, dt); p.tang = lisse(p.tang, borne((p.y-oy)/dt/24, -.5, .5), 9, dt);
    if (c.tir && p.tir <= 0 && !intro) tire(p); if (c.missile && !intro) missile(p);
    if (p.copain > 0) { p.ca -= dt; if (p.ca <= 0 && c.tir && !intro) { const t = proche(p.x, p.y, 16); if (t) { p.ca = .34; const X = p.x-1.4, Y = p.y+1.9, a = Math.atan2(t.y-Y, t.x-X); tirs.push({ x:X, y:Y, vx:Math.cos(a)*34, vy:Math.sin(a)*34, d:.8, c:[.4,1.6,1.4], l:.7, h:.24, p }); } } }
  }
  const proche = (x, y, dm) => { let m = null, d = dm; for (const e of ennemis) if (!e.mort && e.x > x-2 && e.x < R.HW) { const k = Math.hypot(e.x-x, e.y-y); if (k < d) { d = k; m = e; } } return m || (boss?.actif ? boss : null); };
  function tire(p) {
    const V = p.V, n = p.laser, d = V.deg*(1+.18*S.d.amelio.canon); p.tir = .152/V.cad/(p.rapide > 0 ? 1.75 : 1); p.recul = .16; const t = (y, a, k = 1, x = 1.5) => tirs.push({ x:p.x+x, y:p.y+y, vx:Math.cos(a)*42, vy:Math.sin(a)*42, d:d*k, c:V.c, l:.95+.1*n, h:.24+.03*n, p, perce:V.perce ? 1 : 0, vu:V.perce ? new Set() : null });
    if (n===1) { t(.42,0,.62); t(-.42,0,.62); } else if (n===2) { t(.45,0,.85); t(-.45,0,.85); } else if (n===3) { t(0,0,.9,2); t(.62,.03,.6); t(-.62,-.03,.6); } else if (n===4) { t(.4,0,.85,1.9); t(-.4,0,.85,1.9); t(.8,.1,.5); t(-.8,-.1,.5); } else { t(0,0,1.15,2); t(.5,.02,.75); t(-.5,-.02,.75); t(.85,.15,.5); t(-.85,-.15,.5); }
    FX.p(R.K.eclat, p.x+2, p.y, .5, 0, 0, 1.1, 1.1, .06, ...V.c); son(V.son, p.x, .5+.08*n, alea(.96,1.05)); R.eclaire(p.x+2.4, p.y, V.c[0], V.c[1], V.c[2], .5);
  }
  function missile(p) { if (p.mis > 0) return; const g = p.mega > 0; if (g) p.mega--; p.mis = (g ? 2.4 : 7-1.3*S.d.amelio.missile); tirs.push({ missile:1, mega:g, x:p.x+1, y:p.y-.7, vx:9, vy:-5, a:0, d:g ? 65 : 24, r:g ? 9 : 3.7, t:0, p }); son('missile', p.x, .9, 1); vibre(25, p.i); if (g) p.recul = .5; }

  // ───── Mise à jour ─────
  function pas(dt) {
    temps += dt; bonusT += dt; if (comboT > 0 && !intro && !boss?.mort) { comboT -= dt; if (comboT <= 0) { comboN = 0; UI.combo(0); } } G.hy = Math.min(R.HH-1.25, 14); G.tir = M.tir;
    if (scr && !fin) { scr.t = (scr.t||0)-dt; let n = 0; while (scr && scr.t <= 0 && n++ < 30) { const s = scr, r = s.next(); if (scr!==s) { scr.t = .1; break; } if (r.done) { scr = null; break; } s.t += Math.max(.01, r.value); } }
    for (const p of joueurs) if (!p.mort) majJoueur(p, dt);
    for (const e of ennemis) {
      e.t += dt; e.flash = Math.max(0, e.flash-dt*7); e.recul = Math.max(0, (e.recul||0)-dt*5); e.rx += e.wx*dt; e.ry += e.wy*dt; COMPORT[COMP[e.type]||e.type](e, dt); if (e.x < -R.HW-4 || Math.abs(e.y) > R.HH+12 || e.x > R.HW+40) e.mort = 2;
      if (!e.mort) for (const p of joueurs) if (!p.bulle && !p.mort && Math.abs(p.x-e.x) < 4 && touchVaisseau(p, e.x, e.y, e.r*.82)) { const b = p.bouc > 0; blesse(p); toucheE(e, b ? 99 : e.T.roc ? 6 : 99, p); }
    }
    ennemis = ennemis.filter(e => !e.mort);
    for (const t of tirs) {
      if (t.missile) { t.t += dt; const c = proche(t.x, t.y, 60); if (c && t.t > .12) { const a = Math.atan2(c.y-t.y, c.x-t.x), d = ((a-t.a+Math.PI*3)%TAU)-Math.PI; t.a += borne(d, -6*dt, 6*dt); } const v = Math.min(38, 10+t.t*52); t.vx = Math.cos(t.a)*v; t.vy = Math.sin(t.a)*v-5*Math.max(0, .2-t.t)*5; t.x += t.vx*dt; t.y += t.vy*dt; if (Math.random() < dt*70) FX.fumee(t.x-1, t.y, t.mega ? .75 : .45, t.mega ? [.75,.2,.65] : [.9,.42,.2], .5); const h = ennemis.find(e => !e.mort && Math.hypot(e.x-t.x, e.y-t.y) < e.r+.5) || (boss?.actif && boss.D.parties(boss).find(([a, b, r]) => Math.hypot(boss.x+a-t.x, boss.y+b-t.y) < r)); if (h || t.t > 2.6 || t.x > R.HW) { t.mort = 1; const x = t.x, y = t.y; FX.boum(x, y, t.mega ? 4.6 : 2.2, t.mega ? [1.9,.6,1.7] : [2,.9,.25]); if (t.mega) { FX.onde(x, y, 13, [1.6,.7,1.9], .6); FX.onde(x, y, 19, [.6,1,1.9], .85); } son(t.mega ? 'mega' : 'grand', x, .9); secoue(t.mega ? 1 : .5); lenteur(.5, .07); explose(x, y, t.r, t.d*(1+.15*S.d.amelio.missile), t.p); } continue; }
      t.x += t.vx*dt; t.y += t.vy*dt; if (t.x > R.HW+1.5 || Math.abs(t.y) > R.HH+2 || t.x < -R.HW-2) { t.mort = 1; continue; }
      for (const e of ennemis) if (!e.mort && Math.abs(e.y-t.y) < e.r+t.h && Math.abs(e.x-t.x) < e.r+t.l*.5+.3) { if (t.vu) { if (t.vu.has(e)) continue; t.vu.add(e); } FX.impact(Math.min(t.x+.4, e.x), t.y, t.c, 3); toucheE(e, t.d, t.p); if (!t.perce) { t.mort = 1; break; } }
      if (t.mort || !boss?.actif) continue; for (const a of boss.D.annexes?.(boss)||[]) if (Math.hypot(a.x-t.x, a.y-t.y) < 1.45 && !(t.vu?.has(a))) { t.vu?.add(a); toucheT(a, t.d); FX.impact(t.x, t.y, t.c, 3); if (!t.perce) t.mort = 1; } if (t.mort || t.vu?.has(boss)) continue;
      for (const [a, b, r, k] of boss.D.parties(boss)) if (Math.hypot(boss.x+a-t.x, boss.y+b-t.y) < r+.2) { FX.impact(t.x+.3, t.y, t.c, 4); toucheB(t.d*(k||1), t.x, t.y); t.mort = 1; break; }
    } tirs = tirs.filter(t => !t.mort);
    for (const b of balles) { b.t += dt; b.x += b.vx*dt; b.y += b.vy*dt; if (Math.abs(b.x) > R.HW+1.5 || Math.abs(b.y) > R.HH+2) b.mort = 1; else for (const p of joueurs) if (!p.bulle && !p.mort && (b.x-p.x)**2/1.1+(b.y-p.y)**2*2.2 < (b.r+.4)**2) { if (p.inv > 0) continue; b.mort = 1; FX.impact(b.x, b.y, b.c, 6); blesse(p); break; } } balles = balles.filter(b => !b.mort);
    for (const r of rayons) { r.t += dt; if (r.src) r.y = r.src.y+.7; const on = r.t > r.av && r.t < r.av+r.d; if (on) { if (!r.on) { r.on = 1; son('rayon', 0, .9, 1); secoue(.45); } const xm = r.src ? r.src.x-3.4 : 1e9; for (const p of joueurs) if (!p.bulle && !p.mort && Math.abs(p.y-r.y) < r.h*.78+.35 && p.x < xm) blesse(p); if (Math.random() < dt*40) FX.trait(alea(-R.HW, Math.min(xm, R.HW)), r.y+alea(-1,1)*r.h, alea(-9,-2), alea(-4,4), .3, .3, ...r.c); } } rayons = rayons.filter(r => r.t < r.av+r.d+.15);
    for (const a of alertes) a.t += dt; alertes = alertes.filter(a => a.t < a.d);
    const ai = 3+2.1*S.d.amelio.aimant;
    for (const o of objets) {
      o.t += dt; if (o.type==='debris') { o.x += o.vx*dt; o.y += o.vy*dt; o.vie -= dt; if (o.vie < 0) o.mort = 1; continue; }
      const p = cible(o), d = p ? Math.hypot(p.x-o.x, p.y-o.y) : 99; if (o.type==='cristal') { const f = Math.exp(-2.6*dt); o.vx = o.vx*f-2.4*(1-f); o.vy *= f; if (p && (d < ai || (fin?.ok) || (!boss && !ennemis.length && boss===null && partie.auBoss)) && o.t > .25) { const v = 11+o.t*9; o.vx = (p.x-o.x)/d*v; o.vy = (p.y-o.y)/d*v; } } else { o.vx = lisse(o.vx, -3.1, 2, dt); o.y = (o.y0??o.y); o.y0 = borne(o.y0??o.y, -G.hy+1, G.hy-1); o.y = o.y0+Math.sin(o.t*2.1)*.6; if (p && d < 3.2) { o.x += (p.x-o.x)*dt*5; o.y0 += (p.y-o.y)*dt*5; } }
      o.x += o.vx*dt; if (o.type==='cristal') o.y += o.vy*dt; if (o.x < -R.HW-2) o.mort = 1; else if (p && d < (o.type==='cristal' ? 1.25 : 1.9)) { o.mort = 1; prend(p, o); }
    } objets = objets.filter(o => !o.mort); if (boss) majBoss(dt); for (let i = 0; i < deco.length; i++) { const d = deco[i]; d.x -= dt*R.etat.vitesse*(5.6*34/(34-d.z)); d.rx += d.w*dt; d.ry += d.w*.7*dt; if (d.x < -(R.HW*(1-d.z/34)+10)) { deco[i] = faitDeco(1); deco[i].x = R.HW*(1-deco[i].z/34)+10; } }
    if (fin) { fin.t += dt; if (fin.t > (fin.ok ? 2.2 : 1.5) && !fin.fait) { fin.fait = 1; etat = 'fin'; if (mode==='sansfin') partie.temps = temps; UI.fin(partie, verifieSucces(partie)); } }
  }
  const touchVaisseau = (p, x, y, r) => { const dx = Math.max(0, Math.abs(x-p.x)-.85), dy = Math.max(0, Math.abs(y-p.y)-.18); return dx*dx+dy*dy < (r+.12)**2; };

  // ───── Dessin ─────
  function vaisseau(V, x, y, z, rx, ry, rz, s, pouss, o) {
    const m = R.matrice(x, y, z, rx, ry, rz, s).clone(); R.poseM(V.id, m, o); const bx = x-Math.cos(rz)*Math.cos(ry)*s*1.02, by = y-Math.sin(rz)*s*1.02, c = V.moteur, L = s*(.62+.5*pouss)*(1+.08*Math.sin(R.t*47)); const large = V.id==='titan'||V.id==='comete' ? .3 : .22;
    R.quad(R.K.flamme, bx-Math.cos(rz)*L*.8, by-Math.sin(rz)*L*.8, z, L, s*large, rz, c[0], c[1], c[2], 1, x*.01); R.quad(R.K.halo, bx, by, z+.1, s*.55, s*.55, 0, c[0], c[1], c[2], .9);
  }
  function dessine(dt) {
    for (const d of deco) R.pose(d.m, d.x, d.y, d.z, d.rx, d.ry, d.rz, d.s, { teinte:d.c, lum:.7 });
    for (const p of joueurs) { if (p.mort) continue;
      if (p.bulle) { vaisseau(p.V, p.x, p.y, 0, .6+Math.sin(R.t)*.5, -.1, Math.sin(R.t*.7)*.3, 1.05, 0, { lum:.3 }); R.quad(R.K.bouclier, p.x, p.y, 1.5, 2.1, 2.1, 0, .5, 1.3, 1.8, 1, p.i); continue; }
      const cl = p.inv > 0 && p.inv < 90 && !p.entree && Math.sin(R.t*38) > .25; if (!cl) vaisseau(p.V, p.x-p.recul, p.y, 0, .62-p.roul*.75, -.1, p.tang*.55, 1.62, borne(p.vx/14, -.4, 1.6)+(p.rapide > 0 ? .4 : 0)+(p.entree > 0 ? 1.5 : 0), { lum:1.1, flash:p.inv > 1.9 && p.inv < 2.2 ? 1 : 0 });
      if (p.bouc > 0 && (p.bouc > 2.5 || Math.sin(R.t*16) > 0)) R.quad(R.K.bouclier, p.x, p.y, 1.6, 2.45, 2.45, 0, .25, 1.15, 1.7, 1, p.i); if (p.rapide > 0 && Math.random() < .5) FX.trait(p.x-1.4, p.y+alea(-.7,.7), -alea(10,18), 0, .22, .3, 1.8, 1.4, .2);
      if (p.copain > 0) { const x = p.x-1.4, y = p.y+1.9+Math.sin(R.t*3)*.2; if (p.copain > 3 || Math.sin(R.t*16) > 0) R.pose('copain', x, y, .5, .2, -.5, Math.sin(R.t*4)*.15, .62, { lum:1.4 }); }
      if (joueurs.length > 1 && !intro) R.quad(R.K.onde, p.x, p.y, -1.2, 2.2, 2.2, 0, ...(p.i ? [1.6,.7,.15] : [.2,.8,1.7]), .28, 1); }
    for (const e of ennemis) { const T = e.T, o = { flash:e.flash, lum:1+(e.charge ? 3 : 0) }; let x = e.x+(e.recul||0)*.5+(e.tremble && e.et===1 ? alea(-.09,.09) : 0), rx = e.rx, ry = e.ry, rz = e.rz, s = e.s;
      if (T.roc && !T.glace) o.teinte = M.teinteRoc; if (T.glace) { o.lum = 1.4; if (Math.random() < dt*36) FX.p(R.K.halo, x+e.r*.7, e.y+alea(-.5,.5), 0, alea(1,6), alea(-1,1), .3*e.s, .3*e.s, alea(.3,.8), .5, 1.2, 1.7); R.quad(R.K.halo, x+.4, e.y, -.6, e.r*2, e.r*2, 0, .25, .7, 1.1, .7); }
      if (e.type==='bebemeduse') { const p = e.pul||0; o.sy = 1-.16*p; o.sx = o.sz = 1+.1*p; for (let i = 0; i < 4; i++) { const u = Math.sin(e.t*4.4+e.ph-1-i*.3); R.quad(R.K.trait, x+(i-1.5)*.32+u*.12, e.y-1.05, 0, .62, .1, -Math.PI/2+u*.25, 1.3, .5, 1.6, .9); } } if (e.type==='mine') { ry = e.t; rx = .3; if (e.arme) { o.flash = Math.sin(e.t*40)*.5+.5; o.lum = 4; } } if (e.type==='tourelle') { const h = e.haut; R.pose('station', x, e.y+h*1.75, -.6, 0, .4, 0, .85, { teinte:[.7,.8,.85] }); ry = .3; rz = (e.ang??Math.PI)-Math.PI; }
      if (['drone','flecheur','canonnier','cargo'].includes(e.type)) { const k = e.type==='flecheur' && e.et===2 ? 2.2 : 1, c = e.type==='cargo' ? [.3,1.4,1] : [1.9,.5,.2]; R.quad(R.K.flamme, x+e.r*(1.2+.5*k), e.y, -.3, e.r*.75*k, e.r*.32, Math.PI, ...c, .95, e.ph); rx = .28; }
      R.pose(e.m, x, e.y, 0, rx, ry, rz, s, o); if (e.charge) R.quad(R.K.eclat, x-(e.type==='tourelle' ? -Math.cos(e.ang)*1.5 : 1.7), e.y+(e.type==='tourelle' ? Math.sin(e.ang)*1.5 : 0), 1, 1.7, 1.7, e.t*4, 1.8, .5, 1.4, .9); }
    if (boss) boss.D.dessine(boss, dt);
    for (const o of objets) { const v = o.t; if (o.type==='debris') R.pose(o.m, o.x, o.y, 0, o.ph+v*5, v*4, 0, o.s*Math.min(1, o.vie*3), { teinte:M.teinteRoc }); else if (o.type==='cristal') { R.pose('cristal', o.x, o.y, .2, .2, v*3.4+o.ph, .2, .44, { lum:1.7 }); } else { const c = { coeur:[1.8,.3,.7], laser:[.3,1.1,1.9], rapide:[1.8,1.4,.2], bouclier:[.3,1.7,.9], missile:[1.8,.5,1.6], copain:[.4,1.6,1.5] }[o.type], m = { coeur:'coeur', laser:'b_laser', rapide:'b_rapide', bouclier:'b_bouclier', missile:'missile', copain:'copain' }[o.type]; R.quad(R.K.halo, o.x, o.y, -.6, 3.1, 3.1, 0, ...c, .8); R.quad(R.K.onde, o.x, o.y, 0, 1.55+.1*Math.sin(v*5), 1.55+.1*Math.sin(v*5), 0, ...c, .34, v); R.pose(m, o.x, o.y, .2, .2, o.type==='missile' ? v*2 : -Math.PI/2+Math.sin(v*2.3)*.6, o.type==='missile' ? .5 : 0, o.type==='missile' ? .95 : .86, { lum:1.35 }); } }
    for (const t of tirs) if (t.missile) { const k = t.mega ? 1.5 : .85; R.pose('missile', t.x, t.y, 0, R.t*6, 0, t.a, k, { lum:t.mega ? 3 : 1.3, teinte:t.mega ? [1.2,.6,1.4] : null }); R.quad(R.K.flamme, t.x-Math.cos(t.a)*1.7*k, t.y-Math.sin(t.a)*1.7*k, 0, 1.2*k, .36*k, t.a, ...(t.mega ? [1.8,.4,1.7] : [2,.9,.2]), 1, t.t); } else R.quad(R.K.laser, t.x, t.y, .2, t.l, t.h, Math.atan2(t.vy, t.vx), ...t.c, 1);
    for (const b of balles) R.quad(R.K.orbe, b.x, b.y, .4, b.r*2.1*(1+.4*Math.max(0, .15-b.t)*6), b.r*2.1, 0, ...b.c, 1, b.s);
    for (const a of alertes) R.quad(R.K.alerte, 0, a.y, .1, R.HW*1.15, a.h, a.a, 2, .35, .2, Math.min(1, a.t*8, (a.d-a.t)*8));
    for (const r of rayons) { const w = R.HW*2.1, x = r.src ? r.src.x-3.2-w : 0, W = r.src ? w : R.HW*1.2; if (r.t < r.av) { R.quad(R.K.rayon, x, r.y, .3, W, .09+.1*r.t/r.av, 0, ...r.c, .8, 1); if (r.src) R.quad(R.K.alerte, x, r.y, .1, W, r.h, 0, 2, .35, .2, .8); } else { const u = Math.min(1, (r.t-r.av)*14, Math.max(0, r.av+r.d+.15-r.t)*7); R.quad(R.K.rayon, x, r.y, .5, W, r.h*(.35+.9*u), 0, ...r.c, u, 1); R.quad(R.K.halo, 0, r.y, .2, R.HW*2.6, r.h*4, 0, ...r.c, .55*u); } }
    FX.dessine();
  }
  function image(dt) {
    const r = R.etat, vise = fin?.ok ? (fin.t > .7 ? 9 : 1) : joueurs.some(p => p.entree > 0) ? 6 : boss?.actif ? 1.5 : 1.15; if (mode!=='sansfin' || r.blanc < .01 || boss) r.vitesse = lisse(r.vitesse, vise, 2.6, dt); r.blanc = Math.max(0, r.blanc-dt*1.6); const l = joueurs.filter(p => !p.bulle && !p.mort), mx = l.reduce((a, p) => a+p.x, 0)/(l.length||1), my = l.reduce((a, p) => a+p.y, 0)/(l.length||1); r.camX = lisse(r.camX, CALME ? 0 : borne(mx*.05, -1, 1), 2.4, dt); r.camY = lisse(r.camY, CALME ? 0 : my*.07, 2.4, dt); r.zoom = lisse(r.zoom, intro ? .93 : 1, 2.4, dt); r.roulis = lisse(r.roulis, 0, 3, dt); r.sature = lisse(r.sature, fin && !fin.ok ? .3 : 1, 3, dt); r.fondu = lisse(r.fondu, 0, 3, dt);
    if (lentT > 0) { lentT -= dt; if (lentT <= 0) lent = 1; } let reste = Math.min(dt, .1)*lent; if (etat!=='pause') while (reste > 0) { const h = Math.min(reste, 1/60); pas(h); reste -= h; if (etat==='menu') return; } if (etat!=='pause') FX.maj(Math.min(dt, .1)*lent); dessine(etat==='pause' ? 0 : dt); UI.hud(joueurs, partie, { mult:mult(), comboT, avance });
  }
  return { ennemi, balle, vise, cercle, eclats, alerte, rayon, cible, son, G, tue:(e, p, b) => abat(e, p, b), commence, image, vaisseau, verifieSucces, bande,
    pause(b) { if (b && etat==='jeu') { etat = 'pause'; A.etouffe(true); } else if (!b && etat==='pause') { etat = 'jeu'; A.etouffe(false); } }, quitte() { etat = 'menu'; A.etouffe(false); vide(); joueurs = []; intro = 0; R.etat.camX = R.etat.camY = 0; R.etat.sature = 1; R.etat.zoom = 1; R.etat.blanc = 0; }, reprend() { commence(mode, im, joueurs.length, partie); },
    get etat(){ return etat; }, get partie(){ return partie; }, get joueurs(){ return joueurs; }, get boss(){ return boss; }, get ennemis(){ return ennemis; }, get balles(){ return balles; }, get objets(){ return objets; }, get intro(){ return intro; }, get mode(){ return mode; }, get monde(){ return im; }, saute(){ partie.auBoss = 1; ennemis = []; scr = deroule(); scr.t = 0; }, frappe:toucheB, blesse, bonus };
})();

// ───── Commandes : clavier, souris, doigt, manette ─────
const E = (() => {
  const K = {}, souris = { x:0, y:0, g:0, d:0, actif:0 }, doigts = new Map(), drag = [{ dx:0, dy:0, n:0 },{ dx:0, dy:0, n:0 }], bouton = [0,0]; let dernier = TACTILE ? 'doigt' : 'clavier';
  const JEU = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'];
  addEventListener('keydown', e => { if (e.target.tagName==='INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; if (J.etat==='jeu' && JEU.includes(e.code)) e.preventDefault(); if (!e.repeat) { K[e.code] = 1; if (J.etat==='jeu') dernier = 'clavier'; if (/Arrow|Key[WASD]$/.test(e.code)) souris.actif = 0; } }); addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { remet(); });
  function lie(c) {
    c.addEventListener('contextmenu', e => e.preventDefault()); const w = e => R.versMonde(e.clientX, e.clientY);
    c.addEventListener('pointerdown', e => { if (e.pointerType==='touch') { dernier = 'doigt'; const j = J.joueurs.length > 1 && e.clientX > innerWidth/2 ? 1 : 0; doigts.set(e.pointerId, { j, x:e.clientX, y:e.clientY }); drag[j].n++; } else { dernier = 'souris'; [souris.x, souris.y] = w(e); souris.actif = 1; if (e.button===2) souris.d = 1; else if (e.button===0) souris.g = 1; } try { c.setPointerCapture(e.pointerId); } catch {} });
    c.addEventListener('pointermove', e => { const t = doigts.get(e.pointerId); if (t) { const k = R.HW*2/innerWidth; drag[t.j].dx += (e.clientX-t.x)*k; drag[t.j].dy -= (e.clientY-t.y)*k; t.x = e.clientX; t.y = e.clientY; } else if (e.pointerType!=='touch') { const o = [souris.x, souris.y]; [souris.x, souris.y] = w(e); if (Math.hypot(o[0]-souris.x, o[1]-souris.y) > .02) { souris.actif = 1; if (e.buttons & 1) souris.g = 1; } } });
    const up = e => { const t = doigts.get(e.pointerId); if (t) { doigts.delete(e.pointerId); drag[t.j].n = Math.max(0, drag[t.j].n-1); } else if (e.pointerType!=='touch') { if (e.button===2) souris.d = 0; else souris.g = 0; } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  const pads = () => { try { return [...navigator.getGamepads()].filter(p => p?.connected && p.mapping==='standard'); } catch { return []; } };
  function lis(i) {
    const duo = J.joueurs.length > 1, c = { x:0, y:0, tir:0, missile:0, pointe:0, px:0, py:0, dx:0, dy:0 }, k = a => K[a] ? 1 : 0; const auto = S.d.regl.auto ?? (dernier==='doigt');
    if (!duo || i===1) { c.x += k('ArrowRight')-k('ArrowLeft'); c.y += k('ArrowUp')-k('ArrowDown'); c.tir |= k('Space'); c.missile |= k('Enter')|k('ShiftRight')|k('NumpadEnter'); }
    if (!duo || i===0) { c.x += k('KeyD')-k('KeyA'); c.y += k('KeyW')-k('KeyS'); c.tir |= k('KeyF')|souris.g; c.missile |= k('KeyG')|k('ShiftLeft')|souris.d; if (souris.actif && !TACTILE) { c.pointe = 1; c.px = souris.x; c.py = souris.y; } }
    const L = pads(), p = duo ? L[L.length===1 ? 1-i : i] : L[0]; J.joueurs[i].pad = p; if (p) { const z = v => Math.abs(v) < .2 ? 0 : v; const x = z(p.axes[0])+(p.buttons[15]?.pressed-p.buttons[14]?.pressed), y = -z(p.axes[1])+(p.buttons[12]?.pressed-p.buttons[13]?.pressed); if (x || y) { c.x += x; c.y += y; souris.actif = duo && i===0 ? souris.actif : 0; } c.tir |= p.buttons[0]?.pressed||p.buttons[7]?.pressed; c.missile |= p.buttons[2]?.pressed||p.buttons[1]?.pressed||p.buttons[5]?.pressed; if (c.tir) dernier = 'manette'; }
    const g = drag[i]; if (g && (g.dx || g.dy)) { c.dx = g.dx; c.dy = g.dy; g.dx = g.dy = 0; } if (bouton[i]) { c.missile = 1; bouton[i] = 0; } if (auto) c.tir = 1; const n = Math.hypot(c.x, c.y); if (n > 1) { c.x /= n; c.y /= n; } if (c.x || c.y) c.pointe = 0; return c;
  }
  function remet() { for (const k in K) K[k] = 0; souris.g = souris.d = 0; souris.actif = 0; doigts.clear(); for (const d of drag) d.dx = d.dy = d.n = 0; }
  return { lie, lis, remet, pads, missile(i) { bouton[i] = 1; }, get dernier(){ return dernier; }, K };
})();

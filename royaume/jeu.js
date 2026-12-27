// Le déroulé : accueil, petits jeux, cadeau, essayage, nuit. Progression gardée en ligne avec le jeu, et dans le navigateur.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const hasard = l => l[Math.floor(Math.random()*l.length)], melange = l => l.map(x => [Math.random(),x]).sort((a,b) => a[0]-b[0]).map(x => x[1]), pause = ms => new Promise(r => setTimeout(r,ms));
const echappe = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CLE = 'copains-royaume';
const NEUF = () => ({ nom:PRENOM, maj:0, raz:0, vu:false, fetes:0, s:{}, tenue:{ robe:'bal', couleur:'pink', couronne:'fine', cheveux:'blond', magie:'rien' }, opt:{ glace:true, foret:true, lily:true, nb:5, musique:true } });
let E = NEUF(); try { const g = JSON.parse(localStorage.getItem(CLE)); if (g) E = { ...E, ...g, tenue:{ ...E.tenue, ...g.tenue }, opt:{ ...E.opt, ...g.opt } }; } catch {}
if (!E.nom) E.nom = PRENOM;
const local = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch {} };
const garde = () => { E.maj = Date.now(); local(); pousse(); };

// ---------- Sauvegarde en ligne ----------
// Un seul document. On n'écrit jamais avant d'avoir lu, et on fusionne : une robe gagnée n'est jamais perdue.
let base = null, enLigne = false, enVol = false, sale = false, minuterie;
function pousse(vite) { sale = true; if (!enLigne || enVol) return; clearTimeout(minuterie); minuterie = setTimeout(ecrit, vite ? 0 : 1200); }
async function ecrit() { if (enVol || !sale) return; enVol = true; sale = false; let attente = 0; try { await base.set(JSON.parse(JSON.stringify(E))); } catch (e) { if (['unavailable','resource_exhausted'].includes(e?.code)) { sale = true; attente = 6000; } else enLigne = false; } enVol = false; if (sale && enLigne) { clearTimeout(minuterie); minuterie = setTimeout(ecrit, attente || 1200); } }
// Rend vrai si cet appareil en savait plus que la sauvegarde.
function fusionne(d) {
  d = JSON.parse(JSON.stringify(d)); const avant = JSON.stringify(E);
  if ((d.raz||0)>E.raz) E = { ...NEUF(), ...d };
  else if ((d.raz||0)===E.raz) {
    for (const k in d.s||{}) if (!E.s[k] || (d.s[k].t||0)>(E.s[k].t||0)) E.s[k] = d.s[k];
    E.fetes = Math.max(E.fetes, d.fetes||0); E.vu = E.vu || !!d.vu;
    if ((d.maj||0)>E.maj) { E.nom = d.nom || E.nom; E.tenue = { ...E.tenue, ...d.tenue }; E.opt = { ...E.opt, ...d.opt }; E.maj = d.maj; }
  }
  if (JSON.stringify(E)!==avant) { local(); SON.musique(E.opt.musique); if (!$('#accueil').hidden && !$('#accueil').classList.contains('vue') && $('#parents').hidden) dessineAccueil(); }
  return E.fetes>(d.fetes||0) || E.raz>(d.raz||0) || E.maj>(d.maj||0) || Object.keys(E.s).some(k => !d.s?.[k] || (E.s[k].t||0)>(d.s[k].t||0));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && sale) pousse(true); });

// Les phrases enregistrées avec son prénom
const direTel = SON.dire, plat = t => t.normalize('NFD').replace(/[^a-z]/gi,'').toLowerCase();
SON.dire = k => direTel([].concat(k).map(x => AVEC_PRENOM[x] && plat(E.nom)===plat(PRENOM) ? x+'_ap' : x));
SON.attendre = async () => { for (let i=0;i<80 && !(window.VOIX?.fr && window.VOIX?.en);i++) await pause(100); };

const CADEAUX = [['robe','glace'],['couronne','haute'],['robe','etoiles'],['magie','ailes'],['robe','volants'],['magie','baguette'],['robe','sirene'],['couronne','fleurs'],['robe','coeurs'],['magie','cape'],['robe','arcenciel'],['couronne','glacee']];
const ouvert = (type, v) => { const i = CADEAUX.findIndex(c => c[0]===type && c[1]===v); return i<0 || i<E.fetes; };
const lettresNom = () => [...E.nom.normalize('NFD').toUpperCase()].filter(c => /[A-Z]/.test(c));
const lettresVues = () => [...E.nom.normalize('NFC').toUpperCase()].filter(c => /[A-Z]/.test(c.normalize('NFD')[0]));

// ---------- Écrans ----------
let jet = 0; const STOP = {};
// Ouverture en iris, comme au cinéma
const iris = () => { const v = $('#iris'); v.classList.remove('va'); void v.offsetWidth; v.classList.add('va'); SON.fx('voyage',.5); };
const orateur = q => { $$('.orateur').forEach(e => e.classList.remove('orateur')); if (q) $(q)?.classList.add('orateur'); };
const geste = (q, cl, ms) => { const e = $(q+' .fig'); if (!e) return; e.classList.remove(cl); void e.offsetWidth; e.classList.add(cl); setTimeout(() => e.classList.remove(cl),ms); };
const saute = (q = '#perso') => geste(q,'saute',1000), doute = () => geste('#perso','doute',900);
const montre = (id, maison) => { if ($('#'+id).hidden) iris(); $('#jeu').classList.remove('seul'); $('#cadeau').classList.remove('eclaire'); for (const s of ['accueil','jeu','robes','cadeau','nuit']) $('#'+s).hidden = s!==id; $('#maison').hidden = !maison; $('#accueil').classList.remove('vue'); };
const tour = f => { const moi = ++jet; SON.tais(); const vivant = () => { if (moi!==jet) throw STOP; }; const outils = { vivant, dis:async (...k) => { await SON.dire(k); vivant(); }, attends:async p => { const r = await p; vivant(); return r; } }; f(outils).catch(e => { if (e!==STOP) { console.error(e); accueil(); } }); };
function accueil() {
  jet++; SON.tais(); SON.mode('accueil'); montre('accueil'); dessineAccueil(); orateur('#moi'); MAGIE.air(E.fetes<5 ? 'neige' : 'petales'); MAGIE.pluie(E.fetes<5 ? 60 : 14);
}
const lettrage = t => `<span class="contour" aria-hidden="true">${t}</span><span class="lettrage">${t}</span>`;
function dessineAccueil() {
  const voyelle = /^[aeiouyhâéèêëîïôœ]/i.test(E.nom), h = E.nom ? ['Le Royaume', (voyelle ? 'd’' : 'de ')+E.nom] : ['Le Royaume','des princesses'];
  $('#titre').innerHTML = `${image('o_crown')}<small>${lettrage(h[0])}</small><b>${lettrage(echappe(h[1]))}</b>`;
  $('#royaume').innerHTML = royaume(E.fetes*2, E.fetes); $('#moi').innerHTML = princesse(E.tenue); $('#lic').innerHTML = licorne();
}
const fete = (n, x, y) => MAGIE.gerbe(n, x, y);

// ---------- Ce qu'elle sait ----------
// Chaque chose a un niveau de 0 à 4. Trois nouveautés au plus à la fois ; ce qui est raté revient vite.
const niv = k => E.s[k]?.n || 0; let derniers = [];
function note(k, ok) { const s = E.s[k] || (E.s[k] = { n:0, r:0 }); s.n = Math.max(0, Math.min(4, s.n+(ok ? 1 : s.n>1 ? -1 : 0))); s.r = ok ? 0 : 2; s.t = Date.now(); garde(); }
function actifs(l, p) { const r = []; let neufs = 0; for (const x of l) { r.push(x); if (niv(p+x)<3 && ++neufs>=3) break; } return r; }
function prends(l, p) { const a = actifs(l,p), b = a.filter(x => !derniers.includes(p+x)), c = (b.length ? b : a).map(x => [x, (E.s[p+x]?.r ? 5 : 1)+(3-Math.min(3,niv(p+x)))]); let t = Math.random()*c.reduce((s,x) => s+x[1],0); const x = (c.find(y => (t -= y[1])<=0) || c[0])[0]; derniers = [p+x, ...derniers].slice(0,2); return x; }
const DIX = [1,2,3,4,5,6,7,8,9,10], alphabet = () => [...new Set([...lettresNom(), ...'AOIEULMSPRTNCDVBFGHJKQXZYW'])], COUL = ['pink','blue','yellow','red','green','purple','orange','white'], CORPSL = ['nose','eyes','mouth','hair','crown'];
const autres = (l, x, n) => melange(l.filter(y => y!==x)).slice(0,n);
const nbChoix = k => niv(k)<2 ? 2 : 3;

// Relance : au bout de 8 s on répète, puis on montre.
function veille(repete, montreLa) { let t = performance.now(), n = 0; const moi = jet, i = setInterval(() => { if (moi!==jet) return clearInterval(i); if (SON.parle || document.hidden) t = performance.now(); else if (performance.now()-t>7500) { t = performance.now(); if (++n>=2) montreLa(); if (n<5) repete(); } }, 400); return { touche:() => { t = performance.now(); }, fin:() => clearInterval(i) }; }

// ---------- Choisir la bonne carte ----------
let repeter = () => {};
async function choisir(o, { cartes, bon, ask, non, oui, avant = '' }) {
  const z = $('#zone'); z.innerHTML = avant+`<div class="cartes">${cartes.map(c => `<button class="carte ${c.cl||''}" data-k="${c.k}">${c.html}</button>`).join('')}</div>`;
  const l = [...z.querySelectorAll('.carte')], juste = l.find(c => c.dataset.k===String(bon)); let rate = 0, aide = false, clos = false; const demande = () => SON.dire(ask); repeter = demande; demande();
  await o.attends(new Promise(res => { const v = veille(demande, () => { aide = true; juste.classList.add('brille'); });
    l.forEach(c => c.addEventListener('pointerdown', () => { if (clos || c.classList.contains('partie')) return; v.touche();
      if (c===juste) { clos = true; v.fin(); res(); return; }
      rate++; SON.fx('toc'); doute(); c.classList.remove('non'); void c.offsetWidth; c.classList.add('non'); SON.dire([non(c.dataset.k), ask]);
      setTimeout(() => { if (clos) return; if (l.filter(x => !x.classList.contains('partie')).length>2) c.classList.add('partie'); else juste.classList.add('brille'); }, 900);
    })); }));
  juste.classList.remove('brille'); juste.classList.add('gagne'); SON.fx('ding'); saute(); const r = juste.getBoundingClientRect(); fete(20,(r.left+r.width/2)/innerWidth*100,(r.top+r.height/2)/innerHeight*100); await o.dis(oui); return !rate && !aide;
}

// ---------- Les petits jeux ----------
const perles = n => `<span class="perles">${'<i></i>'.repeat(n)}</span>`;
const JEUX = {
  // Donner n objets, en comptant
  async compter(o, en) {
    const p = en ? 'P' : 'C', n = prends(DIX,p), t = en ? ['apple','en_don_'] : hasard([['snowflake','don_flocon_'],['star','don_etoile_'],['bougie','don_bougie_']]), ask = t[1]+n, total = n+(niv(p+n)<1 ? 0 : 2), z = $('#zone'), pt = n>5 ? 'petit' : '';
    z.innerHTML = `<div class="tas ${pt}">${Array(total).fill(`<button class="truc">${objet(t[0])}</button>`).join('')}</div><div class="plateau ${pt}">${'<span class="case"></span>'.repeat(n)}</div>`;
    const cases = [...z.querySelectorAll('.case')], dem = () => SON.dire(ask); repeter = dem; dem(); let i = 0, aide = false;
    await o.attends(new Promise(res => { const v = veille(dem, () => { aide = true; z.querySelector('.tas .truc')?.classList.add('brille'); });
      z.querySelectorAll('.truc').forEach(b => b.addEventListener('pointerdown', () => { if (b.dataset.pris || i>=n) return; b.dataset.pris = 1; v.touche(); b.classList.remove('brille');
        const a = b.getBoundingClientRect(), trou = b.cloneNode(false); trou.style.visibility = 'hidden'; b.replaceWith(trou); const c = cases[i++]; c.append(b); c.classList.add('plein'); const d = b.getBoundingClientRect();
        b.animate([{ transform:`translate(${a.left-d.left}px,${a.top-d.top}px) scale(${a.width/d.width})` },{ transform:'none' }],{ duration:380, easing:'cubic-bezier(.3,1.300,.5,1)' }); SON.fx('pop');
        const dit = SON.dire((en ? 'en_n' : 'n')+i); if (i===n) { v.fin(); dit.then(() => res()); }
      })); }));
    z.insertAdjacentHTML('beforeend', `<div class="gros"><span>${lettrage(n)}</span></div>`); SON.fx('ding'); saute(); fete(30,62,50); await o.dis((en ? 'en_n' : 'n')+n, en ? 'en_br'+Math.floor(Math.random()*3) : 'br'+Math.floor(Math.random()*6)); note(p+n, !aide);
  },
  pommes:o => JEUX.compter(o,true),
  async chiffre(o) {
    const n = prends(DIX,'#'), k = '#'+n, max = Math.max(3,...actifs(DIX,'#')), c = melange([n, ...autres(DIX.slice(0,max),n,nbChoix(k)-1)]);
    note(k, await choisir(o, { cartes:c.map(x => ({ k:x, html:`<b>${x}</b>${niv(k)<3 ? perles(x) : ''}`, cl:'bleu' })), bon:n, ask:'ch_'+n, non:x => 'ce_'+x, oui:'oc_'+n, avant:niv(k)<1 ? `<div class="modele bleu"><b>${n}</b></div>` : '' }));
  },
  async combien(o) {
    const n = prends(DIX,'Q'), k = 'Q'+n, max = Math.max(3,...actifs(DIX,'Q')), t = hasard(['crown','heart','diamond','butterfly','cat']), h = `<div class="tas ${n>5 ? 'petit' : ''}">${`<span class="truc">${objet(t)}</span>`.repeat(n)}</div>`; $('#zone').innerHTML = h; repeter = () => {};
    await o.dis('combien'); for (const [i,e] of $$('#zone .truc').entries()) { e.classList.add('compte'); SON.fx('pop'); await o.dis('n'+(i+1)); e.classList.remove('compte'); }
    note(k, await choisir(o, { cartes:melange([n, ...autres(DIX.slice(0,max),n,nbChoix(k)-1)]).map(x => ({ k:x, html:`<b>${x}</b>${niv(k)<3 ? perles(x) : ''}`, cl:'bleu' })), bon:n, ask:'quel', non:x => 'ce_'+x, oui:'oc_'+n, avant:h }));
  },
  async lettre(o) {
    const L = alphabet(), l = prends(L,'L'), k = 'L'+l, PROCHES = ['EF','MN','OQ','PR','VW','IJ','UV','BP','CG','DO'], sur = L.filter(x => !PROCHES.some(p => p.includes(x) && p.includes(l)));
    note(k, await choisir(o, { cartes:melange([l, ...autres(niv(k)<3 ? sur : L,l,nbChoix(k)-1)]).map(x => ({ k:x, html:`<b>${x}</b>` })), bon:l, ask:'ch_'+l, non:x => 'ce_'+x, oui:'oc_'+l, avant:niv(k)<1 ? `<div class="modele"><b>${l}</b></div>` : '' }));
  },
  tracer:o => trace(o, prends(alphabet(),'T'), 'T', '#e0487b'),
  tracerChiffre:o => trace(o, prends([1,2,3,4,5],'D'), 'D', '#2a78b8'),
  // D'abord 3 lettres à placer, les autres sont déjà là ; une de plus à chaque réussite.
  async prenom(o) {
    const L = lettresNom(), V = lettresVues(), k = L.length<5 || niv('prenom')>3 ? L.length : Math.min(L.length, 3+niv('prenom')), cols = k>5 ? Math.ceil(k/2) : k, z = $('#zone'), dem = () => SON.dire('prenom'); repeter = dem;
    z.innerHTML = `<div class="nom" style="--n:${L.length}">${V.map((x,i) => `<span class="c vide ${i<k ? '' : 'plein'}">${x}</span>`).join('')}</div><div class="nom tuiles" style="--n:${cols}">${melange(L.slice(0,k).map((l,i) => [l,V[i]])).map(([l,x]) => `<button class="c l" data-l="${l}">${x}</button>`).join('')}</div>`;
    const v = [...z.querySelectorAll('.vide')]; let i = 0, rate = 0; v[0].classList.add('ici'); dem();
    await o.attends(new Promise(res => { const montreLa = () => z.querySelector(`.l[data-l="${L[i]}"]:not(.partie)`)?.classList.add('brille'), g = veille(() => SON.dire('ch_'+L[i]), () => { rate++; montreLa(); });
      z.querySelectorAll('.l').forEach(b => b.addEventListener('pointerdown', () => { if (i>=k || b.classList.contains('partie')) return; g.touche(); const l = b.dataset.l;
        if (l!==L[i]) { const la = i; rate++; SON.fx('toc'); b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); SON.dire(['ce_'+l,'ch_'+L[i]]); setTimeout(() => { b.classList.remove('non'); if (i===la) montreLa(); }, 500); return; }
        z.querySelectorAll('.brille').forEach(x => x.classList.remove('brille')); b.classList.add('partie'); v[i].classList.remove('ici'); v[i].classList.add('plein'); SON.fx('pop'); i++; const d = SON.dire('nl_'+l); if (i===k) { g.fin(); d.then(() => res()); } else v[i].classList.add('ici');
      })); }));
    SON.fx('fanfare'); saute(); fete(40,62,40); await o.dis('prenom2'); note('prenom',rate<2);
  },
  async mot(o) {
    const w = prends(MOTS,'W'), k = 'W'+w; if (niv(k)<1) { $('#zone').innerHTML = `<div class="grande">${objet(w)}</div>`; repeter = () => {}; SON.fx('pop'); await o.dis('en_i_'+w); await o.attends(pause(350)); }
    note(k, await choisir(o, { cartes:melange([w, ...autres(MOTS,w,nbChoix(k)-1)]).map(x => ({ k:x, html:objet(x) })), bon:w, ask:'en_q_'+w, non:x => 'en_c_'+x, oui:'en_o_'+w }));
  },
  async habiller(o) {
    const c = prends(COUL,'K'), k = 'K'+c, r = hasard(ROBES.filter(x => ouvert('robe',x) && x!=='arcenciel')), base = { ...E.tenue, robe:r };
    if (niv(k)<1) { $('#zone').innerHTML = `<div class="grande">${robeSeule(r,c)}</div>`; repeter = () => {}; SON.fx('pop'); await o.dis('en_i_'+c); await o.attends(pause(350)); }
    const l = [c, ...autres(COUL,c,nbChoix(k)-1)]; $('#perso').innerHTML = princesse({ ...base, couleur:l.includes(E.tenue.couleur) ? 'white' : E.tenue.couleur });
    const oui = $('#perso'), fin = new MutationObserver(() => { if ($('#zone .gagne')) { fin.disconnect(); SON.fx('magie'); oui.innerHTML = princesse({ ...base, couleur:c }); oui.classList.add('tourne'); setTimeout(() => oui.classList.remove('tourne'),900); } }); fin.observe($('#zone'),{ subtree:true, childList:true, attributes:true });
    note(k, await choisir(o, { cartes:melange(l).map(x => ({ k:x, html:robeSeule(r,x) })), bon:c, ask:'en_q_'+c, non:x => 'en_c_'+x, oui:'en_o_'+c })); fin.disconnect(); await o.attends(pause(500));
  },
  async corps(o) {
    const b = prends(CORPSL,'B'), k = 'B'+b, vb = VB_TETE, ask = 'en_b_'+b, dem = () => SON.dire(ask); $('#jeu').classList.add('seul'); repeter = dem;
    $('#zone').innerHTML = `<div class="visage orateur">${princesse({ ...E.tenue, couronne:E.tenue.couronne || 'fine' },vb)}<svg class="zones" viewBox="${vb}"><path data-k="hair" d="M66 200V90C66 -10 252 -10 252 90V200H216V96Q206 52 160 46Q112 52 102 96V200Z"/><path data-k="crown" d="M82 -56H236V34Q160 6 82 34Z"/><rect data-k="eyes" x="110" y="74" width="106" height="36" rx="16"/><rect data-k="nose" x="146" y="111" width="40" height="14" rx="8"/><rect data-k="mouth" x="134" y="125" width="64" height="30" rx="14"/></svg></div>`;
    const zs = $$('#zone .zones [data-k]'), juste = zs.find(x => x.dataset.k===b), montreLa = () => { juste.classList.add('vu'); }; let rate = 0; if (niv(k)<1) { montreLa(); setTimeout(() => juste.classList.remove('vu'),2600); } dem();
    await o.attends(new Promise(res => { const v = veille(dem, () => { rate++; montreLa(); }); let clos = false; zs.forEach(e => e.addEventListener('pointerdown', () => { if (clos) return; v.touche(); if (e===juste) { clos = true; v.fin(); return res(); } if (++rate>1) montreLa(); SON.fx('toc'); SON.dire(['en_cb_'+e.dataset.k, ask]); })); }));
    juste.classList.remove('vu'); SON.fx('ding'); saute('.visage'); fete(26,50,45); await o.dis('en_ob_'+b); note(k,!rate);
  },
};
// Suivre une lettre ou un chiffre avec le doigt ; très tolérant, on peut lever le doigt.
async function trace(o, l, p, coul) {
  const ask = ['tr_'+l,p==='D' ? 'encore2' : 'encore'], z = $('#zone'), dem = () => SON.dire(ask); repeter = dem; let aide = false;
  z.innerHTML = `<div class="ardoise"><svg viewBox="-8 -10 216 260"><defs><linearGradient id="encre-${p}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="240"><stop stop-color="${p==='D' ? '#6fd3ff' : '#ffb1d3'}"/><stop offset=".55" stop-color="${coul}"/><stop offset="1" stop-color="${p==='D' ? '#7a5fe0' : '#a855e0'}"/></linearGradient></defs>${TRACES[l].map(d => `<path d="${d}" stroke="#ead3f3" stroke-width="36"/>`).join('')}${TRACES[l].map(d => `<path d="${d}" stroke="#fff" stroke-width="4" stroke-dasharray="1 13"/>`).join('')}<g class="faits"></g><g class="tete"></g></svg></div>`;
  const s = z.querySelector('svg'), faits = s.querySelector('.faits'), tete = s.querySelector('.tete'); dem();
  for (const d of TRACES[l]) {
    faits.insertAdjacentHTML('beforeend', `<path d="${d}" stroke="url(#encre-${p})" stroke-width="30"/>`); const c = faits.lastChild, long = c.getTotalLength(), pts = []; for (let i=0;i<=long;i+=3) pts.push(c.getPointAtLength(i)); pts.push(c.getPointAtLength(long)); let i = 0;
    const place = () => { c.style.strokeDasharray = `${i*3} 9999`; c.style.visibility = i ? '' : 'hidden'; tete.setAttribute('transform',`translate(${pts[i].x} ${pts[i].y})`); }; tete.innerHTML = `<g class="bout">${etoile5(0,0,17,'#fbc93d')}</g>`; place();
    await o.attends(new Promise(res => { const v = veille(dem, () => { aide = true; }); const doigts = new Set(); let son = 0;
      const va = e => { if (!doigts.has(e.pointerId)) return; v.touche(); const q = new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse()); let m = i; for (let j=i+1;j<Math.min(pts.length,i+16);j++) if (Math.hypot(pts[j].x-q.x,pts[j].y-q.y)<27) m = j; if (m===i) return; i = m; place(); if (i-son>9) { son = i; SON.fx('clic'); }
        if (i>=pts.length-4) { i = pts.length-1; place(); c.style.strokeDasharray = ''; v.fin(); s.onpointerdown = s.onpointermove = s.onpointerup = s.onpointercancel = null; SON.fx('pop'); res(); } };
      s.onpointerdown = e => { doigts.add(e.pointerId); try { s.setPointerCapture(e.pointerId); } catch {} va(e); }; s.onpointermove = e => { for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) if (s.onpointermove) va(x); }; s.onpointerup = s.onpointercancel = e => { doigts.delete(e.pointerId); }; }));
  }
  tete.innerHTML = ''; SON.fx('ding'); saute(); fete(30,62,50); await o.dis('oc_'+l); note(p+l,!aide);
}

// ---------- Une partie ----------
const LIEUX = { glace:{ fond:'glace', jeux:['compter','chiffre','combien','tracerChiffre'], bonjour:'l_glace', qui:() => princesse(REINE) }, foret:{ fond:'foret', jeux:['tracer','lettre','prenom'], bonjour:'l_foret', qui:() => licorne() }, lily:{ fond:'chambre', jeux:['habiller','mot','corps','mot','pommes'], bonjour:'en_lily', qui:() => princesse(E.tenue) } };
const jouer = seul => tour(async o => {
  if (!E.vu) { E.vu = true; garde(); accueilVue(); await o.dis('bonjour'); }
  montre('jeu',true); const ok = Object.keys(LIEUX).filter(l => E.opt[l]), suite = seul ? [seul] : ok.length ? ok : Object.keys(LIEUX), nb = E.opt.nb; let ici = null; const faits = {};
  $('#points').innerHTML = `<span>${image('o_heart')}</span>`.repeat(nb);
  for (let i=0;i<nb;i++) {
    const l = suite[i%suite.length], L = LIEUX[l]; $('#jeu').classList.remove('seul');
    $('#zone').innerHTML = ''; $('#perso').innerHTML = L.qui(); if (ici!==l) { $('#lieu').innerHTML = FONDS[L.fond]; SON.mode(l); if (i) iris(); orateur('#perso'); MAGIE.air({ glace:'cristaux', foret:'lucioles', lily:'poussiere' }[l]); MAGIE.pluie(10); SON.fx('magie'); if (!faits[l]) await o.dis(L.bonjour); ici = l; }
    const f = faits[l] || (faits[l] = []), nom = lettresNom(); let c = L.jeux.filter(j => !f.includes(j) && (j!=='prenom' || (nom.length>1 && nom.length<9))); if (!c.length) c = L.jeux.filter(j => j!==f[f.length-1] && j!=='prenom'); const j = hasard(c); f.push(j);
    await JEUX[j](o); o.vivant(); $$('#points span')[i].classList.add('oui'); await o.attends(pause(350));
  }
  for (const k in E.s) if (E.s[k].r) E.s[k].r--;
  // le château s'allume
  const avant = E.fetes; E.fetes++; garde(); SON.mode('accueil'); accueilVue(); MAGIE.air(avant<5 ? 'neige' : 'petales'); await o.attends(pause(700)); SON.fx('fanfare'); MAGIE.artifice(8); $$('#royaume .fen').forEach((f,i) => { if (i>=avant*2 && i<E.fetes*2) f.classList.add('neuve'); }); await o.dis(avant<5 ? 'allume' : 'br3'); await o.attends(pause(1500));
  // le cadeau
  const g = CADEAUX[avant]; if (g) {
    montre('cadeau',true); MAGIE.air('poussiere'); $('#fond-cadeau').innerHTML = plan('<img src="img/d_cadeau.webp" alt="">',5); const b = $('#boite'); b.className = 'ferme'; b.innerHTML = PAQUET; SON.dire('cadeau'); const re = setInterval(() => { if (!SON.parle && b.className==='ferme') SON.dire('cadeau'); },7000);
    try { await o.attends(new Promise(r => { const moi = jet, i = setInterval(() => { if (moi!==jet) { clearInterval(i); r(); } },300); b.onclick = () => { clearInterval(i); b.onclick = null; r(); }; })); } finally { clearInterval(re); }
    E.tenue[g[0]] = g[1]; garde(); b.className = 'souvre'; SON.tais(); SON.fx('ouverture'); $('#cadeau').classList.add('eclaire'); await o.attends(pause(380)); fete(50,50,58); await o.attends(pause(520)); b.className = ''; void b.offsetWidth; b.className = 'ouvert'; b.innerHTML = g[0]==='robe' ? robeSeule(g[1],E.tenue.couleur) : g[0]==='couronne' ? image('p_co_'+g[1]) : princesse(E.tenue); SON.fx('fanfare'); fete(60); await o.dis(g[0]); await o.dis('essaye');
  } else await o.dis('tout');
  // l'essayage, puis la nuit
  robes(g?.[0]); await o.attends(new Promise(r => { finRobes = r; })); 
  montre('nuit'); SON.mode('nuit'); MAGIE.air('etoiles'); MAGIE.pluie(14); orateur(''); $('#fond-nuit').innerHTML = royaume(E.fetes*2,E.fetes,true); $('#lune').innerHTML = objet('moon'); $('#dodo').innerHTML = princesse({ ...E.tenue, dort:true })+licorne(true); $('#matin').innerHTML = objet('sun'); await o.dis('nuit','en_bye');
});
const accueilVue = () => { montre('accueil'); $('#royaume').innerHTML = royaume(E.fetes*2,E.fetes); $('#accueil').classList.add('vue'); };
const PAQUET = image('o_cadeau_bas','bas')+image('o_cadeau_haut','haut');

// ---------- La salle d'essayage ----------
let finRobes = null, onglet = 'robe';
const RAYONS = { robe:ROBES, couleur:COUL, couronne:COURONNES, cheveux:Object.keys(CHEVEUX), magie:MAGIES };
const ICONES = { robe:() => robeSeule('bal',E.tenue.couleur), couleur:() => `<svg viewBox="0 0 100 100">${COUL.slice(0,6).map((c,i) => `<circle cx="${50+30*Math.cos(i*1.047)}" cy="${50+30*Math.sin(i*1.047)}" r="17" fill="${TEINTES[c][0]}"/>`).join('')}</svg>`, couronne:() => objet('crown'), cheveux:() => tete({ cheveux:E.tenue.cheveux, couronne:'' }), magie:() => objet('wand') };
const tete = t => princesse({ ...E.tenue, magie:'rien', ...t }, VB_TETE);
function robes(o = 'robe') { onglet = o; montre('robes',true); SON.mode('robes'); orateur(''); MAGIE.air('poussiere'); MAGIE.pluie(8); $('#fond-robes').innerHTML = FONDS.boudoir; $('#modele').innerHTML = princesse(E.tenue); rayon(); }
function rayon() {
  $('#onglets').innerHTML = Object.keys(RAYONS).map(k => `<button data-o="${k}" class="${k===onglet ? 'oui' : ''}" aria-label="${k}">${ICONES[k]()}</button>`).join('');
  $('#choix').innerHTML = RAYONS[onglet].map(v => { const ok = ouvert(onglet,v), T = E.tenue; return `<button data-v="${v}" aria-label="${v}" class="${T[onglet]===v ? 'oui' : ''} ${ok ? '' : 'ferme'}">${!ok ? PAQUET : onglet==='robe' ? robeSeule(v,T.couleur) : onglet==='couleur' ? `<i style="background:${TEINTES[v][0]}"></i>` : onglet==='magie' ? princesse({ ...T, magie:v }) : tete({ [onglet]:v })}</button>`; }).join('');
}
$('#onglets').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { onglet = b.dataset.o; SON.fx('clic'); rayon(); } });
$('#choix').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('ferme')) { b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); return SON.fx('toc'); }
  E.tenue[onglet] = b.dataset.v; garde(); const m = $('#modele'); m.innerHTML = princesse(E.tenue); m.classList.remove('tourne'); void m.offsetWidth; m.classList.add('tourne'); SON.fx('magie'); fete(18,26,50); rayon();
  SON.dire({ robe:'en_dress', couleur:'en_s_'+E.tenue.couleur, couronne:'en_crown', cheveux:'en_hair', magie:{ rien:'en_beau', collier:'en_necklace', ailes:'en_wings', baguette:'en_wand', cape:'en_cape' }[E.tenue.magie] }[onglet]); });
$('#fini').addEventListener('click', () => { SON.fx('ding'); if (finRobes) { const f = finRobes; finRobes = null; f(); } else accueil(); });

// ---------- Coin des parents ----------
function parents() {
  const f = $('#feuille'); $('#parents').hidden = false; const p = (v, t, on) => `<button data-p="${v}" aria-pressed="${on}">${t}</button>`;
  const liste = (t, l, pre, nom = x => x) => `<div><h3>${t}</h3><div class="sait">${l.map(x => `<span class="v${niv(pre+x)>=3 ? 3 : niv(pre+x)>=1 ? 1 : 0}">${nom(x)}</span>`).join('')}</div></div>`;
  f.innerHTML = `<h2>Coin des parents</h2><div><label for="nom"><h3>Le prénom de votre princesse</h3></label><input type="text" id="nom" maxlength="14" autocomplete="off" autocapitalize="words" value="${echappe(E.nom)}"><p style="margin-top:8px">Ses lettres sont les premières qu’elle apprend.</p></div>
  <div><h3>Dans une partie</h3><div class="puces">${p('glace','Chiffres',E.opt.glace)}${p('foret','Lettres',E.opt.foret)}${p('lily','Anglais',E.opt.lily)}</div></div>
  <div><h3>Durée</h3><div class="puces">${p('nb3','3 jeux',E.opt.nb===3)}${p('nb5','5 jeux',E.opt.nb===5)}${p('nb8','8 jeux',E.opt.nb===8)}</div></div>
  <div><h3>Musique</h3><div class="puces">${p('musique','Musique de fond',E.opt.musique)}</div></div>
  <div class="sait"><span class="v3">su</span><span class="v1">en cours</span><span>pas encore vu</span></div>
  ${liste('Compter',DIX,'C')}${liste('Reconnaître les chiffres',DIX,'#')}${liste('Reconnaître les lettres',alphabet(),'L')}${liste('Couleurs en anglais',COUL,'K')}${liste('Le visage en anglais',CORPSL,'B')}${liste('Mots en anglais',MOTS,'W')}
  <p>${E.fetes} partie${E.fetes>1 ? 's' : ''} terminée${E.fetes>1 ? 's' : ''}. Ses progrès et ses robes restent sur cet appareil.</p>
  <div class="puces"><button class="act" id="zero">Tout recommencer</button></div><p>Voix : Kokoro et Piper (SIWIS, CC-BY 4.0 ; voix anglaises Kokoro, Apache 2.0, et Cori). Orchestre : FluidR3 (MIT). Police : Fredoka.</p><button class="act fort" id="ferme">Fermer</button>`;
  $('#nom').oninput = e => { E.nom = e.target.value.trim(); garde(); };
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.p;
    if (v) { if (v.startsWith('nb')) E.opt.nb = +v[2]; else E.opt[v] = !E.opt[v]; SON.musique(E.opt.musique); garde(); const y = $('#parents').scrollTop; parents(); $('#parents').scrollTop = y; }
    if (b.id==='zero') { if (b.dataset.sur) { const n = E.nom; E = NEUF(); E.nom = n; E.raz = Date.now(); garde(); parents(); } else { b.dataset.sur = 1; b.textContent = 'Effacer ses progrès et ses robes ? Touchez encore'; } }
    if (b.id==='ferme') { $('#parents').hidden = true; if (!E.nom) { E.nom = PRENOM; garde(); } accueil(); } };
}
let appui; const bp = $('#b-parents'); bp.addEventListener('pointerdown', () => { appui = setTimeout(() => parents(),1100); }); for (const n of ['pointerup','pointerleave','pointercancel']) bp.addEventListener(n, () => clearTimeout(appui)); bp.addEventListener('keydown', e => { if (e.key==='Enter') parents(); });

// ---------- Boutons ----------
addEventListener('click', () => SON.init(), true); addEventListener('contextmenu', e => e.preventDefault());
$('#jouer').onclick = () => jouer(); $$('.lieu[data-lieu]').forEach(b => { b.onclick = () => jouer(b.dataset.lieu); });
$('#b-robes').onclick = $('#moi').onclick = () => { jet++; finRobes = null; robes(); SON.dire('en_dressing'); };
$('#lic').onclick = () => { SON.fx('magie'); saute('#lic'); fete(20,84,55); orateur('#lic'); SON.dire('l_foret').then(() => { if (!$('#accueil').hidden) orateur('#moi'); }); };
$('#perso').onclick = () => repeter(); $('#maison').onclick = () => { finRobes = null; accueil(); }; $('#matin').onclick = accueil;
$('[data-lieu=glace] i').innerHTML = princesse(REINE,VB_TETE); $('[data-lieu=foret] i').innerHTML = licorne(false,'',VB_LIC); $('[data-lieu=lily] i').innerHTML = princesse({ robe:'bal', couleur:'pink', couronne:'fine', cheveux:'brun' },VB_TETE); $('#b-robes i').innerHTML = robeSeule('bal','pink');
// Chargement : on attend les images de l'accueil, huit secondes au plus, puis le rideau s'ouvre.
SON.musique(E.opt.musique); accueil();
(async () => {
  const l = $$('#accueil img'), n = l.length; let i = 0; const barre = () => { $('#charge .barre i').style.width = Math.round(++i/n*100)+'%'; }; $('#charge .fig-charge').innerHTML = licorne(false,'',VB_LIC);
  await Promise.race([Promise.all(l.map(x => (x.complete ? Promise.resolve() : new Promise(r => { x.onload = x.onerror = r; })).then(barre))), pause(8000)]); await pause(350);
  $('#charge').classList.add('fini'); $('#accueil').classList.add('entree'); setTimeout(() => { $('#charge').hidden = true; },900); setTimeout(() => $('#accueil').classList.remove('entree'),3600);
  // la suite se charge pendant qu'elle regarde
  for (const x of ['d_glace','d_glace_av','d_foret','d_foret_av','d_chambre','d_boudoir','d_cadeau',...MOTS.map(m => 'o_'+m),'o_candle']) { const m = new Image(); m.src = `img/${x}.webp`; await new Promise(r => { m.onload = m.onerror = r; }); }
})();

// Les images : personnages en calques superposés (rendus en 3D, voir images.js), objets et décors.
const TEINTES = { pink:['#ff6fa5'], blue:['#3f9ff0'], yellow:['#ffcb2e'], green:['#3fc47c'], purple:['#a066e6'], red:['#ec2f45'], white:['#fbf6ff'], orange:['#ff8a30'] };
const CHEVEUX = { blond:'#ffc95c', brun:'#7a3f22', roux:'#e8622a', noir:'#33202c', argent:'#e6e2ff' };
const ROBES = ['bal','petales','tutu','glace','etoiles','volants','sirene','coeurs','arcenciel'];
const COURONNES = ['fine','haute','fleurs','glacee'], MAGIES = ['rien','collier','ailes','baguette','cape'];
const REINE = { robe:'glace', couleur:'blue', couronne:'glacee', cheveux:'argent', magie:'cape' };
const VB_TETE = '48 -44 218 218', VB_LIC = '40 14 214 214';
const etoile5 = (x, y, r, c = '#fbc93d', plus = '') => { let d = ''; for (let i=0;i<10;i++) { const a = -Math.PI/2+i*Math.PI/5, k = i%2 ? r*.55 : r; d += (i ? 'L' : 'M')+(x+k*Math.cos(a)).toFixed(1)+' '+(y+k*Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${c}" ${plus}/>`; };

// Un personnage : des calques posés dans un cadre (vb = x y largeur hauteur), regroupés pour bouger ensemble.
const figure = (vb, cl, groupes, plus = '') => {
  const [x,y,w,h] = vb.split(' ').map(Number), pc = (v, t) => (v/t*100).toFixed(3)+'%';
  const calque = (n, c = '') => { const p = POSES[n]; return p ? `<img class="cq ${c}" src="img/${n}.webp" alt="" draggable="false" style="left:${pc(p[0]-x,w)};top:${pc(p[1]-y,h)};width:${pc(p[2],w)};height:${pc(p[3],h)}">` : ''; };
  const g = ([nom, ox, oy, ...l]) => `<div class="g ${nom}" style="transform-origin:${pc(ox-x,w)} ${pc(oy-y,h)}">${l.map(e => Array.isArray(e) ? g(e) : typeof e==='string' ? calque(...e.split('.')) : '').join('')}</div>`;
  return `<div class="fig ${cl}" style="--r:${(w/h).toFixed(4)}"><div class="cadre">${g(groupes)}${plus}</div></div>`;
};
function princesse(o, vb = '-36 -56 372 506', cl = '') {
  const p = o.cheveux==='noir' ? 'b' : 'a', m = o.magie, h = o.cheveux, dos = POSES['p_dos_'+h] ? 'p_dos_'+h : null;
  return figure(vb, `princesse ${o.dort ? 'dort' : ''} ${cl}`, ['corps',150,436,
    m==='ailes' && ['ailes',150,200,'p_ma_ailes'], m==='cape' && ['jupe',150,170,'p_ma_cape'], dos && ['tete',156,152,dos],
    'p_cou_'+p, ['jupe',150,200,`p_robe_${o.robe}_${o.couleur}`], m==='collier' && 'p_ma_collier',
    ['brasG',116,188,'p_brasG_'+p], ['brasD',184,190,'p_brasD_'+p, m==='baguette' && 'p_ma_baguette'], m==='cape' && 'p_mf_cape',
    ['tete',156,152,'p_tete_'+p,`p_b_ferme_${p}.bouche b0`,`p_b_petit_${p}.bouche b1`,`p_b_grand_${p}.bouche b2`,`p_clos_${p}.clos`,'p_ch_'+h, o.couronne && 'p_co_'+o.couronne]], o.ami && o.ami!=='rien' && vb!==VB_TETE ? image('o_'+o.ami,`ami ${['bird','butterfly'].includes(o.ami) ? 'vole' : ''}`) : '');
}
const licorne = (dort, cl = '', vb = '-10 14 316 396') => figure(vb, `licorne ${dort ? 'dort' : ''} ${cl}`, ['corps',150,400,
  ['queue',70,250,'l_queue'], 'l_corps', ['tete',150,215,'l_tete','l_petit.bouche b1','l_grand.bouche b2','l_clos.clos']]);
const image = (n, cl = '') => `<img class="objet ${cl}" src="img/${n}.webp" alt="" draggable="false">`;
const objet = (n, cl = '') => image('o_'+(n==='bougie' ? 'candle' : n), cl);
const robeSeule = (r, c) => { const i = ROBES.indexOf(r); return `<i class="vignette" style="background-image:url(img/robes_${c}.webp);background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`; };

// ---------- Les décors ----------
// « plan » : une image qui couvre l'écran ; data-p dit de combien elle glisse (effet de profondeur).
const plan = (img, p, cl = '') => `<div class="plan ${cl}" data-p="${p}">${img}</div>`;
const nuages = `<div class="nuages" data-p="4">${[[8,6,20,0],[62,3,26,-30],[34,15,14,-55]].map(([x,y,l,d]) => `<img src="img/d_nuage.webp" alt="" style="top:${y}%;width:${l}vmax;animation-delay:${d*2.2}s">`).join('')}</div>`;
// Le château passe de l'hiver au printemps à mesure des parties, et ses fenêtres s'allument.
const royaume = (fen, fetes, nuit) => {
  const printemps = Math.min(1,fetes/6), F = POSES._fen, T = POSES._top;
  return `<div class="ciel hiver"></div><div class="ciel printemps" style="opacity:${printemps}"></div>${nuit ? '<div class="ciel nuit"></div>' : ''}${nuages}
  ${fetes>=3 ? plan('<img src="img/d_arc.webp" alt="" class="arc">',6) : ''}${fetes>=5 && !nuit ? '<img class="ballon" src="img/d_ballon.webp" alt=""><img class="ballon b" src="img/d_ballon.webp" alt="">' : ''}
  ${plan(`${printemps<1 ? '<img src="img/d_hiver.webp" alt="">' : ''}${printemps ? `<img src="img/d_printemps.webp" alt="" style="opacity:${printemps}">` : ''}
    ${fetes>=2 ? T.map(([x,y],i) => `<i class="drapeau" style="left:${x}%;top:${y}%;--c:${['#ff5f95','#ffcb2e','#5fbdf2'][i%3]};animation-delay:${-i*.37}s"></i>`).join('') : ''}
    ${nuit ? '<div class="voile"></div>' : ''}${F.map(([x,y],i) => `<i class="fen ${i<fen ? 'on' : ''}" style="left:${x}%;top:${y}%;--k:${i%7*16.6667}% ${i>6 ? 100 : 0}%"><b></b></i>`).join('')}`,9)}
  ${fetes>=4 && !nuit ? [0,1,2].map(i => `<img class="papillon p${i}" src="img/o_butterfly.webp" alt="">`).join('') : ''}`;
};
const FONDS = {
  glace:plan('<img src="img/d_glace.webp" alt="">',7)+plan('<img src="img/d_glace_av.webp" alt="">',20,'av'),
  foret:plan('<img src="img/d_foret.webp" alt="">',7)+'<div class="rayon"></div>'+plan('<img src="img/d_foret_av.webp" alt="">',20,'av'),
  chambre:plan('<img src="img/d_chambre.webp" alt="">',7), boudoir:plan('<img src="img/d_boudoir.webp" alt="">',0),
};

// Le tracé des lettres et des chiffres, dans un cadre de 200 x 240
const TRACES = { A:['M100 20L32 220','M100 20L168 220','M56 148H144'],B:['M48 20V220','M48 20C150 15 150 115 48 115C172 115 168 225 48 220'],C:['M160 58C112 -8 36 40 36 120C36 200 112 248 160 182'],D:['M45 20V220','M45 20C192 20 192 220 45 220'],E:['M50 20V220','M50 20H150','M50 118H136','M50 220H150'],F:['M50 20V220','M50 20H150','M50 118H136'],G:['M160 58C112 -8 34 40 34 120C34 206 112 246 160 188V132H110'],H:['M42 20V220','M158 20V220','M42 120H158'],I:['M100 20V220'],J:['M130 20V160C130 232 48 232 48 168'],K:['M48 20V220','M152 20L50 128','M78 104L156 220'],L:['M55 20V220H150'],M:['M28 220V20L100 140L172 20V220'],N:['M42 220V20L158 220V20'],O:['M100 20C6 20 6 220 100 220C194 220 194 20 100 20'],P:['M50 20V220','M50 20C164 14 164 130 50 126'],Q:['M100 20C6 20 6 220 100 220C194 220 194 20 100 20','M118 160L172 228'],R:['M50 20V220','M50 20C160 14 160 126 50 122','M88 122L156 220'],S:['M154 56C128 4 44 10 48 70C54 126 154 110 156 170C156 236 60 236 40 182'],T:['M34 20H166','M100 20V220'],U:['M40 20V146C40 244 160 244 160 146V20'],V:['M32 20L100 220L168 20'],W:['M18 20L58 220L100 80L142 220L182 20'],X:['M40 20L160 220','M160 20L40 220'],Y:['M36 20L100 120','M164 20L100 120V220'],Z:['M40 20H160L40 220H160'],
  1:['M58 66L112 20V220'],2:['M44 72C48 0 156 4 150 76C146 122 80 170 44 220H158'],3:['M48 48C88 -6 160 28 142 78C134 106 108 112 88 112C168 112 168 224 96 222C64 222 46 204 40 182'],4:['M120 20L34 160H168','M126 96V220'],5:['M148 20H66L54 112C100 74 162 108 156 156C150 228 74 240 42 188'],6:['M142 24C70 44 40 110 40 156C40 244 160 244 160 164C160 92 60 92 42 150'],7:['M40 20H160L80 220'],8:['M100 116C36 96 40 20 100 20C160 20 164 96 100 116C20 136 24 220 100 220C176 220 180 136 100 116'],9:['M154 76C150 0 44 0 44 78C44 150 150 146 154 76C160 130 150 190 100 222'] };

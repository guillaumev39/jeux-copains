// Voix enregistrées, musique d'orchestre et bruitages (vrais fichiers .mp3 des dossiers voix/ et son/, chargés à la demande).
const SON = (() => {
  let ctx, sortie, bus, voix, effets, oreille, onde, muet = false, enCours = null, tour = 0, occupe = false;
  const api = { surPhrase:null, fini:0, get parle() { return occupe; } };
  function init() {
    if (ctx) { if (ctx.state!=='running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); ctx.resume();
    sortie = ctx.createDynamicsCompressor(); sortie.threshold.value = -12; sortie.ratio.value = 4; sortie.connect(ctx.destination);
    voix = ctx.createGain(); voix.gain.value = 1.3; voix.connect(sortie); oreille = ctx.createAnalyser(); oreille.fftSize = 512; onde = new Uint8Array(512); voix.connect(oreille);
    effets = ctx.createGain(); effets.gain.value = .6; effets.connect(sortie); bus = ctx.createGain(); bus.gain.value = 0; bus.connect(sortie);
    volume(); joue(piste);
    // les bruitages courts sont prêts d'avance
    setTimeout(() => ['toc','ding','clic','magie','fanfare','ouverture','voyage','artifice',...Array.from({ length:10 }, (_,i) => 'pop'+(i+1))].forEach(charge), 200);
    document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
  }
  const volume = () => ctx && bus.gain.setTargetAtTime(muet ? 0 : enCours ? .22 : .6, ctx.currentTime, enCours ? .12 : .5);
  // Ouverture de la bouche, de 0 à 1, d'après la voix en cours
  api.bouche = () => { if (!enCours || !oreille || ctx.state!=='running') return occupe && enCours ? .5+.5*Math.sin(performance.now()/70) : 0; oreille.getByteTimeDomainData(onde); let s = 0; for (const v of onde) s += (v-128)*(v-128); return Math.min(1, Math.sqrt(s/onde.length)/26); };

  // ---------- Fichiers ----------
  const sons = new Map(), BRUITS = new Set(["artifice","clic","ding","fanfare","magie","ouverture","pop1","pop10","pop2","pop3","pop4","pop5","pop6","pop7","pop8","pop9","toc","voyage"]), VOIX = new Set((COPAINS.langue==='en' ? 'allume ami bientot bonjour br0 br1 br2 br3 br4 br5 cadeau ce_1 ce_10 ce_2 ce_3 ce_4 ce_5 ce_6 ce_7 ce_8 ce_9 ce_A ce_B ce_C ce_D ce_E ce_F ce_G ce_H ce_I ce_J ce_K ce_L ce_M ce_N ce_O ce_P ce_Q ce_R ce_S ce_T ce_U ce_V ce_W ce_X ce_Y ce_Z ch_1 ch_10 ch_2 ch_3 ch_4 ch_5 ch_6 ch_7 ch_8 ch_9 ch_A ch_B ch_C ch_D ch_E ch_F ch_G ch_H ch_I ch_J ch_K ch_L ch_M ch_N ch_O ch_P ch_Q ch_R ch_S ch_T ch_U ch_V ch_W ch_X ch_Y ch_Z combien couronne don_bougie_1 don_bougie_10 don_bougie_2 don_bougie_3 don_bougie_4 don_bougie_5 don_bougie_6 don_bougie_7 don_bougie_8 don_bougie_9 don_etoile_1 don_etoile_10 don_etoile_2 don_etoile_3 don_etoile_4 don_etoile_5 don_etoile_6 don_etoile_7 don_etoile_8 don_etoile_9 don_flocon_1 don_flocon_10 don_flocon_2 don_flocon_3 don_flocon_4 don_flocon_5 don_flocon_6 don_flocon_7 don_flocon_8 don_flocon_9 en_b_crown en_b_eyes en_b_hair en_b_mouth en_b_nose en_beau en_br0 en_br1 en_br2 en_bye en_c_apple en_c_bear en_c_bird en_c_blue en_c_butterfly en_c_cake en_c_castle en_c_cat en_c_crown en_c_diamond en_c_dog en_c_duck en_c_fish en_c_flower en_c_green en_c_heart en_c_key en_c_ladybird en_c_moon en_c_orange en_c_pink en_c_purple en_c_rabbit en_c_red en_c_ring en_c_shoe en_c_snowflake en_c_star en_c_sun en_c_tree en_c_unicorn en_c_wand en_c_white en_c_yellow en_cape en_cb_crown en_cb_eyes en_cb_hair en_cb_mouth en_cb_nose en_crown en_don_1 en_don_10 en_don_2 en_don_3 en_don_4 en_don_5 en_don_6 en_don_7 en_don_8 en_don_9 en_dress en_dressing en_friend en_hair en_i_apple en_i_bear en_i_bird en_i_blue en_i_butterfly en_i_cake en_i_castle en_i_cat en_i_crown en_i_diamond en_i_dog en_i_duck en_i_fish en_i_flower en_i_green en_i_heart en_i_key en_i_ladybird en_i_moon en_i_orange en_i_pink en_i_purple en_i_rabbit en_i_red en_i_ring en_i_shoe en_i_snowflake en_i_star en_i_sun en_i_tree en_i_unicorn en_i_wand en_i_white en_i_yellow en_lily en_n1 en_n10 en_n2 en_n3 en_n4 en_n5 en_n6 en_n7 en_n8 en_n9 en_necklace en_o_apple en_o_bear en_o_bird en_o_blue en_o_butterfly en_o_cake en_o_castle en_o_cat en_o_crown en_o_diamond en_o_dog en_o_duck en_o_fish en_o_flower en_o_green en_o_heart en_o_key en_o_ladybird en_o_moon en_o_orange en_o_pink en_o_purple en_o_rabbit en_o_red en_o_ring en_o_shoe en_o_snowflake en_o_star en_o_sun en_o_tree en_o_unicorn en_o_wand en_o_white en_o_yellow en_ob_crown en_ob_eyes en_ob_hair en_ob_mouth en_ob_nose en_q_apple en_q_bear en_q_bird en_q_blue en_q_butterfly en_q_cake en_q_castle en_q_cat en_q_crown en_q_diamond en_q_dog en_q_duck en_q_fish en_q_flower en_q_green en_q_heart en_q_key en_q_ladybird en_q_moon en_q_orange en_q_pink en_q_purple en_q_rabbit en_q_red en_q_ring en_q_shoe en_q_snowflake en_q_star en_q_sun en_q_tree en_q_unicorn en_q_wand en_q_white en_q_yellow en_s_blue en_s_green en_s_orange en_s_pink en_s_purple en_s_red en_s_white en_s_yellow en_wand en_wings encore encore2 essaye etoiles l_foret l_glace magie manque mi_A mi_B mi_C mi_D mi_F mi_H mi_K mi_M mi_R mi_S mi_T mi_U mi_W n1 n10 n2 n3 n4 n5 n6 n7 n8 n9 nl_A nl_B nl_C nl_D nl_E nl_F nl_G nl_H nl_I nl_J nl_K nl_L nl_M nl_N nl_O nl_P nl_Q nl_R nl_S nl_T nl_U nl_V nl_W nl_X nl_Y nl_Z nuit oc_1 oc_10 oc_2 oc_3 oc_4 oc_5 oc_6 oc_7 oc_8 oc_9 oc_A oc_B oc_C oc_D oc_E oc_F oc_G oc_H oc_I oc_J oc_K oc_L oc_M oc_N oc_O oc_P oc_Q oc_R oc_S oc_T oc_U oc_V oc_W oc_X oc_Y oc_Z plein prenom prenom2 quel recoucou regle robe suite tout tr_1 tr_10 tr_2 tr_3 tr_4 tr_5 tr_6 tr_7 tr_8 tr_9 tr_A tr_B tr_C tr_D tr_E tr_F tr_G tr_H tr_I tr_J tr_K tr_L tr_M tr_N tr_O tr_P tr_Q tr_R tr_S tr_T tr_U tr_V tr_W tr_X tr_Y tr_Z trop valide' : 'allume ami bientot bonjour br0 br1 br2 br3 br4 br5 cadeau ce_1 ce_10 ce_2 ce_3 ce_4 ce_5 ce_6 ce_7 ce_8 ce_9 ce_A ce_B ce_C ce_D ce_E ce_F ce_G ce_H ce_I ce_J ce_K ce_L ce_M ce_N ce_O ce_P ce_Q ce_R ce_S ce_T ce_U ce_V ce_W ce_X ce_Y ce_Z ch_1 ch_10 ch_2 ch_3 ch_4 ch_5 ch_6 ch_7 ch_8 ch_9 ch_A ch_B ch_C ch_D ch_E ch_F ch_G ch_H ch_I ch_J ch_K ch_L ch_M ch_N ch_O ch_P ch_Q ch_R ch_S ch_T ch_U ch_V ch_W ch_X ch_Y ch_Z combien couronne don_bougie_1 don_bougie_10 don_bougie_2 don_bougie_3 don_bougie_4 don_bougie_5 don_bougie_6 don_bougie_7 don_bougie_8 don_bougie_9 don_etoile_1 don_etoile_10 don_etoile_2 don_etoile_3 don_etoile_4 don_etoile_5 don_etoile_6 don_etoile_7 don_etoile_8 don_etoile_9 don_flocon_1 don_flocon_10 don_flocon_2 don_flocon_3 don_flocon_4 don_flocon_5 don_flocon_6 don_flocon_7 don_flocon_8 don_flocon_9 en_b_crown en_b_eyes en_b_hair en_b_mouth en_b_nose en_beau en_br0 en_br1 en_br2 en_bye en_c_apple en_c_bear en_c_bird en_c_blue en_c_butterfly en_c_cake en_c_castle en_c_cat en_c_crown en_c_diamond en_c_dog en_c_duck en_c_fish en_c_flower en_c_green en_c_heart en_c_key en_c_ladybird en_c_moon en_c_orange en_c_pink en_c_purple en_c_rabbit en_c_red en_c_ring en_c_shoe en_c_snowflake en_c_star en_c_sun en_c_tree en_c_unicorn en_c_wand en_c_white en_c_yellow en_cape en_cb_crown en_cb_eyes en_cb_hair en_cb_mouth en_cb_nose en_crown en_don_1 en_don_10 en_don_2 en_don_3 en_don_4 en_don_5 en_don_6 en_don_7 en_don_8 en_don_9 en_dress en_dressing en_friend en_hair en_i_apple en_i_bear en_i_bird en_i_blue en_i_butterfly en_i_cake en_i_castle en_i_cat en_i_crown en_i_diamond en_i_dog en_i_duck en_i_fish en_i_flower en_i_green en_i_heart en_i_key en_i_ladybird en_i_moon en_i_orange en_i_pink en_i_purple en_i_rabbit en_i_red en_i_ring en_i_shoe en_i_snowflake en_i_star en_i_sun en_i_tree en_i_unicorn en_i_wand en_i_white en_i_yellow en_lily en_n1 en_n10 en_n2 en_n3 en_n4 en_n5 en_n6 en_n7 en_n8 en_n9 en_necklace en_o_apple en_o_bear en_o_bird en_o_blue en_o_butterfly en_o_cake en_o_castle en_o_cat en_o_crown en_o_diamond en_o_dog en_o_duck en_o_fish en_o_flower en_o_green en_o_heart en_o_key en_o_ladybird en_o_moon en_o_orange en_o_pink en_o_purple en_o_rabbit en_o_red en_o_ring en_o_shoe en_o_snowflake en_o_star en_o_sun en_o_tree en_o_unicorn en_o_wand en_o_white en_o_yellow en_ob_crown en_ob_eyes en_ob_hair en_ob_mouth en_ob_nose en_q_apple en_q_bear en_q_bird en_q_blue en_q_butterfly en_q_cake en_q_castle en_q_cat en_q_crown en_q_diamond en_q_dog en_q_duck en_q_fish en_q_flower en_q_green en_q_heart en_q_key en_q_ladybird en_q_moon en_q_orange en_q_pink en_q_purple en_q_rabbit en_q_red en_q_ring en_q_shoe en_q_snowflake en_q_star en_q_sun en_q_tree en_q_unicorn en_q_wand en_q_white en_q_yellow en_s_blue en_s_green en_s_orange en_s_pink en_s_purple en_s_red en_s_white en_s_yellow en_wand en_wings encore encore2 essaye etoiles l_foret l_glace magie manque mi_A mi_B mi_C mi_D mi_E mi_F mi_G mi_L mi_O mi_P mi_S n1 n10 n2 n3 n4 n5 n6 n7 n8 n9 nl_A nl_B nl_C nl_D nl_E nl_F nl_G nl_H nl_I nl_J nl_K nl_L nl_M nl_N nl_O nl_P nl_Q nl_R nl_S nl_T nl_U nl_V nl_W nl_X nl_Y nl_Z nuit oc_1 oc_10 oc_2 oc_3 oc_4 oc_5 oc_6 oc_7 oc_8 oc_9 oc_A oc_B oc_C oc_D oc_E oc_F oc_G oc_H oc_I oc_J oc_K oc_L oc_M oc_N oc_O oc_P oc_Q oc_R oc_S oc_T oc_U oc_V oc_W oc_X oc_Y oc_Z plein prenom prenom2 quel recoucou regle robe suite tout tr_1 tr_10 tr_2 tr_3 tr_4 tr_5 tr_6 tr_7 tr_8 tr_9 tr_A tr_B tr_C tr_D tr_E tr_F tr_G tr_H tr_I tr_J tr_K tr_L tr_M tr_N tr_O tr_P tr_Q tr_R tr_S tr_T tr_U tr_V tr_W tr_X tr_Y tr_Z trop valide').split(' '));
  // Un son = un vrai fichier .mp3, lu quand on en a besoin et gardé un moment en mémoire.
  const lus = new Map();
  const lit = u => { let p = lus.get(u); if (!p) { p = fetch(u).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }); p.catch(() => lus.delete(u)); lus.set(u,p); if (lus.size>260) lus.delete(lus.keys().next().value); } return p.then(b => b.slice(0)); };
  const adresse = k => { const l = k.startsWith('en_') ? 'en' : COPAINS.langue==='en' ? 'an' : 'fr'; return `voix/${l==='fr' ? 'fr' : 'en'}/${k}.mp3?v=${{"fr":"0414fb","en":"2baadc","an":"7e1b74"}[l]}`; }, decode = b => ctx.decodeAudioData(b).catch(() => null);
  async function charge(n) { if (sons.has(n)) return sons.get(n); const p = (async () => { if (n in BOUCLES) return decode(await fetch(`son/${n}.mp3?v=2afcf7`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })); return BRUITS.has(n) ? decode(await lit(`son/bruitages/${n}.mp3?v=813055`)) : null; })().catch(() => { sons.delete(n); return null; }); sons.set(n,p); return p; }
  // Prépare des phrases en silence, quand le navigateur n'a rien d'autre à faire.
  const file = []; let enMarche = false; const tranquille = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout:2500 }) : setTimeout(r,250));
  async function avance() { if (enMarche) return; enMarche = true; while (file.length) { await tranquille(); await Promise.all(file.splice(0,4).map(u => lit(u).catch(() => {}))); } enMarche = false; }
  function prepare(motif, vite) { const l = [...VOIX].filter(k => motif.test(k)).map(adresse).filter(u => !lus.has(u)); vite ? file.unshift(...l) : file.push(...l); avance(); }

  // ---------- Voix ----------
  const cache = new Map(), texte = k => TEXTES[k] || '';
  async function tampon(k) {
    if (ctx && ctx.state!=='running') await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r,700))]);
    if (cache.has(k)) return cache.get(k); if (!VOIX.has(k) || !ctx) return null; const b = await lit(adresse(k)).catch(() => null); if (!b) return null;
    const a = await decode(b); if (cache.size>60) cache.delete(cache.keys().next().value); cache.set(k,a); return a;
  }
  function tais() { tour++; occupe = false; if (enCours) { const e = enCours; enCours = null; try { e.src?.stop(); } catch {} clearTimeout(e.min); e.fin(); } volume(); }
  // Dit une ou plusieurs phrases à la suite. Une nouvelle demande coupe la précédente.
  async function dire(cles) {
    tais(); const moi = tour; occupe = true; cles = [].concat(cles);
    for (const k of cles) {
      if (moi!==tour) return false; api.surPhrase?.(k, texte(k)); const b = await Promise.race([tampon(k), new Promise(r => setTimeout(r,5000,null))]); if (moi!==tour) return false; // sans réseau, on continue sans la voix
     
      await new Promise(fin => {
        const e = enCours = { fin }; volume(); const bout = () => { clearTimeout(e.min); if (enCours===e) enCours = null; try { e.src?.stop(); } catch {} fin(); };
        if (b && ctx.state==='running') { const s = e.src = ctx.createBufferSource(); s.buffer = b; s.connect(voix); s.onended = bout; s.start(); e.min = setTimeout(bout, b.duration*1000+600); }
        else e.min = setTimeout(bout, 500+texte(k).length*55);
      });
      if (moi===tour) await new Promise(r => setTimeout(r,110));
    }
    if (moi===tour) { occupe = false; api.fini = performance.now(); volume(); } return moi===tour;
  }

  // ---------- Musique ----------
  // Durée exacte de chaque boucle ; l'enregistrement a une demi-seconde de marge avant et après.
  const BOUCLES = { accueil:77.1429, glace:45.7143, foret:36.9231, lily:45.7143, robes:57.6, nuit:43.6364 };
  let piste = 'accueil', source = null, nomSource = '', recentes = [];
  async function joue(n) {
    piste = n; if (!ctx || nomSource===n) return; const b = await charge(n); if (!b || piste!==n || nomSource===n) return;
    const t = ctx.currentTime, g = ctx.createGain(), s = ctx.createBufferSource(); if (source) { const v = source; v.g.gain.setTargetAtTime(0,t,.35); setTimeout(() => { try { v.s.stop(); } catch {} },2200); }
    s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = .5+BOUCLES[n]; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(1,t+.9); s.connect(g).connect(bus); s.start(t,.5); source = { s, g }; nomSource = n;
    recentes = [n,...recentes.filter(x => x!==n)]; for (const x of recentes.splice(3)) sons.delete(x);   // la mémoire d'une tablette est comptée
  }

  // ---------- Bruitages ----------
  let dernierPop = 0, rang = 0;
  async function fx(n, vol = 1) {
    if (!ctx || ctx.state!=='running') return; if (n==='pop') { const t = performance.now(); rang = t-dernierPop<5000 ? rang%10+1 : 1; dernierPop = t; n = 'pop'+rang; }
    const b = await charge(n); if (!b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = vol; s.buffer = b; s.connect(g).connect(effets); s.start();
  }
  return Object.assign(api, { prepare, init, dire, tais, texte, fx, mode:joue, musique:on => { muet = !on; volume(); }, get muet() { return muet; } });
})();

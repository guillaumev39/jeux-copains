// Voix enregistrées, musique d'orchestre et bruitages (fichiers du dossier son/, chargés à la demande).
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
  const attente = {}, sons = new Map();
  const decode = async b => { const s = atob(b), u = new Uint8Array(s.length); for (let i=0;i<s.length;i++) u[i] = s.charCodeAt(i); return ctx.decodeAudioData(u.buffer).catch(() => null); };
  // chaque morceau est un petit script, pour marcher aussi en ouvrant le jeu depuis un disque
  const fichier = f => attente[f] || (attente[f] = new Promise((ok, non) => { const s = document.createElement('script'); s.src = `son/${f}.js`; s.onload = ok; s.onerror = () => { delete attente[f]; non(); }; document.head.append(s); }));
  async function charge(n) { if (sons.has(n)) return sons.get(n); const p = (async () => { await fichier(n in BOUCLES ? n : 'bruitages'); const d = window.SONS?.[n]; return d ? decode(d) : null; })().catch(() => { sons.delete(n); return null; }); sons.set(n,p); return p; }

  // ---------- Voix ----------
  const cache = new Map(), texte = k => TEXTES[k] || '';
  async function tampon(k) {
    if (ctx && ctx.state!=='running') await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r,700))]);
    if (cache.has(k)) return cache.get(k); const l = k.startsWith('en_') ? 'en' : 'fr'; let b = window.VOIX?.[l]?.[k]; if (!b && api.attendre) { await api.attendre(); b = window.VOIX?.[l]?.[k]; } if (!b || !ctx) return null;
    const a = await decode(b); if (cache.size>60) cache.delete(cache.keys().next().value); cache.set(k,a); return a;
  }
  function tais() { tour++; occupe = false; if (enCours) { const e = enCours; enCours = null; try { e.src?.stop(); } catch {} clearTimeout(e.min); e.fin(); } volume(); }
  // Dit une ou plusieurs phrases à la suite. Une nouvelle demande coupe la précédente.
  async function dire(cles) {
    tais(); const moi = tour; occupe = true; cles = [].concat(cles);
    for (const k of cles) {
      if (moi!==tour) return false; const b = await tampon(k); if (moi!==tour) return false; api.surPhrase?.(k, texte(k));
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
  return Object.assign(api, { init, dire, tais, texte, fx, mode:joue, musique:on => { muet = !on; volume(); }, get muet() { return muet; } });
})();

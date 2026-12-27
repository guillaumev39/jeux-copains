// Son : effets, musiques en boucle parfaite, voix. Rien ne joue avant le premier geste (règle des navigateurs).
const A = (() => {
  let c, maitre, gM, gE, gV, filtre, tampons = {}, voixT = {}, dernier = {}, piste = null, voulue = null, source = null, gP = null, finVoix = 0, voixSrc = null, prio = 0, baisse = 1;
  const niv = { musique:.7, effets:.8, voix:1 }, cache = new Map(), charge = {};
  const octets = s => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; };
  const decode = s => new Promise((ok, non) => c.decodeAudioData(octets(s), ok, non));
  function init() {
    if (c) { if (c.state!=='running') c.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    c = new (window.AudioContext||window.webkitAudioContext)(); maitre = c.createDynamicsCompressor(); maitre.threshold.value = -12; maitre.ratio.value = 5; maitre.attack.value = .004; maitre.release.value = .18; maitre.connect(c.destination);
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; }; gM = g(0); gE = g(0); gV = g(0); filtre = c.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 20000; gM.connect(filtre); filtre.connect(maitre); gE.connect(maitre); gV.connect(maitre); applique();
    // les bruitages et les voix sont chargés après le premier écran (voir index.html)
    (window.SONS_PRETS || Promise.resolve()).then(() => { for (const [k, s] of Object.entries(window.SONS||{})) decode(s).then(b => tampons[k] = b).catch(() => {}); for (const [k, s] of Object.entries(window.VOIX||{})) decode(s).then(b => voixT[k] = b).catch(() => {}); });
    if (voulue) musique(voulue, true); c.resume();
  }
  function applique() { if (!c) return; const t = c.currentTime; gM.gain.setTargetAtTime(niv.musique*.62*baisse, t, .12); gE.gain.setTargetAtTime(niv.effets*.8, t, .05); gV.gain.setTargetAtTime(niv.voix*1.15, t, .05); }
  function son(n, v = 1, p = 1, pan = 0) {
    if (!c || !tampons[n] || niv.effets===0) return; const t = c.currentTime; if (t-(dernier[n]||0) < .032) return; dernier[n] = t;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = tampons[n]; s.playbackRate.value = p; g.gain.value = v; s.connect(g);
    if (pan && c.createStereoPanner) { const q = c.createStereoPanner(); q.pan.value = Math.max(-.7, Math.min(.7, pan)); g.connect(q); q.connect(gE); } else g.connect(gE); s.start();
  }
  // Voix : une seule à la fois ; une phrase plus importante coupe l'autre, sinon elle est ignorée.
  function voix(n, importance = 1) {
    if (!c || !voixT[n] || niv.voix===0) return; const t = c.currentTime; if (t < finVoix && importance <= prio) return; try { voixSrc?.stop(); } catch {}
    const s = c.createBufferSource(); s.buffer = voixT[n]; s.connect(gV); s.start(t+.03); voixSrc = s; prio = importance; finVoix = t+s.buffer.duration+.15; baisse = .42; applique();
    s.onended = () => { if (voixSrc===s) { baisse = 1; prio = 0; applique(); } };
  }
  const script = n => charge[n] ??= new Promise((ok, non) => { if (window.MUSIQUES?.[n]) return ok(); const s = document.createElement('script'); s.src = `musique-${n}.js?v=30a`; s.onload = ok; s.onerror = () => { delete charge[n]; non(new Error(n)); }; document.head.append(s); });
  async function musique(n, force) {
    if (n===voulue && !force) return; voulue = n; if (!c || !n) return couper(); 
    try { await script(n); if (!cache.has(n)) { const b = await decode(MUSIQUES[n].s); cache.set(n, b); if (cache.size > 3) for (const k of cache.keys()) if (k!==n && k!==piste) { cache.delete(k); break; } } } catch { return; }
    if (voulue!==n || (piste===n && source)) return; couper(); const t = c.currentTime, s = c.createBufferSource(), [a, b] = MUSIQUES[n].b; gP = c.createGain(); gP.gain.setValueAtTime(0, t); gP.gain.linearRampToValueAtTime(1, t+.5);
    s.buffer = cache.get(n); s.loop = true; s.loopStart = a; s.loopEnd = b; s.connect(gP); gP.connect(gM); s.start(t, a); source = s; piste = n;
  }
  function couper(d = .6) { if (source) { const t = c.currentTime, g = gP, s = source; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t+d); s.stop(t+d+.05); } source = null; piste = null; }
  const etouffe = b => { if (c) filtre.frequency.setTargetAtTime(b ? 480 : 20000, c.currentTime, .09); };
  addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume(); });
  return { init, son, voix, musique, etouffe, niv, applique, precharge:n => script(n).catch(() => {}), silence:() => { voulue = null; couper(); }, get voulue(){ return voulue; }, get piste(){ return piste; }, get pret(){ return Object.keys(tampons).length; } };
})();

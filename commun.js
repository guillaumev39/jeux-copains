// Commun aux quatre jeux : langue (français ou anglais), bouton « ← Jeux », son coupé ou non, son débloqué sur iPhone et iPad, plein écran, hors ligne.
(() => {
  const JEU = document.currentScript?.dataset.jeu, CLE = 'copains-muet', suit = [], contextes = new Set();
  let muet = false; try { muet = localStorage.getItem(CLE)==='1'; } catch {}

  // ---------- Langue ----------
  // Le choix de l'enfant (bouton English / Français), sinon la langue de l'appareil : français si l'appareil est en français, anglais partout ailleurs.
  const LG = 'copains-langue', bon = x => x==='fr' || x==='en'; let langue = null;
  { const u = new URL(location.href), p = u.searchParams.get('lang');
    try { if (bon(p)) localStorage.setItem(LG, p); langue = localStorage.getItem(LG); if (!bon(langue) && JSON.parse(localStorage.getItem('copains-monde'))?.lang==='en') langue = 'en'; } catch {}
    if (bon(p)) { langue = p; u.searchParams.delete('lang'); history.replaceState(null, '', u.pathname+u.search+u.hash); }
    if (!bon(langue)) langue = /^fr/i.test(navigator.language||'fr') ? 'fr' : 'en'; }
  const EN = langue==='en', change = l => { try { localStorage.setItem(LG, l); location.reload(); } catch { location.search = '?lang='+l; } };
  document.documentElement.lang = langue;
  // Les jeux restent écrits en français. En anglais, chaque texte qui arrive dans la page est remplacé avant d'être affiché,
  // d'après la liste du jeu (dossier langues/). Un texte absent de la liste reste en français : COPAINS.restes les montre.
  const mots = new Map(), motifs = [], restes = new Set(), plat = s => s.replace(/\s+/g,' ').replace(/[’‘]/g,"'").trim();
  function traduit(s) {
    if (!EN || !s) return s; const k = plat(s); if (!k) return s; let v = mots.get(k);
    if (v===undefined) for (const [m, f] of motifs) { const x = m.exec(k); if (x) { v = typeof f==='function' ? f(...x.slice(1)) : k.replace(m, f); break; } }
    if (v===undefined) { if (/[a-zà-ÿ]{2}/i.test(k)) restes.add(k); return s; }
    return s.match(/^\s*/)[0]+v+s.match(/\s*$/)[0];
  }
  const ATTR = ['aria-label','placeholder','title','alt'];
  const fait = new WeakMap(); // ce qu'on vient d'écrire n'est pas retraduit (« Espace » donne « Mission », qui existe aussi en français)
  const texte = n => { if (fait.get(n)===n.data || /^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) return; const v = traduit(n.data); if (v!==n.data) { fait.set(n, v); n.data = v; } };
  const attribut = (e, a) => { const x = e.getAttribute(a), d = fait.get(e) || {}; if (x && d[a]!==x) { const v = traduit(x); if (v!==x) { d[a] = v; fait.set(e, d); e.setAttribute(a, v); } } };
  function visite(n) { if (n.nodeType===3) return texte(n); if (n.nodeType!==1) return; for (const a of ATTR) if (n.hasAttribute(a)) attribut(n, a); for (let c = n.firstChild; c; c = c.nextSibling) visite(c); }
  if (EN) {
    const m = document.querySelector('link[rel=manifest]'); if (m) m.href = '/manifest.en.webmanifest';
    new MutationObserver(l => { for (const x of l) if (x.type==='childList') x.addedNodes.forEach(visite); else if (x.type==='characterData') texte(x.target); else attribut(x.target, x.attributeName); }).observe(document.documentElement, { subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:ATTR });
  }

  // ---------- Son : tout passe par un seul robinet ----------
  const Base = window.BaseAudioContext, prise = Base && Object.getOwnPropertyDescriptor(Base.prototype,'destination'), robinets = new WeakMap();
  if (prise?.get) Object.defineProperty(Base.prototype, 'destination', { ...prise, get() {
    const vraie = prise.get.call(this); if (!(this instanceof AudioContext)) return vraie;
    if (!robinets.has(this)) { const g = this.createGain(); g.gain.value = muet ? 0 : 1; g.connect(vraie); robinets.set(this,g); contextes.add(this); }
    return robinets.get(this); } });
  // Au premier geste, on réveille le son : sinon iPhone et iPad le gardent coupé sans rien dire.
  const reveille = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} for (const c of contextes) if (c.state!=='running' && c.state!=='closed') { c.resume().catch(() => {}); try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1,1,22050); s.connect(prise.get.call(c)); s.start(); } catch {} } };
  for (const e of ['pointerdown','touchend','click','keydown']) addEventListener(e, () => { reveille(); setTimeout(reveille,0); }, true);

  window.COPAINS = { jeu:JEU, langue, change, t:traduit, restes,
    mots(d, m = []) { for (const k in d) mots.set(plat(k), d[k]); motifs.push(...m); if (EN) visite(document.documentElement); }, get muet() { return muet; }, surMuet(f) { suit.push(f); f(muet); },
    set muet(v) { muet = !!v; try { localStorage.setItem(CLE, muet ? '1' : '0'); } catch {} for (const c of contextes) robinets.get(c).gain.setTargetAtTime(muet ? 0 : 1, c.currentTime, .02); suit.forEach(f => f(muet)); } };

  // ---------- Bouton retour et bouton muet ----------
  if (JEU) {
    const st = document.createElement('style'); st.textContent = `
.c-retour,.c-muet,.c-langue{position:fixed;z-index:60;box-sizing:border-box;top:calc(12px + env(safe-area-inset-top));display:flex;align-items:center;justify-content:center;gap:7px;min-width:52px;height:52px;border:0;border-radius:26px;background:#fff7e6;color:#1f3350;font:600 17px/1 Fredoka,"Arial Rounded MT Bold",system-ui,sans-serif;text-decoration:none;cursor:pointer;box-shadow:0 4px 0 #1f335055,0 0 0 1px #1f33501a;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.c-retour{padding:0 18px 0 13px}.c-muet{right:calc(12px + env(safe-area-inset-right));width:52px;padding:0}.c-barre{position:fixed;z-index:60;top:calc(12px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left));display:flex;gap:10px}.c-barre>*{position:static}.c-langue{padding:0 16px}.c-langue b{font-weight:600}.c-langue b+b{display:none}@media(max-width:520px){.c-langue{padding:0}.c-langue b{display:none}.c-langue b+b{display:inline}}@media(max-width:380px){.c-retour svg{display:none}.c-retour{padding:0 14px}}
.c-retour[hidden],.c-muet[hidden],.c-langue[hidden]{display:none}.c-retour:active,.c-muet:active,.c-langue:active{transform:translateY(2px);box-shadow:0 2px 0 #1f335055}.c-retour:focus-visible,.c-muet:focus-visible,.c-langue:focus-visible{outline:4px solid #1f3350;outline-offset:3px;box-shadow:0 0 0 3px #fff}
.c-retour svg,.c-muet svg{width:27px;height:27px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.c-muet .non,.c-muet.coupe .oui{display:none}.c-muet.coupe .non{display:inline}.c-muet.coupe{background:#ffd9d3;color:#9b2a1a}body:has(#hud:not([hidden])) .c-muet{top:calc(84px + env(safe-area-inset-top));opacity:.88}`;
    document.head.append(st);
    const a = document.createElement('a'); a.className = 'c-retour'; a.href = '/'; a.setAttribute('aria-label', EN ? 'Back to all the games' : 'Retour à tous les jeux');
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 11.500 12 4l8.500 7.500M6 10v9.500h4.300v-5h3.400v5H18V10"/></svg>← '+(EN ? 'Games' : 'Jeux');
    const g = document.createElement('button'); g.className = 'c-langue'; g.type = 'button'; g.lang = EN ? 'fr' : 'en'; g.innerHTML = EN ? '<b>Français</b><b>FR</b>' : '<b>English</b><b>EN</b>'; g.setAttribute('aria-label', EN ? 'Jouer en français' : 'Play in English'); g.onclick = () => change(EN ? 'fr' : 'en');
    const pose = () => { const z = document.createElement('div'); z.className = 'c-barre'; z.append(a, g); document.body.append(z);
      if (JEU==='royaume' || JEU==='espace') { const m = document.createElement('button'); m.className = 'c-muet'; m.type = 'button'; m.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="oui" d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/><path class="non" d="M15.500 9.500l5 5M20.500 9.500l-5 5"/></svg>';
        m.onclick = () => { m.blur(); COPAINS.muet = !muet; }; COPAINS.surMuet(v => { m.classList.toggle('coupe', v); m.setAttribute('aria-label', EN ? (v ? 'Turn the sound on' : 'Turn the sound off') : v ? 'Remettre le son' : 'Couper le son'); m.setAttribute('aria-pressed', v); }); document.body.append(m); } };
    document.body ? pose() : addEventListener('DOMContentLoaded', pose);
    // Chaque jeu dit s'il est à son menu ou en pleine partie : pendant une partie, sa maison ramène d'abord au menu du jeu.
    addEventListener('message', e => { if (e.source!==window) return; const d = e.data || {};
      if (d.jeu) { a.hidden = g.hidden = d.jeu!=='menu'; document.documentElement.classList.toggle('en-partie', a.hidden); }
      if (d.plein) { const la = document.fullscreenElement || document.webkitFullscreenElement, r = document.documentElement; try { if (la) { if (d.plein==='bascule') (document.exitFullscreen||document.webkitExitFullscreen).call(document); } else (r.requestFullscreen||r.webkitRequestFullscreen)?.call(r)?.catch?.(() => {}); } catch {} } });
  }

  // ---------- Jouer sans internet ----------
  if ('serviceWorker' in navigator && isSecureContext) addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { scope:'/', updateViaCache:'none' }).catch(() => {}));
})();

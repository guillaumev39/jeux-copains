// Jouer sans internet. Changer le numéro de APP seulement si le format des pages change : les anciens caches sont alors effacés.
const APP = 'koyume-app-v1', MEDIA = 'koyume-media-v1';
const COQUILLE = ['/','/404.html','/commun.js?v=1cc9e8','/langues/accueil.js?v=1d9192','/manifest.webmanifest','/favicon.svg','/favicon.ico','/icones/icone-192.png','/polices/fredoka.css','/polices/fredoka-500.woff2','/polices/fredoka-600.woff2','/polices/fredoka-700.woff2'];

// Rien de gros à l'installation, et pas de skipWaiting : une partie en cours garde sa version jusqu'à la fermeture.
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(COQUILLE))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('koyume-') && k!==APP && k!==MEDIA) await caches.delete(k);
  await self.clients.claim();
})()));

// La même règle est écrite dans index.html (bouton « Jouer hors ligne »).
const gros = u => /\.(mp3|m4a|bin|webp|jpe?g|png)$/.test(u.pathname) || /^\/monde\/drapeaux\//.test(u.pathname) || /^\/espace\/(modeles|sons|voix[\w-]*|musique[\w-]*)\.js$/.test(u.pathname) || /\/three\.js$/.test(u.pathname);
async function garde(nom, cle, rep) { if (rep.status!==200 || rep.redirected) return; try { await (await caches.open(nom)).put(cle, rep); } catch {} }
const cherche = req => caches.match(req, { ignoreVary:true }); // où qu'il soit rangé
// Une fois par réveil : jette les anciennes versions d'un même fichier (?v=…), la plus récente est la dernière rangée.
let range = 0; async function menage() { if (range++) return; for (const nom of [APP, MEDIA]) { const c = await caches.open(nom), vus = new Set(); for (const r of (await c.keys()).reverse()) { const p = new URL(r.url).pathname; if (vus.has(p)) await c.delete(r, { ignoreVary:true }); vus.add(p); } } }

async function page(e, u) { // réseau d'abord
  const cle = u.origin+u.pathname.replace(/index\.html$/,'');
  try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000); const r = await fetch(e.request, { signal:ctl.signal }); clearTimeout(t); e.waitUntil(garde(APP, cle, r.clone())); return r; }
  catch { return await cherche(cle) || (/\/[^/.]+$/.test(cle) && await cherche(cle+'/') ? Response.redirect(cle+'/') : await cherche('/404.html')) || Response.error(); }
}
async function leger(e) { // cache tout de suite, mis à jour derrière
  const la = await cherche(e.request), neuf = fetch(e.request).then(r => { const k = garde(APP, e.request.url, r.clone()); e.waitUntil(k); return r; });
  if (la) { e.waitUntil(neuf.catch(() => {})); return la; }
  return neuf.catch(async () => await caches.match(e.request, { ignoreSearch:true, ignoreVary:true }) || Response.error());
}
async function media(e, u) { // cache d'abord, à la demande ; une image sans numéro de version se met à jour derrière
  const la = await cherche(e.request); if (la && u.search) return la;
  const neuf = fetch(e.request).then(r => { e.waitUntil(garde(MEDIA, e.request.url, r.clone())); return r; });
  if (la) { e.waitUntil(neuf.catch(() => {})); return la; }
  return neuf.catch(async () => await caches.match(e.request, { ignoreSearch:true, ignoreVary:true }) || Response.error());
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method!=='GET' || u.origin!==location.origin || e.request.headers.has('range')) return;
  if (e.request.headers.has('x-telecharge')) return; // le bouton « Jouer hors ligne » range lui-même ses fichiers
  if (e.request.mode==='navigate') { e.waitUntil(menage().catch(() => {})); return e.respondWith(page(e, u)); }
  if (u.pathname==='/hors-ligne.json' || u.pathname==='/sw.js') return;
  e.respondWith(gros(u) ? media(e, u) : leger(e));
});

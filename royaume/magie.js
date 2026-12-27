// La poudre de fée : particules sur toute la page, profondeur des décors, bouches et regards.
const MAGIE = (() => {
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches, c = document.querySelector('#magie'), x = c.getContext('2d'); let W, H, D, P = [], ambiance = '', dernier = 0, manque = 0;
  const taille = () => { D = Math.min(devicePixelRatio || 1,1.5); W = innerWidth; H = innerHeight; c.width = W*D; c.height = H*D; }; taille(); addEventListener('resize', taille);
  // petites images préparées une fois
  const lutin = (t, f) => { const e = document.createElement('canvas'); e.width = e.height = t; const g = e.getContext('2d'); g.translate(t/2,t/2); f(g,t/2); return e; };
  const halo = (r,v,b) => lutin(64,(g,t) => { const d = g.createRadialGradient(0,0,0,0,0,t); d.addColorStop(0,`rgba(255,255,255,1)`); d.addColorStop(.18,`rgba(${r},${v},${b},.9)`); d.addColorStop(.5,`rgba(${r},${v},${b},.25)`); d.addColorStop(1,`rgba(${r},${v},${b},0)`); g.fillStyle = d; g.fillRect(-t,-t,2*t,2*t); });
  const chemin = (g, n, r, k) => { g.beginPath(); for (let i=0;i<n*2;i++) { const a = -Math.PI/2+i*Math.PI/n, q = i%2 ? r*k : r; g.lineTo(q*Math.cos(a),q*Math.sin(a)); } g.closePath(); };
  const etoile = (a, b) => lutin(72,(g,t) => { g.lineJoin = 'round'; const d = g.createLinearGradient(0,-t,0,t); d.addColorStop(0,a); d.addColorStop(1,b); chemin(g,5,t*.72,.56); g.fillStyle = g.strokeStyle = d; g.lineWidth = 9; g.fill(); g.stroke(); g.globalAlpha = .55; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-t*.18,-t*.28,t*.13,t*.2,.6,0,7); g.fill(); });
  const cœur = (a, b) => lutin(72,(g,t) => { const d = g.createLinearGradient(0,-t,0,t); d.addColorStop(0,a); d.addColorStop(1,b); g.fillStyle = d; g.scale(t/17,t/17); g.beginPath(); g.moveTo(0,13); g.bezierCurveTo(-20,-1,-15,-14,-7,-14); g.bezierCurveTo(-3,-14,0,-10,0,-7); g.bezierCurveTo(0,-10,3,-14,7,-14); g.bezierCurveTo(15,-14,20,-1,0,13); g.fill(); g.globalAlpha = .6; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-7,-8,2,3.4,.6,0,7); g.fill(); });
  const eclat = lutin(64,(g,t) => { const d = g.createRadialGradient(0,0,0,0,0,t); d.addColorStop(0,'#fff'); d.addColorStop(1,'rgba(255,240,190,0)'); g.fillStyle = d; chemin(g,4,t,.13); g.fill(); });
  const neige = lutin(40,(g,t) => { const d = g.createRadialGradient(0,0,0,0,0,t); d.addColorStop(0,'rgba(255,255,255,1)'); d.addColorStop(.55,'rgba(255,255,255,.8)'); d.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(-t,-t,2*t,2*t); });
  const flocon = lutin(64,(g,t) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; for (let i=0;i<6;i++) { g.beginPath(); g.moveTo(0,0); g.lineTo(0,-t*.85); g.moveTo(-t*.24,-t*.72); g.lineTo(0,-t*.5); g.lineTo(t*.24,-t*.72); g.stroke(); g.rotate(Math.PI/3); } });
  const petale = v => lutin(48,(g,t) => { const d = g.createLinearGradient(-t,0,t,0); d.addColorStop(0,v[0]); d.addColorStop(1,v[1]); g.fillStyle = d; g.beginPath(); g.moveTo(-t*.85,0); g.bezierCurveTo(-t*.3,-t*.8,t*.7,-t*.6,t*.85,0); g.bezierCurveTo(t*.6,t*.4,-t*.3,t*.6,-t*.85,0); g.fill(); });
  const I = { or:halo(255,214,90), rose:halo(255,140,190), bleu:halo(140,210,255), vert:halo(170,255,170), eclat, neige, flocon, p1:petale(['#ffd3e4','#ff9cc3']), p2:petale(['#fff3f7','#ffc6da']),
    e1:etoile('#ffe98a','#ffb41f'), e2:etoile('#ff9cc8','#f0478a'), e3:etoile('#b9e4ff','#4ea6f0'), c1:cœur('#ff8db8','#ec2f6e'), c2:cœur('#d9b8ff','#9a5fe8') };
  const al = (a, b) => a+Math.random()*(b-a), un = l => l[Math.floor(Math.random()*l.length)];
  const ne = o => { if (P.length<260) P.push(Object.assign({ x:0, y:0, vx:0, vy:0, g:0, f:1, r:0, vr:0, t:20, v:1, d:1, i:'or', a:1, lum:false, bal:0 }, o)); };
  // Une gerbe d'étoiles et de cœurs (x, y en pour cent de l'écran)
  function gerbe(n = 26, px = 50, py = 50, sorte) {
    const X = px/100*W, Y = py/100*H; if (calme) n = Math.min(n,8); const U = Math.min(W,H);
    for (let i=0;i<n;i++) { const a = al(0,6.283), k = al(.25,1)*U*.95; ne({ x:X, y:Y, vx:Math.cos(a)*k, vy:Math.sin(a)*k-U*.25, g:U*1.1, f:.18, r:al(0,6), vr:al(-6,6), t:al(16,36), d:al(.9,1.7), i:un(sorte || ['e1','e1','e2','e3','c1','c2']) }); }
    for (let i=0;i<n*.8;i++) { const a = al(0,6.283), k = al(.1,.8)*U; ne({ x:X, y:Y, vx:Math.cos(a)*k, vy:Math.sin(a)*k, f:.12, t:al(12,40), d:al(.5,1.1), i:un(['or','or','rose','bleu','eclat']), lum:true, r:al(0,1), vr:al(-3,3) }); }
    ne({ x:X, y:Y, t:U*.7, d:.45, i:'or', lum:true, a:.8 });
  }
  function artifice(n = 7) { for (let k=0;k<n;k++) setTimeout(() => { const X = al(.12,.88)*W, Y = al(.1,.42)*H, s = un(['or','rose','bleu','vert']), U = Math.min(W,H); SON.fx('artifice',.5); ne({ x:X, y:Y, t:U*.45, d:.35, i:s, lum:true, a:.5 }); for (let i=0;i<30;i++) { const a = i/30*6.283, v = al(.75,1)*U*.75; ne({ x:X, y:Y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, g:U*.22, f:.1, t:al(16,30), d:al(1.1,1.8), i:Math.random()<.25 ? 'eclat' : s, lum:true }); } }, k*430+al(0,160)); }
  const AIR = {
    neige:() => ne({ x:al(-.1,1.05)*W, y:-20, vx:al(-6,22), vy:al(34,95), t:al(6,17), d:14, i:Math.random()<.2 ? 'flocon' : 'neige', bal:al(8,26), vr:al(-1,1), a:al(.5,.95), sol:1 }),
    petales:() => ne({ x:al(-.1,1)*W, y:-20, vx:al(8,40), vy:al(30,65), t:al(12,24), d:14, i:un(['p1','p2']), bal:al(16,40), r:al(0,6), vr:al(-1.6,1.6), a:.9, sol:1 }),
    lucioles:() => ne({ x:al(0,1)*W, y:al(.35,1)*H, vx:al(-10,10), vy:al(-26,-6), t:al(12,26), d:al(3,6), i:un(['or','or','vert','rose']), lum:true, bal:al(8,22), pulse:1 }),
    cristaux:() => ne({ x:al(0,1)*W, y:al(0,1)*H, t:al(14,34), d:al(1,2.4), i:un(['eclat','eclat','bleu']), lum:true, r:al(0,.4), vr:al(-.5,.5), pulse:1 }),
    poussiere:() => ne({ x:al(0,1)*W, y:al(.1,1)*H, vx:al(-6,6), vy:al(-16,-4), t:al(7,18), d:al(3,6), i:un(['or','rose','eclat']), lum:true, pulse:1, a:.8 }),
    etoiles:() => ne({ x:al(0,1)*W, y:al(0,.6)*H, t:al(10,26), d:al(2,4), i:'eclat', lum:true, pulse:1, r:al(0,.3) }),
  }, CADENCE = { neige:15, petales:4, lucioles:9, cristaux:11, poussiere:7, etoiles:9 };
  function image(t) {
    requestAnimationFrame(image); const dt = Math.min(.05,(t-dernier)/1000); dernier = t; if (document.hidden) return; souffle(t);
    if (!calme && ambiance) { manque += dt*CADENCE[ambiance]*Math.min(1.4,Math.max(.6,W/1100)); while (manque>1) { manque--; AIR[ambiance](); } }
    if (!P.length && !c.sale) return; x.setTransform(D,0,0,D,0,0); x.clearRect(0,0,W,H); c.sale = P.length>0;
    P = P.filter(p => { p.n = (p.n||0)+dt; if (p.n>p.d || (p.sol && p.y>H+30)) return false; const fr = Math.pow(p.f,dt); p.vx *= fr; p.vy = p.vy*fr+p.g*dt; p.x += (p.vx+(p.bal ? Math.sin(p.n*1.7+p.t)*p.bal : 0))*dt; p.y += p.vy*dt; p.r += p.vr*dt;
      const v = p.n/p.d, a = p.a*(p.pulse ? Math.sin(v*Math.PI) : p.sol ? 1 : v<.6 ? 1 : (1-v)/.4), s = p.t*(p.pulse||p.sol ? 1 : v<.08 ? v/.08 : 1); if (a<=0) return true;
      x.globalCompositeOperation = p.lum ? 'lighter' : 'source-over'; x.globalAlpha = a; x.setTransform(D*Math.cos(p.r),D*Math.sin(p.r),-D*Math.sin(p.r),D*Math.cos(p.r),p.x*D,p.y*D); x.drawImage(I[p.i],-s,-s,2*s,2*s); return true; });
  }
  // Traînée d'étincelles sous le doigt
  let fx = 0, fy = 0; addEventListener('pointermove', e => { if (!e.pressure && e.pointerType!=='touch') { vise(e); return; } vise(e); if (Math.hypot(e.clientX-fx,e.clientY-fy)<9) return; fx = e.clientX; fy = e.clientY; ne({ x:fx+al(-8,8), y:fy+al(-8,8), vx:al(-30,30), vy:al(-20,50), t:al(9,22), d:al(.4,.9), i:un(['or','rose','eclat','bleu']), lum:true, vr:al(-3,3) }); }, { passive:true });
  addEventListener('pointerdown', e => { vise(e); for (let i=0;i<7;i++) { const a = i/7*6.283; ne({ x:e.clientX, y:e.clientY, vx:Math.cos(a)*150, vy:Math.sin(a)*150, f:.06, t:al(10,18), d:.5, i:un(['or','rose','eclat']), lum:true }); } }, { passive:true, capture:true });
  // Profondeur : les plans glissent doucement, et suivent un peu le doigt
  let vx = 0, vy = 0, cx = 0, cy = 0, pas = 0; const vise = e => { vx = e.clientX/W-.5; vy = e.clientY/H-.5; };
  // Bouches : la figure qui parle ouvre la bouche avec le son
  let forme = '', orateur = null; const api_orateur = () => document.querySelector('section:not([hidden]) .orateur .fig');
  function souffle(t) {
    if (t-pas<33) return; pas = t; cx += (vx-cx)*.04; cy += (vy-cy)*.04;
    if (!calme) for (const e of document.querySelectorAll('section:not([hidden]) [data-p]')) { const k = +e.dataset.p; if (k) e.style.transform = `translate3d(${(-cx*k*2+Math.sin(t/5200)*k*.7).toFixed(1)}px,${(-cy*k+Math.sin(t/7100)*k*.3).toFixed(1)}px,0)`; }
    const f = api_orateur(); if (f!==orateur) { orateur?.classList.remove('b0','b1','b2','cause'); orateur = f; forme = ''; } if (!f) return;
    const v = SON.bouche(), b = !SON.parle ? '' : v<.12 ? 'b0' : v<.42 ? 'b1' : 'b2'; if (b===forme) return; f.classList.remove('b0','b1','b2'); if (b) f.classList.add(b); f.classList.toggle('cause',!!b); forme = b;
  }
  requestAnimationFrame(image);
  return { gerbe, artifice, air:a => { ambiance = a; P = P.filter(p => !p.sol && !p.pulse); }, pluie:n => { for (let i=0;i<n;i++) { AIR[ambiance]?.(); const p = P[P.length-1]; if (p?.sol) p.y = al(0,1)*H; } } };
})();

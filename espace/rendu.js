// Moteur d'image : décor, modèles instanciés, particules, halo lumineux et étalonnage.
// Tout se dessine « à la volée » : à chaque image le jeu appelle R.pose(...) et R.quad(...), rien n'est conservé.
const R = (() => {
  const T = THREE, BRUIT = `
  float h11(float n){return fract(sin(n*127.1)*43758.5453);}
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(7.1,3.7,1.9);a*=.5;}return s;}
  `;
  let gl, scene, cam, W = 1, H = 1, dpr = 1, HW = 18, HH = 10, D = 35, qual = 2, auto = true, toile;
  const FOV = 32, modeles = {}, U = { t:{ value:0 }, bord:{ value:new T.Color(.5,.7,1) }, detail:{ value:1 } };
  let cle, contre, ciel, flashs = [], fond, planetes = [], cible, flou = [], post = {}, nebRT, envRT, pmrem;
  const etat = { vitesse:1, defil:0, secousse:0, aberration:0, teinte:[1,1,1], sature:1, fondu:0, blanc:0, camX:0, camY:0, zoom:1, visee:null, roulis:0, fantome:0 };

  // ───── Modèles ─────
  const matiere = roche => {
    const m = new T.MeshStandardMaterial({ roughness:.5, metalness:.3 });
    m.onBeforeCompile = s => {
      s.uniforms.uBord = U.bord; s.uniforms.uT = U.t;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 coul,pbr,fx;attribute vec3 teinte;varying vec4 vC,vP,vF;varying vec3 vT,vL;`).replace('#include <begin_vertex>', `#include <begin_vertex>
        vC=coul;vP=pbr;vF=fx;vT=teinte;vL=position;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vC,vP,vF;varying vec3 vT,vL;uniform vec3 uBord;uniform float uT;${BRUIT}`)
      .replace('#include <color_fragment>', `diffuseColor.rgb=vC.rgb*vC.rgb*vT;float ao=vC.a;
        ${roche ? `float gr=n3(vL*9.)*.5+n3(vL*21.)*.5;diffuseColor.rgb*=.62+.76*gr;` : `float us=n3(vL*5.);diffuseColor.rgb*=.9+.16*us;`}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(vP.y${roche ? '' : '+(us-.5)*.16'},.04,1.);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vP.x;')
      .replace('#include <normal_fragment_maps>', roche ? `#include <normal_fragment_maps>
        {vec3 q=vL*7.;float e=.09,b=n3(q)+.5*n3(q*2.7);vec3 g=vec3(n3(q+vec3(e,0,0))+.5*n3((q+vec3(e,0,0))*2.7)-b,n3(q+vec3(0,e,0))+.5*n3((q+vec3(0,e,0))*2.7)-b,n3(q+vec3(0,0,e))+.5*n3((q+vec3(0,0,e))*2.7)-b)/e;
        normal=normalize(normal-.34*(g-dot(g,normal)*normal));}` : '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', `vec3 vv=normalize(vViewPosition);float fr=pow(1.-clamp(dot(normal,vv),0.,1.),3.);
        totalEmissiveRadiance+=vC.rgb*vC.rgb*vP.z*4.*vF.y+uBord*fr*vP.w*2.2*mix(vec3(1),vC.rgb*2.,.6)+vec3(1.,.95,.9)*vF.x*(.35+1.4*fr)+vF.z*fr*vec3(.3,.9,1.)*2.;`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.55);reflectedLight.directSpecular*=ao;`);
    };
    m.customProgramCacheKey = () => roche ? 'roche' : 'metal'; return m;
  };
  function charge() {
    const { table, bin } = MODELES, s = atob(bin), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
    const b = o.buffer, metal = matiere(false), roc = matiere(true);
    for (const [nom, [d, n, k, e]] of Object.entries(table)) {
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(n*3), 3)); const P = g.attributes.position.array, S = new Int16Array(b, d, n*4);
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) P[i*3+j] = S[i*4+j]/32767*e;
      const N = new Int8Array(b, d+n*8, n*4), NN = new Float32Array(n*3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) NN[i*3+j] = N[i*4+j]/127;
      g.setAttribute('normal', new T.BufferAttribute(NN, 3));
      g.setAttribute('coul', new T.BufferAttribute(new Uint8Array(b, d+n*12, n*4), 4, true)); g.setAttribute('pbr', new T.BufferAttribute(new Uint8Array(b, d+n*16, n*4), 4, true));
      g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(d+n*20, d+n*20+k*2)), 1));
      modeles[nom] = { g, mat:/^roc|poing/.test(nom) ? roc : metal, cap:0, n:0, mesh:null }; agrandit(modeles[nom], 4);
    }
  }
  function agrandit(m, cap) {
    const v = m.mesh, g = m.g.clone(); if (v) { scene.remove(v); v.dispose(); }
    const F = new Float32Array(cap*4), C = new Float32Array(cap*3).fill(1); if (v) { F.set(m.F); C.set(m.C); }
    g.setAttribute('fx', new T.InstancedBufferAttribute(F, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('teinte', new T.InstancedBufferAttribute(C, 3).setUsage(T.DynamicDrawUsage));
    const q = new T.InstancedMesh(g, m.mat, cap); q.instanceMatrix.setUsage(T.DynamicDrawUsage); q.frustumCulled = false; if (v) q.instanceMatrix.array.set(v.instanceMatrix.array);
    m.mesh = q; m.F = F; m.C = C; m.cap = cap; scene.add(q);
  }
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P3 = new T.Vector3(), S3 = new T.Vector3();
  // o : { flash, lum, glace, teinte, sx, sy, sz }
  function poseM(nom, mat, o) {
    const m = modeles[nom]; if (m.n >= m.cap) agrandit(m, m.cap*2); const i = m.n++; mat.toArray(m.mesh.instanceMatrix.array, i*16);
    m.F[i*4] = o?.flash||0; m.F[i*4+1] = o?.lum??1; m.F[i*4+2] = o?.glace||0; const t = o?.teinte; m.C[i*3] = t?t[0]:1; m.C[i*3+1] = t?t[1]:1; m.C[i*3+2] = t?t[2]:1;
  }
  function pose(nom, x, y, z, rx, ry, rz, s, o) { poseM(nom, matrice(x,y,z,rx,ry,rz,(o?.sx||1)*s,(o?.sy||1)*s,(o?.sz||1)*s), o); }
  function matrice(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, cible = M4) { E.set(rx, ry, rz, 'ZYX'); return cible.compose(P3.set(x,y,z), Q.setFromEuler(E), S3.set(sx,sy,sz)); }

  // ───── Quads : lasers, balles, étincelles, fumées, ondes, flammes ─────
  const QMAX = 3600, QA = new Float32Array(QMAX*4), QB = new Float32Array(QMAX*4), QC = new Float32Array(QMAX*4); let qn = 0, qm;
  const K = { halo:0, trait:1, onde:2, fumee:3, laser:4, orbe:5, rayon:6, eclat:7, flamme:8, bouclier:9, alerte:10, neige:11, viseur:12 };
  function quad(k, x, y, z, w, h, rot, r, g, b, a = 1, s = 0) {
    if (qn >= QMAX) return; const i = qn++*4; QA[i]=x; QA[i+1]=y; QA[i+2]=z; QA[i+3]=rot; QB[i]=w; QB[i+1]=h; QB[i+2]=k; QB[i+3]=s; QC[i]=r; QC[i+1]=g; QC[i+2]=b; QC[i+3]=a;
  }
  function creeQuads() {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]), 3)); g.setIndex([0,1,2,0,2,3]);
    const A = a => new T.InstancedBufferAttribute(a, 4).setUsage(T.DynamicDrawUsage); g.setAttribute('a', A(QA)); g.setAttribute('b', A(QB)); g.setAttribute('c', A(QC));
    const m = new T.ShaderMaterial({ uniforms:{ uT:U.t }, transparent:true, depthWrite:false, blending:T.CustomBlending, blendSrc:T.OneFactor ?? 201, blendDst:205, blendEquation:100,
      vertexShader:`attribute vec4 a,b,c;varying vec2 u,z;varying vec4 vc;varying vec2 ks;void main(){u=position.xy;z=b.xy;vc=c;ks=b.zw;float s=sin(a.w),o=cos(a.w);vec2 p=position.xy*b.xy;p=vec2(p.x*o-p.y*s,p.x*s+p.y*o);gl_Position=projectionMatrix*viewMatrix*vec4(a.xyz+vec3(p,0.),1.);}`,
      fragmentShader:`varying vec2 u,z;varying vec4 vc;varying vec2 ks;uniform float uT;${BRUIT}
      void main(){int k=int(ks.x+.5);float d=length(u),s=ks.y,A=vc.a;vec3 c=vc.rgb,o=vec3(0);float al=0.;
        if(k==0){float g=max(0.,1.-d);o=c*g*g*g*A;}
        else if(k==1){float g=max(0.,1.-abs(u.y))*smoothstep(-1.,.8,u.x)*smoothstep(1.,.85,u.x);o=mix(c,vec3(dot(c,vec3(.4))+.6),pow(g,4.))*g*g*A*1.6;}
        else if(k==2){float w=.05+.3*A;float g=smoothstep(w,0.,abs(d-(1.-w)))*step(d,1.);o=c*g*g*A*(1.+.5*n3(vec3(u*6.,s)));}
        else if(k==3){float n=fbm(vec3(u*1.6+s*9.,s*5.+uT*.15));float g=smoothstep(1.,.1,d+(n-.5)*1.1);al=g*A*.75;o=c*al*(.55+.9*n);}
        else if(k==4){vec2 p=u*z;float L=max(0.,z.x-z.y);p.x-=clamp(p.x,-L,L);float e=length(p)/z.y;float g=max(0.,1.-e);o=(c*g*g*2.1+mix(c,vec3(1.),.6)*smoothstep(.34,.1,e)*1.15)*A*(.35+.65*smoothstep(-1.,.4,u.x));al=smoothstep(.5,.3,e)*A;}
        else if(k==5){float p=.5+.5*sin(uT*14.+s*20.);float r=smoothstep(.66,.58,d),co=smoothstep(.34,.14,d);al=smoothstep(1.,.74,d)*A;o=(c*(r-co)*(.95+.25*p)+mix(vec3(1.),c,.3)*co*1.5+c*pow(max(0.,1.-d),2.)*.25)*A;}
        else if(k==6){float y=abs(u.y);float n=n3(vec3(u.x*z.x*.7-uT*22.,u.y*3.,s))*.5+.5;float g=smoothstep(1.,.0,y*(1.05+.25*sin(uT*50.)));o=(c*g*g*2.*n+vec3(1.)*smoothstep(.45,.15,y)*2.4)*A;al=smoothstep(.5,.2,y)*A;}
        else if(k==7){float g=max(0.,1.-d);float x=exp(-abs(u.x)*34.)*max(0.,1.-abs(u.y)),y=exp(-abs(u.y)*34.)*max(0.,1.-abs(u.x));o=(c*(g*g*g*.8+(x+y)*1.3)+vec3(1.)*pow(g,14.)*2.)*A;}
        else if(k==8){float x=(u.x+1.)*.5;float n=n3(vec3(u.x*3.+uT*16.,u.y*2.,s*9.));float w=x*sqrt(max(0.,1.05-x))*1.5*(.75+.5*n);float g=smoothstep(1.,0.,abs(u.y)/max(w,.001));o=(c*g*1.8+vec3(1.)*smoothstep(.45,1.,g)*smoothstep(.45,.95,x)*2.2)*A*smoothstep(0.,.35,x);}
        else if(k==9){float r=smoothstep(1.,.97,d);float f=pow(d,5.);vec2 q=u*6.;q.x+=mod(floor(q.y),2.)*.5;vec2 g=abs(fract(q)-.5);float hx=smoothstep(.4,.5,max(g.x,g.y));float w=smoothstep(.2,0.,abs(fract(uT*.6+s)*2.6-1.3-u.x*.7-u.y*.7));o=c*r*(f*1.3+hx*.28*d+w*.4*hx+.05)*A;al=r*f*.25*A;}
        else if(k==10){float y=abs(u.y);float b=step(.45,fract(u.x*z.x*.35-uT*2.2+u.y*z.y*.35));o=c*(smoothstep(.86,.97,y)*1.6*step(y,1.)+b*.2)*A*(.55+.45*sin(uT*16.));al=.1*A;}
        else if(k==11){float g=smoothstep(1.,.2,d);al=0.;o=c*g*A;}
        else {float g=smoothstep(.09,.04,abs(d-.78))+smoothstep(.05,.02,min(abs(u.x),abs(u.y)))*step(.55,d)*step(d,1.);o=c*g*A;al=g*A*.5;}
        gl_FragColor=vec4(o,al);}` });
    qm = new T.Mesh(g, m); qm.frustumCulled = false; qm.renderOrder = 10; scene.add(qm);
  }

  // ───── Décor ─────
  const plein = new T.PlaneGeometry(2, 2), camP = new T.OrthographicCamera(-1,1,1,-1,0,1), sceneP = new T.Scene(), quadP = new T.Mesh(plein); quadP.frustumCulled = false; sceneP.add(quadP);
  const passe = (fs, un) => new T.ShaderMaterial({ uniforms:un, depthTest:false, depthWrite:false, vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader:fs });
  const dessine = (m, c) => { quadP.material = m; gl.setRenderTarget(c||null); gl.render(sceneP, camP); };
  const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1,w|0), Math.max(1,h|0), { type:T.HalfFloatType, minFilter:T.LinearFilter, magFilter:T.LinearFilter, depthBuffer:false, ...o });
  const V = h => new T.Color(h).toArray();
  let bake, bakeEnv, bakePlan;
  const NEB = `uniform vec3 c0,c1,c2,c3;uniform float gr;${BRUIT}
    vec3 neb(vec3 p){vec3 w=vec3(fbm(p+gr),fbm(p+gr+5.2),fbm(p+gr+9.7));float a=fbm(p+w*1.9+gr),b=fbm(p*1.7+w.yzx*1.4+gr*2.),d=fbm(p*3.6+w*2.2);
      float m=smoothstep(.42,.86,a),f=pow(smoothstep(.36,.95,a*.55+b*.5),2.2);vec3 c=mix(c0,c1,m);c+=c2*pow(m*b*1.35,2.4)*1.5;c+=c3*f*pow(d*1.45,3.)*1.5;c*=.45+.95*smoothstep(.22,.68,b);
      return c*mix(1.,smoothstep(.62,.34,d),.42*smoothstep(.45,.75,fbm(p*1.3+20.)));}`;
  function initDecor() {
    nebRT = rt(2048, 1024, { wrapS:T.MirroredRepeatWrapping, wrapT:T.MirroredRepeatWrapping, generateMipmaps:false });
    const cu = () => ({ c0:{ value:[0,0,0] }, c1:{ value:[0,0,0] }, c2:{ value:[0,0,0] }, c3:{ value:[0,0,0] }, gr:{ value:0 } });
    bake = passe(`varying vec2 v;${NEB}void main(){gl_FragColor=vec4(neb(vec3(v*vec2(4.4,2.2),.5)),1.);}`, cu());
    bakeEnv = passe(`varying vec2 v;uniform vec3 key;${NEB}void main(){float th=(v.x-.5)*6.28318,ph=(v.y-.5)*3.14159;vec3 d=vec3(cos(ph)*cos(th),sin(ph),cos(ph)*sin(th));vec3 c=neb(d*1.3+3.)*2.6+c1*.25;
      c+=key*smoothstep(.62,.95,d.y)*3.2;c+=key*smoothstep(.13,.02,abs(d.y-.36))*smoothstep(-.2,.6,d.z)*2.1;c+=c2*smoothstep(.4,.95,-d.x)*1.7;c+=c3*smoothstep(.55,1.,-d.y)*.7;gl_FragColor=vec4(c,1.);}`, { ...cu(), key:{ value:[1,1,1] } });
    bakePlan = passe(`varying vec2 v;uniform vec3 p0,p1,p2;uniform float genre,gr;${BRUIT}
      void main(){float th=v.x*6.28318,ph=(v.y-.5)*3.14159;vec3 d=vec3(cos(ph)*cos(th),sin(ph),cos(ph)*sin(th));vec3 c;float a=0.;
        if(genre<.5){float w=fbm(d*vec3(2.5,5.,2.5)+gr);float b=fbm(vec3(d.y*7.+w*1.5,gr,w*.8));float s=n3(vec3(d.xz*3.,d.y*26.+w*5.));c=mix(p0,p1,smoothstep(.3,.7,b));c=mix(c,p2,smoothstep(.55,.85,s*.6+w*.5)*.75);vec3 q=d-normalize(vec3(.5,-.28,.8));float t=length(q*vec3(1.,2.,1.));c=mix(c,p2*1.15,smoothstep(.34,.16,t+w*.1)*.85);}
        else if(genre<1.5){float h=fbm(d*2.2+gr),r=fbm(d*7.+gr*2.);h+=.35*(r-.5);c=mix(p0,p1,smoothstep(.36,.62,h));c=mix(c,p2,smoothstep(.62,.78,h));c*=.55+.8*r;a=0.;}
        else if(genre<2.5){float h=fbm(d*2.4+gr+fbm(d*5.)*.8);float f=abs(fbm(d*4.+gr)-.5);c=mix(p0,p1,smoothstep(.35,.65,h));c=mix(c,p2,smoothstep(.05,.0,f)*.8);c=mix(c,vec3(1.),smoothstep(.6,1.,abs(d.y)+h*.35-.12));}
        else if(genre>4.5){float h=fbm(d*1.7+gr+fbm(d*4.+gr)*.5),l=smoothstep(.5,.53,h);c=mix(p0*(.55+.9*smoothstep(.3,.5,h)),mix(p1,p2,smoothstep(.56,.72,h+.25*(fbm(d*9.)-.5))),l);c*=.75+.5*fbm(d*12.);float w=fbm(d*vec3(3.,5.,3.)+fbm(d*5.+3.)*1.4+gr*2.);c=mix(c,vec3(1.),smoothstep(.52,.72,w)*.9);c=mix(c,vec3(1.),smoothstep(.86,.95,abs(d.y)+h*.1));}
        else if(genre<3.5){float n=fbm(d*3.+fbm(d*4.+gr)*2.),g=n3(d*22.)*.5+n3(d*45.)*.5;float s=smoothstep(.55,.3,fbm(d*2.6+gr*3.));c=mix(p0,p1,smoothstep(.25,.75,n));c=mix(c,p2,smoothstep(.55,.85,n*g*2.));c*=1.-.6*s*smoothstep(.4,.7,n3(d*3.));a=1.;}
        else {vec2 g=vec2(v.x*48.,v.y*24.);vec2 i=floor(g),f=fract(g);float q=h21(i+gr),l=step(.94,max(f.x,f.y));c=mix(p0,p1,q);c*=1.-.55*l;float e=step(.8,h21(i*1.7+gr))*step(.3,h21(floor(g*vec2(5.,4.))));float tr=smoothstep(.02,.0,abs(d.y+.12))+smoothstep(.012,.0,abs(d.y-.3));c=mix(c,p2,max(e*step(.35,fract(g.y*4.)),tr));a=max(e*.8*step(.35,fract(g.y*4.)),tr);}
        gl_FragColor=vec4(c,a);}`, { p0:{ value:[0,0,0] }, p1:{ value:[0,0,0] }, p2:{ value:[0,0,0] }, genre:{ value:0 }, gr:{ value:0 } });
    fond = new T.Mesh(plein, new T.ShaderMaterial({ depthTest:false, depthWrite:false, uniforms:{ neb:{ value:nebRT.texture }, uT:U.t, def:{ value:0 }, asp:{ value:1.7 }, vit:{ value:1 }, off:{ value:new T.Vector2() }, ec:{ value:[1,1,1] }, etN:{ value:1 } },
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:`varying vec2 v;uniform sampler2D neb;uniform float uT,def,asp,vit,etN;uniform vec2 off;uniform vec3 ec;${BRUIT}
      vec3 et(vec2 p,float s,float den,float t){p*=s;vec2 i=floor(p),f=fract(p)-.5;float h=h21(i);if(h>den)return vec3(0);vec2 o=(vec2(h21(i+3.1),h21(i+7.7))-.5)*.7;f-=o;float st=1.+min(vit*vit*.05,7.);f.x/=st;float b=h21(i+1.3);float d=length(f);float k=1./(s*.06+.6);float g=smoothstep((.02+.045*b*b*b)*k*1.5,0.,d)*1.3+.12*pow(smoothstep(.34,0.,d),3.)*step(.93,b);
        float tw=.7+.3*sin(uT*(1.5+4.*h21(i+9.))+b*40.);return mix(vec3(1.,.86,.7),vec3(.7,.85,1.),h21(i+5.))*g*tw*(.35+1.9*b*b*b);}
      void main(){vec2 p=vec2(v.x*asp,v.y)+off;vec2 q=vec2(p.x*.25+def*.0016,p.y*.5);vec3 c=texture2D(neb,q).rgb;vec3 c2=texture2D(neb,vec2(q.x*1.7+def*.0022+.37,q.y*1.5+.2)).rgb;c=c*.85+c2*c2*.85;
        vec3 s=et(p+vec2(def*.004,0.),34.,.5,0.)*.6+et(p+vec2(def*.010+3.,1.),19.,.34,0.)*.9+et(p+vec2(def*.022+7.,5.),8.,.2,0.)*1.3;
        gl_FragColor=vec4(c+s*etN*(1.-.5*clamp(dot(c,vec3(.6)),0.,1.)),1.);}` }));
    fond.frustumCulled = false; fond.renderOrder = -10; scene.add(fond);
  }
  const FSPLAN = `varying vec3 n,w;varying vec2 q;uniform sampler2D tex;uniform vec3 sol,atm;uniform float uT,tour,anneaux;${BRUIT}
    void main(){vec2 u=vec2(q.x+tour,q.y);vec4 t=texture2D(tex,u);vec3 N=normalize(n),Vv=normalize(cameraPosition-w);float hx=dot(texture2D(tex,u+vec2(.0016,0.)).rgb-texture2D(tex,u-vec2(.0016,0.)).rgb,vec3(.33)),hy=dot(texture2D(tex,u+vec2(0.,.003)).rgb-texture2D(tex,u-vec2(0.,.003)).rgb,vec3(.33));
      vec3 tx=normalize(cross(vec3(0,1,0),N)),ty=cross(N,tx);vec3 B=normalize(N-(tx*hx+ty*hy)*2.2);float l=dot(B,sol),L=smoothstep(-.12,.95,l);float f=pow(1.-max(dot(N,Vv),0.),2.6);
      vec3 c;if(t.a>.99){vec3 d=t.rgb;float p=n3(vec3(q*vec2(30.,16.),uT*.35));c=d*(1.5+.9*p)+atm*f*2.2;}
      else {c=t.rgb*(L*1.55+.018)+t.rgb*t.a*2.2*(1.-L*.6)+atm*f*smoothstep(-.35,.7,dot(N,sol))*1.7;}
      gl_FragColor=vec4(c,1.);}`;
  function creePlanete(d, sol) {
    const t = rt(1024, 512, { type:T.UnsignedByteType, wrapS:T.RepeatWrapping, generateMipmaps:true, minFilter:T.LinearMipmapLinearFilter }); const u = bakePlan.uniforms;
    u.p0.value = V(d.c[0]); u.p1.value = V(d.c[1]); u.p2.value = V(d.c[2]); u.genre.value = d.genre; u.gr.value = d.graine||0; dessine(bakePlan, t);
    const g = new T.Group(), un = { tex:{ value:t.texture }, sol:{ value:new T.Vector3(...sol).normalize() }, atm:{ value:V(d.atm) }, uT:U.t, tour:{ value:0 }, anneaux:{ value:0 } };
    const s = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ uniforms:un, vertexShader:'varying vec3 n,w;varying vec2 q;void main(){q=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader:FSPLAN }));
    const h = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{ atm:un.atm, sol:un.sol, f:{ value:d.genre===3 ? 1 : 0 }, uT:U.t }, vertexShader:'varying vec2 v;void main(){v=position.xy*2.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*2.2,-.2,1.);}',
      fragmentShader:`varying vec2 v;uniform vec3 atm,sol;uniform float f,uT;${BRUIT}void main(){float d=length(v);float a=exp(-(max(d,1.)-1.)*(f>.5?2.6:9.))*smoothstep(2.2,1.3,d);float k=f>.5?1.1:smoothstep(-.5,.9,dot(normalize(vec3(v,.35)),sol))*.8;if(f>.5){float an=atan(v.y,v.x);a*=.72+.55*n3(vec3(cos(an)*3.,sin(an)*3.,d*1.4-uT*.35));}gl_FragColor=vec4(atm*a*k,1.);}` }));
    g.add(h, s);
    if (d.anneau) {
      const a = new T.Mesh(new T.RingGeometry(1.35, 2.5, 128, 1), new T.ShaderMaterial({ transparent:true, side:T.DoubleSide, depthWrite:false, uniforms:{ c:{ value:V(d.anneau) }, sol:un.sol }, vertexShader:'varying vec3 p,w;uniform vec3 sol;void main(){p=position;w=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec3 p,w;uniform vec3 c,sol;${BRUIT}void main(){float r=length(p);float b=n3(vec3(r*26.,1.,1.))*.55+n3(vec3(r*70.,2.,3.))*.45;float a=smoothstep(1.35,1.45,r)*smoothstep(2.5,2.3,r)*smoothstep(.22,.62,b)*(1.-.85*smoothstep(.04,.0,abs(r-1.98)));float R=length(w)/r;vec3 W=w/R;float s=dot(W,sol);float o=s<0.&&length(W-sol*s)<1.?.12:1.;gl_FragColor=vec4(c*(.5+.9*b)*o,a*.85);}` }));
      a.rotation.set(-1.22, .28, 0); g.add(a);
    }
    g.position.set(...d.pos); g.scale.setScalar(d.r); g.userData = { d, un, base:d.pos[0], t }; scene.add(g); planetes.push(g);
  }
  function monde(m) {
    for (const b of [bake, bakeEnv]) { b.uniforms.c0.value = V(m.neb[0]); b.uniforms.c1.value = V(m.neb[1]); b.uniforms.c2.value = V(m.neb[2]); b.uniforms.c3.value = V(m.neb[3]); b.uniforms.gr.value = m.graine; }
    dessine(bake, nebRT); bakeEnv.uniforms.key.value = V(m.cle); const e = rt(512, 256); dessine(bakeEnv, e); e.texture.mapping = T.EquirectangularReflectionMapping;
    const v = envRT; envRT = pmrem.fromEquirectangular(e.texture); scene.environment = envRT.texture; e.dispose(); v?.dispose();
    for (const p of planetes) { scene.remove(p); p.userData.t.dispose(); p.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } planetes = [];
    const s = new T.Vector3(...m.soleil).normalize(); cle.position.copy(s).multiplyScalar(50); cle.color.set(m.cle); cle.intensity = m.force??3.2; contre.color.set(m.contre); ciel.color.set(m.neb[2]); ciel.groundColor.set(m.neb[1]); U.bord.value.set(m.contre);
    for (const d of m.planetes) creePlanete(d, m.soleil); etat.teinte = m.teinte||[1,1,1]; fond.material.uniforms.etN.value = m.etoiles??1; etat.defil = 0; gl.setRenderTarget(null);
  }

  // ───── Halo et étalonnage ─────
  function initPost() {
    const u = () => ({ t:{ value:null }, px:{ value:new T.Vector2() } });
    post.seuil = passe(`varying vec2 v;uniform sampler2D t;uniform vec2 px;vec3 s(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.));return c/(1.+max(c.r,max(c.g,c.b))*.35);}
      void main(){vec3 c=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.38,.72,l),1.);}`, u());
    post.bas = passe(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px*vec2(-1,-1)).rgb+texture2D(t,v+px*vec2(1,-1)).rgb+texture2D(t,v+px*vec2(-1,1)).rgb+texture2D(t,v+px).rgb;gl_FragColor=vec4(c/8.,1.);}`, u());
    post.haut = passe(`varying vec2 v;uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture2D(t,v+px*vec2(x,y)).rgb*w;}gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*.92,1.);}`, { ...u(), b:{ value:null } });
    post.fin = passe(`varying vec2 v;uniform sampler2D t,h;uniform float ab,uT,sat,noir,blanc,asp;uniform vec3 te;${BRUIT}
      vec3 aces(vec3 x){x*=.82;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=v-.5;vec2 o=d*ab*.012;vec3 c;if(ab>.001)c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);else c=texture2D(t,v).rgb;c+=texture2D(h,v).rgb*.3;c*=te;
        float vi=dot(d*vec2(min(asp,1.6)*.72,1.),d*vec2(min(asp,1.6)*.72,1.));c*=1.-vi*.72;c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat*1.1);c=mix(c,vec3(1.),blanc);c*=1.-noir;
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h21(v*vec2(911.,577.)+fract(uT))-.5)*.018;gl_FragColor=vec4(c,1.);}`, { t:{ value:null }, h:{ value:null }, ab:{ value:0 }, uT:U.t, sat:{ value:1 }, noir:{ value:0 }, blanc:{ value:0 }, asp:{ value:1.7 }, te:{ value:[1,1,1] } });
  }
  function tailles() {
    W = Math.max(1, toile.clientWidth); H = Math.max(1, toile.clientHeight); const max = [1, 1.35, 2][qual]; dpr = Math.min(devicePixelRatio||1, max); const px = W*H*dpr*dpr, lim = [1.1e6, 1.9e6, 4.2e6][qual]; if (px > lim) dpr *= Math.sqrt(lim/px);
    gl.setPixelRatio(dpr); gl.setSize(W, H, false); const w = Math.round(W*dpr), h = Math.round(H*dpr);
    cible?.dispose(); cible = rt(w, h, { depthBuffer:true, samples:[0,0,4][qual] }); flou.forEach(f => { f.a.dispose(); f.b.dispose(); }); flou = [];
    let a = w/2, b = h/2; for (let i = 0; i < [4,5,6][qual] && b > 6; i++) { flou.push({ a:rt(a,b), b:rt(a,b) }); a /= 2; b /= 2; }
    const asp = W/H; HH = 10; HW = HH*asp; if (HW < 11.5) { HW = 11.5; HH = HW/asp; } D = HH/Math.tan(FOV*Math.PI/360); cam.aspect = asp; cam.updateProjectionMatrix(); fond.material.uniforms.asp.value = asp; post.fin.uniforms.asp.value = asp;
  }
  function init(c, q) {
    toile = c; if (q!=null && q!=='auto') { qual = q; auto = false; } else qual = matchMedia('(pointer:coarse)').matches ? 1 : 2;
    gl = new T.WebGLRenderer({ canvas:c, antialias:false, alpha:false, powerPreference:'high-performance', stencil:false }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.autoClear = false; gl.info.autoReset = false;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(FOV, 1.7, .5, 900); pmrem = new T.PMREMGenerator(gl);
    cle = new T.DirectionalLight(0xffffff, 3); contre = new T.DirectionalLight(0x88aaff, 2.2); contre.position.set(-30, -14, -22); ciel = new T.HemisphereLight(0xffffff, 0x223344, .55); scene.add(cle, contre, ciel);
    for (let i = 0; i < 3; i++) { const p = new T.PointLight(0xffaa55, 0, 16, 1.6); p.userData.v = 0; scene.add(p); flashs.push(p); }
    initDecor(); charge(); creeQuads(); initPost(); tailles(); addEventListener('resize', tailles); c.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  }
  function qualite(q) { auto = q==='auto'; if (!auto) { qual = q; tailles(); } }
  function eclaire(x, y, r, g, b, f) { let p = flashs[0]; for (const q of flashs) if (q.userData.v < p.userData.v) p = q; p.position.set(x, y, 3); p.color.setRGB(r, g, b); p.userData.v = f; }
  let lent = 0, vite = 0;
  function image(dt, brut) {
    if (auto) { if (brut > 1/38) lent += brut; else lent = Math.max(0, lent-brut*.5); if (lent > 2.2 && qual > 0) { qual--; lent = 0; tailles(); } }
    U.t.value += dt; etat.defil += dt*etat.vitesse*9; const t = U.t.value;
    for (const m of Object.values(modeles)) { m.mesh.count = m.n; m.mesh.visible = m.n > 0; if (m.n) { m.mesh.instanceMatrix.needsUpdate = true; m.mesh.geometry.attributes.fx.needsUpdate = true; m.mesh.geometry.attributes.teinte.needsUpdate = true; } m.n = 0; }
    const g = qm.geometry; g.instanceCount = qn; for (const k of ['a','b','c']) g.attributes[k].needsUpdate = true; qn = 0;
    for (const p of flashs) { p.userData.v = Math.max(0, p.userData.v-dt*p.userData.v*7-dt*2); p.intensity = p.userData.v*22; }
    for (const p of planetes) { const d = p.userData.d; p.userData.un.tour.value = t*(d.tour??.004); p.position.x = p.userData.base-etat.defil*(d.par??.012); }
    const s = etat.secousse*etat.secousse, sx = Math.sin(t*61)*s*.7+Math.sin(t*97)*s*.3, sy = Math.cos(t*73)*s*.7, v = etat.visee; etat.secousse = Math.max(0, etat.secousse-dt*1.7);
    if (v) { cam.position.set(v.x+sx, v.y+sy, v.z); cam.up.set(Math.sin(v.r||0), Math.cos(v.r||0), 0); cam.lookAt(v.tx, v.ty, v.tz); }
    else { cam.up.set(0,1,0); cam.position.set(etat.camX+sx, etat.camY+sy, D*etat.zoom); cam.lookAt(etat.camX*.35+sx*.8, etat.camY*.35+sy*.8, 0); if (etat.roulis) cam.rotateZ(etat.roulis); }
    const f = fond.material.uniforms; f.def.value = etat.defil; f.vit.value = etat.vitesse; f.off.value.set(cam.position.x*.0035, cam.position.y*.0035);
    gl.info.reset(); gl.setRenderTarget(cible); gl.clear(); gl.render(scene, cam);
    let src = cible.texture, m = post.seuil; flou.forEach((n, i) => { m.uniforms.t.value = src; m.uniforms.px.value.set(1/(n.a.width*2), 1/(n.a.height*2)); dessine(m, n.a); src = n.a.texture; m = post.bas; });
    for (let i = flou.length-2; i >= 0; i--) { const h = post.haut.uniforms, n = flou[i+1]; h.t.value = i===flou.length-2 ? n.a.texture : n.b.texture; h.b.value = flou[i].a.texture; h.px.value.set(1/n.a.width, 1/n.a.height); dessine(post.haut, flou[i].b); }
    const u = post.fin.uniforms; u.t.value = cible.texture; u.h.value = flou[0].b.texture; u.ab.value = etat.aberration; u.sat.value = etat.sature; u.noir.value = etat.fondu; u.blanc.value = etat.blanc; u.te.value = etat.teinte; dessine(post.fin, null); etat.aberration = Math.max(0, etat.aberration-dt*2.4);
  }
  const ecran = (x, y, z = 0) => { P3.set(x,y,z).project(cam); return [(P3.x*.5+.5)*W, (.5-P3.y*.5)*H]; };
  const versMonde = (px, py) => [(px/W*2-1)*HW, (1-py/H*2)*HH];
  return { vide(){ qn = 0; for (const m of Object.values(modeles)) m.n = 0; }, init, monde, pose, poseM, matrice, quad, K, image, eclaire, etat, ecran, versMonde, qualite, tailles, get HW(){ return HW; }, get HH(){ return HH; }, get D(){ return D; }, get qual(){ return qual; }, get info(){ return gl.info; }, get t(){ return U.t.value; }, get cam(){ return cam; } };
})();

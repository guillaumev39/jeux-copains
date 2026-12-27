# Fabrique tous les modèles 3D de Mission Espace avec Blender (pip install bpy numpy).
#   python modeles.py ../modeles.js
# Repère : avant = +X, haut = +Z, le jeu convertit en (x, z, -y). Les ennemis et les boss regardent vers -X.
import bpy, bmesh, math, random, sys, base64, json, struct
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

PI = math.pi
# nom : (couleur, métal, rugosité, lumière propre, halo de bord)
M = {
 'bleu':('#1c78ea',.35,.32,0,.25),'bleu2':('#0c3f94',.45,.38,0,.2),'blanc':('#eef3ff',.15,.35,0,.2),'nuit':('#1b2440',.6,.42,0,.1),
 'acier':('#8b97ad',.85,.33,0,.1),'fonte':('#3a4256',.8,.48,0,.05),'verre':('#0d2c55',.1,.06,0,.9),'verreO':('#5a2208',.1,.06,0,.9),'verreV':('#3a0a52',.1,.06,0,.9),
 'cyan':('#35d6ff',0,.4,2.6,0),'orange':('#ff8a1e',0,.4,2.4,0),'magenta':('#ff3fd0',0,.4,2.4,0),'jaune':('#ffd21f',0,.4,2.2,0),'vertL':('#5dff7a',0,.4,2.4,0),'rougeL':('#ff2f2f',0,.4,2.6,0),'blancL':('#ffffff',0,.4,2.2,0),
 'rouge':('#dc2f22',.3,.34,0,.25),'rouge2':('#7d1512',.45,.42,0,.15),'creme':('#ffe9c9',.15,.42,0,.15),
 'violet':('#7a35ea',.4,.3,0,.4),'violet2':('#34127a',.5,.38,0,.3),'or':('#ffb91c',.85,.24,0,.25),'or2':('#b96a08',.85,.36,0,.15),
 'vert':('#25b84e',.3,.34,0,.3),'vert2':('#0c5c33',.4,.42,0,.2),'lime':('#b8f13a',.15,.4,0,.25),'dent':('#fffbe6',0,.35,0,.1),
 'roc':('#9a8674',0,.95,0,0),'roc2':('#5d4c44',0,1,0,0),'lave':('#ff5a12',0,.8,3.0,0),
 'glace':('#a9e4ff',.05,.12,.12,1.0),'glace2':('#3f9fdc',.1,.18,.1,.9),'gel':('#e9fbff',0,.3,.15,.6),
 'gelee':('#c04df0',0,.22,.25,1.3),'gelee2':('#6b2be0',0,.25,.3,1.2),'rose':('#ff86c8',0,.35,.5,.8),
 'magma':('#4a1d16',.1,.75,0,.2),'magma2':('#26100e',.1,.85,0,.1),'os':('#f0c890',.05,.5,0,.2),
 'robot':('#6d7890',.8,.36,0,.15),'robot2':('#2a3042',.75,.45,0,.1),'alerte':('#f2a516',.3,.4,0,.1),
 'oeilB':('#fdfdff',0,.18,.1,.2),'noir':('#05060c',.1,.2,0,.3),'coeur':('#ff3b5c',.1,.16,.25,.9),'cristal':('#4de8ff',.1,.05,.45,1.2),'emeraude':('#37f59a',.1,.08,.45,1.1),
}
NOMS = list(M)
def lin(c): c/=255; return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def rgb(h): return [lin(int(h[i:i+2],16)) for i in (1,3,5)]

class Piece:
    def __init__(s): s.bm=bmesh.new(); s.couleurs=None
    def mat(s, faces, nom):
        for f in faces: f.material_index=NOMS.index(nom)
    # Coque : suite d'anneaux superelliptiques (x, y, z, demi-largeur, demi-hauteur, exposant), matière par tronçon
    def coque(s, anneaux, mats, n=28, bouts=True, axe='x', mir=False):
        for sg in ((1,-1) if mir else (1,)):
            R=[]
            for a in anneaux:
                x,y,z,ry,rz=a[:5]; e=a[5] if len(a)>5 else 2
                an=[]
                for k in range(n):
                    t=2*PI*k/n; c,si=math.cos(t),math.sin(t)
                    u=math.copysign(abs(c)**(2/e),c)*ry; v=math.copysign(abs(si)**(2/e),si)*rz
                    p=(x,(y+u)*sg,z+v) if axe=='x' else ((x+u),(y)*sg,z+v) if axe=='y' else (x+u,(y+v)*sg,z)
                    an.append(s.bm.verts.new(p))
                R.append(an)
            for i in range(len(R)-1):
                m=mats if isinstance(mats,str) else mats[min(i,len(mats)-1)]
                for k in range(n):
                    f=s.bm.faces.new((R[i][k],R[i][(k+1)%n],R[i+1][(k+1)%n],R[i+1][k])); f.material_index=NOMS.index(m)
            if bouts:
                m0=mats if isinstance(mats,str) else mats[0]; m1=mats if isinstance(mats,str) else mats[-1]
                s.bm.faces.new(R[0][::-1]).material_index=NOMS.index(m0); s.bm.faces.new(R[-1]).material_index=NOMS.index(m1)
        return s
    # Pavé à arêtes arrondies
    def pave(s, c, t, m, b=.04, rot=(0,0,0), mir=False, forme=None):
        for sg in ((1,-1) if mir else (1,)):
            bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
            for v in bm.verts:
                if forme: forme(v)
                v.co=Vector((v.co.x*t[0],v.co.y*t[1],v.co.z*t[2]))
            if b: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=2,profile=.6,affect='EDGES',clamp_overlap=True)
            from mathutils import Euler
            r=Euler(rot).to_matrix()
            for v in bm.verts: p=r@v.co; v.co=Vector((p.x+c[0],(p.y+c[1])*sg,p.z+c[2]))
            s._colle(bm,m)
        return s
    # Aile : liste de profils (bord d'attaque x, y, z, corde, épaisseur)
    def aile(s, prof, mats, mir=True, vert=False):
        pr=[(0,0),(.06,.55),(.22,1),(.5,.92),(.8,.45),(1,.06),(1,-.06),(.8,-.35),(.5,-.6),(.22,-.7),(.06,-.4)]
        for sg in ((1,-1) if mir else (1,)):
            R=[]
            for (x,y,z,c,e) in prof:
                R.append([s.bm.verts.new((x-u*c,y*sg,z+w*e) if not vert else (x-u*c,(y+w*e)*sg,z)) for u,w in pr])
            n=len(pr)
            for i in range(len(R)-1):
                m=mats if isinstance(mats,str) else mats[min(i,len(mats)-1)]
                for k in range(n): s.bm.faces.new((R[i][k],R[i][(k+1)%n],R[i+1][(k+1)%n],R[i+1][k])).material_index=NOMS.index(m)
            s.bm.faces.new(R[0]).material_index=NOMS.index(mats if isinstance(mats,str) else mats[0]); s.bm.faces.new(R[-1]).material_index=NOMS.index(mats if isinstance(mats,str) else mats[-1])
        return s
    def boule(s, c, r, m, sub=3, mir=False, f=None):
        for sg in ((1,-1) if mir else (1,)):
            bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
            rr=r if isinstance(r,(tuple,list)) else (r,r,r)
            for v in bm.verts:
                p=v.co*(f(v.co) if f else 1); v.co=Vector((p.x*rr[0]+c[0],(p.y*rr[1]+c[1])*sg,p.z*rr[2]+c[2]))
            s._colle(bm,m)
        return s
    def cone(s, a, b, ra, rb, m, n=16, mir=False):
        for sg in ((1,-1) if mir else (1,)):
            A,B=Vector((a[0],a[1]*sg,a[2])),Vector((b[0],b[1]*sg,b[2])); d=(B-A).normalized(); u=d.orthogonal().normalized(); w=d.cross(u)
            R=[[s.bm.verts.new(P+(u*math.cos(2*PI*k/n)+w*math.sin(2*PI*k/n))*max(r,.001)) for k in range(n)] for P,r in ((A,ra),(B,rb))]
            for k in range(n): s.bm.faces.new((R[0][k],R[0][(k+1)%n],R[1][(k+1)%n],R[1][k])).material_index=NOMS.index(m)
            s.bm.faces.new(R[0][::-1]).material_index=NOMS.index(m); s.bm.faces.new(R[1]).material_index=NOMS.index(m)
        return s
    def tore(s, c, R, r, m, axe='x', n=40, k=12, mir=False):
        for sg in ((1,-1) if mir else (1,)):
            V=[]
            for i in range(n):
                a=2*PI*i/n; L=[]
                for j in range(k):
                    b=2*PI*j/k; q=R+r*math.cos(b); h=r*math.sin(b)
                    p={'x':(h,q*math.cos(a),q*math.sin(a)),'y':(q*math.cos(a),h,q*math.sin(a)),'z':(q*math.cos(a),q*math.sin(a),h)}[axe]
                    L.append(s.bm.verts.new((p[0]+c[0],(p[1]+c[1])*sg,p[2]+c[2])))
                V.append(L)
            for i in range(n):
                for j in range(k): s.bm.faces.new((V[i][j],V[(i+1)%n][j],V[(i+1)%n][(j+1)%k],V[i][(j+1)%k])).material_index=NOMS.index(m)
        return s
    def _colle(s, bm, m):
        me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); d=len(s.bm.faces); s.bm.from_mesh(me); s.bm.faces.ensure_lookup_table()
        for f in s.bm.faces[d:]: f.material_index=NOMS.index(m)
        bpy.data.meshes.remove(me)
    # Tuyère : anneau de métal et cœur lumineux
    def tuyere(s, x, y, z, r, l, mir=False):
        s.coque([(x+.42*r,y,z,r*.82,r*.82),(x+.2*r,y,z,r*1.02,r*1.02),(x-.7*r,y,z,r*.9,r*.9),(x-.75*r,y,z,r*.78,r*.78),(x-.3*r,y,z,r*.66,r*.66)],['fonte','acier','acier','fonte'],24,True,'x',mir)
        s.coque([(x-.42*r,y,z,r*.7,r*.7),(x-.5*r,y,z,r*.5,r*.5),(x-.36*r,y,z,.01,.01)],l,20,True,'x',mir); return s
    def fin(s, tol=.0004): bmesh.ops.remove_doubles(s.bm,verts=s.bm.verts[:],dist=tol); bmesh.ops.recalc_face_normals(s.bm,faces=s.bm.faces[:]); return s

SORTIE={}; BIN=bytearray()
def exporte(nom, p, angle=38, rayons=40, ao=1.0, couleur=None, portee=.9):
    p.fin(); me=bpy.data.meshes.new(nom)
    bmesh.ops.triangulate(p.bm,faces=p.bm.faces[:]); p.bm.to_mesh(me); p.bm.free()
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(angle)) if hasattr(me,'set_sharp_from_angle') else None
    nv=len(me.vertices); nl=len(me.loops)
    co=np.zeros(nv*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    vi=np.zeros(nl,int); me.loops.foreach_get('vertex_index',vi)
    cn=np.array([tuple(c.vector) for c in me.corner_normals])
    mi=np.zeros(len(me.polygons),int); me.polygons.foreach_get('material_index',mi); lm=np.repeat(mi,3)
    # Occlusion ambiante : rayons lancés dans l'hémisphère de chaque coin
    bvh=BVHTree.FromPolygons([tuple(c) for c in co],[tuple(q.vertices) for q in me.polygons])
    rnd=random.Random(3); dirs=[]
    for i in range(rayons):
        z=1-2*(i+.5)/rayons; a=i*2.39996; q=math.sqrt(1-z*z); dirs.append(Vector((q*math.cos(a),q*math.sin(a),z)))
    taille=float(np.ptp(co,axis=0).max()); dist=taille*.5*portee
    cle={}; idx=[]; P=[];N=[];C=[];B=[]
    for l in range(nl):
        n=Vector(cn[l]); k=(vi[l],round(n.x,2),round(n.y,2),round(n.z,2),lm[l])
        j=cle.get(k)
        if j is None:
            j=cle[k]=len(P); v=Vector(co[vi[l]]); o=v+n*taille*.004; s=t=0
            for d in dirs:
                w=d.dot(n)
                if w<=.05: continue
                t+=w; h=bvh.ray_cast(o,d,dist)
                if h[0] is None: s+=w
                else: s+=w*min(1,(h[3]/dist))**1.2*.55
            occ=(s/max(t,.001))*ao+(1-ao)
            nm=NOMS[lm[l]]; col,me_,ru,em,fr=M[nm]; c=rgb(col)
            if couleur:
                r=couleur(v,n,nm,c,em)
                if r: c=r[0]; em=r[1] if len(r)>1 else em
            P.append((v.x,v.z,-v.y)); N.append((n.x,n.z,-n.y)); C.append([math.sqrt(min(1,max(0,q))) for q in c]+[occ]); B.append((me_,ru,min(1,em/4),min(1,fr/2)))
        idx.append(j)
    P=np.array(P); e=float(np.abs(P).max()); pos=np.zeros((len(P),4),np.int16); pos[:,:3]=np.round(P/e*32767)
    nor=np.zeros((len(P),4),np.int8); nor[:,:3]=np.round(np.array(N)*127)
    b=pos.tobytes()+nor.tobytes()+np.round(np.array(C)*255).astype(np.uint8).tobytes()+np.round(np.array(B)*255).astype(np.uint8).tobytes()+np.array(idx,np.uint16).tobytes()
    assert len(P)<65536
    while len(BIN)%4: BIN.append(0)
    SORTIE[nom]=[len(BIN),len(P),len(idx),round(e,5)]; BIN.extend(b); bpy.data.meshes.remove(me)
    print(f'{nom:14s} {len(P):6d} sommets {len(idx)//3:6d} triangles')

# ───────────── Vaisseaux ─────────────
def faucon():
    p=Piece()
    p.coque([(1.72,0,-.06,.01,.01),(1.62,0,-.055,.06,.05),(1.3,0,-.03,.145,.115),(1.28,0,-.03,.15,.12),(.9,0,.0,.235,.19),(.45,0,.02,.31,.26,2.3),(.43,0,.02,.29,.245,2.3),(.4,0,.02,.31,.262,2.3),(-.2,0,.03,.36,.29,2.5),(-.62,0,.03,.36,.285,2.5),(-.64,0,.03,.34,.27,2.5),(-.68,0,.03,.36,.28,2.5),(-1.12,0,.02,.31,.25,2.4),(-1.3,0,.02,.26,.22)],
            ['blanc','blanc','fonte','blanc','bleu','fonte','bleu','bleu','bleu','fonte','blanc','bleu2','fonte'])
    p.coque([(1.02,0,.13,.01,.01),(.92,0,.17,.1,.07),(.66,0,.22,.165,.15),(.32,0,.26,.17,.165),(.0,0,.26,.13,.13),(-.25,0,.25,.05,.05)],'verre',24)
    p.coque([(.06,0,.27,.185,.15),(.0,0,.27,.185,.15),(-.55,0,.29,.12,.12),(-1.1,0,.22,.05,.05)],['blanc','bleu','bleu2'],20)
    p.aile([(.55,.26,-.03,1.35,.1),(.3,.62,-.05,1.12,.075),(.27,.66,-.05,1.1,.085),(-.02,1.05,-.075,.86,.06),(-.05,1.09,-.075,.85,.07),(-.38,1.52,-.1,.56,.04)],['bleu','blanc','bleu','blanc','bleu2'])
    p.aile([(-.36,1.5,-.12,.6,.04),(-.62,1.56,.16,.36,.03),(-.8,1.6,.36,.18,.02)],['jaune','blanc'],True,True)
    p.aile([(-.42,.27,.18,.74,.045),(-.8,.44,.5,.46,.035),(-1.02,.54,.76,.26,.02)],['bleu','blanc'],True,True)
    p.coque([(.72,1.02,-.1,.035,.035),(.2,1.02,-.1,.045,.045),(.18,1.02,-.1,.07,.07),(-.5,1.02,-.1,.075,.075),(-.62,1.02,-.1,.03,.03)],['acier','acier','fonte','nuit'],14,True,'x',True)
    p.boule((.74,1.02,-.1),.045,'cyan',2,True)
    p.coque([(.42,.36,-.06,.02,.05),(.34,.4,-.07,.12,.13,3),(-.3,.38,-.07,.15,.16,3),(-.9,.32,-.05,.12,.13,3)],['noir','nuit','nuit'],16,True,'x',True)
    p.tuyere(-1.28,0,.02,.25,'cyan'); p.tuyere(-1.0,.35,-.06,.13,'cyan',True)
    p.pave((.62,0,-.19),(.5,.1,.06),'fonte',.02)
    exporte('faucon',p)
def titan():
    p=Piece()
    f=lambda v: setattr(v,'co',Vector((v.co.x,v.co.y*(.62 if v.co.x>0 else 1),v.co.z*(.6 if v.co.x>0 else 1))))
    p.pave((.62,0,0),(1.3,.86,.62),'rouge',.09,forme=f); p.pave((-.45,0,.02),(1.2,.95,.7),'rouge',.1)
    p.pave((-.02,0,.02),(.14,1.0,.75),'fonte',.03); p.pave((-.98,0,.02),(.3,.86,.62),'rouge2',.07)
    p.pave((-.45,0,.37),(.7,.5,.12),'creme',.04); p.pave((-.45,0,-.36),(.9,.56,.14),'fonte',.04)
    p.coque([(1.04,0,.12,.02,.02),(.96,0,.17,.14,.09,2.6),(.66,0,.25,.21,.15,2.8),(.28,0,.32,.21,.14,2.8),(.12,0,.32,.1,.06)],'verreO',24)
    p.pave((.12,0,.33),(.16,.5,.24),'creme',.04)
    for y in (.72,):
        p.coque([(.95,y,-.06,.09,.09),(.86,y,-.06,.2,.2,3),(.5,y,-.06,.27,.27,3),(.47,y,-.06,.25,.25,3),(.42,y,-.06,.27,.27,3),(-.5,y,-.06,.29,.29,3),(-.53,y,-.06,.26,.26,3),(-.6,y,-.06,.29,.29,3),(-1.0,y,-.06,.23,.23,2.6)],['fonte','creme','fonte','rouge','rouge','fonte','rouge','rouge2'],24,True,'x',True)
        p.pave((-.1,.5,-.04),(.8,.3,.2),'fonte',.04,mir=True)
        p.coque([(1.32,y,-.06,.06,.06),(1.3,y,-.06,.085,.085),(1.16,y,-.06,.085,.085),(1.14,y,-.06,.06,.06),(.9,y,-.06,.06,.06)],['fonte','acier','fonte','acier'],16,True,'x',True)
        p.boule((1.32,y,-.06),.05,'orange',2,True); p.tuyere(-1.02,y,-.06,.22,'orange',True)
        p.pave((-.35,y+.3,-.06),(.8,.08,.34),'creme',.03,mir=True)
    p.coque([(1.5,0,-.2,.05,.05),(1.48,0,-.2,.1,.1),(1.28,0,-.2,.1,.1),(1.25,0,-.2,.07,.07),(.7,0,-.2,.08,.08)],['fonte','acier','fonte','acier'],16)
    p.boule((1.5,0,-.2),.055,'orange',2)
    p.tuyere(-1.16,0,.02,.3,'orange')
    p.aile([(-.55,.12,.36,.6,.06),(-.86,.16,.66,.36,.05)],'rouge2',True,True)
    for x in (-.15,-.45,-.75): p.pave((x,0,.45),(.1,.34,.05),'orange',.015)
    exporte('titan',p)
def eclair():
    p=Piece()
    p.coque([(1.75,0,0,.01,.01),(1.5,0,.01,.08,.05),(1.0,0,.03,.2,.12),(.5,0,.04,.32,.18,2.3),(-.1,0,.04,.42,.22,2.5),(-.7,0,.03,.38,.2,2.6),(-1.1,0,.02,.28,.16,2.6)],['jaune','violet','violet','violet','violet2','fonte'])
    p.aile([(.75,.22,.02,1.6,.12),(.3,.6,.0,1.25,.085),(.26,.64,.0,1.22,.095),(-.2,1.05,-.03,1.0,.06),(-.5,1.4,-.06,.86,.03),(-.36,1.56,-.07,.5,.02)],['violet','jaune','violet','violet','violet2'])
    p.aile([(1.42,.34,-.03,.9,.06),(1.12,.5,-.03,.62,.05),(.5,.72,-.03,.2,.03)],['violet2','violet'])
    p.aile([(-.55,.5,.03,.62,.05),(-.95,.72,.36,.42,.035),(-1.3,.86,.66,.2,.015)],['violet','jaune'],True,True)
    p.coque([(.98,0,.1,.01,.01),(.86,0,.13,.09,.06),(.5,0,.2,.17,.12),(.1,0,.22,.17,.12),(-.35,0,.2,.05,.03)],'verreV',24)
    for k,(x,y) in enumerate(((.3,.42),(.02,.52),(-.24,.44),(-.5,.54))): p.pave((x,y,.125-.02*k),(.34,.05,.035),'jaune',.012,(0,0,.9 if k%2 else -.55),True)
    p.tuyere(-1.08,.2,.02,.17,'magenta',True); p.boule((1.1,.42,-.03),.055,'magenta',2,True); p.pave((-1.0,0,.05),(.3,.12,.16),'fonte',.03)
    exporte('eclair',p)
def comete():
    p=Piece()
    p.coque([(1.7,0,0,.01,.01),(1.64,0,0,.05,.05),(1.3,0,0,.2,.2),(.95,0,0,.32,.32),(.92,0,0,.345,.345),(.86,0,0,.345,.345),(.83,0,0,.33,.33),(.4,0,0,.41,.41),(-.1,0,0,.44,.44),(-.14,0,0,.465,.465),(-.24,0,0,.465,.465),(-.28,0,0,.44,.44),(-.75,0,0,.38,.38),(-1.05,0,0,.3,.3),(-1.12,0,0,.32,.32),(-1.2,0,0,.26,.26)],
            ['rouge','rouge','rouge','or2','or','or2','blanc','blanc','or2','or','or2','blanc','blanc','or','or2'],32)
    p.tore((.45,.0,.28),.2,.05,'or','z',28,10); p.boule((.45,0,.26),(.2,.2,.2),'verre',3)
    for y in (.36,): p.tore((-.42,y,.08),.09,.03,'or','y',20,8,True); p.boule((-.42,y-.02,.08),(.085,.05,.085),'cyan',2,True)
    for a in (0,2*PI/3,4*PI/3):
        q=Piece(); q.aile([(-.35,.36,0,.75,.07),(-.72,.72,0,.62,.055),(-1.05,.98,0,.5,.04),(-1.35,1.04,0,.24,.03)],['rouge','rouge','or'],False)
        me=bpy.data.meshes.new('t'); q.bm.to_mesh(me); q.bm.free()
        d=len(p.bm.verts); p.bm.from_mesh(me); p.bm.verts.ensure_lookup_table(); c,s=math.cos(a),math.sin(a)
        for v in p.bm.verts[d:]: y,z=v.co.y,v.co.z; v.co.y,v.co.z=y*c-z*s,y*s+z*c
    p.tuyere(-1.2,0,0,.27,'orange'); p.coque([(1.98,0,0,.012,.012),(1.66,0,0,.02,.02)],'or',10); p.boule((2.0,0,0),.05,'jaune',2)
    exporte('comete',p)
def dragon():
    p=Piece()
    p.coque([(1.62,0,.0,.12,.05,2.4),(1.5,0,.02,.22,.12,2.4),(1.15,0,.06,.3,.2,2.4),(.7,0,.08,.34,.27,2.3),(.1,0,.06,.38,.31,2.3),(-.5,0,.03,.33,.27),(-1.0,0,.0,.24,.2),(-1.25,0,0,.2,.17)],['vert','vert','vert','vert','vert','vert2','fonte'])
    p.coque([(1.45,0,-.12,.12,.04),(1.3,0,-.15,.2,.07),(.8,0,-.17,.25,.1),(.1,0,-.16,.28,.12),(-.6,0,-.1,.2,.1)],['lime','lime','lime','lime'],20)
    for k in range(6): p.cone((1.46-.13*k,.17+.018*k,-.045),(1.45-.13*k,.18+.018*k,-.15),.038,.004,'dent',8,True)
    p.boule((1.05,.22,.2),(.13,.09,.11),'jaune',3,True); p.boule((1.11,.295,.21),(.045,.03,.075),'noir',2,True); p.pave((1.06,.23,.31),(.3,.13,.05),'vert2',.02,(.25,-.25,.0),True)
    p.cone((.72,.16,.28),(.2,.34,.62),.075,.008,'dent',12,True)
    p.coque([(.62,0,.3,.02,.02),(.5,0,.34,.12,.09),(.2,0,.36,.15,.11),(-.12,0,.33,.06,.04)],'verre',20)
    for k in range(5): p.aile([(-.1-.24*k,0,.28-.05*k,.26,.04),(-.24-.24*k,0,.56-.07*k,.05,.01)],'lime',False,True)
    p.aile([(.5,.28,.06,.95,.09),(.42,.75,.24,.8,.06),(-.05,1.25,.3,.62,.04),(-.6,1.62,.16,.22,.02)],['vert','lime','vert'])
    for (x,y,z,xx,yy,zz) in ((-.32,.7,.22,-.85,.78,.14),(-.62,1.2,.27,-1.05,1.22,.18)): p.cone((x,y,z),(xx,yy,zz),.04,.006,'dent',10,True)
    p.tuyere(-1.2,0,0,.2,'vertL'); p.tuyere(-.85,.34,-.05,.13,'vertL',True); p.coque([(.0,.35,-.05,.03,.03),(-.1,.35,-.05,.12,.12),(-.8,.34,-.05,.13,.13)],['noir','vert2'],16,True,'x',True)
    exporte('dragon',p)

# ───────────── Rochers ─────────────
def rocher(nom, graine, sub, crat=9, amp=.3):
    rnd=random.Random(graine); o=Vector((graine*7.1,graine*3.3,0)); C=[]
    for i in range(crat):
        d=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized(); C.append((d,rnd.uniform(.16,.5)))
    def h(n):
        a=1+amp*noise.fractal(n*1.1+o,1,2.1,3)+.09*noise.fractal(n*3.4+o,.9,2,4)
        for d,r in C:
            t=(n-d).length/r
            if t<1.35: a+=(-.24*r*(1-min(1,t)**2.5) if t<1 else 0)+.085*r*max(0,1-abs(t-1.03)/.32)
        return a
    p=Piece(); p.boule((0,0,0),1,'roc',sub,f=lambda c:h(c.normalized()))
    def col(v,n,nm,c,em):
        q=noise.fractal(v*2.6+o,1,2,4)*.5+.5; k=max(0,min(1,(v.length-.72)/.5)); t=.35+.65*k; t*=.75+.5*q
        return ([c[0]*t*1.5,c[1]*t*1.5,c[2]*t*1.5],0)
    exporte(nom,p,60,32,1,col,.7)

# ───────────── Ennemis ─────────────
def drone():
    p=Piece(); p.boule((0,0,0),(.62,.62,.56),'robot',3); p.tore((0,0,0),.66,.09,'alerte','z',36,10); p.tore((-.46,0,.06),.3,.07,'fonte','x',28,10)
    p.boule((-.44,0,.06),(.22,.27,.27),'noir',3); p.boule((-.6,0,.06),(.1,.15,.15),'rougeL',2)
    p.cone((0,.6,0),(.05,1.0,.12),.09,.06,'fonte',12,True); p.boule((.05,1.05,.14),(.26,.13,.2),'robot2',2,True); p.boule((.05,1.1,-.02),(.16,.09,.06),'cyan',2,True)
    p.cone((.05,0,.5),(.2,0,.95),.035,.02,'fonte',8); p.boule((.2,0,.98),.08,'rougeL',2); p.tuyere(.5,0,0,.2,'orange')
    exporte('drone',p)
def flecheur():
    p=Piece(); p.coque([(-1.2,0,0,.01,.01),(-.95,0,0,.1,.08),(-.4,0,.02,.24,.18),(.2,0,.03,.3,.22,2.4),(.7,0,0,.2,.16)],['jaune','rouge','rouge2','fonte'],22)
    p.aile([(-.35,.2,0,-.9,.07),(.1,.7,.02,-.75,.05),(.62,1.05,.1,-.4,.02)],['rouge','jaune']); p.aile([(.0,0,.2,-.6,.05),(.5,0,.62,-.3,.02)],'rouge2',False,True)
    p.boule((-.5,.12,.13),(.16,.08,.08),'jaune',2,True); p.boule((-.57,.16,.14),(.06,.05,.05),'noir',2,True); p.pave((-.48,.13,.22),(.3,.1,.04),'rouge2',.015,(0,.3,0),True)
    q=len(p.bm.verts); p.tuyere(0,0,0,.18,'orange'); p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[q:]: v.co.x=.75-v.co.x
    exporte('flecheur',p)
def canonnier():
    p=Piece(); p.pave((.1,0,0),(1.5,.9,.74),'robot',.13); p.pave((-.1,0,.42),(.9,.6,.18),'alerte',.05); p.pave((.15,0,-.42),(1.0,.5,.2),'robot2',.05); p.pave((.5,0,0),(.12,.98,.82),'fonte',.03)
    p.coque([(-1.35,0,-.02,.13,.13),(-1.33,0,-.02,.2,.2),(-1.1,0,-.02,.2,.2),(-1.07,0,-.02,.14,.14),(-.6,0,-.02,.16,.16),(-.55,0,-.02,.3,.3),(-.4,0,-.02,.3,.3)],['fonte','acier','fonte','fonte','acier','acier'],22); p.boule((-1.34,0,-.02),.11,'magenta',2)
    p.boule((-.62,.27,.22),(.1,.14,.14),'oeilB',3,True); p.boule((-.7,.27,.21),(.05,.07,.07),'noir',2,True); p.pave((-.66,.27,.36),(.16,.32,.07),'fonte',.02,(.35,0,0),True)
    p.coque([(-.3,.62,0,.1,.1),(-.25,.62,0,.24,.24),(.6,.62,0,.24,.24),(.7,.62,0,.16,.16)],['fonte','robot2','fonte'],20,True,'x',True)
    q=len(p.bm.verts); p.tuyere(0,.62,0,.2,'orange',True); p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[q:]: v.co.x=.72-v.co.x
    p.cone((.3,0,.5),(.45,0,.95),.03,.02,'fonte',8); p.boule((.45,0,.98),.07,'magenta',2); exporte('canonnier',p)
def mine():
    p=Piece(); p.boule((0,0,0),.6,'robot2',3); p.tore((0,0,0),.6,.07,'alerte','z',36,10); p.tore((0,0,0),.6,.07,'alerte','y',36,10)
    for i in range(14):
        z=1-2*(i+.5)/14; a=i*2.39996; q=math.sqrt(1-z*z); d=Vector((q*math.cos(a),q*math.sin(a),z)); p.cone(d*.55,d*.95,.1,.035,'acier',10); p.boule(tuple(d*.97),.06,'rougeL',1)
    exporte('mine',p)
def cargo():
    p=Piece(); p.coque([(-1.5,0,0,.25,.2,3),(-1.35,0,0,.5,.42,3),(-.6,0,.02,.7,.6,3.4),(-.56,0,.02,.66,.56,3.4),(-.5,0,.02,.7,.6,3.4),(.7,0,.02,.72,.62,3.4),(.74,0,.02,.68,.58,3.4),(.8,0,.02,.72,.62,3.4),(1.3,0,0,.5,.45,3)],['fonte','alerte','robot','fonte','robot','robot','fonte','robot2'],28)
    p.boule((-1.38,0,.1),(.18,.36,.2),'verreO',3)
    for x in (-.15,.35): p.boule((x,.72,.05),(.2,.1,.24),'emeraude',2,True); p.tore((x,.7,.05),.25,.05,'fonte','y',24,8,True); p.boule((x,0,.62),(.2,.24,.12),'emeraude',2)
    q=len(p.bm.verts); p.tuyere(0,.3,0,.22,'orange',True); p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[q:]: v.co.x=1.35-v.co.x
    exporte('cargo',p)
def bebemeduse():
    p=Piece(); p.coque([(0,0,.62,.02,.02)]+[(0,0,.62-.62*(1-math.cos(t)),.62*math.sin(t),.62*math.sin(t)) for t in (.25,.5,.8,1.1,1.4,1.6)]+[(0,0,-.06,.6,.6),(0,0,-.1,.5,.5),(0,0,.05,.35,.35)],['gelee']*6+['rose','rose','gelee2'],30,True,'z')
    p.boule((-.5,.2,.2),(.09,.13,.15),'oeilB',2,True); p.boule((-.57,.2,.19),(.05,.07,.09),'noir',2,True)
    for a in (.6,1.6,2.6,3.6,4.6): p.boule((.36*math.cos(a),.36*math.sin(a),.47),.075,'rose',1)
    exporte('bebemeduse',p)
def comgel():
    p=Piece(); rnd=random.Random(5); p.boule((0,0,0),.62,'glace2',2)
    for i in range(16):
        z=1-2*(i+.5)/16; a=i*2.39996; q=math.sqrt(1-z*z); d=Vector((q*math.cos(a),q*math.sin(a),z)); l=rnd.uniform(.85,1.3); p.cone(d*.3,d*l,.24,.02,'glace' if i%3 else 'gel',6)
    exporte('glacon',p,20)

# ───────────── Bonus, cristaux, missile ─────────────
def objets():
    p=Piece(); p.coque([(0,0,.62,.01,.01),(0,0,.22,.36,.36),(0,0,.1,.4,.4),(0,0,-.62,.01,.01)],'cristal',6,True,'z'); exporte('cristal',p,10)
    p=Piece()
    def coeur(c):
        x,y,z=c; z2=z*1.15+.32*math.sqrt(abs(y)*1.0)-.12; return Vector((x*.5,y*1.02,z2*.95))
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=4,radius=.62)
    for v in bm.verts: v.co=coeur(v.co)
    p._colle(bm,'coeur'); exporte('coeur',p,60)
    p=Piece(); [p.coque([(.6,y,0,.02,.02),(.4,y,0,.11,.11),(-.45,y,0,.11,.11),(-.6,y,0,.04,.04)],['blancL','cyan','cyan'],16) for y in (.24,-.24)]; p.tore((.0,.24,0),.16,.045,'blanc','x',22,8,True); p.tore((-.3,.24,0),.16,.045,'blanc','x',22,8,True); exporte('b_laser',p)
    p=Piece()
    def ec(m,k,e):
        pts=[(.12,.68),(-.36,-.06),(-.04,-.06),(-.16,-.68),(.38,.12),(.06,.12),(.34,.68)]
        a=[p.bm.verts.new((e,x*k,z*k)) for x,z in pts]; b=[p.bm.verts.new((-e,x*k,z*k)) for x,z in pts]; n=len(pts)
        for f in (a,b[::-1]): p.bm.faces.new(f).material_index=NOMS.index(m)
        for i in range(n): p.bm.faces.new((a[i],b[i],b[(i+1)%n],a[(i+1)%n])).material_index=NOMS.index('or')
    ec('jaune',1,.13); exporte('b_rapide',p,20)
    p=Piece(); pr=[(0,0,.0,.5,.62)]
    def ecu(k,e,m):
        pts=[(0,.7),(.3,.56),(.56,.52),(.54,.05),(.4,-.32),(0,-.7),(-.4,-.32),(-.54,.05),(-.56,.52),(-.3,.56)]
        a=[p.bm.verts.new((e,x*k,z*k)) for x,z in pts]; b=[p.bm.verts.new((-e,x*k,z*k)) for x,z in pts]; n=len(pts)
        p.bm.faces.new(a).material_index=NOMS.index(m); p.bm.faces.new(b[::-1]).material_index=NOMS.index(m)
        for i in range(n): p.bm.faces.new((a[i],b[i],b[(i+1)%n],a[(i+1)%n])).material_index=NOMS.index(m)
    ecu(1,.09,'acier'); ecu(.8,.14,'emeraude'); p.pave((0,0,.0),(.34,.12,.62),'blancL',.03); p.pave((0,0,.05),(.34,.5,.12),'blancL',.03); exporte('b_bouclier',p,20)
    p=Piece(); p.coque([(.95,0,0,.01,.01),(.86,0,0,.09,.09),(.6,0,0,.2,.2),(.56,0,0,.22,.22),(.48,0,0,.22,.22),(.45,0,0,.2,.2),(-.55,0,0,.2,.2),(-.68,0,0,.14,.14)],['rouge','rouge','or2','or','or2','blanc','fonte'],22)
    for a in range(4):
        c,s=math.cos(a*PI/2+PI/4),math.sin(a*PI/2+PI/4); p.cone((-.25,c*.18,s*.18),(-.72,c*.48,s*.48),.09,.05,'rouge',8)
    p.tuyere(-.68,0,0,.15,'orange'); exporte('missile',p)
    # Le robot copain : une petite bouille ronde
    p=Piece(); p.boule((0,0,0),(.5,.5,.46),'blanc',3); p.boule((.22,0,.04),(.34,.4,.3),'noir',3); p.boule((.53,.13,.07),(.035,.06,.09),'cyan',2,True); p.tore((0,.5,0),.15,.06,'alerte','y',20,8,True); p.boule((0,.5,0),(.12,.07,.12),'fonte',2,True)
    p.cone((0,0,.42),(-.06,0,.72),.03,.02,'fonte',8); p.boule((-.06,0,.76),.075,'jaune',2); p.tuyere(-.46,0,-.04,.17,'cyan'); exporte('copain',p)
    # Bulle de bonus (dessinée à part, transparente)
    p=Piece(); p.boule((0,0,0),1,'verre',3); exporte('bulle',p,80,8)
    p=Piece(); ps=[]
    for i in range(10): r=.7 if i%2==0 else .32; a=PI/2+i*PI/5; ps.append((r*math.cos(a),r*math.sin(a)))
    a=[p.bm.verts.new((0,x,z)) for x,z in ps]; f=p.bm.verts.new((.2,0,0)); b=p.bm.verts.new((-.2,0,0))
    for i in range(10):
        for c in (f,b): p.bm.faces.new((a[i],a[(i+1)%10],c)).material_index=NOMS.index('or')
    exporte('etoile',p,10)

# ───────────── Boss ─────────────
def boss():
    # 1. Roc le Grognon : une tête de pierre fissurée de lave
    def fiss(n,e,s):
        d=noise.voronoi(n*e+Vector((s,s*2,0)))[0]; return d[1]-d[0]
    def tete(n):
        a=1+.16*noise.fractal(n*1.3+Vector((9,2,4)),1,2.1,4)+.05*noise.fractal(n*5,1,2,3)
        for sy in (1,-1):
            d=Vector((-.8,.4*sy,.22)).normalized(); t=(n-d).length/.36; a-=.3*max(0,1-t*t)
            d=Vector((-.8,.42*sy,.62)).normalized(); t=(n-d).length/.4; a+=.26*max(0,1-t*t)
            d=Vector((-.1,.75*sy,.75)).normalized(); t=(n-d).length/.3; a+=.75*max(0,1-t)
        d=Vector((-.95,0,.0)).normalized(); t=(n-d).length/.24; a+=.2*max(0,1-t*t)
        t=max(0,1-((n.z+.5)/.17)**2)*max(0,1-(n.y/.68)**4)*(1 if n.x<-.1 else 0); a-=.3*t
        f=fiss(n,2.3,1); a-=.07*max(0,1-f/.09); return a
    def cl(v,n,nm,c,em):
        d=v.normalized()/1; f=fiss(d,2.3,1); q=noise.fractal(v*3,1,2,4)*.5+.5
        if nm=='roc2': f=fiss(d,2.3,1)
        bouche=abs(d.z+.5)<.13 and abs(d.y)<.6 and d.x<-.1
        if f<.05 or (bouche and v.length<.86): return (rgb('#ff5a12'),3.4)
        k=.55+.7*q; b=rgb('#8a5f52');
        if f<.1: return ([b[0]*k+.35,b[1]*k*.6+.04,b[2]*k*.5],.25)
        return ([b[0]*k,b[1]*k,b[2]*k],0)
    p=Piece(); p.boule((0,0,0),1,'roc2',6,f=lambda c:tete(c.normalized())); exporte('roc',p,70,28,1,cl,.6)
    p=Piece(); p.boule((0,0,0),1,'roc2',5,f=lambda c:1+.25*noise.fractal(c.normalized()*1.4,1,2.1,4)-.08*max(0,1-fiss(c.normalized(),1.8,1)/.1))
    def cp(v,n,nm,c,em):
        f=fiss(v.normalized(),1.8,1); q=noise.fractal(v*3,1,2,4)*.5+.5; b=rgb('#8a5f52'); k=.55+.7*q
        return (rgb('#ff5a12'),3) if f<.05 else ([b[0]*k,b[1]*k,b[2]*k],0)
    exporte('poing',p,70,28,1,cp,.6)
    p=Piece(); p.boule((0,0,0),1,'oeilB',3); p.boule((-.62,0,0),(.48,.58,.58),'jaune',3); p.boule((-.9,0,0),(.24,.3,.42),'noir',3); p.boule((-1.0,.16,.2),(.1,.1,.1),'blancL',2); exporte('oeil',p,60,16)
    p=Piece(); p.boule((0,0,0),1.12,'roc2',3,f=lambda c:1 if c.z>.0 else .8); exporte('paupiere',p,60,16)
    # 2. Reine Méduse
    p=Piece(); prof=[(1.0-1.0*(1-math.cos(t))*.92,math.sin(t)*1.12) for t in (.12,.3,.5,.72,.95,1.18,1.4,1.57)]
    R=[(0,0,z,r,r) for z,r in prof]+[(0,0,-.02,1.2,1.2),(0,0,-.1,1.22,1.22),(0,0,-.16,1.1,1.1),(0,0,-.05,.8,.8),(0,0,.2,.4,.4)]
    p.coque(R,['gelee']*7+['rose','rose','rose','gelee2','gelee2'],48,True,'z')
    for v in p.bm.verts:
        a=math.atan2(v.co.y,v.co.x); r=math.hypot(v.co.x,v.co.y)
        if v.co.z<.02 and r>.9: v.co.z+=.09*math.cos(a*12); v.co.x*=1+.03*math.cos(a*12); v.co.y*=1+.03*math.cos(a*12)
    for i in range(9): a=i*2*PI/9; t=.75; p.boule((1.12*math.sin(t)*math.cos(a)*.98,1.12*math.sin(t)*math.sin(a)*.98,1-(1-math.cos(t))*.92),(.13,.13,.08),'cyan',2)
    for i in range(5): a=i*2*PI/5+.5; p.cone((.2*math.cos(a),.2*math.sin(a),.95),(.36*math.cos(a),.36*math.sin(a),1.42),.09,.02,'or',10); p.boule((.37*math.cos(a),.37*math.sin(a),1.45),.07,'cristal',2)
    p.tore((0,0,.97),.27,.06,'or','z',30,10); exporte('meduse',p,50)
    p=Piece(); p.boule((0,0,0),(.8,.8,1),'gelee2',2); p.tore((0,0,.1),.74,.16,'rose','z',18,8); exporte('tentacule',p,60,16)
    # 3. Krabulon, le crabe des glaces
    p=Piece(); p.boule((0,0,0),(1.0,1.35,.72),'glace2',4,f=lambda c:1+.05*noise.fractal(c*2.2,1,2,3)); p.boule((.05,0,-.12),(1.02,1.36,.55),'robot2',3); p.tore((0,0,-.05),1.1,.1,'or','z',44,10)
    for i in range(11): a=-1.9+i*.38; p.cone((.55*math.cos(a)+.1,1.0*math.sin(a),.42),(.95*math.cos(a)+.2,1.5*math.sin(a),1.0+.15*math.cos(i*2)),.2,.015,'glace',6)
    p.pave((-.92,0,-.2),(.25,.95,.22),'noir',.06)
    for i in range(6): p.cone((-1.02,-.38+.152*i,-.12),(-1.04,-.38+.152*i,-.3),.06,.01,'dent',8)
    p.cone((-.6,.42,.5),(-.85,.5,1.0),.1,.08,'fonte',12,True); exporte('crabe',p,40)
    def pince(nom,s):
        p=Piece(); p.coque([(.55,0,0,.2,.22),(.3,0,0,.36,.32,2.4),(-.2,0,.12*s,.42,.3,2.4),(-.8,0,.22*s,.3,.22),(-1.35,0,.1*s,.13,.1),(-1.6,0,-.06*s,.02,.02)],['fonte','glace2','glace2','glace','gel'],22)
        for k in range(4): p.cone((-.35-.27*k,0,-.02*s),(-.38-.27*k,0,-.2*s),.09,.01,'gel',7)
        exporte(nom,p,40)
    pince('pinceH',1); pince('pinceB',-1)
    p=Piece(); p.coque([(0,0,.12,.1,.1),(0,0,0,.17,.17),(0,0,-.9,.12,.12),(0,0,-1.0,.14,.14)],['fonte','glace2','fonte'],12,True,'z'); exporte('patte',p,40,20)
    # 4. Volcanor, le serpent de lave
    def ecaille(v,n,nm,c,em):
        if nm not in('magma','magma2'): return None
        f=fiss(v,3.2,3); q=noise.fractal(v*4,1,2,3)*.5+.5; b=rgb('#6b2a1c' if nm=='magma' else '#2e1512'); k=.6+.8*q
        return (rgb('#ff6a10'),3.2) if f<.045 else ([b[0]*k,b[1]*k,b[2]*k],0)
    def dense(p):
        bmesh.ops.subdivide_edges(p.bm,edges=p.bm.edges[:],cuts=1,use_grid_fill=True)
    p=Piece(); p.coque([(-1.75,0,.1,.12,.08),(-1.65,0,.14,.34,.2,2.6),(-1.2,0,.2,.46,.3,2.6),(-.6,0,.32,.62,.42,2.4),(0,0,.34,.78,.56,2.4),(.55,0,.24,.74,.58),(1.0,0,.1,.55,.5)],['magma'],36); dense(p)
    p.boule((-.45,.5,.5),(.24,.14,.18),'jaune',3,True); p.boule((-.53,.6,.5),(.06,.05,.14),'noir',2,True); p.pave((-.45,.5,.72),(.62,.3,.12),'magma2',.04,(.3,.28,0),True)
    p.cone((.1,.45,.72),(.95,.75,1.35),.2,.09,'os',14,True); p.cone((.95,.75,1.35),(1.5,.7,1.4),.09,.01,'os',14,True)
    for k in range(5): p.cone((-1.55+.27*k,.3+.055*k,.02),(-1.57+.27*k,.32+.055*k,-.26),.075,.008,'dent',9,True)
    p.boule((-1.6,.14,.3),(.07,.05,.05),'lave',2,True); [p.cone((-.1+.35*k,0,.82-.06*k),(.18+.35*k,0,1.25-.08*k),.16,.01,'lave',7) for k in range(3)]; exporte('serpent',p,45,28,1,ecaille,.6)
    p=Piece(); p.coque([(-1.45,0,-.1,.2,.06),(-1.3,0,-.14,.34,.12,2.4),(-.6,0,-.18,.5,.18,2.4),(.2,0,-.12,.6,.22),(.6,0,0,.4,.2)],'magma2',28); dense(p)
    for k in range(4): p.cone((-1.35+.28*k,.24+.055*k,-.06),(-1.36+.28*k,.25+.055*k,.18),.065,.008,'dent',9,True)
    p.coque([(-1.0,0,-.03,.1,.03),(-.6,0,-.02,.22,.04),(.1,0,-.02,.2,.04)],'lave',14); exporte('machoire',p,45,24,1,ecaille,.6)
    p=Piece(); p.coque([(-.62,0,0,.4,.4),(-.45,0,0,.72,.7),(0,0,0,.84,.8),(.45,0,0,.72,.7),(.62,0,0,.4,.4)],'magma',28); dense(p)
    p.cone((.0,0,.66),(.35,0,1.3),.24,.012,'lave',8); p.cone((0,.6,.35),(.3,1.05,.7),.15,.01,'os',9,True); exporte('anneau',p,45,24,1,ecaille,.6)
    # 5. Maxitron, le vaisseau-robot géant
    p=Piece(); p.boule((0,0,0),(1.25,1.2,1.12),'robot',4)
    p.tore((.15,0,0),1.24,.13,'alerte','x',60,12); p.tore((.45,0,0),1.14,.11,'robot2','x',56,12)
    p.boule((-.32,0,.22),(1.0,.98,.5),'noir',4); p.tore((-.42,0,.22),.02,.01,'fonte','x',8,6)
    p.pave((-.98,0,-.5),(.5,1.0,.3),'robot2',.08); [p.pave((-1.23,-.36+.144*i,-.5),(.06,.07,.2),'orange',.015) for i in range(6)]
    p.pave((-.72,.55,.74),(.7,.62,.16),'fonte',.05,(.34,-.3,0),True); p.cone((0,.9,.75),(.25,1.35,1.5),.2,.05,'acier',14,True); p.boule((.25,1.36,1.55),.12,'rougeL',2,True)
    p.pave((.1,0,1.1),(1.1,.28,.3),'alerte',.08); [p.pave((-.25+.3*i,0,1.28),(.14,.2,.1),'rougeL',.02) for i in range(4)]
    for a in range(10): t=a*PI/5; p.pave((.75,math.cos(t)*1.0,math.sin(t)*.95),(.5,.22,.22),'robot2',.04,(t,0,0))
    q=len(p.bm.verts); p.tuyere(0,.42,0,.36,'orange',True); p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[q:]: v.co.x=1.25-v.co.x
    exporte('maxitron',p,40)
    p=Piece(); p.boule((0,0,0),.52,'robot2',3); p.tore((0,0,0),.54,.08,'alerte','y',32,10); p.coque([(-1.5,0,0,.16,.16),(-1.47,0,0,.26,.26),(-1.2,0,0,.26,.26),(-1.17,0,0,.18,.18),(-.45,0,0,.2,.2),(-.4,0,0,.34,.34),(-.2,0,0,.34,.34)],['fonte','acier','fonte','robot','acier','acier'],24); p.boule((-1.48,0,0),.14,'rougeL',2)
    p.pave((.25,0,0),(.7,.5,.5),'robot',.08); exporte('tourelle',p,40)
    # Morceaux de station pour le décor du dernier monde
    p=Piece(); rnd=random.Random(8); p.pave((0,0,0),(3,1.2,1.2),'robot2',.08)
    for i in range(46):
        x=rnd.uniform(-1.4,1.4); s=rnd.choice((1,-1)); t=(rnd.uniform(.1,.5),rnd.uniform(.1,.3),rnd.uniform(.05,.35))
        if rnd.random()<.6: p.pave((x,rnd.uniform(-.5,.5),.6*s),t,'robot' if rnd.random()<.5 else 'fonte',.02)
        else: p.pave((x,.6*s,rnd.uniform(-.5,.5)),(t[0],t[2],t[1]),'robot' if rnd.random()<.5 else 'fonte',.02)
    for i in range(26): p.pave((rnd.uniform(-1.4,1.4),-.62,rnd.uniform(-.5,.5)),(.09,.03,.04),rnd.choice(('orange','cyan','jaune')),0)
    exporte('station',p,30,24)

CHOIX=[faucon,titan,eclair,comete,dragon,lambda:rocher('roc1',1,5,12),lambda:rocher('roc2',2,5,10,.36),lambda:rocher('roc3',3,4,6,.4),lambda:rocher('roc4',4,4,8,.3),drone,flecheur,canonnier,mine,cargo,bebemeduse,comgel,objets,boss]
for f in CHOIX: f()
t='// Modèles 3D originaux, fabriqués par sources/modeles.py : [début, sommets, indices, échelle]\nwindow.MODELES='+json.dumps({'table':SORTIE,'bin':base64.b64encode(bytes(BIN)).decode()},separators=(',',':'))+';\n'
open(sys.argv[1],'w').write(t); print(len(t)//1024,'Ko')

# Bande originale de Mission Espace, composée et synthétisée ici.  python musique.py <piste> <dossier de sortie>
# Un même thème (THEME) revient dans chaque monde, transposé et réorchestré. Les deux hymnes sont dans le domaine public.
import sys, json
from son_base import *
import pyloudnorm
MIN=[0,2,3,5,7,8,10]
def deg(s): # '1', '5+', '7#', '3-' : degré de la gamme mineure, octave, altération
    n=int(s[0])-1; return MIN[n]+12*(s.count('+')-s.count('-'))+s.count('#')-s.count('b')
THEME=[('1',1.5),('5',.5),('5',1),('4',.5),('3',.5),('3',1.5),('4',.5),('3',1),('1',1),('7-',1.5),('3',.5),('5',1.5),('4',.5),('4',3),('5',.5),('6',.5),
       ('1',1.5),('5',.5),('1+',1),('7',.5),('5',.5),('6',1.5),('5',.5),('3',1),('6',1),('5',1),('4',.5),('3',.5),('4',1),('2',1),('2',1),('7#-',1),('2',1),('5',1)]
ACC=[[('1','3','5')],[('6-','1','3')],[('3-','5-','7-')],[('7-','2','4')],[('1','3','5')],[('6-','1','3')],[('4-','6-','1')],[('5-','7#-','2')]]
class Piste:
    def __init__(s,bpm,mes,tps=4): s.b=60/bpm; s.tps=tps; s.n=int(round(mes*tps*s.b*SR)); s.bus={k:np.zeros((s.n,2)) for k in ('bat','bas','nap','arp','sol')}; s.kick=np.zeros(s.n); s.mes=mes
    def met(s,bus,t,x): # t en temps ; la fin déborde sur le début : la boucle est parfaite
        i=int(round(t*s.b*SR))%s.n; k=(np.arange(len(x))+i)%s.n; 
        if len(x)<=s.n: s.bus[bus][k]+=x
        else: np.add.at(s.bus[bus],k,x)
    def gc(s,t,v=1,**k):
        s.met('bat',t,caisse(v,**k)); i=int(round(t*s.b*SR)); n=int(.26*SR); e=(1-np.arange(n)/n)**1.6*min(1,v); k=(np.arange(n)+i)%s.n; s.kick[k]=np.maximum(s.kick[k],e)
    def melodie(s,bus,t,notes,ton,f,oct=0,**k):
        prec=None
        for d,l in notes:
            if d is not None: m=ton+12*oct+(deg(d) if isinstance(d,str) else d); s.met(bus,t,f(m,l*s.b*.94,prec=prec,**k) if f is solo else f(m,l*s.b*.94,**k)); prec=m
            t+=l
    def fini(s,nom,dossier,duck=.62,niv=(-15,-17.5,-23.5,-22,-16),rev=(.5,.5,.35,.42),delai=.75,lufs=-15.5,taille=2.4):
        B=s.bus
        for k,c in zip(B,niv): # équilibre : chaque famille est ramenée à un niveau fixe, mesuré là où elle joue
            e=np.sqrt(np.convolve((B[k]**2).mean(1)[::64],np.ones(140)/140,'same')); a=e[e>e.max()*.12]; B[k]*=10**(c/20)/max(np.sqrt((a**2).mean()),1e-6)
        d=(1-duck*s.kick)[:,None]; B['bas']*=(1-.8*duck*s.kick)[:,None]; B['nap']*=d; B['arp']*=(.35+.65*d)
        e=int(delai*s.b*SR)
        for k,g in (('arp',.34),('sol',.26)):
            y=B[k].copy(); w=B[k]
            for r in range(1,4): w=np.roll(w[:,::-1],e,0)*(g if r>1 else g*1.2); y+=w
            B[k]=y
        niv=' '.join(f'{k}:{20*np.log10(np.sqrt((v**2).mean())+1e-6):.0f}' for k,v in B.items())
        env_=conv_circ(B['nap']*rev[0]+B['arp']*rev[1]+B['sol']*rev[3]+B['bat']*rev[2]*.35,reverb_ir(taille))
        x=B['bat']*1.0+B['bas']*.8+B['nap']*1.15+B['arp']*.85+B['sol']*1.05+env_*.62
        F=np.fft.rfft(x,axis=0); q=np.fft.rfftfreq(s.n,1/SR); F*=((q/28)**4/(1+(q/28)**4)*(1+1.1*(q/3600)**2/(1+(q/3600)**2)))[:,None]; x=np.fft.irfft(F,s.n,axis=0)
        m=pyloudnorm.Meter(SR); x*=10**((lufs-m.integrated_loudness(x))/20); x=np.tanh(x*1.05)/1.02; x=limite(x,.84,.0009); l=m.integrated_loudness(x)
        p=int(.1*SR); y=np.concatenate([x[-p:],x,x[:p]]); b=mp3(y,96)
        open(f'{dossier}/musique-{nom}.js','w').write(f'// Musique originale (sources/musique.py). MP3 en base64, boucle parfaite : [début, fin] en secondes.\n(window.MUSIQUES=window.MUSIQUES||{{}}).{nom}='+json.dumps({'b':[.1,round(.1+s.n/SR,6)],'s':b},separators=(',',':'))+';\n')
        print(f'{nom:12s} {s.n/SR:5.1f} s  {l:6.1f} LUFS  crête {np.abs(x).max():.2f}  {len(b)//1024} Ko  {niv}',flush=True)
def accords(ton,i,o=0): return [ton+12*o+deg(d) for d in ACC[i%8][0]]
def rythme(P,m0,m1,gc,cl,ch,co=(),v=1,cls=claire):
    for m in range(m0,m1):
        for t in gc: P.gc(m*4+t,v)
        for t in cl: P.met('bat',m*4+t,cls(v))
        for t in ch: P.met('bat',m*4+t,cymb(v*(.9 if t%1==0 else .6)))
        for t in co: P.met('bat',m*4+t,cymb(v*.6,True))
def roulement(P,t,n=8,pas=.25):
    for i in range(n): P.met('bat',t+i*pas,claire(.35+.6*i/n))
croches=[i/2 for i in range(8)]; doubles=[i/4 for i in range(16)]

def glas(m,d,v=1): a=pince(m,d,v,1.2,0,'carre')*1.5; b=cloche(m+12,d,v*.7); n=min(len(a),len(b)); b[:n]+=a[:n]; return b
def accueil():
    P=Piste(96,16); T=57
    for m in range(16):
        a=accords(T,[1,3,0,2,1,3,6,7][m%8]); P.met('nap',m*4,nappe([a[0]-12]+a+[a[0]+12],4*P.b,1.1,1300 if m<8 else 2100)); P.met('bas',m*4,basse(a[0]-12,3.6*P.b,.6,.4,1.2))
        for i in range(16): P.met('arp',m*4+i/4,pince((a+[a[0]+12])[[0,1,2,3,2,1,2,3][i%8]]+12,.2,.5+.25*(i%4==0),.5,.6*np.sin(i)))
        if m%2==0: P.met('arp',m*4+2,cloche(a[2]+24,1.4,.55,-.4))
    P.melodie('sol',0,THEME,T,cloche,1,v=.85,ind=1.4); P.melodie('sol',32,THEME,T,solo,1,v=.8,fc=2600)
    for m in range(8,16):
        for t in (0,2.5): P.gc(m*4+t,.75)
        P.met('bat',m*4+2,clap(.6)); [P.met('bat',m*4+t,cymb(.5)) for t in croches]
    P.met('bat',32,crash(.8)); P.met('bat',28,montee(4*P.b,.5)); P.fini('accueil','%s'%D,.4,lufs=-17.5,taille=3.4)
def monde1(): # Ceinture d'astéroïdes : héroïque, synthés des années 80
    P=Piste(126,32); T=52
    for m in range(32):
        a=accords(T,m); r=a[0]-12 if a[0]>50 else a[0]; s=m//8
        for t in croches: P.met('bas',m*4+t,basse(r+(12 if t in(1.5,3.5) else 0),.42*P.b,.95,.7+.3*(s%2)))
        P.met('nap',m*4,nappe([x+12 for x in a],4*P.b,1.,1200+500*s))
        for i in range(16): P.met('arp',m*4+i/4,pince(a[[0,2,1,2][i%4]]+24+(12 if i%8==6 else 0),.2,.42+.3*(i%4==0),.55+.2*s,.5*(-1)**i))
    rythme(P,0,32,(0,1,2,3),(1,3),croches,(.5,1.5,2.5,3.5)); rythme(P,8,32,(2.75,),(),doubles,v=.7)
    P.melodie('sol',32,THEME,T,solo,2); P.melodie('sol',96,THEME,T,solo,2); P.melodie('sol',96,THEME,T,lambda m,d,v=1:cuivre([m,m-12],d,v),1,v=.9)
    for i,(d,l,t) in enumerate((('1+',1,0),('7',.5,1.5),('5',1.5,2),('3+',1,4),('2+',.5,5.5),('1+',1.5,6),('5',1,8),('7',.5,9.5),('1+',1.5,10),('2+',3,12))*2): P.met('sol',64+(16 if i>9 else 0)+t,cuivre([T+24+deg(d),T+12+deg(d)],l*P.b,.9))
    for b in (0,8,16,24): P.met('bat',b*4,crash()); roulement(P,(b+7)*4+2); P.met('bat',(b+6)*4,montee(8*P.b,.5))
    P.fini('monde1',D)
def monde2(): # Nébuleuse : rêveur, cloches et rythme cassé
    P=Piste(108,24); T=54
    pr=[0,5-4,3,2]
    for m in range(24):
        a=accords(T,[0,2,1,3,0,2,6,7][m%8]); P.met('nap',m*4,nappe([x+12 for x in a]+[a[0]+26],4*P.b,1.3,1700,.7,m>=8)); P.met('nap',m*4,nappe([a[0],a[2]],4*P.b,.8,700,.5))
        for t,l in ((0,1.4),(1.5,.5),(2.75,.9)): P.met('bas',m*4+t,basse(a[0]-(12 if a[0]>48 else 0),l*P.b,.85,.45,1.3))
        for i in range(12): P.met('arp',m*4+i/3,cloche((a+[a[1]+12,a[2]+12,a[0]+24])[[0,2,4,1,3,5,2,4,3,1,5,2][i]]+12,.8,.42,.8*np.sin(i*1.7),1.6))
    rythme(P,0,24,(0,1.75,2.5),(1,3),croches,(3.5,),.85,clap); rythme(P,8,24,(),(2.25,),doubles,v=.45)
    P.melodie('sol',32,THEME,T,lambda m,d,v=1:cloche(m,d*1.4,v,0,1.1,2),1,v=1.1); P.melodie('sol',64,THEME,T,solo,1,v=.85,fc=2300); P.melodie('sol',64.02,THEME,T,lambda m,d,v=1:cloche(m,d*1.4,v,0,1.1,2),2,v=.55)
    for b in (0,8,16): P.met('bat',b*4,crash(.7)); P.met('bat',(b+7)*4,montee(4*P.b,.45))
    P.fini('monde2',D,.5,rev=(.7,.7,.4,.6),taille=3.6)
def monde3(): # Planète de glace : vif et cristallin
    P=Piste(134,32); T=57
    for m in range(32):
        a=accords(T,[0,1,6,7,0,2,1,3][m%8]); s=m//8; r=a[0]-24
        for t in (0,.75,1.5,2,2.75,3.5): P.met('bas',m*4+t,basse(r+12*(t in(1.5,3.5)),.5*P.b,.95,.6))
        P.met('nap',m*4,nappe(a+[a[1]+12],4*P.b,1.1,2300,.12))
        for i in range(8): P.met('arp',m*4+i/2,cloche((a+[a[0]+12])[[0,2,3,1,2,3,0,2][i]]+24,.5,.62,.6*(-1)**i,1.8,2)); P.met('arp',m*4+i/2+.25,pince((a+[a[0]+12])[[3,1,2,0][i%4]]+12,.15,.4,.9,-.4*(-1)**i,'carre'))
    rythme(P,0,32,(0,2,2.5),(1,3),doubles,(1.5,3.5)); rythme(P,16,32,(1.25,),(3.75,),(),v=.6)
    P.melodie('sol',32,[(d,l) for d,l in THEME],T,glas,1); P.melodie('sol',96,THEME,T,solo,1,v=.95)
    ri=[('5+',.5),('1+',.5),('3+',.5),('1+',.5),('5',1),('1+',1),('4+',.5),('1+',.5),('3+',.5),('1+',.5),('6',1),('1+',1)]; [P.melodie('sol',64+8*i,ri,T,solo,0,v=.8,fc=5200) for i in range(4)]
    for b in (0,8,16,24): P.met('bat',b*4,crash(.9)); roulement(P,(b+7)*4+3,4); P.met('bat',(b+7)*4,montee(4*P.b,.5))
    P.fini('monde3',D,.5,taille=2.8)
def monde4(): # Soleil : lourd et brûlant
    P=Piste(140,32); T=48
    for m in range(32):
        q=[0,0,1,3,0,0,6,7][m%8]; a=accords(T,q); s=m//8; r=a[0]-(12 if a[0]>47 else 0)
        for t in (0,.5,.75,1,1.5,2,2.5,2.75,3,3.5): P.met('bas',m*4+t,basse(r+(1 if t==3.5 and m%2 and q==0 else 0),.24*P.b,1,.9,2.6))
        P.met('nap',m*4,nappe([x+12 for x in a],4*P.b,1.2,1100+400*s,.2,s%2==1))
        for t in ((0,1.5,3) if m%2==0 else (0,.75,1.5,2.5)): P.met('sol',m*4+t,cuivre([a[0],a[2],a[0]+12],.45*P.b,.72))
        for i in range(16): P.met('arp',m*4+i/4,pince(a[[0,0,2,1][i%4]]+12,.12,.38+.25*(i%3==0),.8,.5*np.sin(i*2.1)))
        for t,n in ((0,38),(1.5,38),(2,43),(3,36),(3.5,41)): P.met('bat',m*4+t,tom(n,.55,(n-39)/6))
    rythme(P,0,32,(0,1.5,2),(1,3),croches,(.5,2.5)); rythme(P,8,32,(2.75,),(),doubles,v=.5)
    P.melodie('sol',32,THEME,T,lambda m,d,v=1:cuivre([m,m+12],d,v),1,v=1.15); P.melodie('sol',96,THEME,T,lambda m,d,v=1:cuivre([m,m+12],d,v),1,v=1.); P.melodie('sol',96,THEME,T,solo,2,v=.8)
    for b in (0,8,16,24): P.met('bat',b*4,crash()); roulement(P,(b+7)*4+2); 
    P.fini('monde4',D,.45)
def monde5(): # Usine des robots : mécanique, basse acide
    P=Piste(130,32); T=50
    ac=[0,0,12,0,3,0,10,12,0,0,7,0,12,3,10,7]
    for m in range(32):
        a=accords(T,[0,0,1,1,6,6,7,7][m%8] if m//8%2==0 else m); s=m//8; r=a[0]-(12 if a[0]>47 else 0); k=.25+.75*(np.sin(m/32*2*np.pi-1.2)*.5+.5)
        for i in range(16):
            x=ac[i]; P.met('bas',m*4+i/4,basse(r+x,.2*P.b,.75+.25*(i%4==0),k*1.7,2.4)*.85)
        P.met('nap',m*4,nappe([z+12 for z in a],4*P.b,.95,900+500*s,.05))
        for t in (.5,1.5,2.5,3.5): P.met('arp',m*4+t,pince(a[1]+24,.12,.7,1.1,.3,'carre')+pince(a[2]+24,.12,.6,1.1,-.3,'carre'))
        for t in (.75,2.25,3.25): 
            n=int(.13*SR); w=np.arange(n)/SR; P.met('bat',m*4+t,st(np.sin(2*np.pi*(830+60*(t>2))*w+3*np.sin(2*np.pi*1310*w))*np.exp(-w*38)*.22,.6*np.sign(t-2)))
    rythme(P,0,32,(0,1,2,3),(1,3),doubles,(.5,1.5,2.5,3.5),1,clap)
    P.melodie('sol',32,THEME,T,solo,1,v=1.,fc=6000); P.melodie('sol',96,THEME,T,solo,2,v=.85); P.melodie('sol',96,THEME,T,lambda m,d,v=1:cuivre([m],d,v),1,v=1.)
    ri=[('1',.5),('1',.5),('3',.5),('1',.5),('5b',.5),('4',.5),('3',.5),('7-',.5)]; [P.melodie('sol',64+4*i,ri,T,lambda m,d,v=1:pince(m,d,v,1.3,0,'carre')*1.4,1,v=.9) for i in range(8)]
    for b in (0,8,16,24): P.met('bat',b*4,crash()); roulement(P,(b+7)*4+2); P.met('bat',(b+6)*4,montee(8*P.b,.5))
    P.fini('monde5',D,.7)
def boss():
    P=Piste(152,32); T=48
    for m in range(32):
        q=[0,0,1,1,6,6,7,7][m%8] if m<16 else m; a=accords(T,q); s=m//8; r=a[0]-(12 if a[0]>47 else 0)
        for i in range(8): P.met('bas',m*4+i/2,basse(r+(12 if i==3 else 1 if i==7 and s%2==0 else 0),.4*P.b,1,1.,2.8))
        for t in (0,.75,1.5,2.5,3.25): P.met('arp',m*4+t,cuivre([a[0]+12,a[1]+12,a[2]+12],.22*P.b,.8))
        P.met('nap',m*4,nappe([a[0]+12,a[2]+12,a[0]+24],4*P.b,1.35,1900,.08,True))
        if s%2: [P.met('arp',m*4+i/4,pince(a[[0,1,2,1][i%4]]+24,.12,.5,.9,.5*(-1)**i)) for i in range(16)]
    rythme(P,0,32,(0,.5,2,2.75),(1,3),croches,(3.5,)); rythme(P,8,32,(1.75,),(3.75,),doubles,v=.6)
    al=[('1+',.5),('1+',.5),('2b+',.5),('1+',.5),('7#',1),('5',1)]; [P.melodie('sol',4*i,al,T+[0,0,-4+4,0,5,5,7,7][i],solo,1,v=.8,fc=5600) for i in range(8)]
    P.melodie('sol',64,THEME,T,lambda m,d,v=1:cuivre([m,m+12],d,v),1,v=1.2); P.melodie('sol',96,THEME,T,solo,2); P.melodie('sol',96,THEME,T,lambda m,d,v=1:cuivre([m,m-12],d,v),1,v=1.1)
    for b in (0,8,16,24): P.met('bat',b*4,crash()); roulement(P,(b+7)*4,16)
    P.fini('boss',D,.45,lufs=-14.8)
def hymne(nom,bpm,tps,leve,mes,acc,rep,ton):
    P=Piste(bpm,len(mes)*rep,tps); L=len(mes)*tps; H=leve
    for r in range(rep):
        o=r*L; P.melodie('sol',o-sum(l for _,l in H),H,ton,lambda m,d,v=1:cuivre([m,m+12] if r else [m],d,v),0,v=1.2); t=o
        for i,b in enumerate(mes):
            P.melodie('sol',t,b,ton,lambda m,d,v=1:cuivre([m,m+12] if r else [m],d,v),0,v=1.2)
            if r: P.melodie('sol',t,b,ton,solo,1,v=.55)
            ac=acc[i]; c=tps/len(ac)
            for j,(rt,q) in enumerate(ac):
                z=[rt,rt+(3 if q=='m' else 4),rt+7]; P.met('nap',t+j*c,nappe([ton+x for x in z],c*P.b,1.25,2000,.06))
                for k in range(int(c)):
                    P.met('bas',t+j*c+k,basse(ton-24+rt+(7 if k%2 else 0)-(12 if rt>7 else 0)+(12 if ton-24+rt<28 else 0),.6*P.b,.9,.5,1.4)); [P.met('arp',t+j*c+k+.5,pince(ton+x+12,.2,.45,.8,.3)) for x in z]
            for k in range(tps):
                if tps==4 and k%2==0 or tps==3 and k==0: P.gc(t+k,.95)
                else: P.met('bat',t+k,claire(.75))
                P.met('bat',t+k,cymb(.6)); P.met('bat',t+k+.5,cymb(.4))
            if tps==4: [P.met('bat',t+3+x,claire(.35)) for x in (.25,.5,.75)]
            t+=tps
        P.met('bat',o,crash())
    P.fini(nom,D,.25)
def marseillaise(): # Couplet, sol majeur (demi-tons depuis sol)
    D_,E,Fd,G,A,B,C,Dh=-5,-3,-1,0,2,4,5,7
    M=[[(G,1),(G,1),(A,1),(A,1)],[(Dh,1.5),(B,.5),(G,.75),(G,.25),(B,.75),(G,.25)],[(E,1),(C,2),(A,.75),(Fd,.25)],[(G,2),(None,1),(G,.75),(A,.25)],[(B,1),(B,1),(B,1),(C,.75),(B,.25)],[(B,1),(A,1),(None,1),(A,.75),(B,.25)],[(C,1),(C,1),(C,1),(Dh,.75),(C,.25)],[(B,2),(None,1),(Dh,.75),(Dh,.25)],[(Dh,1),(B,.75),(G,.25),(Dh,1),(B,.75),(G,.25)],[(D_,3),(None,1)]]
    AC=[[(0,'M'),(7,'M')],[(0,'M')],[(5,'M'),(7,'M')],[(0,'M')],[(0,'M')],[(7,'M')],[(2,'m'),(7,'M')],[(0,'M')],[(0,'M')],[(7,'M')]]
    hymne('marseillaise',116,4,[(D_,.25),(D_,.75),(D_,.25)],M,AC,3,67)
def usa(): # The Star-Spangled Banner, do majeur
    c,d,e,f,fs,g,a,b=0,2,4,5,6,7,9,11; o=12; p=[(g,.75),(e,.25)]
    A=[[(c,1),(e,1),(g,1)],[(c+o,2),(e+o,.75),(d+o,.25)],[(c+o,1),(e,1),(fs,1)],[(g,2),(g,.5),(g,.5)],[(e+o,1.5),(d+o,.5),(c+o,1)],[(b,2),(a,.75),(b,.25)],[(c+o,1),(c+o,1),(g,1)]]
    M=A+[[(e,1),(c,1)]+p]+A+[[(e,1),(c,1),(e+o,.5),(e+o,.5)],[(e+o,1),(f+o,1),(g+o,1)],[(g+o,2),(f+o,.5),(e+o,.5)],[(d+o,1),(e+o,1),(f+o,1)],[(f+o,2),(f+o,1)],[(e+o,1.5),(d+o,.5),(c+o,1)],[(b,2),(a,.75),(b,.25)],[(c+o,1),(e,1),(fs,1)],[(g,2),(g,1)],[(c+o,1),(c+o,1),(c+o,.5),(b,.5)],[(a,1),(a,1),(a,1)],[(d+o,1),(f+o,.5),(e+o,.5),(d+o,.5),(c+o,.5)],[(c+o,1),(b,1),(g,.5),(g,.5)],[(c+o,1.5),(d+o,.5),(e+o,.5),(f+o,.5)],[(g+o,2),(c+o,.5),(d+o,.5)],[(e+o,1.5),(f+o,.5),(d+o,1)],[(c+o,2),(None,1)]]
    C,G,F=[(0,'M')],[(7,'M')],[(5,'M')]; Q=[C,C,[(2,'M')],G,C,G,C,C]; AC=Q+Q+[C,C,G,G,C,G,[(2,'M')],G,C,F,[(2,'m')],G,C,C,G,C]
    hymne('usa',112,3,p,M,AC,1,60)
D=sys.argv[2]; globals()[sys.argv[1]]()

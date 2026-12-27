# Petit studio de synthèse : oscillateurs, filtres, instruments, réverbération. Sert à musique.py et sons.py.
import numpy as np, subprocess, base64, tempfile, os
from numba import njit
from scipy.signal import butter, sosfilt
SR=44100; rng=np.random.default_rng(7)
def hz(m): return 440*2**((m-69)/12)
TAB={}
def table(forme,nh):
    k=(forme,nh)
    if k not in TAB:
        t=np.arange(2048)/2048; s=np.zeros(2048)
        for h in range(1,nh+1):
            g=np.cos((h-1)*np.pi/(2*nh))**1.0
            if forme=='scie': s+=np.sin(2*np.pi*h*t)/h*g
            elif h%2: s+=np.sin(2*np.pi*h*t)/h*g
        TAB[k]=np.append(s/np.abs(s).max(),0); TAB[k][-1]=TAB[k][0]
    return TAB[k]
def osc(forme,f,n,ph=None,vib=0,vr=5.4,gliss=None):
    t=np.arange(n)/SR; f=np.full(n,float(f)) if np.isscalar(f) else f
    if gliss is not None: f=f*2**(gliss*np.exp(-t*28)/12)
    if vib: f=f*2**(vib/12*np.sin(2*np.pi*vr*t)*np.clip((t-.18)*4,0,1))
    p=np.cumsum(f)/SR+(rng.random() if ph is None else ph); 
    if forme=='sin': return np.sin(2*np.pi*p)
    tb=table(forme,max(1,min(180,int(16000/f.max())))); x=(p%1)*2048; i=x.astype(int); a=x-i; return tb[i]*(1-a)+tb[i+1]*a
@njit(cache=True)
def _svf(x,fc,q,mode):
    y=np.empty_like(x); a=b=0.0
    for i in range(len(x)):
        g=np.tan(np.pi*min(fc[i],18000.)/44100.); k=1/q; a1=1/(1+g*(g+k)); a2=g*a1; a3=g*a2
        v3=x[i]-b; v1=a1*a+a2*v3; v2=b+a2*a+a3*v3; a=2*v1-a; b=2*v2-b
        y[i]=v2 if mode==0 else (v1 if mode==1 else x[i]-k*v1-v2)
    return y
def svf(x,fc,q=.8,mode='pb'): return _svf(x.astype(np.float64),np.full(len(x),float(fc)) if np.isscalar(fc) else fc.astype(np.float64),q,{'pb':0,'bande':1,'ph':2}[mode])
def env(n,a,d,s,r,tenu): # attaque, chute, maintien, relâche (s) ; tenu = durée de la note en échantillons
    t=np.arange(n)/SR; e=np.where(t<a,t/max(a,1e-4),s+(1-s)*np.exp(-(t-a)/max(d,1e-4))); T=tenu/SR; k=np.exp(-(np.maximum(t-T,0))/max(r,1e-4)*4); return e*k
def bruit(n): return rng.standard_normal(n)*.35
# ── Instruments : renvoient (n,2)
def st(x,p=0.): return np.stack([x*np.cos((p+1)*np.pi/4),x*np.sin((p+1)*np.pi/4)],1)*1.0
def basse(m,d,v=1,bril=1.,sale=1.6):
    n=int((d+.12)*SR); h=int(d*SR); f=hz(m); x=osc('scie',f,n,0)*.6+osc('carre',f,n,0)*.35; e=env(n,.003,.16,.35,.1,h); x=svf(x,120+(900*bril)*env(n,.002,.12,.18,.1,h)*(.6+.4*v),1.4); x+=osc('sin',f,n,0)*.55
    return st(np.tanh(x*sale)*env(n,.003,.5,.75,.06,h)*v*.62)
def nappe(ms,d,v=1,fc=1500,att=.35,vowel=False):
    n=int((d+.9)*SR); h=int(d*SR); o=np.zeros((n,2)); t=np.arange(n)/SR
    for m in ms:
        for j,dt in enumerate((-.13,-.06,0,.07,.12)): o+=st(osc('scie',hz(m+dt),n),(j-2)*.42)
    lf=fc*(1+.28*np.sin(2*np.pi*.17*t+1)); o=np.stack([svf(o[:,c],lf,.7) for c in (0,1)],1)
    if vowel: o=np.stack([sum(svf(o[:,c],q,7,'bande')*g for q,g in ((640,1.),(1080,.7),(2650,.35))) for c in (0,1)],1)*1.5
    return o*env(n,att,3,.85,.5,h)[:,None]*v*.055
def pince(m,d,v=1,bril=1.,p=0,forme='scie'):
    n=int(max(d,.28)*SR)+3000; f=hz(m); x=osc(forme,f,n)*.6+osc(forme,f*2**(.09/12),n)*.5; t=np.arange(n)/SR; x=svf(x,250+5200*bril*np.exp(-t*13),1.1); return st(x*np.exp(-t*7.5)*np.clip(t*900,0,1)*v*.34,p)
def solo(m,d,v=1,prec=None,fc=4200,p=0):
    n=int((d+.16)*SR); h=int(d*SR); g=(prec-m) if prec is not None and abs(prec-m)<13 else None; o=np.zeros((n,2))
    for dt,pp in ((-.07,-.5),(.0,0),(.08,.5)): o+=st(osc('scie',hz(m+dt),n,None,.16,5.6,g),pp+p)
    o+=st(osc('carre',hz(m-12),n,None,.12,5.6,g),0)*.5; e=env(n,.012,.35,.72,.12,h); return np.stack([svf(o[:,c],900+fc*e,.9) for c in (0,1)],1)*e[:,None]*v*.17
def cuivre(ms,d,v=1,p=0):
    n=int((d+.18)*SR); h=int(d*SR); o=np.zeros((n,2)); e=env(n,.035,.3,.7,.12,h); 
    for m in ms:
        for dt,pp in ((-.05,-.6),(.05,.6)): o+=st(osc('scie',hz(m+dt),n,None,.08,5.2),pp+p)
    return np.stack([np.tanh(svf(o[:,c],300+3600*e**1.7*(.5+.5*v),.8)*.9) for c in (0,1)],1)*e[:,None]*v*.2
def cloche(m,d,v=1,p=0,ind=2.4,r=3.5):
    n=int(max(d,.9)*SR); t=np.arange(n)/SR; f=hz(m); md=np.sin(2*np.pi*f*r*t)*ind*np.exp(-t*7); x=np.sin(2*np.pi*f*t+md)*np.exp(-t*3.2)+.3*np.sin(2*np.pi*f*2.002*t)*np.exp(-t*5); return st(x*np.clip(t*1500,0,1)*v*.2,p)
# ── Percussions
def caisse(v=1,dur=.34,f0=175,f1=47):
    n=int(dur*SR); t=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-t*34); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5); x+=svf(bruit(n),3000,.7,'ph')*np.exp(-t*260)*.6; return st(np.tanh(x*1.7)*v*.8)*1.1
def claire(v=1):
    n=int(.28*SR); t=np.arange(n)/SR; x=svf(bruit(n),1900,.6,'bande')*np.exp(-t*17)*2.1+svf(bruit(n),6500,.7,'ph')*np.exp(-t*24)*.7+np.sin(2*np.pi*(185+90*np.exp(-t*60))*t)*np.exp(-t*24)*.7; return st(np.tanh(x*1.5)*v*.52)
def clap(v=1):
    n=int(.3*SR); t=np.arange(n)/SR; e=sum(np.exp(-np.maximum(t-o,0)*90)*(t>=o) for o in (0,.011,.022))+np.exp(-np.maximum(t-.03,0)*16)*(t>=.03)*.8; x=svf(bruit(n),1500,1.2,'bande')*e; return st(x*v*.8,.1)
def cymb(v=1,ouvert=False):
    n=int((.34 if ouvert else .07)*SR); t=np.arange(n)/SR; x=svf(bruit(n),8200,.8,'ph'); return st(x*np.exp(-t*(11 if ouvert else 62))*v*.42,.25)
def crash(v=1):
    n=int(2.2*SR); t=np.arange(n)/SR; a=svf(bruit(n),4200,.6,'ph'); b=svf(bruit(n),4800,.6,'ph'); return np.stack([a,b],1)*(np.exp(-t*2.1)*np.clip(t*400,0,1))[:,None]*v*.3
def tom(m,v=1,p=0):
    n=int(.5*SR); t=np.arange(n)/SR; f=hz(m)*(1+.7*np.exp(-t*24)); return st((np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*7.5)+svf(bruit(n),900,.8)*np.exp(-t*50))*v*.6,p)
def montee(d,v=1):
    n=int(d*SR); t=np.arange(n)/n; a=svf(bruit(n),300+7000*t**2.2,2.2,'bande'); b=svf(bruit(n),340+7000*t**2.2,2.2,'bande'); return np.stack([a,b],1)*(t**2)[:,None]*v*.5
# ── Mixage
def reverb_ir(s=2.2,clair=5200):
    n=int(s*SR); t=np.arange(n)/SR; o=[]
    for c in (0,1): x=rng.standard_normal(n)*np.exp(-t*6.2/s); x=sosfilt(butter(2,[220,clair],'band',fs=SR,output='sos'),x); x[:int(.012*SR)]=0; o.append(x/np.sqrt((x**2).sum()))
    return np.stack(o,1)
def conv_circ(x,ir):
    n=len(x); h=np.zeros((n,2)); 
    for i in range(0,len(ir),n): s=ir[i:i+n]; h[:len(s)]+=s
    return np.fft.irfft(np.fft.rfft(x,axis=0)*np.fft.rfft(h,axis=0),n,axis=0)
@njit(cache=True)
def limite(x,seuil,rel):
    g=1.0; n=len(x); la=220; o=np.empty_like(x)
    for i in range(n):
        p=0.0
        for j in (0,55,110,165,219):
            k=(i+j)%n; q=max(abs(x[k,0]),abs(x[k,1])); p=q if q>p else p
        c=min(1.0,seuil/max(p,1e-6)); g=min(c,g) if c<g else g+(c-g)*rel; g=max(g,.05); o[i,0]=x[i,0]*g; o[i,1]=x[i,1]*g
    return o
def mp3(x,debit,mono=False):
    p=np.clip(x,-1,1); p=(p*32767).astype(np.int16); 
    r=subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(SR),'-ac','1' if mono else '2','-i','-','-c:a','libmp3lame','-b:a',f'{debit}k','-f','mp3','-'],input=p.tobytes(),capture_output=True); assert r.returncode==0,r.stderr
    return base64.b64encode(r.stdout).decode()

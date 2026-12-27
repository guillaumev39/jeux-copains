# Bruitages de Mission Espace, tous synthétisés.  python sons.py ../sons.js
import sys, json
from son_base import *
def T(d): n=int(d*SR); return n,np.arange(n)/SR
def balai(f0,f1,d,k=18,forme='sin'):
    n,t=T(d); return osc(forme,f1+(f0-f1)*np.exp(-t*k),n,0),t
def fini(x,g=.8,att=.001):
    x=np.asarray(x,float); n=len(x); x*=np.clip(np.arange(n)/(att*SR),0,1); f=min(n,int(.012*SR)); x[-f:]*=np.linspace(1,0,f); return np.tanh(x/np.abs(x).max()*1.5)/np.tanh(1.5)*g
def boum(d,f,grave,dur,g):
    n,t=T(d); a=bruit(n)*3; x=svf(a,120+f*np.exp(-t*dur),.7)*np.exp(-t*dur*.55); s=np.sin(2*np.pi*np.cumsum(grave*(.45+1.3*np.exp(-t*13)))/SR)*np.exp(-t*dur*.6); c=svf(bruit(n),2600,.7,'ph')*np.exp(-t*55)*1.3
    cr=svf(bruit(n)*(rng.random(n)>.985)*9,1500,.9,'bande')*np.exp(-t*dur*.45)*.8; return fini(np.tanh((x*1.5+s*1.3+c+cr)*1.7),g)
S={}
for i,(a,b,q) in enumerate(((2100,420,'scie'),(1500,240,'carre'),(2900,700,'scie'))): # un laser par famille de vaisseau
    x,t=balai(a,b,.15,24,q); y,_=balai(a*1.01,b*1.01,.15,24,'sin'); S[f'laser{i+1}']=fini(svf(x,5200*np.exp(-t*14)+500,1.2)*np.exp(-t*20)+y*np.exp(-t*24)*.7+svf(bruit(len(t)),5000,.7,'ph')*np.exp(-t*120),.42)
x,t=balai(760,250,.24,14,'carre'); S['tirennemi']=fini(svf(x,1500,1.6)*np.exp(-t*13)+osc('sin',340,len(t),0)*np.exp(-t*16)*.6,.4)
n,t=T(.09); S['touche']=fini((np.sin(2*np.pi*1850*t)+.6*np.sin(2*np.pi*2930*t))*np.exp(-t*70)+svf(bruit(n),3800,1,'bande')*np.exp(-t*60),.34)
n,t=T(.12); S['blinde']=fini((np.sin(2*np.pi*620*t)+.7*np.sin(2*np.pi*1510*t))*np.exp(-t*48)+svf(bruit(n),1500,1,'bande')*np.exp(-t*50),.34)
S['petit']=boum(.45,2600,95,11,.62); S['moyen']=boum(.8,2100,72,6.5,.78); S['grand']=boum(1.9,1700,50,2.9,.95)
n,t=T(.6); x=sum(svf(bruit(n),f,2.5,'bande')*np.exp(-np.maximum(t-o,0)*24)*(t>=o) for f,o in ((900,0),(620,.035),(1300,.06),(480,.1),(780,.16),(1050,.21))); S['roche']=fini(x*1.4+svf(bruit(n),300,.7)*np.exp(-t*12)*2,.6)
n,t=T(.5); x=sum(cloche(m,.5,1)[:n,0]*np.exp(-t*4) if len(cloche(m,.5,1))>=n else 0 for m in (96,101,108)); S['glace']=fini(x+svf(bruit(n),5200,1.4,'bande')*np.exp(-t*14)*.5,.5)
n,t=T(.75); S['missile']=fini(svf(bruit(n),300+3600*np.clip(t*2.2,0,1)**2,2.2,'bande')*np.exp(-t*2.6)*1.6+np.sin(2*np.pi*np.cumsum(55+90*np.exp(-t*20))/SR)*np.exp(-t*9)*1.2,.7,.004)
x=boum(2.4,3200,40,2.1,1); n,t=T(2.4); S['mega']=fini(x+.35*svf(bruit(n),200+5000*np.exp(-t*1.4),2.5,'bande')*np.exp(-t*1.8)+.5*np.sin(2*np.pi*33*t)*np.exp(-t*1.6),1)
n,t=T(.22); S['cristal']=fini(np.sin(2*np.pi*1567.98*t)*np.exp(-t*16)+.5*np.sin(2*np.pi*3135.96*t)*np.exp(-t*24)+.3*np.sin(2*np.pi*4700*t)*np.exp(-t*40),.3)
def arpege(ms,pas,d,instr,g):
    n=int((pas*len(ms)+d)*SR); o=np.zeros(n)
    for i,m in enumerate(ms): y=instr(m)[:,0]; k=int(i*pas*SR); y=y[:n-k]; o[k:k+len(y)]+=y
    return fini(o,g)
P=lambda m:pince(m,.3,1,1.1,0,'carre')+0; C=lambda m:cloche(m,.7,1,0,1.6)
S['bonus']=arpege([72,76,79,84,88],.055,.45,lambda m:(lambda a,b:(a[:len(b)]*.7+b[:len(a)]*1.0) if len(a)>=len(b) else (a+b[:len(a)]))(C(m),P(m)),.6)
S['vie']=arpege([67,72,76,79,84],.075,.6,C,.65); S['bouclier']=arpege([64,71,76,83],.05,.7,C,.6); S['montee']=arpege([60,64,67,72,76,79,84,91],.045,.6,P,.6)
S['debloque']=arpege([60,67,72,76,79,84,88,91,96],.08,1.1,lambda m:(lambda a,b:a[:min(len(a),len(b))]+b[:min(len(a),len(b))]*.8)(C(m),cuivre([m],.4)),.75)
for i,m in enumerate((76,80,83)): S[f'etoile{i+1}']=arpege([m,m+12],.05,.8,lambda q:(lambda a,b:a[:min(len(a),len(b))]+b[:min(len(a),len(b))]*.9)(C(q),cuivre([q-12],.35)),.75)
n,t=T(.55); S['aie']=fini(np.tanh(osc('scie',190*np.exp(-t*3.2)+60,n,0)*2)*np.exp(-t*7)+svf(bruit(n),1100,.8)*np.exp(-t*12)*2.2+np.sin(2*np.pi*70*t)*np.exp(-t*9),.85)
n,t=T(1.7); g=(np.sin(2*np.pi*3.4*t)>0)*1.; S['alarme']=fini(svf(osc('carre',np.where(np.sin(2*np.pi*3.4*t)>0,587.3,440.),n,0),1900,1)*np.clip(1.75-t,0,.3)/.3,.36)
n,t=T(1.9); r=osc('scie',64*(1+.5*np.sin(np.pi*np.clip(t/1.5,0,1)))*(1+.05*np.sin(2*np.pi*27*t)),n,0); r=np.tanh(r*3)*(1+.5*np.sin(2*np.pi*31*t)); x=sum(svf(r,f*(1+.4*np.sin(np.pi*t/1.9)),4,'bande')*a for f,a in ((330,1),(720,.8),(1500,.35))); S['rugit']=fini((x+svf(bruit(n),700,1,'bande')*.7+.8*np.sin(2*np.pi*42*t))*np.sin(np.pi*np.clip(t/1.9,0,1))**.5*np.exp(-t*.7),.95,.03)
x=np.concatenate([boum(.5,2400,70,6,.8)[:int(.26*SR)],boum(.5,2000,62,6,.85)[:int(.22*SR)],boum(.5,2700,80,6,.8)[:int(.2*SR)],boum(3.,3400,38,1.6,1)]); S['mortboss']=fini(x,1)
n,t=T(.05); S['bouge']=fini(np.sin(2*np.pi*980*t)*np.exp(-t*90),.22); S['valide']=arpege([79,86],.05,.25,P,.42); S['retour']=arpege([79,72],.05,.22,P,.36); S['refus']=arpege([55,54],.09,.2,P,.4)
S['bip']=arpege([72],.01,.3,P,.5); S['partez']=arpege([84,91],.02,.7,lambda m:cuivre([m,m-12],.45),.7)
n,t=T(1.5); S['saut']=fini(svf(bruit(n),200+7500*(t/1.5)**2.4,3,'bande')*(t/1.5)**1.5*2.4+osc('scie',60*2**(t*3.2),n,0)*.18*(t/1.5),.7,.02)
n,t=T(1.3); S['charge']=fini((osc('scie',90*2**(t*2.1),n,0)*.5+osc('sin',180*2**(t*2.1),n,0))*(.25+.75*t/1.3)*(1+.5*np.sin(2*np.pi*(8+22*t)*t)),.5,.05)
n,t=T(1.3); S['rayon']=fini(np.tanh((osc('scie',92,n)+osc('scie',92.9,n)+osc('carre',46,n))*1.6)*.8+svf(bruit(n),2600,1.2,'bande')*1.0,.6,.02)*np.clip((1.3-t)*5,0,1)
n,t=T(.3); S['combo']=arpege([84,88,91],.028,.25,P,.36); S['pretmissile']=arpege([67,74,79],.05,.35,P,.42)
def suite(ns,g):
    n=int((sum(l for *_,l in ns)+1.6)*SR); o=np.zeros((n,2)); t=0
    for m,b,l in ns:
        for y in (cuivre([m,m-12,m+4 if len(b)<1 else m+b[0]],l*.95,1),*[cuivre([q],l*.95,.8) for q in b],basse(min(b or [m])-12 if b else 48,l*.9,.8),cloche(m+12,.8,.5)): i=int(t*SR); y=y[:n-i]; o[i:i+len(y)]+=y
        for v in (caisse(.8),claire(.5)): i=int(t*SR); v=v[:n-i]; o[i:i+len(v)]+=v*(.9 if l>.2 else .5)
        t+=l
    o=o*.6; h=conv_circ(np.concatenate([o,np.zeros_like(o)]),reverb_ir(2.0))[:n]*.4; x=(o+h).mean(1); f=int(.5*SR); x[-f:]*=np.linspace(1,0,f); return fini(x,g)
S['victoire']=suite([(72,[64,67],.16),(72,[64,67],.16),(72,[64,67],.16),(76,[60,67],.42),(74,[62,67],.2),(76,[60,67],.2),(79,[62,71],.42),(81,[65,69],.42),(83,[67,74],.42),(84,[64,67,72],1.3)],.85)
S['defaite']=suite([(69,[60,64],.32),(67,[60,64],.32),(65,[57,60],.32),(64,[52,59],1.2)],.6)
o={k:mp3(v,64 if len(v)<SR else 72,True) for k,v in S.items()}
open(sys.argv[1],'w').write('// Bruitages originaux (sources/sons.py), MP3 en base64\nwindow.SONS='+json.dumps(o,separators=(',',':'))+';\n'); print(len(o),'sons',sum(map(len,o.values()))//1024,'Ko')

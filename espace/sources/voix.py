# Voix de la tour de contrôle : Kokoro (Apache 2.0), voix française SIWIS (CC-BY 4.0), avec un léger effet radio.
#   python voix.py <kokoro.onnx> <voices.bin> ../voix.js     (pip install kokoro-onnx)
import sys, json
from son_base import *
from scipy.signal import resample_poly
L={
'bienvenue':"Bienvenue à bord, pilote !",'choisis':"Choisis ton vaisseau.",'mondes':"Où veux-tu aller ?",'trois':"Trois !",'deux':"Deux !",'un':"Un !",'partez':"Décollage !",
'monde1':"Monde un. La ceinture d'astéroïdes.",'monde2':"Monde deux. La nébuleuse des méduses.",'monde3':"Monde trois. La planète de glace.",'monde4':"Monde quatre. Le soleil rouge.",'monde5':"Monde cinq. L'usine des robots.",'infini':"Voyage sans fin. Va le plus loin possible !",
'attention':"Attention ! Un boss arrive !",'boss1':"Voici Roc le Grognon !",'boss2':"Voici la Reine Méduse !",'boss3':"Voici Krabulon !",'boss4':"Voici Volcanor, le serpent de lave !",'boss5':"Voici Maxitron ! C'est le chef des robots !",
'furie':"Il est en colère !",'gagne':"Boss vaincu ! Bravo, pilote !",'fini':"Mission accomplie !",'galaxie':"Tu as sauvé la galaxie ! Félicitations !",'perdu':"Oh non ! On réessaie ?",'record':"Nouveau record !",
'coeur':"Une vie de plus !",'laser':"Laser plus puissant !",'laserMax':"Laser au maximum !",'rapide':"Tir rapide !",'bouclier':"Bouclier !",'missile':"Méga missile !",'copain':"Un copain robot !",'pret':"Missile prêt !",
'bravo1':"Super !",'bravo2':"Génial !",'bravo3':"Incroyable !",'bravo4':"Bien visé !",'champ':"Attention, champ d'astéroïdes !",'brume':"Attention, plein de méduses !",'cometes':"Attention, pluie de comètes !",'eruption':"Attention, éruption solaire !",'lasers':"Attention, barrières laser !",
'faible':"Dernière vie ! Sois prudent !",'sauve':"Vite, va aider ton copain !",'retour':"Copain sauvé !",'debloque':"Nouveau vaisseau débloqué !",'succes':"Tu as gagné une médaille !",'renfort':"Voici des renforts !",'pause':"Pause.",'j2':"Joueur deux, choisis ton vaisseau.",'pauvre':"Il te faut plus de cristaux.",'achat':"Amélioration installée !"}
if __name__=='__main__':
    from kokoro_onnx import Kokoro
    import onnxruntime as ort; k=Kokoro(sys.argv[1],sys.argv[2]); o={}; dur=0
    for i,(n,t) in enumerate(L.items()):
        x,sr=k.create(t,voice='ff_siwis',speed=1.06,lang='fr-fr'); x=resample_poly(np.asarray(x,float),147,80) if sr==24000 else x
        e=np.sqrt(np.convolve(x**2,np.ones(441)/441,'same')); a=np.where(e>e.max()*.03)[0]; x=x[max(0,a[0]-900):a[-1]+3500]
        y=sosfilt(butter(2,[210,7600],'band',fs=SR,output='sos'),x); y+=.35*svf(x,2900,1.1,'bande'); y/=np.abs(y).max(); y=np.tanh(y*2.3); y/=np.abs(y).max(); f=700; y[:f]*=np.linspace(0,1,f); y[-f:]*=np.linspace(1,0,f)
        q=resample_poly(y,1,1)*.9; o[n]=mp3(q,56,True); dur+=len(q)/SR
    open(sys.argv[3],'w').write('// Voix de synthèse Kokoro (Apache 2.0), corpus SIWIS (CC-BY 4.0). MP3 en base64\nwindow.VOIX='+json.dumps(o,separators=(',',':'))+';\n'); print(len(o),'phrases',round(dur),'s',sum(map(len,o.values()))//1024,'Ko')

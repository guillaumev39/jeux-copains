# Mission Espace — version 3 « Supernova »

Jeu de vaisseaux en 3D dans le navigateur, à un ou deux joueurs. Rien à installer ni à compiler : ouvrir `index.html`.

- **Aventure** : 5 mondes, chacun avec ses ennemis, son moment fort et son boss en deux phases. Trois étoiles à gagner par monde.
- **À deux** : souris + clavier, manettes, ou un doigt chacun sur tablette. Un copain touché flotte dans une bulle : il suffit de la toucher pour le sauver.
- **Voyage sans fin** : les mondes s'enchaînent, avec un tableau des records.
- **Hangar** : 5 vaisseaux et 4 améliorations, à débloquer avec les cristaux gagnés en jouant.

| | Bouger | Tirer | Missile |
|---|---|---|---|
| Un joueur | flèches, ZQSD ou souris | Espace ou clic | Entrée ou clic droit |
| À deux, joueur 1 | souris ou ZQSD | clic ou F | clic droit ou G |
| À deux, joueur 2 | flèches | Espace | Entrée |
| Manette | stick | A | X ou B |
| Doigt | glisser | tout seul | bouton rond |

## Fichiers

`rendu.js` (image), `jeu.js` (règles), `mondes.js` (mondes, ennemis, boss, prix, difficulté), `interface.js` et `style.css` (menus), `audio.js`. Le reste est généré :

    cd sources                                # Python 3 avec numpy, scipy, numba, pyloudnorm, bpy, kokoro-onnx, et ffmpeg
    python modeles.py ../modeles.js           # modèles 3D (Blender)
    python musique.py monde1 ..               # une piste ; idem accueil, monde2 à monde5, boss, marseillaise, usa
    python sons.py ../sons.js                 # bruitages
    python voix.py kokoro.onnx voices.bin ../voix.js

Après une modification, augmenter le `?v=30` dans `index.html` et `audio.js` pour que les navigateurs rechargent les fichiers.

## Crédits

Modèles, musiques et bruitages : créés pour ce jeu. *La Marseillaise* et *The Star-Spangled Banner* : domaine public, arrangements originaux.
Three.js (MIT). Voix de synthèse Kokoro (Apache 2.0), corpus SIWIS (CC-BY 4.0). Polices Lilita One et Fredoka (SIL OFL 1.1).
La progression reste dans le navigateur ; le jeu n'envoie rien sur internet.

## Anglais

Le jeu reste écrit en français. En anglais, `/langues/espace.js` traduit les textes affichés et `voix-en.js` remplace `voix.js`.
Toute phrase nouvelle ou modifiée est à ajouter dans `/langues/espace.js` ; une phrase dite par la voix, dans `jeux-copains-outils/voix_en.py`.

## Partie commune du site (à refaire après chaque nouvelle version)

`index.html` contient un bloc `<!-- commun -->` (aperçu de partage, icônes, bouton « ← Jeux », muet, hors ligne) et charge les bruitages et les voix après le premier écran.
Si `index.html` ou `audio.js` est remplacé, relancer l'outil `jeux-copains-outils/allege.py` : il remet tout et refait la liste `hors-ligne.json`. Il s'arrête si le code a changé.
Penser à changer le numéro `?v=` dès qu'un fichier change : les appareils gardent les gros fichiers en mémoire.

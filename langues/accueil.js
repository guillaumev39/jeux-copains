// Anglais : accueil et page introuvable. À gauche le français tel qu'il est écrit dans la page, à droite l'anglais.
COPAINS.mots({
  '4 mini-jeux faits maison · Sans pub, sans compte, sans suivi':'4 homemade mini-games · No ads, no account, no tracking', // image de partage
  'Les jeux des copains':'Games for Friends', '4 mini-jeux faits maison':'4 homemade mini-games', 'Sans pub, sans compte, sans suivi':'No ads, no account, no tracking',
  'Le Tour du Monde':'World Tour', '60 pays à trouver sur un globe en 3D':'60 countries to find on a 3D globe', 'Dès 5 ans · 1 joueur':'Ages 5+ · 1 player',
  'Le Royaume des Princesses':'The Princess Kingdom', 'Chiffres, lettres, anglais et robes de princesse':'Numbers, letters, words and princess dresses', '3–6 ans · 1 joueur':'Ages 3–6 · 1 player',
  'Mission Espace':'Space Mission', 'Fusée, astéroïdes et boss, à un ou deux joueurs':'Rocket, asteroids and bosses, for one or two players', 'Dès 6 ans · 1–2 joueurs':'Ages 6+ · 1–2 players',
  'Bataille de Chars':'Tank Battle', 'Seul ou à deux sur le même clavier':'Alone or two on the same keyboard', 'Seul contre l’ordinateur':'Alone against the computer', 'Dès 6 ans · 1 joueur':'Ages 6+ · 1 player',
  'Partager aux copains':'Share with friends', 'Jouer':'Play', 'hors ligne':'offline', '4 mini-jeux pour les enfants, sans pub ni compte :':'4 mini-games for children, no ads, no account:',
  'Lien copié : colle-le dans un message.':'Link copied: paste it into a message.', 'Le lien à partager : jeux.koyume.fr':'The link to share: jeux.koyume.fr/en',
  'Jouer sans internet':'Play without internet', 'Pour la voiture ou l’avion : télécharge un jeu avec le Wi-Fi, il marchera ensuite sans réseau sur cet appareil.':'For the car or the plane: download a game over Wi-Fi, and it will then work without a network on this device.', 'Fermer':'Close',
  'Prêt':'Ready', 'Réessayer':'Try again', 'Télécharger':'Download', 'Marche sans internet':'Works without internet', 'Il faut internet pour voir la liste des téléchargements.':'You need internet to see the list of downloads.',
  'Page introuvable · Les jeux des copains':'Page not found · Games for Friends', 'Oups, cette page s’est perdue !':'Oops, this page got lost!', 'Les jeux, eux, sont toujours là. Choisis :':'The games are still here. Pick one:', 'Voir l’accueil':'See the home page',
}, [
  [/^(\d+)\/60 pays$/, '$1/60 countries'], [/^(\d+)\/15 étoiles$/, '$1/15 stars'], [/^(\d+) étoiles?$/, n => n+(n==='1' ? ' star' : ' stars')], [/^Record ([\d ]+)$/, n => 'Record '+n.replace(/ /g,',')],
  [/^(\d+) manches? gagnées?$/, n => n+(n==='1' ? ' round won' : ' rounds won')], [/^Télécharger (.+)$/, x => 'Download '+COPAINS.t(x)],
  [/^Le réseau a coupé, il reste ([\d,]+) Mo$/, n => `The network dropped, ${n.replace(',','.')} MB left`], [/^([\d,]+) Mo à finir$/, n => n.replace(',','.')+' MB to finish'], [/^([\d,]+) Mo$/, n => n.replace(',','.')+' MB'],
]);

// Anglais : Bataille de Chars. Le clavier anglais a W A S D là où le français a Z Q S D (mêmes touches).
COPAINS.mots({
  'Bataille de Chars':'Tank Battle', 'BATAILLE DE CHARS':'TANK BATTLE', 'Un duel de tanks vu de dessus':'A tank duel seen from above',
  "Solo (contre l'ordinateur)":'Solo (against the computer)', '— tu joues le char bleu —':'— you drive the blue tank —', '2 joueurs':'2 players', '— bleu contre rouge —':'— blue against red —',
  'Joueur 1 — Bleu':'Player 1 — Blue', 'Joueur 2 — Rouge':'Player 2 — Red', 'Z':'W', 'Q':'A', 'avancer ·':'forward ·', 'reculer':'backward', 'pivoter':'turn', 'tirer':'fire', 'Espace':'Space', 'Entrée':'Enter', 'Échap':'Esc',
  'Pouce gauche : les flèches':'Left thumb: the arrows', 'Avancer, reculer et tourner. Glisse le pouce entre deux flèches pour avancer en tournant.':'Forward, backward and turn. Slide your thumb between two arrows to turn while moving.',
  'Pouce droit : TIR':'Right thumb: FIRE', 'Reste appuyé pour tirer plusieurs fois de suite.':'Hold it down to keep firing.', 'À tout moment :':'At any time:', 'pour revenir au menu':'to go back to the menu',
  "Tourne l'écran":'Turn your screen', 'Flèches : avancer, reculer, tourner':'Arrows: forward, backward, turn', 'TIR':'FIRE', 'Menu':'Menu', 'Solo':'Solo',
  'BLEU':'BLUE', 'ROUGE':'RED', 'IA':'AI', 'SOLO':'SOLO', '2 JOUEURS':'2 PLAYERS', 'Z Q S D + Espace':'W A S D + Space', 'Ordinateur':'Computer', 'Flèches + Entrée':'Arrows + Enter', 'Échap : menu':'Esc: menu',
}, [
  [/^(.+) gagne la manche !$/, q => ({ "L'ordinateur":'The computer', Bleu:'Blue', Rouge:'Red', BLEU:'Blue', ROUGE:'Red' }[q]||q)+' wins the round!'], [/^Nouvelle manche dans (\d+)…$/, 'New round in $1…'],
]);

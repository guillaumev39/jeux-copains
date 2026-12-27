// Anglais : Le Royaume des Princesses (boutons et coin des parents). Les phrases dites par la voix sont dans royaume/anglais.js.
{ const liste = { Compter:'Counting', 'Reconnaître les chiffres':'Recognising numbers', 'Reconnaître les lettres':'Recognising letters', 'Couleurs en anglais':'Colours', 'Le visage en anglais':'The face', 'Mots en anglais':'Words' };
COPAINS.mots({ ...liste,
  'Le Royaume des Princesses':'The Princess Kingdom', 'Le Royaume':'The Kingdom', 'des princesses':'of Princesses', 'Chiffres':'Numbers', 'Lettres':'Letters', 'English':'Words', 'Anglais':'Words', 'Robes':'Dresses', 'Jouer':'Play', 'Jouer !':'Play!', 'Réécouter':'Listen again', 'Répéter':'Repeat', 'Maison':'Home', "S'habiller":'Dress up', 'La licorne':'The unicorn', "J'ai fini":'I have finished', 'Ouvrir le cadeau':'Open the present', 'Nouvelle journée':'New day', 'Le château se réveille…':'The castle is waking up…',
  // la salle d'essayage, pour les lecteurs d'écran
  robe:'dress', couleur:'colour', couronne:'crown', cheveux:'hair', magie:'magic', ami:'friend', bal:'ball gown', glace:'ice', etoiles:'stars', volants:'frills', sirene:'mermaid', coeurs:'hearts', arcenciel:'rainbow', petales:'petals', tutu:'tutu', fine:'thin', haute:'tall', fleurs:'flowers', glacee:'icy', blond:'blond', brun:'brown', roux:'red', noir:'black', argent:'silver', rien:'nothing', collier:'necklace', ailes:'wings', baguette:'wand', cape:'cape',
  // le coin des parents
  'Parents (appui long)':'Parents (hold)', 'Coin des parents':"Parents' corner", 'Le prénom de votre princesse':"Your princess's first name", 'Ses lettres sont les premières qu’elle apprend.':'Its letters are the first ones she learns.', 'Dans une partie':'In a game', 'Durée':'Length', 'Musique':'Music', 'Musique de fond':'Background music', 'su':'known', 'en cours':'learning', 'pas encore vu':'not seen yet',
  'Tout recommencer':'Start again from zero', 'Effacer ses progrès et ses robes ? Touchez encore':'Erase all progress and dresses? Touch again', 'Fermer':'Close',
  'Voix : Kokoro et Piper (SIWIS, CC-BY 4.0 ; voix anglaises Kokoro, Apache 2.0, et Cori). Orchestre : FluidR3 (MIT). Police : Fredoka.':'Voices: Kokoro (Apache 2.0) and Piper (Cori; SIWIS, CC-BY 4.0). Orchestra: FluidR3 (MIT). Font: Fredoka.',
}, [
  [/^d(?:e |')(.+)$/, 'of $1'], [/^(\d+) jeux$/, '$1 games'],
  [/^(\d+) parties? terminées?, (\d+) étoiles? gagnées?\. (?:Prochain cadeau : (\d+) étoiles sur (\d+)\.|Tous les cadeaux sont ouverts\.) Ses progrès et ses robes restent sur cet appareil\.$/, (p, e, a, b) => `${p} game${p==='1' ? '' : 's'} finished, ${e} star${e==='1' ? '' : 's'} won. ${b ? `Next present: ${a} stars out of ${b}.` : 'All the presents are open.'} Progress and dresses stay on this device.`],
]); }

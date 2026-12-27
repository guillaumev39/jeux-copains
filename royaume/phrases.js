// Toutes les phrases du jeu. Les clés « en_ » sont dites par Lily, en anglais.
// Changer une phrase ici ne change pas la voix enregistrée (voix-fr.js, voix-en.js).
const CHIFFRES = ['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix'];
const NUMBERS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const LETTRES = { A:['a','abeille'],B:['bé','baguette'],C:['cé','couronne'],D:['dé','dragon'],E:['œufs','étoile'],F:['èffe','fée'],G:['gé','gâteau'],H:['ache','hibou'],I:['i','igloo'],J:['ji','jardin'],K:['ka','koala'],L:['èle','licorne'],M:['aime','magie'],N:['ène','neige'],O:['o','ours'],P:['pé','princesse'],Q:['ku','quatre'],R:['ère','reine'],S:['èsse','soleil'],T:['té','trésor'],U:['u','univers'],V:['vé','violette'],W:['double vé','wagon'],X:['ixe','xylophone'],Y:['i grec','yaourt'],Z:['zède','zèbre'] };
const COULEURS = { pink:'rose', blue:'bleu', yellow:'jaune', green:'vert', purple:'violet', red:'rouge', white:'blanc', orange:'orange' };
const MOTS = ['cat','dog','unicorn','rabbit','butterfly','fish','bird','duck','bear','crown','star','heart','flower','castle','apple','cake','moon','sun','shoe','snowflake','key','ring','tree','wand','diamond','ladybird'];
const CORPS = { nose:'nose', eyes:'eyes', mouth:'mouth', hair:'hair', crown:'crown' };
// Copie des copains : pas de prénom au départ, chaque parent peut écrire celui de son enfant.
const PRENOM = '', AVEC_PRENOM = {};
const TEXTES = (() => {
  const t = {
    bonjour:"Bonjour princesse ! L'hiver a endormi le château. Viens, on va le réveiller !",
    recoucou:"Coucou princesse ! Le château t'attendait !",
    l_glace:"Bienvenue dans mon palais de glace !", l_foret:"Coucou ! C'est moi, la licorne ! Viens dans ma forêt !",
    combien:"Combien y en a-t-il ? On compte ensemble !", quel:"Alors, combien ?",
    prenom:"Oh ! C'est ton prénom ! Touche les lettres, une par une.", prenom2:"Bravo ! C'est ton prénom !",
    br0:"Bravo !", br1:"Magnifique !", br2:"Super !", br3:"Quelle championne !", br4:"Oui, c'est ça !", br5:"Formidable !",
    allume:"Regarde ! Une fenêtre du château s'allume !",
    cadeau:"Tu as gagné un cadeau ! Touche-le pour l'ouvrir !", robe:"Oh ! Une nouvelle robe de princesse !", couronne:"Oh ! Une nouvelle couronne !", magie:"Oh ! Un nouvel accessoire magique !", tout:"Tu as déjà tous les trésors du royaume ! Quelle belle collection !",
    essaye:"On l'essaye ?", nuit:"Le royaume est fatigué. Tout le monde va dormir. Bonne nuit, princesse !",
    encore:"Suis l'étoile avec ton doigt.", encore2:"Suis l'étoile avec ton doigt.",
    valide:"Quand tu as fini, touche le bouton vert !", manque:"Il n'y en a pas assez ! Compte encore une fois.", trop:"Il y en a trop ! Touche pour enlever.", etoiles:"Regarde toutes les étoiles que tu as gagnées !", bientot:"Encore des étoiles, et ton cadeau va s'ouvrir ! À demain !", plein:"Bravo ! Toutes les étoiles sont là !", regle:"Quand tu réussis toute seule, tu gagnes une étoile !", ami:"Oh ! Un nouvel ami pour toi !", suite:"Quel chiffre manque ?", en_friend:"A new friend!", mi_L:"Licorne. Quelle est la première lettre de licorne ?", mi_P:"Papillon. Quelle est la première lettre de papillon ?", mi_S:"Soleil. Quelle est la première lettre de soleil ?", mi_O:"Ours. Quelle est la première lettre du mot ours ?", mi_F:"Fleur. Quelle est la première lettre de fleur ?", mi_C:"Couronne. Quelle est la première lettre de couronne ?", mi_D:"Diamant. Quelle est la première lettre de diamant ?", mi_B:"Baguette. Quelle est la première lettre de baguette ?", mi_G:"Gâteau. Quelle est la première lettre de gâteau ?", mi_A:"Arbre. Quelle est la première lettre du mot arbre ?", mi_E:"Étoile. Quelle est la première lettre du mot étoile ?",
    en_lily:"Hello! I'm Princess Lily! Let's play!", en_dressing:"Let's dress up!", en_br0:"Well done!", en_br1:"Wonderful!", en_br2:"Great job!", en_beau:"Beautiful!",
    en_dress:"A dress!", en_crown:"A crown!", en_hair:"My hair!", en_wand:"A magic wand!", en_wings:"Wings!", en_cape:"A cape!", en_necklace:"A necklace!", en_bye:"Good night! Sleep well!",
  };
  for (let n=1;n<=10;n++) {
    t['n'+n] = n<2 ? 'Un !' : CHIFFRES[n]+'.'; t['en_n'+n] = n===8 ? 'Eight!' : NUMBERS[n]+'.';
    t['don_flocon_'+n] = n<2 ? "Donne-moi un flocon, s'il te plaît !" : `Donne-moi des flocons. J'en veux ${CHIFFRES[n]} !`; t['don_etoile_'+n] = n<2 ? "Donne-moi une étoile, s'il te plaît !" : `Donne-moi des étoiles. J'en veux ${CHIFFRES[n]} !`;
    t['don_bougie_'+n] = n<2 ? 'Donne-moi une bougie pour le gâteau !' : `Donne-moi des bougies pour le gâteau. J'en veux ${CHIFFRES[n]} !`; t['en_don_'+n] = `Give me ${NUMBERS[n]} apple${n>1?'s':''}, please!`;
    const c = (n<10 ? 'le chiffre ' : 'le nombre ')+CHIFFRES[n];
    t['ch_'+n] = `Où est ${c} ?`; t['ce_'+n] = `Ça, c'est ${c}.`; t['oc_'+n] = `Oui ! C'est ${c} !`; t['tr_'+n] = `Dessine ${c} avec ton doigt !`;
  }
  for (const [l,[s,m]] of Object.entries(LETTRES)) { t['nl_'+l] = `La lettre ${s}.`; t['tr_'+l] = `Avec ton doigt, dessine la lettre ${s} !`; t['ch_'+l] = `Où est la lettre ${s} ?`; t['ce_'+l] = `Ça, c'est la lettre ${s}.`; t['oc_'+l] = `Oui ! ${s}, comme ${m} !`; }
  for (const w of MOTS) { const a = (/^[aeiou]/.test(w) && w!=='unicorn' ? 'An ' : 'A ')+w; t['en_i_'+w] = `Look! ${a}!`; t['en_q_'+w] = `Where is the ${w}?`; t['en_c_'+w] = `That's the ${w}.`; t['en_o_'+w] = `Yes, that's the ${w}!`; }
  for (const c in COULEURS) { t['en_i_'+c] = `Look! This dress is ${c}!`; t['en_q_'+c] = `Put on the ${c} dress, please!`; t['en_c_'+c] = `That's ${c}.`; t['en_o_'+c] = `Yes! The ${c} dress! Beautiful!`; t['en_s_'+c] = c+'!'; }
  for (const b in CORPS) { const v = b==='eyes' ? 'Those are' : "That's"; t['en_b_'+b] = `Touch my ${b}!`; t['en_cb_'+b] = `${v} my ${b}.`; t['en_ob_'+b] = `Yes! ${v} my ${b}!`; }
  for (const k in AVEC_PRENOM) t[k+'_ap'] = AVEC_PRENOM[k];
  return t;
})();

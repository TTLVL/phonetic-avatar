// pipeline/g2p_fr.js
// Graphème → phonème français, rule-based avec dictionnaire d'overrides.
// Sortie : Array<string> où chaque élément est une clé compatible avec
//          data/phoneme_to_articulation.json (convention SAMPA-like).
// Précision visée : ~85% sur vocabulaire courant (proto rééducation).
// Pour la prod, remplacer par eSpeak NG WASM ou un dict Lexique 3 complet.

// ─────────────────────────────────────────────────────────────────────────
// Dictionnaire d'overrides — mots fréquents et exceptions
// ─────────────────────────────────────────────────────────────────────────

export const LEXICON = {
  // — Articles, déterminants, pronoms
  "le": ["l","@"], "la": ["l","a"], "les": ["l","e"],
  "un": ["9~"], "une": ["y","n"], "des": ["d","e"], "du": ["d","y"], "de": ["d","@"],
  "ce": ["s","@"], "cet": ["s","E","t"], "cette": ["s","E","t"], "ces": ["s","e"],
  "mon": ["m","o~"], "ma": ["m","a"], "mes": ["m","e"],
  "ton": ["t","o~"], "ta": ["t","a"], "tes": ["t","e"],
  "son": ["s","o~"], "sa": ["s","a"], "ses": ["s","e"],
  "notre": ["n","O","t","R"], "nos": ["n","o"],
  "votre": ["v","O","t","R"], "vos": ["v","o"],
  "leur": ["l","9","R"], "leurs": ["l","9","R"],
  "tout": ["t","u"], "toute": ["t","u","t"], "tous": ["t","u"], "toutes": ["t","u","t"],
  "même": ["m","E","m"], "mêmes": ["m","E","m"],
  "autre": ["o","t","R"], "autres": ["o","t","R"],
  "quel": ["k","E","l"], "quelle": ["k","E","l"], "quels": ["k","E","l"], "quelles": ["k","E","l"],
  "quelque": ["k","E","l","k"], "quelques": ["k","E","l","k"],
  "chaque": ["S","a","k"], "plusieurs": ["p","l","y","z","j","9","R"],

  "je": ["Z","@"], "tu": ["t","y"], "il": ["i","l"], "ils": ["i","l"],
  "elle": ["E","l"], "elles": ["E","l"],
  "nous": ["n","u"], "vous": ["v","u"],
  "on": ["o~"], "se": ["s","@"], "me": ["m","@"], "te": ["t","@"],
  "lui": ["l","H","i"], "soi": ["s","w","a"],
  "y": ["i"], "en": ["a~"],
  "moi": ["m","w","a"], "toi": ["t","w","a"],
  "celui": ["s","@","l","H","i"], "celle": ["s","E","l"], "ceux": ["s","2"],
  "ceci": ["s","@","s","i"], "cela": ["s","@","l","a"], "ça": ["s","a"],

  // — Conjonctions, prépositions
  "et": ["e"], "ou": ["u"], "où": ["u"], "mais": ["m","E"],
  "car": ["k","a","R"], "donc": ["d","o~","k"], "or": ["O","R"], "ni": ["n","i"],
  "que": ["k","@"], "qu": ["k"],
  "à": ["a"], "a": ["a"], "au": ["o"], "aux": ["o"],
  "avec": ["a","v","E","k"], "sans": ["s","a~"],
  "pour": ["p","u","R"], "par": ["p","a","R"],
  "vers": ["v","E","R"], "chez": ["S","e"],
  "dans": ["d","a~"], "sur": ["s","y","R"], "sous": ["s","u"],
  "entre": ["a~","t","R"], "contre": ["k","o~","t","R"],
  "depuis": ["d","@","p","H","i"], "pendant": ["p","a~","d","a~"],
  "après": ["a","p","R","E"], "avant": ["a","v","a~"],

  // — Interrogatifs
  "qui": ["k","i"], "quoi": ["k","w","a"], "quand": ["k","a~"],
  "comment": ["k","O","m","a~"],
  "pourquoi": ["p","u","R","k","w","a"],
  "combien": ["k","o~","b","j","e~"],
  "lequel": ["l","@","k","E","l"], "laquelle": ["l","a","k","E","l"],

  // — Verbes très fréquents
  "être": ["E","t","R"], "suis": ["s","H","i"], "es": ["E"],
  "sont": ["s","o~"], "sommes": ["s","O","m"], "êtes": ["E","t"],
  "était": ["e","t","E"], "étais": ["e","t","E"], "étaient": ["e","t","E"],
  "sera": ["s","@","R","a"], "serait": ["s","@","R","E"], "soit": ["s","w","a"],

  "avoir": ["a","v","w","a","R"], "ai": ["e"], "as": ["a"],
  "avons": ["a","v","o~"], "avez": ["a","v","e"], "ont": ["o~"],
  "avait": ["a","v","E"], "aurait": ["o","R","E"],
  "eu": ["y"], "eue": ["y"], "eus": ["y"],

  "faire": ["f","E","R"], "fait": ["f","E"], "fais": ["f","E"],
  "faisons": ["f","@","z","o~"], "faites": ["f","E","t"], "font": ["f","o~"],

  "aller": ["a","l","e"], "vais": ["v","E"], "vas": ["v","a"], "va": ["v","a"],
  "allons": ["a","l","o~"], "allez": ["a","l","e"], "vont": ["v","o~"],
  "allé": ["a","l","e"], "allée": ["a","l","e"],

  "dire": ["d","i","R"], "dit": ["d","i"], "dis": ["d","i"],
  "disent": ["d","i","z"], "disait": ["d","i","z","E"],

  "voir": ["v","w","a","R"], "vu": ["v","y"],
  "vois": ["v","w","a"], "voit": ["v","w","a"], "voient": ["v","w","a"],

  "savoir": ["s","a","v","w","a","R"], "sait": ["s","E"], "sais": ["s","E"],
  "savent": ["s","a","v"],

  "pouvoir": ["p","u","v","w","a","R"], "peut": ["p","2"], "peux": ["p","2"],
  "peuvent": ["p","9","v"], "pu": ["p","y"],

  "vouloir": ["v","u","l","w","a","R"], "veut": ["v","2"], "veux": ["v","2"],
  "veulent": ["v","9","l"], "voulait": ["v","u","l","E"],

  "venir": ["v","@","n","i","R"], "vient": ["v","j","e~"], "viens": ["v","j","e~"],
  "viennent": ["v","j","E","n"], "venu": ["v","@","n","y"],

  "tenir": ["t","@","n","i","R"], "tient": ["t","j","e~"], "tiens": ["t","j","e~"],
  "tiennent": ["t","j","E","n"],

  "prendre": ["p","R","a~","d","R"], "prend": ["p","R","a~"], "prends": ["p","R","a~"],
  "prennent": ["p","R","E","n"], "pris": ["p","R","i"], "prise": ["p","R","i","z"],

  "mettre": ["m","E","t","R"], "met": ["m","E"], "mets": ["m","E"],
  "mettent": ["m","E","t"], "mis": ["m","i"], "mise": ["m","i","z"],

  "donner": ["d","O","n","e"], "donne": ["d","O","n"], "donnes": ["d","O","n"],
  "donné": ["d","O","n","e"],

  "parler": ["p","a","R","l","e"], "parle": ["p","a","R","l"],
  "parlé": ["p","a","R","l","e"], "parlent": ["p","a","R","l"],
  "parlons": ["p","a","R","l","o~"], "parlez": ["p","a","R","l","e"],

  "manger": ["m","a~","Z","e"], "mange": ["m","a~","Z"],
  "mangent": ["m","a~","Z"], "mangé": ["m","a~","Z","e"],

  "boire": ["b","w","a","R"], "bois": ["b","w","a"], "boit": ["b","w","a"],
  "boivent": ["b","w","a","v"], "bu": ["b","y"],

  "lire": ["l","i","R"], "lit": ["l","i"], "lis": ["l","i"], "lu": ["l","y"],
  "lisent": ["l","i","z"],

  "écrire": ["e","k","R","i","R"], "écrit": ["e","k","R","i"],
  "écris": ["e","k","R","i"], "écrivent": ["e","k","R","i","v"],

  "écouter": ["e","k","u","t","e"], "écoute": ["e","k","u","t"],
  "écouté": ["e","k","u","t","e"],

  "regarder": ["R","@","g","a","R","d","e"], "regarde": ["R","@","g","a","R","d"],
  "regardé": ["R","@","g","a","R","d","e"], "regardent": ["R","@","g","a","R","d"],

  "marcher": ["m","a","R","S","e"], "marche": ["m","a","R","S"],
  "marché": ["m","a","R","S","e"],

  "courir": ["k","u","R","i","R"], "court": ["k","u","R"], "couru": ["k","u","R","y"],

  "dormir": ["d","O","R","m","i","R"], "dort": ["d","O","R"], "dorment": ["d","O","R","m"],

  "ouvrir": ["u","v","R","i","R"], "ouvre": ["u","v","R"], "ouvert": ["u","v","E","R"],

  "fermer": ["f","E","R","m","e"], "ferme": ["f","E","R","m"],

  "aimer": ["E","m","e"], "aime": ["E","m"], "aimes": ["E","m"], "aimé": ["E","m","e"],

  "trouver": ["t","R","u","v","e"], "trouve": ["t","R","u","v"], "trouvé": ["t","R","u","v","e"],

  "chercher": ["S","E","R","S","e"], "cherche": ["S","E","R","S"],

  "passer": ["p","a","s","e"], "passe": ["p","a","s"], "passé": ["p","a","s","e"],

  "rester": ["R","E","s","t","e"], "reste": ["R","E","s","t"],

  "appeler": ["a","p","l","e"], "appelle": ["a","p","E","l"],

  "porter": ["p","O","R","t","e"], "porte": ["p","O","R","t"],

  // — Salutations / politesse
  "bonjour": ["b","o~","Z","u","R"],
  "bonsoir": ["b","o~","s","w","a","R"],
  "salut": ["s","a","l","y"],
  "merci": ["m","E","R","s","i"],
  "pardon": ["p","a","R","d","o~"],
  "excusez": ["E","k","s","k","y","z","e"],
  "désolé": ["d","e","z","O","l","e"], "désolée": ["d","e","z","O","l","e"],
  "oui": ["w","i"], "non": ["n","o~"], "peut-être": ["p","2","t","E","t","R"],
  "monsieur": ["m","@","s","j","2"],
  "messieurs": ["m","e","s","j","2"],
  "madame": ["m","a","d","a","m"],
  "mesdames": ["m","e","d","a","m"],
  "mademoiselle": ["m","a","d","m","w","a","z","E","l"],
  "s'il": ["s","i","l"], "plaît": ["p","l","E"], "plait": ["p","l","E"],
  "bienvenue": ["b","j","e~","v","@","n","y"],
  "voilà": ["v","w","a","l","a"], "voici": ["v","w","a","s","i"],

  // — Vocabulaire courant
  "chat": ["S","a"], "chats": ["S","a"], "chien": ["S","j","e~"], "chiens": ["S","j","e~"],
  "oiseau": ["w","a","z","o"], "oiseaux": ["w","a","z","o"],
  "eau": ["o"], "eaux": ["o"],
  "pain": ["p","e~"], "lait": ["l","E"], "vin": ["v","e~"],
  "café": ["k","a","f","e"], "thé": ["t","e"], "jus": ["Z","y"],
  "papa": ["p","a","p","a"], "maman": ["m","a","m","a~"],
  "fille": ["f","i","j"], "filles": ["f","i","j"],
  "garçon": ["g","a","R","s","o~"], "garçons": ["g","a","R","s","o~"],
  "enfant": ["a~","f","a~"], "enfants": ["a~","f","a~"],
  "homme": ["O","m"], "hommes": ["O","m"],
  "femme": ["f","a","m"], "femmes": ["f","a","m"],
  "famille": ["f","a","m","i","j"], "ami": ["a","m","i"], "amis": ["a","m","i"],
  "amie": ["a","m","i"], "amies": ["a","m","i"],

  "maison": ["m","E","z","o~"], "maisons": ["m","E","z","o~"],
  "table": ["t","a","b","l"], "tables": ["t","a","b","l"],
  "chaise": ["S","E","z"], "chaises": ["S","E","z"],
  "lit": ["l","i"], "porte": ["p","O","R","t"], "fenêtre": ["f","@","n","E","t","R"],
  "voiture": ["v","w","a","t","y","R"], "voitures": ["v","w","a","t","y","R"],
  "vélo": ["v","e","l","o"], "train": ["t","R","e~"],
  "rue": ["R","y"], "ville": ["v","i","l"], "pays": ["p","e","i"],
  "école": ["e","k","O","l"], "travail": ["t","R","a","v","a","j"],
  "livre": ["l","i","v","R"], "stylo": ["s","t","i","l","o"],

  "jour": ["Z","u","R"], "jours": ["Z","u","R"],
  "nuit": ["n","H","i"], "nuits": ["n","H","i"],
  "matin": ["m","a","t","e~"], "soir": ["s","w","a","R"],
  "midi": ["m","i","d","i"], "minuit": ["m","i","n","H","i"],
  "an": ["a~"], "ans": ["a~"], "année": ["a","n","e"], "années": ["a","n","e"],
  "mois": ["m","w","a"], "semaine": ["s","@","m","E","n"],
  "fois": ["f","w","a"], "temps": ["t","a~"],
  "heure": ["9","R"], "heures": ["9","R"],
  "minute": ["m","i","n","y","t"], "seconde": ["s","@","g","o~","d"],
  "monde": ["m","o~","d"], "vie": ["v","i"],

  // — Corps
  "tête": ["t","E","t"], "yeux": ["j","2"], "œil": ["9","j"], "oeil": ["9","j"],
  "nez": ["n","e"], "bouche": ["b","u","S"], "dent": ["d","a~"], "dents": ["d","a~"],
  "langue": ["l","a~","g"], "lèvre": ["l","E","v","R"], "lèvres": ["l","E","v","R"],
  "main": ["m","e~"], "mains": ["m","e~"],
  "bras": ["b","R","a"], "jambe": ["Z","a~","b"], "jambes": ["Z","a~","b"],
  "pied": ["p","j","e"], "pieds": ["p","j","e"],
  "cœur": ["k","9","R"], "coeur": ["k","9","R"],
  "ventre": ["v","a~","t","R"], "dos": ["d","o"],

  // — Couleurs
  "rouge": ["R","u","Z"], "bleu": ["b","l","2"], "bleue": ["b","l","2"],
  "vert": ["v","E","R"], "verte": ["v","E","R","t"],
  "jaune": ["Z","o","n"], "blanc": ["b","l","a~"], "blanche": ["b","l","a~","S"],
  "noir": ["n","w","a","R"], "noire": ["n","w","a","R"],
  "gris": ["g","R","i"], "grise": ["g","R","i","z"],
  "rose": ["R","o","z"], "violet": ["v","j","O","l","E"],
  "marron": ["m","a","R","o~"], "orange": ["O","R","a~","Z"],

  // — Adjectifs courants
  "grand": ["g","R","a~"], "grande": ["g","R","a~","d"],
  "petit": ["p","@","t","i"], "petite": ["p","@","t","i","t"],
  "beau": ["b","o"], "belle": ["b","E","l"], "joli": ["Z","O","l","i"], "jolie": ["Z","O","l","i"],
  "bon": ["b","o~"], "bonne": ["b","O","n"],
  "mauvais": ["m","o","v","E"], "mauvaise": ["m","o","v","E","z"],
  "nouveau": ["n","u","v","o"], "nouvelle": ["n","u","v","E","l"],
  "vieux": ["v","j","2"], "vieille": ["v","j","E","j"],
  "jeune": ["Z","9","n"], "jeunes": ["Z","9","n"],
  "long": ["l","o~"], "longue": ["l","o~","g"], "court": ["k","u","R"], "courte": ["k","u","R","t"],
  "facile": ["f","a","s","i","l"], "difficile": ["d","i","f","i","s","i","l"],
  "fort": ["f","O","R"], "forte": ["f","O","R","t"],
  "doux": ["d","u"], "douce": ["d","u","s"],
  "chaud": ["S","o"], "chaude": ["S","o","d"],
  "froid": ["f","R","w","a"], "froide": ["f","R","w","a","d"],
  "lent": ["l","a~"], "lente": ["l","a~","t"], "rapide": ["R","a","p","i","d"],
  "haut": ["o"], "haute": ["o","t"], "bas": ["b","A"], "basse": ["b","a","s"],

  // — Adverbes
  "très": ["t","R","E"], "trop": ["t","R","o"], "peu": ["p","2"], "beaucoup": ["b","o","k","u"],
  "bien": ["b","j","e~"], "mal": ["m","a","l"],
  "plus": ["p","l","y"], "moins": ["m","w","e~"],
  "toujours": ["t","u","Z","u","R"], "jamais": ["Z","a","m","E"],
  "souvent": ["s","u","v","a~"], "parfois": ["p","a","R","f","w","a"],
  "déjà": ["d","e","Z","a"], "encore": ["a~","k","O","R"],
  "ici": ["i","s","i"], "là": ["l","a"], "là-bas": ["l","a","b","A"],
  "loin": ["l","w","e~"], "près": ["p","R","E"],
  "aussi": ["o","s","i"], "vraiment": ["v","R","E","m","a~"],
  "ensuite": ["a~","s","H","i","t"], "enfin": ["a~","f","e~"],
  "maintenant": ["m","e~","t","@","n","a~"],
  "aujourd'hui": ["o","Z","u","R","d","H","i"],
  "hier": ["j","E","R"], "demain": ["d","@","m","e~"],
  "tôt": ["t","o"], "tard": ["t","a","R"],

  // — Nombres
  "zéro": ["z","e","R","o"], "deux": ["d","2"], "trois": ["t","R","w","a"],
  "quatre": ["k","a","t","R"], "cinq": ["s","e~","k"], "six": ["s","i","s"],
  "sept": ["s","E","t"], "huit": ["H","i","t"], "neuf": ["n","9","f"], "dix": ["d","i","s"],
  "onze": ["o~","z"], "douze": ["d","u","z"], "treize": ["t","R","E","z"],
  "quatorze": ["k","a","t","O","R","z"], "quinze": ["k","e~","z"], "seize": ["s","E","z"],
  "vingt": ["v","e~"], "trente": ["t","R","a~","t"], "quarante": ["k","a","R","a~","t"],
  "cinquante": ["s","e~","k","a~","t"], "soixante": ["s","w","a","s","a~","t"],
  "cent": ["s","a~"], "cents": ["s","a~"], "mille": ["m","i","l"],
  "premier": ["p","R","@","m","j","e"], "première": ["p","R","@","m","j","E","R"],
  "dernier": ["d","E","R","n","j","e"], "dernière": ["d","E","R","n","j","E","R"],

  // — Météo / temps
  "soleil": ["s","O","l","E","j"], "lune": ["l","y","n"],
  "pluie": ["p","l","H","i"], "neige": ["n","E","Z"],
  "vent": ["v","a~"], "nuage": ["n","H","a","Z"], "ciel": ["s","j","E","l"],

  // — Médecine / Logara contexte
  "logara": ["l","O","g","a","R","a"],
  "patient": ["p","a","s","j","a~"], "patiente": ["p","a","s","j","a~","t"],
  "médecin": ["m","e","d","s","e~"], "docteur": ["d","O","k","t","9","R"],
  "infirmier": ["e~","f","i","R","m","j","e"], "infirmière": ["e~","f","i","R","m","j","E","R"],
  "hôpital": ["o","p","i","t","a","l"], "santé": ["s","a~","t","e"],
  "soin": ["s","w","e~"], "soins": ["s","w","e~"],
  "douleur": ["d","u","l","9","R"], "remède": ["R","@","m","E","d"],
  "exercice": ["E","k","s","E","R","s","i","s"], "exercices": ["E","k","s","E","R","s","i","s"],
  "thérapie": ["t","e","R","a","p","i"],

  // — Prénoms typiques (proto)
  "antoine": ["a~","t","w","a","n"],
  "marie": ["m","a","R","i"], "pierre": ["p","j","E","R"],
  "jean": ["Z","a~"], "paul": ["p","O","l"],
  "sophie": ["s","O","f","i"], "luc": ["l","y","k"],
  "claire": ["k","l","E","R"], "emma": ["E","m","a"],
  "léa": ["l","e","a"], "louis": ["l","w","i"],

  // — Mots-outils additionnels
  "très": ["t","R","E"],
  "ainsi": ["e~","s","i"], "alors": ["a","l","O","R"],
  "puis": ["p","H","i"],
  "fais-moi": ["f","E","m","w","a"],
};
// === FIN LEXICON ===

const PHONEME_KEYS = new Set([
  "i","e","E","a","A","O","o","u","y","2","9","@",
  "a~","e~","o~","9~",
  "j","w","H",
  "p","b","t","d","k","g",
  "m","n","J","N",
  "f","v","s","z","S","Z",
  "l","R",
]);

// Phonèmes vocaliques : utilisés pour détecter une voyelle initiale
// dans le mot suivant (déclencheur d'élision schwa).
const VOWEL_PHONEMES = new Set([
  "i","e","E","a","A","O","o","u","y","2","9","@",
  "a~","e~","o~","9~",
]);

// Pronoms sujets pluriels qui déclenchent le -ent muet en 3e p. pluriel.
const PLURAL_SUBJECT_PRONOUNS = new Set(["ils","elles"]);

// Mots-outils susceptibles d'élision schwa devant voyelle.
// Mappage : forme avec schwa → forme élidée (consonne seule).
const SCHWA_ELIDABLE = {
  "le": ["l"],
  "de": ["d"],
  "me": ["m"],
  "te": ["t"],
  "se": ["s"],
  "je": ["Z"],
  "que": ["k"],
  "ne": ["n"],
};

// ─────────────────────────────────────────────────────────────────────────
// Tokenisation : produire la liste des phonèmes depuis une string interne
// ─────────────────────────────────────────────────────────────────────────

function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    if (i + 1 < s.length && s[i + 1] === "~") {
      out.push(s[i] + "~");
      i += 2;
    } else {
      out.push(s[i]);
      i++;
    }
  }
  return out.filter(p => PHONEME_KEYS.has(p));
}

// ─────────────────────────────────────────────────────────────────────────
// Phonemize d'un mot (rule-based)
// ─────────────────────────────────────────────────────────────────────────

function phonemizeWord(word) {
  let s = word.toLowerCase().normalize("NFC");

  // 1. Trigraphes / tetra spéciaux (avant nasales)
  s = s.replace(/œu/g, "9");
  s = s.replace(/oeu/g, "9");
  s = s.replace(/œ/g, "9");
  s = s.replace(/eaux?/g, "o");
  s = s.replace(/aux/g, "o");
  s = s.replace(/eu(?![aeiouéèêë])/g, "2");
  s = s.replace(/au/g, "o");
  s = s.replace(/oin/g, "we~");
  s = s.replace(/oi/g, "wa");
  s = s.replace(/ou(?=[aeiouéèêë])/g, "w"); // ouest, oui
  s = s.replace(/ou/g, "Ω"); // placeholder pour /u/ (sera restauré à la fin pour éviter u→y)
  s = s.replace(/aî|aï/g, "E");
  s = s.replace(/ai/g, "E");
  s = s.replace(/ei/g, "E");
  s = s.replace(/ey/g, "E");

  // 2. Consonnes digraphes
  s = s.replace(/ch/g, "S");
  s = s.replace(/ph/g, "f");
  s = s.replace(/gn/g, "J");
  s = s.replace(/th/g, "t");
  s = s.replace(/sch/g, "S");
  s = s.replace(/qu/g, "k");
  s = s.replace(/gu([eiéèêëy])/g, "g$1");

  // 3. Trigraphes avec semi-voyelles (avant nasales)
  s = s.replace(/ien(?![aeiouéèêë])/g, "je~");
  s = s.replace(/ient(?![aeiouéèêë])/g, "je~");
  s = s.replace(/iens(?![aeiouéèêë])/g, "je~");
  s = s.replace(/tion/g, "sjo~");
  s = s.replace(/tions/g, "sjo~");

  // 4. Nasales
  const nasalGuard = "(?![aeiouéèêëîïôöùûüymn])";
  s = s.replace(new RegExp(`ain${nasalGuard}`, "g"), "e~");
  s = s.replace(new RegExp(`aim${nasalGuard}`, "g"), "e~");
  s = s.replace(new RegExp(`ein${nasalGuard}`, "g"), "e~");
  s = s.replace(new RegExp(`an${nasalGuard}`, "g"), "a~");
  s = s.replace(new RegExp(`am${nasalGuard}`, "g"), "a~");
  s = s.replace(new RegExp(`en${nasalGuard}`, "g"), "a~");
  s = s.replace(new RegExp(`em${nasalGuard}`, "g"), "a~");
  s = s.replace(new RegExp(`in${nasalGuard}`, "g"), "e~");
  s = s.replace(new RegExp(`im${nasalGuard}`, "g"), "e~");
  s = s.replace(new RegExp(`yn${nasalGuard}`, "g"), "e~");
  s = s.replace(new RegExp(`ym${nasalGuard}`, "g"), "e~");
  s = s.replace(new RegExp(`on${nasalGuard}`, "g"), "o~");
  s = s.replace(new RegExp(`om${nasalGuard}`, "g"), "o~");
  s = s.replace(new RegExp(`un${nasalGuard}`, "g"), "9~");
  s = s.replace(new RegExp(`um${nasalGuard}`, "g"), "9~");

  // 5. c/g contexte
  s = s.replace(/c([eiéèêëy])/g, "s$1");
  s = s.replace(/ç/g, "s");
  s = s.replace(/c/g, "k");
  s = s.replace(/g([eiéèêëy])/g, "Z$1");

  // 6. s entre voyelles → z
  s = s.replace(/([aeiouyàâéèêëîïôûü9])s([aeiouyàâéèêëîïôûü92])/g, "$1z$2");

  // 7. Voyelles accentuées
  s = s.replace(/é/g, "e");
  s = s.replace(/è|ê|ë/g, "E");
  s = s.replace(/à/g, "a");
  s = s.replace(/â/g, "A");
  s = s.replace(/î|ï/g, "i");
  s = s.replace(/ô|ö/g, "o");
  s = s.replace(/û|ü|ù/g, "y");

  // 8. Glides : i/u devant voyelle
  // Note: 'u' n'a pas encore été transformé, on regarde les patterns avec 'u' brut
  s = s.replace(/i([aeoO9])/g, "j$1");
  s = s.replace(/u([aeoO9iE])/g, "H$1");

  // 9. y → j en début, sinon i
  s = s.replace(/^y/, "j");
  s = s.replace(/y/g, "i");

  // 10. h muet
  s = s.replace(/h/g, "");

  // 11. r → R
  s = s.replace(/r/g, "R");

  // 12. x → ks (sauf entre voyelles → gz, cas rare)
  s = s.replace(/x/g, "ks");

  // 13. Lettres muettes en fin (sauf c/f/l/r/q qui se prononcent)
  if (s.length > 1) s = s.replace(/[tdspxz]+$/i, "");

  // 14. e final muet
  if (s.length > 1) s = s.replace(/e$/, "");

  // 15. u par défaut → y (français), MAIS pas le placeholder Ω
  s = s.replace(/u/g, "y");
  s = s.replace(/Ω/g, "u"); // restaure les /u/ issus de "ou"

  // 16. e médian → @ (schwa)
  s = s.replace(/e/g, "@");

  // 17. Doubles consonnes → simples
  s = s.replace(/(.)\1+/g, "$1");

  return tokenize(s);
}

// ─────────────────────────────────────────────────────────────────────────
// Helpers contextuels (règles algorithmiques au niveau phrase)
// ─────────────────────────────────────────────────────────────────────────

/**
 * Phonémise un mot isolé (lexique d'abord, sinon règles).
 * Utilisé par les helpers de contexte pour examiner le mot suivant
 * sans dupliquer la logique LEXICON-then-rules.
 */
function lookupPhonemes(word) {
  return LEXICON[word] || phonemizeWord(word);
}

/**
 * Détecte si le mot suivant déclenche une élision schwa (commence par
 * un phonème vocalique). Utilise la phonémisation effective du mot pour
 * couvrir le `h` muet ("le homme" → /lOm/) sans table d'exceptions.
 */
function startsWithVowelSound(word) {
  if (!word) return false;
  // Si le mot contient une apostrophe, on ne regarde que la première partie
  // élidée (qui débute toujours par une consonne) — donc pas de voyelle.
  if (word.includes("'")) return false;
  const ph = lookupPhonemes(word);
  return ph.length > 0 && VOWEL_PHONEMES.has(ph[0]);
}

/**
 * Tente de phonémiser un mot finissant par "-ent" comme une 3e personne
 * du pluriel (terminaison muette). Astuce : on remplace "-ent" par "-e"
 * pour réutiliser la machinerie de phonemizeWord (le `e` final est déjà
 * traité comme muet, et la consonne finale est conservée). Retourne null
 * si le mot ne finit pas par "ent" ou s'il est déjà dans le LEXICON
 * (cas "parlent", "mangent" : confiance au LEXICON).
 */
function phonemizeAsThirdPersonPlural(word) {
  if (LEXICON[word]) return null;
  if (!word.endsWith("ent") || word.length <= 3) return null;
  const stem = word.slice(0, -3) + "e";
  return phonemizeWord(stem);
}

// ─────────────────────────────────────────────────────────────────────────
// API publique : phonemize d'une phrase complète
// ─────────────────────────────────────────────────────────────────────────

/**
 * Convertit un texte en séquence de phonèmes.
 * @param {string} text — phrase ou mot français
 * @returns {Array<{phoneme: string, wordIndex: number, char_start: number, char_end: number}>}
 *          Chaque phonème porte son wordIndex (lien avec le mot source)
 *          et les bornes char_start..char_end dans le texte original
 *          (utile pour highlight pendant lecture).
 */
export function phonemize(text) {
  // Normalise mais conserve les positions
  const lower = text.toLowerCase().normalize("NFC");
  // Tokenise en gardant les positions char
  const tokens = []; // [{word, start, end}]
  const re = /[\p{L}'\-]+/gu;
  let m;
  while ((m = re.exec(lower)) !== null) {
    tokens.push({ word: m[0], start: m.index, end: m.index + m[0].length });
  }

  const out = [];
  tokens.forEach((tok, idx) => {
    let word = tok.word;

    // Règle contextuelle 1 : élision schwa devant voyelle.
    // Mots-outils "le, de, me, te, se, je, que, ne" → consonne seule
    // si le mot suivant commence par un son vocalique.
    if (SCHWA_ELIDABLE[word]) {
      const next = tokens[idx + 1];
      if (next && startsWithVowelSound(next.word)) {
        for (const p of SCHWA_ELIDABLE[word]) {
          out.push({ phoneme: p, wordIndex: idx, char_start: tok.start, char_end: tok.end });
        }
        return;
      }
    }

    // Gestion apostrophe : "l'arbre" → "l" + "arbre"
    if (word.includes("'")) {
      const parts = word.split("'");
      // Premier morceau : élision (l, d, j, m, n, s, t, c, qu, jusqu, presqu, lorsqu, puisqu, quoiqu)
      const first = parts[0];
      const elidedKeys = ["l","d","j","m","n","s","t","c","qu","jusqu","presqu","lorsqu","puisqu","quoiqu"];
      if (elidedKeys.includes(first)) {
        // Premier élément traité comme une consonne unique ou keyword
        const elidedMap = {
          "l": ["l"], "d": ["d"], "j": ["Z"], "m": ["m"], "n": ["n"],
          "s": ["s"], "t": ["t"], "c": ["s"],
          "qu": ["k"], "jusqu": ["Z","y","s","k"], "presqu": ["p","R","E","s","k"],
          "lorsqu": ["l","O","R","s","k"], "puisqu": ["p","H","i","s","k"], "quoiqu": ["k","w","a","k"],
        };
        const elidedPhonemes = elidedMap[first] || [first];
        for (const p of elidedPhonemes) {
          out.push({ phoneme: p, wordIndex: idx, char_start: tok.start, char_end: tok.start + first.length });
        }
        // Reste du mot (après l'apostrophe) : phonemize normalement
        const rest = parts.slice(1).join("'"); // au cas où multiple
        if (rest) {
          const restPhonemes = lookupPhonemes(rest);
          for (const p of restPhonemes) {
            out.push({ phoneme: p, wordIndex: idx, char_start: tok.start + first.length + 1, char_end: tok.end });
          }
        }
        return;
      }
    }

    // Règle contextuelle 2 : -ent muet en 3e personne du pluriel.
    // Activée si le token précédent est "ils"/"elles" ET le mot finit
    // par "ent" ET n'est pas déjà géré par le LEXICON.
    let phonemes = null;
    const prev = tokens[idx - 1];
    if (prev && PLURAL_SUBJECT_PRONOUNS.has(prev.word)) {
      const candidate = phonemizeAsThirdPersonPlural(word);
      if (candidate) phonemes = candidate;
    }

    // Sinon, fallback standard : lexique puis règles.
    if (!phonemes) phonemes = lookupPhonemes(word);
    for (const p of phonemes) {
      out.push({ phoneme: p, wordIndex: idx, char_start: tok.start, char_end: tok.end });
    }
  });

  return out.filter(item => PHONEME_KEYS.has(item.phoneme));
}

/**
 * Helper plus simple : retourne juste la liste des phonèmes (sans positions).
 * @param {string} text
 * @returns {string[]}
 */
export function phonemizeFlat(text) {
  return phonemize(text).map(p => p.phoneme);
}

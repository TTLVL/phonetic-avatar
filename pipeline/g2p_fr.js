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
  "ainsi": ["e~","s","i"], "alors": ["a","l","O","R"],
  "puis": ["p","H","i"],
  "fais-moi": ["f","E","m","w","a"],

  // — Extensions V1.1 : conjugaisons additionnelles, pluriels, féminins, top-1000 Lexique 3
  // Verbe être — formes manquantes
  "étant": ["e","t","a~"], "été": ["e","t","e"],
  "serai": ["s","@","R","e"], "seras": ["s","@","R","a"],
  "serons": ["s","@","R","o~"], "serez": ["s","@","R","e"], "seront": ["s","@","R","o~"],
  "serais": ["s","@","R","E"], "seraient": ["s","@","R","E"],
  "soient": ["s","w","a"], "sois": ["s","w","a"],
  "fut": ["f","y"], "furent": ["f","y","R"],
  // Verbe avoir — formes manquantes
  "ayant": ["E","j","a~"], "ayons": ["E","j","o~"], "ayez": ["E","j","e"],
  "aurai": ["o","R","e"], "auras": ["o","R","a"], "aura": ["o","R","a"],
  "aurons": ["o","R","o~"], "aurez": ["o","R","e"], "auront": ["o","R","o~"],
  "auraient": ["o","R","E"],
  "aient": ["E"], "aie": ["E"], "aies": ["E"], "ait": ["E"],
  // Verbe faire — formes manquantes
  "ferai": ["f","@","R","e"], "ferais": ["f","@","R","E"],
  "ferait": ["f","@","R","E"], "feraient": ["f","@","R","E"],
  "ferons": ["f","@","R","o~"], "ferez": ["f","@","R","e"], "feront": ["f","@","R","o~"],
  "faisais": ["f","@","z","E"], "faisait": ["f","@","z","E"], "faisaient": ["f","@","z","E"],
  "faisant": ["f","@","z","a~"],
  // Verbe aller — formes manquantes
  "allais": ["a","l","E"], "allait": ["a","l","E"], "allaient": ["a","l","E"],
  "allant": ["a","l","a~"], "allons-y": ["a","l","o~","z","i"],
  "irai": ["i","R","e"], "iras": ["i","R","a"], "ira": ["i","R","a"],
  "irons": ["i","R","o~"], "irez": ["i","R","e"], "iront": ["i","R","o~"],
  "irais": ["i","R","E"], "irait": ["i","R","E"], "iraient": ["i","R","E"],
  // Verbe dire — extensions
  "disons": ["d","i","z","o~"], "disez": ["d","i","z","e"], "dites": ["d","i","t"],
  "disais": ["d","i","z","E"], "disaient": ["d","i","z","E"], "disant": ["d","i","z","a~"],
  "dira": ["d","i","R","a"], "dirai": ["d","i","R","e"], "dirais": ["d","i","R","E"],
  "diront": ["d","i","R","o~"],
  // Verbe voir — extensions
  "voyons": ["v","w","a","j","o~"], "voyez": ["v","w","a","j","e"],
  "voyais": ["v","w","a","j","E"], "voyait": ["v","w","a","j","E"], "voyant": ["v","w","a","j","a~"],
  "verra": ["v","E","R","a"], "verrai": ["v","E","R","e"], "verrais": ["v","E","R","E"],
  "verront": ["v","E","R","o~"], "verrons": ["v","E","R","o~"],
  // Verbe savoir — extensions
  "savons": ["s","a","v","o~"], "savez": ["s","a","v","e"],
  "savais": ["s","a","v","E"], "savait": ["s","a","v","E"], "sachant": ["s","a","S","a~"],
  "saura": ["s","o","R","a"], "saurai": ["s","o","R","e"], "saurait": ["s","o","R","E"],
  "su": ["s","y"], "sue": ["s","y"],
  // Verbe pouvoir — extensions
  "pouvons": ["p","u","v","o~"], "pouvez": ["p","u","v","e"],
  "pouvais": ["p","u","v","E"], "pouvait": ["p","u","v","E"], "pouvaient": ["p","u","v","E"],
  "pouvant": ["p","u","v","a~"],
  "pourra": ["p","u","R","a"], "pourrai": ["p","u","R","e"], "pourrait": ["p","u","R","E"],
  "pourraient": ["p","u","R","E"], "pourront": ["p","u","R","o~"], "pourrons": ["p","u","R","o~"],
  // Verbe vouloir — extensions
  "voulons": ["v","u","l","o~"], "voulez": ["v","u","l","e"],
  "voulais": ["v","u","l","E"], "voulaient": ["v","u","l","E"],
  "voulu": ["v","u","l","y"], "voulant": ["v","u","l","a~"],
  "voudrai": ["v","u","d","R","e"], "voudrais": ["v","u","d","R","E"], "voudrait": ["v","u","d","R","E"],
  "voudront": ["v","u","d","R","o~"], "voudrons": ["v","u","d","R","o~"],
  // Verbe venir — extensions
  "venons": ["v","@","n","o~"], "venez": ["v","@","n","e"],
  "venais": ["v","@","n","E"], "venait": ["v","@","n","E"], "venaient": ["v","@","n","E"],
  "venant": ["v","@","n","a~"], "viendra": ["v","j","e~","d","R","a"],
  "viendrai": ["v","j","e~","d","R","e"], "viendrait": ["v","j","e~","d","R","E"],
  "viendront": ["v","j","e~","d","R","o~"],
  // Verbe tenir — extensions
  "tenons": ["t","@","n","o~"], "tenez": ["t","@","n","e"],
  "tenait": ["t","@","n","E"], "tenais": ["t","@","n","E"], "tenant": ["t","@","n","a~"],
  "tenue": ["t","@","n","y"],
  "tiendra": ["t","j","e~","d","R","a"], "tiendrai": ["t","j","e~","d","R","e"],
  // Verbe prendre — extensions
  "prenons": ["p","R","@","n","o~"], "prenez": ["p","R","@","n","e"],
  "prenait": ["p","R","@","n","E"], "prenais": ["p","R","@","n","E"],
  "prenant": ["p","R","@","n","a~"], "prendra": ["p","R","a~","d","R","a"],
  "prendrai": ["p","R","a~","d","R","e"], "prendrait": ["p","R","a~","d","R","E"],
  // Verbe mettre — extensions
  "mettons": ["m","E","t","o~"], "mettez": ["m","E","t","e"],
  "mettait": ["m","E","t","E"], "mettais": ["m","E","t","E"], "mettant": ["m","E","t","a~"],
  "mettra": ["m","E","t","R","a"], "mettrai": ["m","E","t","R","e"],
  // Verbe donner — formes additionnelles
  "donnons": ["d","O","n","o~"], "donnez": ["d","O","n","e"], "donnent": ["d","O","n"],
  "donnais": ["d","O","n","E"], "donnait": ["d","O","n","E"], "donnaient": ["d","O","n","E"],
  "donnant": ["d","O","n","a~"], "donnera": ["d","O","n","@","R","a"],
  // Verbe parler — formes additionnelles
  "parlais": ["p","a","R","l","E"], "parlait": ["p","a","R","l","E"], "parlaient": ["p","a","R","l","E"],
  "parlant": ["p","a","R","l","a~"], "parlera": ["p","a","R","l","@","R","a"],
  "parles": ["p","a","R","l"],
  // Verbe manger — formes additionnelles
  "manges": ["m","a~","Z"], "mangeons": ["m","a~","Z","o~"], "mangez": ["m","a~","Z","e"],
  "mangeais": ["m","a~","Z","E"], "mangeait": ["m","a~","Z","E"],
  "mangeant": ["m","a~","Z","a~"], "mangera": ["m","a~","Z","@","R","a"],
  // Verbe boire — extensions
  "buvons": ["b","y","v","o~"], "buvez": ["b","y","v","e"],
  "buvais": ["b","y","v","E"], "buvait": ["b","y","v","E"], "buvant": ["b","y","v","a~"],
  "boira": ["b","w","a","R","a"], "boirai": ["b","w","a","R","e"], "boirait": ["b","w","a","R","E"],
  // Verbe lire — extensions
  "lisons": ["l","i","z","o~"], "lisez": ["l","i","z","e"],
  "lisait": ["l","i","z","E"], "lisais": ["l","i","z","E"], "lisant": ["l","i","z","a~"],
  "lira": ["l","i","R","a"], "lirai": ["l","i","R","e"], "lirait": ["l","i","R","E"],
  // Verbe écrire — extensions
  "écrivons": ["e","k","R","i","v","o~"], "écrivez": ["e","k","R","i","v","e"],
  "écrivait": ["e","k","R","i","v","E"], "écrivais": ["e","k","R","i","v","E"],
  "écrivant": ["e","k","R","i","v","a~"], "écrira": ["e","k","R","i","R","a"],
  "écrirai": ["e","k","R","i","R","e"],
  // Verbe écouter — extensions
  "écoutes": ["e","k","u","t"], "écoutent": ["e","k","u","t"],
  "écoutons": ["e","k","u","t","o~"], "écoutez": ["e","k","u","t","e"],
  "écoutais": ["e","k","u","t","E"], "écoutait": ["e","k","u","t","E"],
  // Verbe regarder — extensions
  "regardes": ["R","@","g","a","R","d"],
  "regardons": ["R","@","g","a","R","d","o~"], "regardez": ["R","@","g","a","R","d","e"],
  "regardais": ["R","@","g","a","R","d","E"], "regardait": ["R","@","g","a","R","d","E"],
  // Verbe marcher — extensions
  "marches": ["m","a","R","S"], "marchent": ["m","a","R","S"],
  "marchons": ["m","a","R","S","o~"], "marchez": ["m","a","R","S","e"],
  "marchait": ["m","a","R","S","E"], "marchais": ["m","a","R","S","E"],
  // Verbe courir — extensions (3sg "court" déjà présent comme adjectif)
  "cours": ["k","u","R"], "courons": ["k","u","R","o~"], "courez": ["k","u","R","e"],
  "courent": ["k","u","R"], "courait": ["k","u","R","E"], "courais": ["k","u","R","E"],
  // Verbe dormir — extensions
  "dors": ["d","O","R"], "dormons": ["d","O","R","m","o~"], "dormez": ["d","O","R","m","e"],
  "dormais": ["d","O","R","m","E"], "dormait": ["d","O","R","m","E"], "dormi": ["d","O","R","m","i"],
  // Verbe ouvrir — extensions
  "ouvres": ["u","v","R"], "ouvrent": ["u","v","R"],
  "ouvrons": ["u","v","R","o~"], "ouvrez": ["u","v","R","e"],
  "ouvrais": ["u","v","R","E"], "ouvrait": ["u","v","R","E"], "ouverte": ["u","v","E","R","t"],
  // Verbe fermer — extensions
  "fermes": ["f","E","R","m"], "ferment": ["f","E","R","m"],
  "fermons": ["f","E","R","m","o~"], "fermez": ["f","E","R","m","e"],
  "fermait": ["f","E","R","m","E"], "fermais": ["f","E","R","m","E"],
  // Verbe aimer — extensions
  "aiment": ["E","m"], "aimons": ["E","m","o~"], "aimez": ["E","m","e"],
  "aimais": ["E","m","E"], "aimait": ["E","m","E"], "aimaient": ["E","m","E"],
  "aimant": ["E","m","a~"], "aimera": ["E","m","@","R","a"],
  // Verbe trouver — extensions
  "trouves": ["t","R","u","v"], "trouvent": ["t","R","u","v"],
  "trouvons": ["t","R","u","v","o~"], "trouvez": ["t","R","u","v","e"],
  "trouvais": ["t","R","u","v","E"], "trouvait": ["t","R","u","v","E"],
  // Verbe chercher — extensions
  "cherches": ["S","E","R","S"], "cherchent": ["S","E","R","S"],
  "cherchons": ["S","E","R","S","o~"], "cherchez": ["S","E","R","S","e"],
  "cherchait": ["S","E","R","S","E"], "cherché": ["S","E","R","S","e"],
  // Verbe passer — extensions
  "passes": ["p","a","s"], "passent": ["p","a","s"],
  "passons": ["p","a","s","o~"], "passez": ["p","a","s","e"],
  "passait": ["p","a","s","E"], "passais": ["p","a","s","E"],
  // Verbe rester — extensions
  "restes": ["R","E","s","t"], "restent": ["R","E","s","t"],
  "restons": ["R","E","s","t","o~"], "restez": ["R","E","s","t","e"],
  "restait": ["R","E","s","t","E"], "resté": ["R","E","s","t","e"], "restée": ["R","E","s","t","e"],
  // Verbe porter — extensions
  "portes": ["p","O","R","t"], "portent": ["p","O","R","t"],
  "portons": ["p","O","R","t","o~"], "portez": ["p","O","R","t","e"],
  "portait": ["p","O","R","t","E"], "portais": ["p","O","R","t","E"], "porté": ["p","O","R","t","e"],
  // Nouveaux verbes courants
  "demander": ["d","@","m","a~","d","e"], "demande": ["d","@","m","a~","d"],
  "demandes": ["d","@","m","a~","d"], "demandent": ["d","@","m","a~","d"],
  "demandé": ["d","@","m","a~","d","e"], "demandait": ["d","@","m","a~","d","E"],
  "répondre": ["R","e","p","o~","d","R"], "réponds": ["R","e","p","o~"], "répond": ["R","e","p","o~"],
  "répondu": ["R","e","p","o~","d","y"], "réponse": ["R","e","p","o~","s"],
  "comprendre": ["k","o~","p","R","a~","d","R"], "comprends": ["k","o~","p","R","a~"],
  "comprend": ["k","o~","p","R","a~"], "comprennent": ["k","o~","p","R","E","n"],
  "compris": ["k","o~","p","R","i"], "comprise": ["k","o~","p","R","i","z"],
  "apprendre": ["a","p","R","a~","d","R"], "apprends": ["a","p","R","a~"], "apprend": ["a","p","R","a~"],
  "appris": ["a","p","R","i"], "apprise": ["a","p","R","i","z"],
  "attendre": ["a","t","a~","d","R"], "attends": ["a","t","a~"], "attend": ["a","t","a~"],
  "attendu": ["a","t","a~","d","y"], "attendant": ["a","t","a~","d","a~"],
  "entendre": ["a~","t","a~","d","R"], "entends": ["a~","t","a~"], "entend": ["a~","t","a~"],
  "entendu": ["a~","t","a~","d","y"], "entendent": ["a~","t","a~","d"],
  "rendre": ["R","a~","d","R"], "rends": ["R","a~"], "rend": ["R","a~"],
  "rendu": ["R","a~","d","y"],
  "vendre": ["v","a~","d","R"], "vends": ["v","a~"], "vend": ["v","a~"],
  "vendu": ["v","a~","d","y"], "vente": ["v","a~","t"],
  "perdre": ["p","E","R","d","R"], "perds": ["p","E","R"], "perd": ["p","E","R"],
  "perdu": ["p","E","R","d","y"], "perdent": ["p","E","R","d"],
  "vendeur": ["v","a~","d","9","R"],
  "partir": ["p","a","R","t","i","R"], "pars": ["p","a","R"], "part": ["p","a","R"],
  "partons": ["p","a","R","t","o~"], "partez": ["p","a","R","t","e"],
  "partent": ["p","a","R","t"], "parti": ["p","a","R","t","i"], "partie": ["p","a","R","t","i"],
  "sortir": ["s","O","R","t","i","R"], "sors": ["s","O","R"], "sort": ["s","O","R"],
  "sortons": ["s","O","R","t","o~"], "sortez": ["s","O","R","t","e"],
  "sortent": ["s","O","R","t"], "sorti": ["s","O","R","t","i"], "sortie": ["s","O","R","t","i"],
  "finir": ["f","i","n","i","R"], "finis": ["f","i","n","i"], "finit": ["f","i","n","i"],
  "finissons": ["f","i","n","i","s","o~"], "finissez": ["f","i","n","i","s","e"],
  "finissent": ["f","i","n","i","s"], "fini": ["f","i","n","i"], "finie": ["f","i","n","i"],
  "choisir": ["S","w","a","z","i","R"], "choisis": ["S","w","a","z","i"], "choisit": ["S","w","a","z","i"],
  "choisi": ["S","w","a","z","i"], "choix": ["S","w","a"],
  "réussir": ["R","e","y","s","i","R"], "réussit": ["R","e","y","s","i"],
  "appelles": ["a","p","E","l"], "appellent": ["a","p","E","l"],
  "appelons": ["a","p","l","o~"], "appelez": ["a","p","l","e"], "appelé": ["a","p","l","e"],
  "arriver": ["a","R","i","v","e"], "arrive": ["a","R","i","v"], "arrives": ["a","R","i","v"],
  "arrivent": ["a","R","i","v"], "arrivons": ["a","R","i","v","o~"], "arrivez": ["a","R","i","v","e"],
  "arrivé": ["a","R","i","v","e"], "arrivée": ["a","R","i","v","e"],
  "entrer": ["a~","t","R","e"], "entres": ["a~","t","R"],
  "entrent": ["a~","t","R"], "entrons": ["a~","t","R","o~"], "entrez": ["a~","t","R","e"],
  "entré": ["a~","t","R","e"], "entrée": ["a~","t","R","e"],
  "monter": ["m","o~","t","e"], "monte": ["m","o~","t"], "montes": ["m","o~","t"],
  "montent": ["m","o~","t"], "monté": ["m","o~","t","e"],
  "descendre": ["d","e","s","a~","d","R"], "descends": ["d","e","s","a~"], "descend": ["d","e","s","a~"],
  "descendu": ["d","e","s","a~","d","y"], "descendent": ["d","e","s","a~","d"],
  "tomber": ["t","o~","b","e"], "tombe": ["t","o~","b"],
  "tombes": ["t","o~","b"], "tombent": ["t","o~","b"], "tombé": ["t","o~","b","e"],
  "rentrer": ["R","a~","t","R","e"], "rentre": ["R","a~","t","R"],
  "rappeler": ["R","a","p","l","e"], "rappelle": ["R","a","p","E","l"],
  "expliquer": ["E","k","s","p","l","i","k","e"], "explique": ["E","k","s","p","l","i","k"],
  "expliqué": ["E","k","s","p","l","i","k","e"],
  "essayer": ["e","s","E","j","e"], "essaie": ["e","s","E"], "essaye": ["e","s","E","j"],
  "essayé": ["e","s","E","j","e"],
  "envoyer": ["a~","v","w","a","j","e"], "envoie": ["a~","v","w","a"], "envoyé": ["a~","v","w","a","j","e"],
  "recevoir": ["R","@","s","@","v","w","a","R"], "reçois": ["R","@","s","w","a"], "reçoit": ["R","@","s","w","a"],
  "reçu": ["R","@","s","y"], "reçue": ["R","@","s","y"],
  "devoir": ["d","@","v","w","a","R"], "dois": ["d","w","a"], "doit": ["d","w","a"],
  "doivent": ["d","w","a","v"], "devons": ["d","@","v","o~"], "devez": ["d","@","v","e"],
  "devais": ["d","@","v","E"], "devait": ["d","@","v","E"], "devra": ["d","@","v","R","a"],
  "devrais": ["d","@","v","R","E"], "devrait": ["d","@","v","R","E"], "dû": ["d","y"], "due": ["d","y"],
  "falloir": ["f","a","l","w","a","R"], "faut": ["f","o"], "fallait": ["f","a","l","E"],
  "faudra": ["f","o","d","R","a"], "faudrait": ["f","o","d","R","E"],
  "vivre": ["v","i","v","R"], "vis": ["v","i"], "vit": ["v","i"], "vivent": ["v","i","v"],
  "vivons": ["v","i","v","o~"], "vivez": ["v","i","v","e"], "vécu": ["v","e","k","y"],
  "rire": ["R","i","R"], "ris": ["R","i"], "rit": ["R","i"], "rient": ["R","i"],
  "pleurer": ["p","l","9","R","e"], "pleure": ["p","l","9","R"], "pleurent": ["p","l","9","R"],
  "chanter": ["S","a~","t","e"], "chante": ["S","a~","t"], "chantes": ["S","a~","t"],
  "chantent": ["S","a~","t"], "chanté": ["S","a~","t","e"], "chanson": ["S","a~","s","o~"],
  "danser": ["d","a~","s","e"], "danse": ["d","a~","s"], "danses": ["d","a~","s"],
  "jouer": ["Z","u","e"], "joue": ["Z","u"], "joues": ["Z","u"], "jouent": ["Z","u"],
  "jouons": ["Z","u","o~"], "jouez": ["Z","u","e"], "joué": ["Z","u","e"], "jeu": ["Z","2"], "jeux": ["Z","2"],
  "travailler": ["t","R","a","v","a","j","e"], "travaille": ["t","R","a","v","a","j"],
  "travailles": ["t","R","a","v","a","j"], "travaillent": ["t","R","a","v","a","j"],
  "travaillé": ["t","R","a","v","a","j","e"],
  "acheter": ["a","S","t","e"], "achète": ["a","S","E","t"], "achètent": ["a","S","E","t"],
  "acheté": ["a","S","t","e"], "achat": ["a","S","a"],
  "payer": ["p","E","j","e"], "paie": ["p","E"], "paye": ["p","E","j"], "payé": ["p","E","j","e"],
  "compter": ["k","o~","t","e"], "compte": ["k","o~","t"], "comptes": ["k","o~","t"],
  "comptent": ["k","o~","t"], "compté": ["k","o~","t","e"],
  "penser": ["p","a~","s","e"], "pense": ["p","a~","s"], "penses": ["p","a~","s"],
  "pensent": ["p","a~","s"], "pensé": ["p","a~","s","e"], "pensée": ["p","a~","s","e"],
  "croire": ["k","R","w","a","R"], "crois": ["k","R","w","a"], "croit": ["k","R","w","a"],
  "croient": ["k","R","w","a"], "croyons": ["k","R","w","a","j","o~"], "croyez": ["k","R","w","a","j","e"],
  "cru": ["k","R","y"], "crue": ["k","R","y"],
  "sentir": ["s","a~","t","i","R"], "sens": ["s","a~"], "sent": ["s","a~"],
  "sentons": ["s","a~","t","o~"], "sentent": ["s","a~","t"], "senti": ["s","a~","t","i"],
  "servir": ["s","E","R","v","i","R"], "sers": ["s","E","R"], "sert": ["s","E","R"],
  "servons": ["s","E","R","v","o~"], "servent": ["s","E","R","v"], "servi": ["s","E","R","v","i"],
  "service": ["s","E","R","v","i","s"],
  "suivre": ["s","H","i","v","R"], "suit": ["s","H","i"],
  "suivons": ["s","H","i","v","o~"], "suivent": ["s","H","i","v"], "suivi": ["s","H","i","v","i"],
  "connaître": ["k","O","n","E","t","R"], "connais": ["k","O","n","E"], "connaît": ["k","O","n","E"],
  "connaissons": ["k","O","n","E","s","o~"], "connaissez": ["k","O","n","E","s","e"],
  "connaissent": ["k","O","n","E","s"], "connu": ["k","O","n","y"], "connue": ["k","O","n","y"],
  "naître": ["n","E","t","R"], "né": ["n","e"], "née": ["n","e"], "naît": ["n","E"],
  "mourir": ["m","u","R","i","R"], "meurs": ["m","9","R"], "meurt": ["m","9","R"],
  "meurent": ["m","9","R"], "mort": ["m","O","R"], "morte": ["m","O","R","t"],

  // — Substantifs courants supplémentaires (top-1000 Lexique 3)
  "chose": ["S","o","z"], "choses": ["S","o","z"],
  "personne": ["p","E","R","s","O","n"], "personnes": ["p","E","R","s","O","n"],
  "gens": ["Z","a~"], "groupe": ["g","R","u","p"], "groupes": ["g","R","u","p"],
  "places": ["p","l","a","s"],
  "côté": ["k","o","t","e"], "côtés": ["k","o","t","e"],
  "moment": ["m","O","m","a~"], "moments": ["m","O","m","a~"],
  "fin": ["f","e~"], "début": ["d","e","b","y"],
  "raison": ["R","E","z","o~"], "raisons": ["R","E","z","o~"],
  "façon": ["f","a","s","o~"], "façons": ["f","a","s","o~"],
  "idée": ["i","d","e"], "idées": ["i","d","e"],
  "histoire": ["i","s","t","w","a","R"], "histoires": ["i","s","t","w","a","R"],
  "question": ["k","E","s","t","j","o~"], "questions": ["k","E","s","t","j","o~"],
  "problème": ["p","R","O","b","l","E","m"], "problèmes": ["p","R","O","b","l","E","m"],
  "exemple": ["E","g","z","a~","p","l"], "exemples": ["E","g","z","a~","p","l"],
  "nom": ["n","o~"], "noms": ["n","o~"],
  "mot": ["m","o"], "mots": ["m","o"],
  "phrase": ["f","R","a","z"], "phrases": ["f","R","a","z"],
  "lettre": ["l","E","t","R"], "lettres": ["l","E","t","R"],
  "page": ["p","a","Z"], "pages": ["p","a","Z"],
  "papier": ["p","a","p","j","e"], "papiers": ["p","a","p","j","e"],
  "argent": ["a","R","Z","a~"], "monnaie": ["m","O","n","E"],
  "prix": ["p","R","i"], "valeur": ["v","a","l","9","R"],
  "force": ["f","O","R","s"], "forces": ["f","O","R","s"],
  "effort": ["e","f","O","R"], "efforts": ["e","f","O","R"],
  "nombre": ["n","o~","b","R"], "nombres": ["n","o~","b","R"],
  "milieu": ["m","i","l","j","2"],
  "centre": ["s","a~","t","R"], "centres": ["s","a~","t","R"],
  "bord": ["b","O","R"], "bords": ["b","O","R"],
  "droite": ["d","R","w","a","t"], "gauche": ["g","o","S"],
  "devant": ["d","@","v","a~"], "derrière": ["d","E","R","j","E","R"],
  "intérieur": ["e~","t","e","R","j","9","R"],
  "extérieur": ["E","k","s","t","e","R","j","9","R"],

  // — Lieux
  "village": ["v","i","l","a","Z"],
  "place": ["p","l","a","s"], "route": ["R","u","t"],
  "chemin": ["S","@","m","e~"], "chemins": ["S","@","m","e~"],
  "quartier": ["k","a","R","t","j","e"], "région": ["R","e","Z","j","o~"],
  "campagne": ["k","a~","p","a","J"], "montagne": ["m","o~","t","a","J"],
  "mer": ["m","E","R"], "plage": ["p","l","a","Z"], "île": ["i","l"], "îles": ["i","l"],
  "rivière": ["R","i","v","j","E","R"], "fleuve": ["f","l","9","v"],
  "forêt": ["f","O","R","E"], "arbre": ["a","R","b","R"], "arbres": ["a","R","b","R"],
  "fleur": ["f","l","9","R"], "fleurs": ["f","l","9","R"],
  "jardin": ["Z","a","R","d","e~"], "jardins": ["Z","a","R","d","e~"],
  "champ": ["S","a~"], "champs": ["S","a~"],
  "bureau": ["b","y","R","o"], "bureaux": ["b","y","R","o"],
  "chambre": ["S","a~","b","R"], "chambres": ["S","a~","b","R"],
  "cuisine": ["k","H","i","z","i","n"], "salle": ["s","a","l"], "salles": ["s","a","l"],
  "salon": ["s","a","l","o~"], "couloir": ["k","u","l","w","a","R"],
  "étage": ["e","t","a","Z"], "étages": ["e","t","a","Z"],
  "magasin": ["m","a","g","a","z","e~"], "magasins": ["m","a","g","a","z","e~"],
  "marchés": ["m","a","R","S","e"],
  "restaurant": ["R","E","s","t","o","R","a~"],
  "université": ["y","n","i","v","E","R","s","i","t","e"], "lycée": ["l","i","s","e"],
  "collège": ["k","O","l","E","Z"], "classe": ["k","l","a","s"], "classes": ["k","l","a","s"],
  "gare": ["g","a","R"], "aéroport": ["a","e","R","O","p","O","R"],
  "bus": ["b","y","s"], "métro": ["m","e","t","R","o"], "avion": ["a","v","j","o~"],

  // — Animaux
  "animal": ["a","n","i","m","a","l"], "animaux": ["a","n","i","m","o"],
  "vache": ["v","a","S"], "vaches": ["v","a","S"],
  "cheval": ["S","@","v","a","l"], "chevaux": ["S","@","v","o"],
  "mouton": ["m","u","t","o~"], "moutons": ["m","u","t","o~"],
  "cochon": ["k","O","S","o~"], "cochons": ["k","O","S","o~"],
  "poule": ["p","u","l"], "poules": ["p","u","l"],
  "coq": ["k","O","k"], "canard": ["k","a","n","a","R"],
  "lapin": ["l","a","p","e~"], "lapins": ["l","a","p","e~"],
  "souris": ["s","u","R","i"], "rat": ["R","a"], "rats": ["R","a"],
  "loup": ["l","u"], "renard": ["R","@","n","a","R"], "ours": ["u","R","s"],
  "lion": ["l","j","o~"], "tigre": ["t","i","g","R"], "éléphant": ["e","l","e","f","a~"],
  "singe": ["s","e~","Z"], "poisson": ["p","w","a","s","o~"], "poissons": ["p","w","a","s","o~"],

  // — Nourriture
  "fruit": ["f","R","H","i"], "fruits": ["f","R","H","i"],
  "légume": ["l","e","g","y","m"], "légumes": ["l","e","g","y","m"],
  "pomme": ["p","O","m"], "pommes": ["p","O","m"],
  "poire": ["p","w","a","R"], "banane": ["b","a","n","a","n"],
  "fraise": ["f","R","E","z"],
  "tomate": ["t","O","m","a","t"], "carotte": ["k","a","R","O","t"],
  "salade": ["s","a","l","a","d"], "viande": ["v","j","a~","d"],
  "poulet": ["p","u","l","E"], "porc": ["p","O","R"],
  "fromage": ["f","R","O","m","a","Z"], "beurre": ["b","9","R"],
  "oeuf": ["9","f"], "oeufs": ["2"], "œuf": ["9","f"], "œufs": ["2"],
  "sucre": ["s","y","k","R"], "sel": ["s","E","l"], "poivre": ["p","w","a","v","R"],
  "huile": ["H","i","l"], "vinaigre": ["v","i","n","E","g","R"],
  "soupe": ["s","u","p"], "gâteau": ["g","A","t","o"], "gâteaux": ["g","A","t","o"],
  "biscuit": ["b","i","s","k","H","i"], "chocolat": ["S","O","k","O","l","a"],
  "bonbon": ["b","o~","b","o~"], "bonbons": ["b","o~","b","o~"],

  // — Numéros (manquants)
  "vingt-et-un": ["v","e~","t","e","9~"], "trente-deux": ["t","R","a~","t","d","2"],
  "quatre-vingts": ["k","a","t","R","@","v","e~"], "quatre-vingt-dix": ["k","a","t","R","@","v","e~","d","i","s"],
  "soixante-dix": ["s","w","a","s","a~","t","d","i","s"],
  "deuxième": ["d","2","z","j","E","m"], "troisième": ["t","R","w","a","z","j","E","m"],
  "quatrième": ["k","a","t","R","i","E","m"], "cinquième": ["s","e~","k","j","E","m"],
  "sixième": ["s","i","z","j","E","m"], "septième": ["s","E","t","j","E","m"],
  "huitième": ["H","i","t","j","E","m"], "neuvième": ["n","9","v","j","E","m"],
  "dixième": ["d","i","z","j","E","m"], "centième": ["s","a~","t","j","E","m"],

  // — Adjectifs supplémentaires + féminins/pluriels
  "fou": ["f","u"], "folle": ["f","O","l"], "fous": ["f","u"], "folles": ["f","O","l"],
  "vrai": ["v","R","E"], "vraie": ["v","R","E"], "vrais": ["v","R","E"], "vraies": ["v","R","E"],
  "faux": ["f","o"], "fausse": ["f","o","s"], "fausses": ["f","o","s"],
  "neuve": ["n","9","v"], "neuves": ["n","9","v"],
  "ancien": ["a~","s","j","e~"], "ancienne": ["a~","s","j","E","n"],
  "premières": ["p","R","@","m","j","E","R"],
  "secondes": ["s","@","g","o~","d"],
  "telle": ["t","E","l"], "tel": ["t","E","l"],
  "tels": ["t","E","l"], "telles": ["t","E","l"],
  "certain": ["s","E","R","t","e~"], "certaine": ["s","E","R","t","E","n"],
  "certains": ["s","E","R","t","e~"], "certaines": ["s","E","R","t","E","n"],
  "plein": ["p","l","e~"], "pleine": ["p","l","E","n"],
  "vide": ["v","i","d"], "vides": ["v","i","d"],
  "propre": ["p","R","O","p","R"], "propres": ["p","R","O","p","R"],
  "sale": ["s","a","l"], "sales": ["s","a","l"],
  "lourd": ["l","u","R"], "lourde": ["l","u","R","d"],
  "léger": ["l","e","Z","e"], "légère": ["l","e","Z","E","R"],
  "calme": ["k","a","l","m"], "calmes": ["k","a","l","m"],
  "triste": ["t","R","i","s","t"], "tristes": ["t","R","i","s","t"],
  "content": ["k","o~","t","a~"], "contente": ["k","o~","t","a~","t"],
  "heureux": ["9","R","2"], "heureuse": ["9","R","2","z"],
  "malheureux": ["m","a","l","9","R","2"], "malheureuse": ["m","a","l","9","R","2","z"],
  "important": ["e~","p","O","R","t","a~"], "importante": ["e~","p","O","R","t","a~","t"],
  "intéressant": ["e~","t","e","R","E","s","a~"], "intéressante": ["e~","t","e","R","E","s","a~","t"],
  "possible": ["p","O","s","i","b","l"], "impossible": ["e~","p","O","s","i","b","l"],
  "simple": ["s","e~","p","l"], "simples": ["s","e~","p","l"],
  "complet": ["k","o~","p","l","E"], "complète": ["k","o~","p","l","E","t"],
  "seul": ["s","9","l"], "seule": ["s","9","l"], "seuls": ["s","9","l"], "seules": ["s","9","l"],
  "libre": ["l","i","b","R"], "libres": ["l","i","b","R"],
  "morts": ["m","O","R"], "mortes": ["m","O","R","t"],
  "vivant": ["v","i","v","a~"], "vivante": ["v","i","v","a~","t"],
  "blancs": ["b","l","a~"], "blanches": ["b","l","a~","S"],
  "rouges": ["R","u","Z"],
  "verts": ["v","E","R"], "vertes": ["v","E","R","t"],
  "noirs": ["n","w","a","R"], "noires": ["n","w","a","R"],
  "petits": ["p","@","t","i"], "petites": ["p","@","t","i","t"],
  "grands": ["g","R","a~"], "grandes": ["g","R","a~","d"],
  "beaux": ["b","o"], "belles": ["b","E","l"],

  // — Mots-outils, conjonctions, adverbes additionnels
  "puisque": ["p","H","i","s","k","@"], "lorsque": ["l","O","R","s","k","@"],
  "tandis": ["t","a~","d","i"], "alors-que": ["a","l","O","R","k","@"],
  "pourtant": ["p","u","R","t","a~"], "cependant": ["s","@","p","a~","d","a~"],
  "néanmoins": ["n","e","a~","m","w","e~"], "toutefois": ["t","u","t","f","w","a"],
  "d'abord": ["d","a","b","O","R"],
  "finalement": ["f","i","n","a","l","m","a~"],
  "presque": ["p","R","E","s","k"], "même-pas": ["m","E","m","p","a"],
  "bientôt": ["b","j","e~","t","o"],
  "surtout": ["s","y","R","t","u"], "soudain": ["s","u","d","e~"], "vite": ["v","i","t"],
  "lentement": ["l","a~","t","m","a~"], "rapidement": ["R","a","p","i","d","m","a~"],
  "doucement": ["d","u","s","m","a~"], "facilement": ["f","a","s","i","l","m","a~"],
  "heureusement": ["9","R","2","z","m","a~"], "malheureusement": ["m","a","l","9","R","2","z","m","a~"],
  "seulement": ["s","9","l","m","a~"],
  "exactement": ["E","g","z","a","k","t","m","a~"], "complètement": ["k","o~","p","l","E","t","m","a~"],
  "naturellement": ["n","a","t","y","R","E","l","m","a~"],
  "absolument": ["a","b","s","O","l","y","m","a~"],
  "probablement": ["p","R","O","b","a","b","l","m","a~"],
  "généralement": ["Z","e","n","e","R","a","l","m","a~"],

  // — Famille / corps additionnel
  "frère": ["f","R","E","R"], "frères": ["f","R","E","R"],
  "soeur": ["s","9","R"], "soeurs": ["s","9","R"], "sœur": ["s","9","R"], "sœurs": ["s","9","R"],
  "père": ["p","E","R"], "pères": ["p","E","R"], "mère": ["m","E","R"], "mères": ["m","E","R"],
  "fils": ["f","i","s"], "parents": ["p","a","R","a~"],
  "grand-père": ["g","R","a~","p","E","R"], "grand-mère": ["g","R","a~","m","E","R"],
  "oncle": ["o~","k","l"], "tante": ["t","a~","t"],
  "cousin": ["k","u","z","e~"], "cousine": ["k","u","z","i","n"],
  "neveu": ["n","@","v","2"], "nièce": ["n","j","E","s"],
  "mari": ["m","a","R","i"], "épouse": ["e","p","u","z"],
  "bébé": ["b","e","b","e"], "bébés": ["b","e","b","e"],
  "doigt": ["d","w","a"], "doigts": ["d","w","a"],
  "ongle": ["o~","g","l"], "ongles": ["o~","g","l"],
  "épaule": ["e","p","o","l"], "épaules": ["e","p","o","l"],
  "genou": ["Z","@","n","u"], "genoux": ["Z","@","n","u"],
  "cou": ["k","u"],
  "cheveu": ["S","@","v","2"], "cheveux": ["S","@","v","2"],
  "peau": ["p","o"], "os": ["O","s"], "sang": ["s","a~"],
  "voix": ["v","w","a"], "respiration": ["R","E","s","p","i","R","a","s","j","o~"],

  // — Vocabulaire orthophonique / médical
  "parole": ["p","a","R","O","l"], "paroles": ["p","a","R","O","l"],
  "phonème": ["f","O","n","E","m"], "phonèmes": ["f","O","n","E","m"],
  "voyelle": ["v","w","a","j","E","l"], "voyelles": ["v","w","a","j","E","l"],
  "consonne": ["k","o~","s","O","n"], "consonnes": ["k","o~","s","O","n"],
  "syllabe": ["s","i","l","a","b"], "syllabes": ["s","i","l","a","b"],
  "texte": ["t","E","k","s","t"], "textes": ["t","E","k","s","t"],
  "lecture": ["l","E","k","t","y","R"], "écriture": ["e","k","R","i","t","y","R"],
  "rééducation": ["R","e","e","d","y","k","a","s","j","o~"],
  "orthophoniste": ["O","R","t","O","f","O","n","i","s","t"], "orthophonie": ["O","R","t","O","f","O","n","i"],
  "aphasie": ["a","f","a","z","i"], "trouble": ["t","R","u","b","l"], "troubles": ["t","R","u","b","l"],
  "langage": ["l","a~","g","a","Z"], "communication": ["k","O","m","y","n","i","k","a","s","j","o~"],
  "articulation": ["a","R","t","i","k","y","l","a","s","j","o~"],
  "prononciation": ["p","R","O","n","o~","s","j","a","s","j","o~"],
  "geste": ["Z","E","s","t"], "gestes": ["Z","E","s","t"],
  "exercer": ["E","g","z","E","R","s","e"], "exerce": ["E","g","z","E","R","s"],
  "répéter": ["R","e","p","e","t","e"], "répète": ["R","e","p","E","t"], "répètent": ["R","e","p","E","t"],

  // === FIN LEXICON ===
};

const PHONEME_KEYS = new Set([
  "i","e","E","a","A","O","o","u","y","2","9","@",
  "a~","e~","o~","9~",
  "j","w","H",
  "p","b","t","d","k","g",
  "m","n","J","N",
  "f","v","s","z","S","Z",
  "l","R",
]);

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
          const restPhonemes = LEXICON[rest] || phonemizeWord(rest);
          for (const p of restPhonemes) {
            out.push({ phoneme: p, wordIndex: idx, char_start: tok.start + first.length + 1, char_end: tok.end });
          }
        }
        return;
      }
    }
    // Cherche dans le lexique d'abord
    let phonemes = LEXICON[word];
    if (!phonemes) {
      phonemes = phonemizeWord(word);
    }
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

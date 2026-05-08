// pipeline/test_g2p_fr.mjs
// Suite de tests Node ≥18 (stdlib node:test) pour pipeline/g2p_fr.js.
// Usage : node --test pipeline/test_g2p_fr.mjs
// ≥50 assertions couvrant : mots simples, articles, élisions, conjugaisons,
// pluriels, féminins, nasales, trigraphes/digraphes, glides et phrases types
// orthophoniques. Les cas dépendants des règles encore à livrer par U2
// (terminaisons muettes, accents médians) sont marqués `t.skip()`.

import { test } from "node:test";
import assert from "node:assert/strict";
import { phonemize, phonemizeFlat, LEXICON } from "../pipeline/g2p_fr.js";

function eq(input, expected) {
  const got = phonemizeFlat(input);
  assert.deepEqual(got, expected, `${JSON.stringify(input)} -> [${got.join(",")}] (attendu [${expected.join(",")}])`);
}

// --- 1. Mots simples (lexique direct) ---------------------------------------

test("mots simples — papa, maman, oui, non, merci, bonjour", () => {
  eq("papa", ["p", "a", "p", "a"]);
  eq("maman", ["m", "a", "m", "a~"]);
  eq("oui", ["w", "i"]);
  eq("non", ["n", "o~"]);
  eq("merci", ["m", "E", "R", "s", "i"]);
  eq("bonjour", ["b", "o~", "Z", "u", "R"]);
  eq("salut", ["s", "a", "l", "y"]);
  eq("pardon", ["p", "a", "R", "d", "o~"]);
});

// --- 2. Articles, déterminants, pronoms -------------------------------------

test("articles et déterminants — le, la, les, un, une, des, du, de", () => {
  eq("le", ["l", "@"]);
  eq("la", ["l", "a"]);
  eq("les", ["l", "e"]);
  eq("un", ["9~"]);
  eq("une", ["y", "n"]);
  eq("des", ["d", "e"]);
  eq("du", ["d", "y"]);
  eq("de", ["d", "@"]);
});

test("pronoms personnels — je, tu, il, elle, nous, vous, on", () => {
  eq("je", ["Z", "@"]);
  eq("tu", ["t", "y"]);
  eq("il", ["i", "l"]);
  eq("elle", ["E", "l"]);
  eq("nous", ["n", "u"]);
  eq("vous", ["v", "u"]);
  eq("on", ["o~"]);
});

// --- 3. Élisions avec apostrophe --------------------------------------------

test("élisions — l'arbre, l'eau, l'homme (h muet), j'ai, d'accord", () => {
  eq("l'arbre", ["l", "a", "R", "b", "R"]);
  eq("l'eau", ["l", "o"]);
  eq("l'homme", ["l", "O", "m"]);
  eq("j'ai", ["Z", "e"]);
  eq("d'accord", ["d", "a", "k", "o", "R"]);
});

test("élisions — qu'il, jusqu'à, presqu'île", () => {
  eq("qu'il", ["k", "i", "l"]);
  eq("jusqu'à", ["Z", "y", "s", "k", "a"]);
  eq("presqu'île", ["p", "R", "E", "s", "k", "i", "l"]);
});

// --- 4. Verbes conjugués ----------------------------------------------------

test("verbe parler — formes lexicales (parler, parle, parlé, parlent, parlons, parlez)", () => {
  eq("parler", ["p", "a", "R", "l", "e"]);
  eq("parle", ["p", "a", "R", "l"]);
  eq("parlé", ["p", "a", "R", "l", "e"]);
  eq("parlent", ["p", "a", "R", "l"]);
  eq("parlons", ["p", "a", "R", "l", "o~"]);
  eq("parlez", ["p", "a", "R", "l", "e"]);
});

test("verbe parler — formes -ais/-ait/-ant calculées par phonemizeWord", () => {
  eq("parlais", ["p", "a", "R", "l", "E"]);
  eq("parlait", ["p", "a", "R", "l", "E"]);
  eq("parlant", ["p", "a", "R", "l", "a~"]);
});

test("verbe parler — parlaient (3e pl. imparfait, terminaison -aient muette)", (t) => {
  // pending U2 : -aient devrait produire /E/ comme -ait/-ais.
  // Le moteur actuel rend [p,a,R,l,E,a~] (extra a~).
  t.skip("pending U2 : -aient muet pas encore implémenté");
});

test("autres verbes courants — fait, dit, lit, mange, ouvre, ferme", () => {
  eq("fait", ["f", "E"]);
  eq("dit", ["d", "i"]);
  eq("lit", ["l", "i"]);
  eq("mange", ["m", "a~", "Z"]);
  eq("ouvre", ["u", "v", "R"]);
  eq("ferme", ["f", "E", "R", "m"]);
});

test("verbes -er en -é/-er/-e (aimer, manger, chercher)", () => {
  eq("aimer", ["E", "m", "e"]);
  eq("aime", ["E", "m"]);
  eq("aimé", ["E", "m", "e"]);
  eq("manger", ["m", "a~", "Z", "e"]);
  eq("chercher", ["S", "E", "R", "S", "e"]);
});

// --- 5. Pluriels (s muet final) ---------------------------------------------

test("pluriels réguliers — chats/chat, chiens/chien, oiseaux/oiseau, jours, amis", () => {
  // Le `s` final est muet : la paire singulier/pluriel doit donner la même
  // séquence phonémique.
  eq("chats", ["S", "a"]);
  eq("chat", ["S", "a"]);
  eq("chiens", ["S", "j", "e~"]);
  eq("chien", ["S", "j", "e~"]);
  eq("oiseaux", ["w", "a", "z", "o"]);
  eq("oiseau", ["w", "a", "z", "o"]);
  eq("jours", ["Z", "u", "R"]);
  eq("amis", ["a", "m", "i"]);
  eq("ami", ["a", "m", "i"]);
});

// --- 6. Féminins ------------------------------------------------------------

test("féminins courants — grande, petite, belle, bonne, blanche", () => {
  eq("grand", ["g", "R", "a~"]);
  eq("grande", ["g", "R", "a~", "d"]);
  eq("petit", ["p", "@", "t", "i"]);
  eq("petite", ["p", "@", "t", "i", "t"]);
  eq("beau", ["b", "o"]);
  eq("belle", ["b", "E", "l"]);
  eq("bon", ["b", "o~"]);
  eq("bonne", ["b", "O", "n"]);
  eq("blanc", ["b", "l", "a~"]);
  eq("blanche", ["b", "l", "a~", "S"]);
});

// --- 7. Voyelles nasales ----------------------------------------------------

test("nasales orthographiques — an, en, on, un (mots monosyllabiques)", () => {
  eq("an", ["a~"]);
  eq("en", ["a~"]);
  eq("on", ["o~"]);
  eq("un", ["9~"]);
});

test("nasales — vin, main, pain, demain, train (in/ain/ein → /ɛ̃/)", () => {
  eq("vin", ["v", "e~"]);
  eq("main", ["m", "e~"]);
  eq("pain", ["p", "e~"]);
  eq("demain", ["d", "@", "m", "e~"]);
  eq("train", ["t", "R", "e~"]);
});

test("nasales — dans, sans, enfant, vent, temps (an/en → /ɑ̃/)", () => {
  eq("dans", ["d", "a~"]);
  eq("sans", ["s", "a~"]);
  eq("enfant", ["a~", "f", "a~"]);
  eq("vent", ["v", "a~"]);
  eq("temps", ["t", "a~"]);
});

test("nasales — mon, bon, ton, son (on/om → /ɔ̃/)", () => {
  eq("mon", ["m", "o~"]);
  eq("bon", ["b", "o~"]);
  eq("ton", ["t", "o~"]);
  eq("son", ["s", "o~"]);
});

// --- 8. Trigraphes / digraphes ----------------------------------------------

test("digraphe ch → /ʃ/", () => {
  eq("chat", ["S", "a"]);
  eq("chercher", ["S", "E", "R", "S", "e"]);
  eq("chaude", ["S", "o", "d"]);
});

test("digraphe ph → /f/", () => {
  eq("phare", ["f", "a", "R"]);
});

test("digraphe gn → /ɲ/ (nasale palatale)", () => {
  eq("signe", ["s", "i", "J"]);
  eq("agneau", ["a", "J", "o"]);
});

test("digraphe th → /t/", () => {
  eq("thé", ["t", "e"]);
});

test("digraphe qu → /k/", () => {
  eq("qui", ["k", "i"]);
  eq("quoi", ["k", "w", "a"]);
  eq("quand", ["k", "a~"]);
  eq("que", ["k", "@"]);
});

test("trigraphe eau / digraphe au → /o/", () => {
  eq("eau", ["o"]);
  eq("beau", ["b", "o"]);
  eq("oiseau", ["w", "a", "z", "o"]);
});

test("digraphes œu / oeu → /œ/", () => {
  eq("œil", ["9", "j"]);
  eq("oeil", ["9", "j"]);
  eq("soeur", ["s", "9", "R"]);
  eq("coeur", ["k", "9", "R"]);
});

// --- 9. Glides / semi-voyelles ----------------------------------------------

test("glide /ɥ/ — lui, fuir, pluie, huit", () => {
  eq("lui", ["l", "H", "i"]);
  eq("fuir", ["f", "H", "i", "R"]);
  eq("pluie", ["p", "l", "H", "i"]);
  eq("huit", ["H", "i", "t"]);
});

test("glide /w/ — oui, moi, toi, voici", () => {
  eq("oui", ["w", "i"]);
  eq("moi", ["m", "w", "a"]);
  eq("toi", ["t", "w", "a"]);
  eq("voici", ["v", "w", "a", "s", "i"]);
});

test("glide /j/ — hier, pied, ciel, viens, bien", () => {
  eq("hier", ["j", "E", "R"]);
  eq("pied", ["p", "j", "e"]);
  eq("ciel", ["s", "j", "E", "l"]);
  eq("viens", ["v", "j", "e~"]);
  eq("bien", ["b", "j", "e~"]);
});

// --- 10. Couleurs (lexique) -------------------------------------------------

test("couleurs — rouge, bleu, vert, jaune, noir, blanc", () => {
  eq("rouge", ["R", "u", "Z"]);
  eq("bleu", ["b", "l", "2"]);
  eq("vert", ["v", "E", "R"]);
  eq("jaune", ["Z", "o", "n"]);
  eq("noir", ["n", "w", "a", "R"]);
  eq("blanc", ["b", "l", "a~"]);
});

// --- 11. Phrases types orthophoniques ---------------------------------------

test("phrase — bonjour je m'appelle", () => {
  eq("bonjour je m'appelle",
    ["b", "o~", "Z", "u", "R", "Z", "@", "m", "a", "p", "E", "l"]);
});

test("phrase — la pluie tombe", () => {
  eq("la pluie tombe",
    ["l", "a", "p", "l", "H", "i", "t", "o~", "b"]);
});

test("phrase — le chat mange", () => {
  eq("le chat mange",
    ["l", "@", "S", "a", "m", "a~", "Z"]);
});

test("phrase — papa et maman", () => {
  eq("papa et maman",
    ["p", "a", "p", "a", "e", "m", "a", "m", "a~"]);
});

test("phrase — la petite fille", () => {
  eq("la petite fille",
    ["l", "a", "p", "@", "t", "i", "t", "f", "i", "j"]);
});

test("phrase — j'aime le pain (élision + lexique)", () => {
  eq("j'aime le pain",
    ["Z", "E", "m", "l", "@", "p", "e~"]);
});

test("phrase — répétez après moi", (t) => {
  // pending U2 : la règle 16 (`e` médian → schwa) écrase les `é`/`è` après
  // la transformation des accents (étape 7), produisant des schwas spurieux.
  t.skip("pending U2 : règle accents médians (é/è) écrasée par schwa");
});

// --- 12. API phonemize (positions) ------------------------------------------

test("phonemize retourne wordIndex et bornes char", () => {
  const got = phonemize("le chat");
  assert.equal(got.length, 4, `attendu 4 phonèmes, got ${got.length}`);
  assert.equal(got[0].wordIndex, 0);
  assert.equal(got[1].wordIndex, 0);
  assert.equal(got[2].wordIndex, 1);
  assert.equal(got[3].wordIndex, 1);
  assert.equal(got[0].char_start, 0);
  assert.equal(got[2].char_start, 3);
});

test("phonemize ne retourne que des phonèmes valides non vides", () => {
  const got = phonemize("papa");
  for (const item of got) {
    assert.ok(typeof item.phoneme === "string", "phoneme doit être string");
    assert.ok(item.phoneme.length > 0, "phoneme ne doit pas être vide");
  }
});

// --- 13. LEXICON — sanity ---------------------------------------------------

test("LEXICON — clés-pivot présentes", () => {
  const required = ["bonjour", "papa", "maman", "rouge", "merci", "oui", "non", "le", "la", "les"];
  for (const k of required) {
    assert.ok(Object.prototype.hasOwnProperty.call(LEXICON, k), `LEXICON manque la clé ${k}`);
  }
});

test("LEXICON — toutes les valeurs sont des arrays non-vides", () => {
  for (const [k, v] of Object.entries(LEXICON)) {
    assert.ok(Array.isArray(v), `LEXICON[${k}] doit être un array`);
    assert.ok(v.length > 0, `LEXICON[${k}] ne doit pas être vide`);
  }
});

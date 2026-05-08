# Protocole de validation orthophoniste — Table phonétique V0.1.x

> Document à utiliser en session avec un orthophoniste clinicien pour valider la table `data/phoneme_to_articulation.json` (37 phonèmes français standard) face aux planches Borel-Maisonny et à un atlas anatomique de référence.

## 1. Objectifs

Cette session vise trois objectifs précis :

1. **Conformité phonétique** : valider que chaque phonème de la table V0.1.x reproduit une position articulatoire compatible avec :
   - les planches Borel-Maisonny (méthode phonétique et gestuelle, 1960)
   - les coupes sagittales d'un atlas d'anatomie phonétique (Léon 2007, IPA Chart 2020)
   - la démonstration directe de l'orthophoniste (référence clinique)
2. **Lisibilité pédagogique** : confirmer que le profil d'exagération `1.6` (mode pédagogique standard de rééducation) reste anatomiquement plausible et lisible pour un patient post-AVC.
3. **Décision d'itération** : identifier précisément ce qui doit changer pour passer de V0.1.x à V0.1.y (correction marginale) ou V0.2 (refonte d'un sous-ensemble).

La sortie attendue est :
- une grille remplie (cf. `pipeline/gen_grille.py` → `grille.html` imprimée)
- une liste priorisée d'actions correctives (`Correction triviale`, `Re-mesurer`, `À discuter`)
- un go/no-go global sur la version testée

## 2. Préalables session

Avant de démarrer la session, vérifier :

- [ ] Viewer Three.js chargé (`viewer/index.html`) sur un poste avec écran ≥ 24"
- [ ] Modèle 3D chargé et fonctionnel (au moins un des 4 modèles `.glb` du projet)
- [ ] Conformité morphs `logara_*` affichée à l'écran (≥ 11/14 attendu en V1.0, 14/14 attendu en V1.1 post-U8)
- [ ] Grille imprimée : `python pipeline/gen_grille.py --output grille.html` puis impression A4 portrait recto seul
- [ ] Planches Borel-Maisonny papier ou tablette à portée
- [ ] Atlas anatomique (Léon 2007 préféré) ou coupes IRM (dataset Nature 2020)
- [ ] Caméra ou smartphone pour filmer la démonstration de l'orthophoniste si besoin (référence visuelle a posteriori)
- [ ] Profil d'exagération réglé sur `1.0` au démarrage (parole naturelle, baseline)

## 3. Protocole 37 phonèmes — scoring individuel

Pour chaque phonème, l'orthophoniste compare l'avatar (à exagération `1.0`) aux références.

### 3.1 Critères d'acceptation chiffrés

Pour chaque phonème, les quatre critères suivants sont évalués indépendamment :

| Critère | Tolérance | Source de vérité |
|---|---|---|
| C1 — Mâchoire (`jaw_open`) | ±0.10 sur l'échelle 0..1 | Borel-Maisonny + IPA chart |
| C2 — Position de langue | catégorie correcte (tip alvéolaire / tip dental / dorsum palatal / dorsum vélaire / dorsum uvulaire) | Coupe sagittale Léon |
| C3 — Lèvres | étirement / arrondi / fermeture / morsure conformes au type articulatoire | Planche Borel-Maisonny |
| C4 — Voile (nasalité) | direction correcte : ouvert pour nasales, fermé pour orales | IPA chart |

### 3.2 Score par phonème

Trois niveaux de scoring binaire :
- **OK** : les 4 critères passent. Phonème prêt pour V1.
- **WARN** : 1 critère hors tolérance, mais le geste reste reconnaissable. Itération mineure (V0.1.y).
- **FAIL** : 2 critères hors tolérance, ou geste méconnaissable. Refonte (V0.2).

### 3.3 Référence Borel-Maisonny par phonème

La numérotation Borel-Maisonny ci-dessous indique la planche de référence à utiliser comme étalon visuel. Quand BM ne couvre pas un phonème (cas des nasales et de quelques chuintantes), tomber sur le code IPA + atlas Léon.

| Clé | IPA | Type | Réf. BM | Critères clés à vérifier |
|---|---|---|---|---|
| i | i | voyelle orale | étalon | jaw 0.10, dorsum palatal haut 0.85, lèvres étirées 0.50 |
| e | e | voyelle orale | étalon | jaw 0.25, dorsum palatal 0.65, étirement modéré |
| E | ɛ | voyelle orale | étalon | jaw 0.45, dorsum mi-haut 0.45 |
| a | a | voyelle orale | étalon | jaw ouverte 0.75, dorsum bas 0.15 |
| A | ɑ | voyelle orale | atlas Léon | jaw ouverte 0.75, dorsum postérieur 0.65 |
| O | ɔ | voyelle orale | étalon | jaw 0.50, arrondi 0.55, postérieur 0.75 |
| o | o | voyelle orale | étalon | jaw 0.30, arrondi 0.75, dorsum postérieur 0.80 |
| u | u | voyelle orale | étalon | jaw 0.15, projection 0.85, arrondi 0.90 |
| y | y | voyelle orale | étalon | jaw 0.15, projection 0.75, dorsum antérieur |
| 2 | ø | voyelle orale | étalon | jaw 0.25, arrondi 0.65, dorsum antérieur |
| 9 | œ | voyelle orale | étalon | jaw 0.45, arrondi modéré 0.50 |
| @ | ə | schwa | atlas Léon | jaw 0.30, neutre central |
| a~ | ɑ̃ | voyelle nasale | atlas Léon | jaw 0.65, **velum_lower 1.0**, postérieur |
| e~ | ɛ̃ | voyelle nasale | atlas Léon | jaw 0.45, **velum_lower 1.0**, lip_spread 0.10 (cf. U7) |
| o~ | ɔ̃ | voyelle nasale | atlas Léon | jaw 0.40, **velum_lower 1.0**, arrondi 0.65 |
| 9~ | œ̃ | voyelle nasale | atlas Léon | jaw 0.45, **velum_lower 1.0**, arrondi modéré |
| j | j | semi-voyelle | étalon | jaw 0.15, dorsum palatal très haut 0.90 |
| w | w | semi-voyelle | étalon | identique /u/ mais transitoire |
| H | ɥ | semi-voyelle | atlas Léon | identique /y/ mais transitoire |
| p | p | occlusive | étalon | **lip_closure 1.0**, jaw 0.05 |
| b | b | occlusive | étalon | **lip_closure 1.0**, voicing 1 |
| t | t | occlusive | étalon | **tongue_tip_height 0.95**, alvéolaire |
| d | d | occlusive | étalon | identique /t/ + voicing 1 |
| k | k | occlusive | étalon | **tongue_dorsum_height 0.95** vélaire |
| g | ɡ | occlusive | étalon | identique /k/ + voicing 1 |
| m | m | nasale | étalon | **lip_closure 1.0 + velum_lower 1.0** |
| n | n | nasale | étalon | **tongue_tip + velum_lower 1.0** |
| J | ɲ | nasale | étalon | dorsum palatal + velum |
| N | ŋ | nasale | atlas Léon | dorsum vélaire + velum (emprunts uniquement) |
| f | f | fricative | étalon | **lip_bite 0.85**, lèvre inf mordue |
| v | v | fricative | étalon | identique /f/ + voicing 1 |
| s | s | fricative | étalon | **tongue_groove 0.85** + tip alvéolaire 0.80 |
| z | z | fricative | étalon | identique /s/ + voicing 1 |
| S | ʃ | fricative | étalon | post-alvéolaire + arrondi modéré 0.45 |
| Z | ʒ | fricative | étalon | identique /S/ + voicing 1 |
| l | l | liquide | étalon | tongue_tip 0.90 + advance 0.85 |
| R | ʁ | liquide | atlas Léon | dorsum uvulaire 0.95 (postérieur extrême) |

Note : les valeurs cibles ci-dessus sont à interpréter avec la tolérance ±0.10 du critère C1. Le scoring porte sur la position **observée à l'écran**, pas sur la valeur numérique du JSON — l'orthophoniste juge le visuel.

### 3.4 Procédure pas-à-pas par phonème

1. Sur le viewer, sélectionner le phonème dans la liste déroulante (mode "phonème seul", pas mot complet).
2. Régler exagération à `1.0`.
3. Comparer 5 secondes visuellement à la planche BM (ou atlas si BM absente).
4. Cocher OK / WARN / FAIL sur la grille papier.
5. Si WARN ou FAIL, écrire un commentaire libre court (`tip trop reculée`, `arrondi insuffisant`, `velum invisible`, etc.).
6. Passer au phonème suivant.

Durée cible : ~1 min par phonème. Total session : ~45 min hors profil d'exagération.

## 4. Critères globaux d'acceptation

La table V0.1.x est validée pour passer en V1.1 si **toutes** les conditions suivantes sont remplies :

- **G1** : ≥ 90 % des 37 phonèmes en OK (soit ≥ 34 phonèmes OK).
- **G2** : aucun FAIL sur les phonèmes de base de la rééducation : `/a/ /e/ /i/ /o/ /u/ /p/ /t/ /k/ /m/ /n/ /l/`. Ces 11 phonèmes constituent le socle des 5 mots démo (`papa`, `rouge`, `bonjour`, `manger`, `fou`) et de la majorité des exercices de rééducation initiale.
- **G3** : ≤ 4 WARN au total (sinon retour atelier).
- **G4** : aucun FAIL sur les nasales `/a~/ /e~/ /o~/ /9~/` (sinon problème systémique de mapping `velum_lower` à investiguer côté `articulation_to_blendshapes.json`).

Si G1 et G2 passent mais G3 ou G4 sont en échec, c'est un signal de bug **transversal** (mapping commun à plusieurs phonèmes), pas d'erreur de table par phonème. Investiguer côté blendmap avant de toucher la table.

## 5. Profil d'exagération — validation visuelle séparée

À la fin de la passe sur les 37 phonèmes (à exag `1.0`), valider 5 phonèmes représentatifs aux 3 profils clés :

| Phonème | Pourquoi représentatif |
|---|---|
| /a/ | ouverture maximale jaw — test free_exaggeration |
| /u/ | projection + arrondi simultanés — test combo lip |
| /R/ | dorsum uvulaire — test soft_clamp_at_1_5 sur tongue heights |
| /p/ | lip_closure — test clamp_to_max_1 |
| /e~/ | nasale — test velum_lower clamp_to_max_1 |

Pour chacun, alterner exag = `1.0`, `1.6`, `2.0` et coter chaque transition :
- **Lisibilité** : le geste est-il toujours reconnaissable à `2.0` ? (oui / non)
- **Plausibilité anatomique** : pas de clipping mesh, pas de mâchoire qui dépasse le menton ? (oui / non)
- **Pédagogie** : à `1.6`, est-ce que le geste est plus facile à comprendre qu'à `1.0` ? (oui / non — sinon le profil est inutile)

Critère d'acceptation : 5/5 phonèmes lisibles à `2.0`, 5/5 plausibles à `2.0`, 5/5 pédagogiquement utiles à `1.6`.

## 6. Critères d'itération — V0.1.y vs V0.2

Décision post-session :

### V0.1.y — correction marginale
Conditions cumulées :
- 0 à 4 phonèmes en WARN
- 0 phonème en FAIL
- corrections = ajustements numériques sur params individuels (ex : `lip_spread` de 0.10 → 0.15 sur /e~/)
- aucune nouvelle règle non-linéaire requise
- aucun nouveau morph `logara_*` requis

Workflow : un PR par phonème WARN, bump version `0.1.x` → `0.1.x+1`, regression sur les autres phonèmes.

### V0.2 — refonte ciblée
Conditions :
- ≥ 5 phonèmes en WARN, OU
- ≥ 1 phonème en FAIL, OU
- corrections = nouvelle règle non-linéaire (ex : sillon lingual contextuel), OU
- nouveau morph `logara_*` requis (ex : `logara_tongueLateralGroove` pour /l/ vs /ɫ/)

Workflow : roadmap V0.2 documentée, refonte du sous-ensemble concerné, validation orthophoniste répétée avant re-merge.

### V1.0 frozen
Si G1, G2, G3, G4 tous en succès et 5/5 sur le profil d'exagération : la table est gelée. Bump de version `0.1.x-draft` → `1.0` dans `data/phoneme_to_articulation.json` et `data/articulation_to_blendshapes.json`. Le champ `validation_status` passe de `DRAFT — ...` à `VALIDÉ par orthophoniste clinicien YYYY-MM-DD, signature : <nom>`.

## 7. Fiche de session vierge

À reproduire et imprimer pour la session. La grille générée par `pipeline/gen_grille.py` couvre déjà la passe phonème par phonème avec les détails des 14 params. Cette fiche-ci est le **résumé de session**.

| Date | Orthophoniste | Version table | Modèle 3D testé | Profil exag par défaut |
|---|---|---|---|---|
| AAAA-MM-JJ | Nom prénom | 0.1.x-draft | nom du .glb | 1.0 |

### 7.1 Tableau de scoring résumé

| # | Phonème | IPA | Score (OK / WARN / FAIL) | Commentaire | Action |
|---|---|---|---|---|---|
| 1 | i | i | | | |
| 2 | e | e | | | |
| 3 | E | ɛ | | | |
| 4 | a | a | | | |
| 5 | A | ɑ | | | |
| 6 | O | ɔ | | | |
| 7 | o | o | | | |
| 8 | u | u | | | |
| 9 | y | y | | | |
| 10 | 2 | ø | | | |
| 11 | 9 | œ | | | |
| 12 | @ | ə | | | |
| 13 | a~ | ɑ̃ | | | |
| 14 | e~ | ɛ̃ | | | |
| 15 | o~ | ɔ̃ | | | |
| 16 | 9~ | œ̃ | | | |
| 17 | j | j | | | |
| 18 | w | w | | | |
| 19 | H | ɥ | | | |
| 20 | p | p | | | |
| 21 | b | b | | | |
| 22 | t | t | | | |
| 23 | d | d | | | |
| 24 | k | k | | | |
| 25 | g | ɡ | | | |
| 26 | m | m | | | |
| 27 | n | n | | | |
| 28 | J | ɲ | | | |
| 29 | N | ŋ | | | |
| 30 | f | f | | | |
| 31 | v | v | | | |
| 32 | s | s | | | |
| 33 | z | z | | | |
| 34 | S | ʃ | | | |
| 35 | Z | ʒ | | | |
| 36 | l | l | | | |
| 37 | R | ʁ | | | |

Action : `Correction triviale` (numérique simple), `Re-mesurer` (refaire mesure VTL/IRM), `À discuter` (ambiguïté phonétique).

### 7.2 Synthèse globale

| Indicateur | Valeur | Seuil | Verdict |
|---|---|---|---|
| Total OK | / 37 | ≥ 34 (G1) | |
| FAIL sur base /a e i o u p t k m n l/ | / 11 | 0 (G2) | |
| Total WARN | | ≤ 4 (G3) | |
| FAIL sur nasales | / 4 | 0 (G4) | |
| Profil exag 1.6 lisible | / 5 | 5/5 | |
| Profil exag 2.0 plausible | / 5 | 5/5 | |

### 7.3 Décision

- [ ] V1.0 frozen (tous critères verts)
- [ ] V0.1.y itération mineure (PR par phonème)
- [ ] V0.2 refonte ciblée (roadmap dédiée)

### 7.4 Signature orthophoniste

Nom : ______________________ Prénom : ______________________

Date : ______ / ______ / __________

Signature :


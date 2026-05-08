# Schéma — paramètres articulatoires Logara

> Source de vérité pour la définition des 14 paramètres articulatoires utilisés dans `phoneme_to_articulation.json` et `articulation_to_blendshapes.json`.

## Pourquoi cette couche d'abstraction

L'écosystème ARKit et les morphs `logara_*` (cf. CDC_MODELE_3D.md § 6.4) sont une **convention d'animation 3D**. Les positions articulatoires (Léon, Borel-Maisonny, IPA chart) sont une **convention phonétique**. Les deux ne sont pas isomorphes : un même geste articulatoire peut activer plusieurs blendshapes, et un même blendshape peut être activé par plusieurs gestes.

Cette couche intermédiaire :
1. Reste **indépendante du modèle 3D** — peut driver MetaHuman, Eisko Louise, un mesh custom, ou même VocalTractLab
2. Permet **l'exagération propre** — multiplier des params articulatoires fait sens (×1.5 = plus ouvert, plus arrondi, etc.) ; multiplier des combinaisons de blendshapes donne des artefacts
3. Sépare la **donnée phonétique** (validable par un orthophoniste) de l'**implémentation 3D** (validable par un animateur)

## Les 14 paramètres

| Param | Plage | Signification | Mode d'échec à surveiller |
|---|---|---|---|
| `jaw_open` | 0..1 | Ouverture mâchoire (0 = fermée, 1 ≈ 30° = ouverture max naturelle) | À 1.0 doit révéler palais + langue, pas faire dépasser le menton |
| `lip_protrusion` | 0..1 | Projection des lèvres vers l'avant (pucker pour /u/) | Confondre avec rounding (cône ≠ projection) |
| `lip_rounding` | 0..1 | Évasement en cône (funnel pour /o/) | Idem |
| `lip_spread` | 0..1 | Étalement horizontal (sourire pour /i/) | À 1.0 ne doit pas écarter les commissures de manière artificielle |
| `lip_closure` | 0..1 | Lèvres pressées l'une contre l'autre (pour /p/ /b/ /m/) | **NE PAS utiliser ARKit `mouthClose` qui distord en duck-beak** — passer par `logara_lipPressTight` |
| `lip_bite` | 0..1 | Lèvre inférieure mordue par les incisives supérieures (/f/ /v/) | Doit montrer les incisives, pas couvrir entièrement la lèvre |
| `tongue_tip_height` | 0..1 | Hauteur de la pointe (0 = dents inf, 1 = alvéoles sup pour /t/ /d/ /n/ /l/) | À 1.0 doit toucher les alvéoles, pas dépasser dans le palais |
| `tongue_tip_advance` | 0..1 | Avancée de la pointe (0 = rétractée, 1 = avancée pour /l/ extended) | Module non-linéairement avec `tongue_tip_height` (cf. règles) |
| `tongue_dorsum_height` | 0..1 | Hauteur du dorsum (0 = bas, 1 = palais/voile) | À 1.0 doit toucher palais sans clipping |
| `tongue_dorsum_backness` | 0..1 | Position antéro-postérieure du dorsum (0 = palatal/avant, 1 = uvulaire/arrière) | Détermine si on parle de /j/ /i/ (palatal) vs /k/ /g/ (vélaire) vs /ʁ/ (uvulaire) |
| `tongue_groove` | 0..1 | Sillon central sur la pointe (sifflantes /s/ /z/) | Détail non visible en vue externe — utile pour vue sagittale |
| `tongue_extended` | 0..1 | Pointe avancée et sortie (mode démo, /θ/ anglais, certains /l/ accentués) | Ne pas activer trop tôt — c'est un geste pédagogique |
| `velum_lower` | 0..1 | Abaissement du voile du palais (0 = oral, 1 = nasal pour /m/ /n/ /ɑ̃/...) | À 1.0 doit ouvrir le passage nasal, à 0 le fermer (logara_velumLift compensateur auto) |
| `voicing` | 0/1 | Sonorité (cordes vocales actives) — info phonologique, pas visuelle | Pas utilisé en V0 ; réservé pour effets visuels futurs (vibration cordes) |

## Convention de stockage

### Sparse params

Dans `phoneme_to_articulation.json`, seuls les params **non-zero** sont listés. Les autres = 0 implicite. Plus court à lire et à reviewer par un orthophoniste.

```json
"a": { "params": { "jaw_open": 0.75, "tongue_dorsum_height": 0.15, "voicing": 1 } }
// → équivaut à 14 params dont 11 à zéro
```

Le pipeline (`pipeline/visemes_builder.py`) normalise au runtime en complétant à zéro.

### Format compact des phonèmes

Comme les caractères IPA (ɛ, ɑ, ʁ, ɲ...) sont pénibles à taper et incompatibles avec certains aligneurs phonétiques (eSpeak, MFA), on utilise une convention proche de **SAMPA français** pour les clés :

| Clé JSON | IPA | Exemple |
|---|---|---|
| `i` | i | qui |
| `E` | ɛ | fait |
| `A` | ɑ | pâte |
| `O` | ɔ | porte |
| `2` | ø | peu |
| `9` | œ | peur |
| `@` | ə | le |
| `a~` | ɑ̃ | an |
| `e~` | ɛ̃ | in |
| `o~` | ɔ̃ | on |
| `9~` | œ̃ | un |
| `H` | ɥ | huit |
| `J` | ɲ | agneau |
| `N` | ŋ | parking |
| `S` | ʃ | chat |
| `Z` | ʒ | jeu |
| `R` | ʁ | rouge |
| autres | identiques | identiques |

Chaque entrée porte aussi son IPA pour la traçabilité.

## Exagération (`exaggeration_factor`)

Multiplicateur global appliqué à tous les params (sauf clamps spécifiques). Le pipeline lit `articulation_to_blendshapes.json > exaggeration_policy` :

| Catégorie | Comportement à `factor=2.0` |
|---|---|
| `clamp_to_max_1` (closure, bite, velum_lower, voicing) | Reste à 1.0 max — pas de sens à les exagérer |
| `soft_clamp_at_1_5` (tongue heights) | Plafonné à 1.5 — au-delà = clipping mesh |
| `free_exaggeration` (jaw, protrusion, rounding, spread, groove, extended) | Peut dépasser 1.0 — le mapping vers blendshapes clamp à 1.0 mais l'effet visuel atteint quand même le max |

**Profils types** :
- `1.0` — parole naturelle, lecture fluide
- `1.3` — patient léger, lecture lente
- `1.6` — patient modéré, mode pédagogique standard pour rééducation
- `2.0` — patient sévère / démonstration initiale d'un nouveau phonème
- `2.5` — caricature absolue (utile pour orthophoniste qui démontre)

## Comment ajouter un nouveau phonème

1. Identifier l'IPA exact (consulter Léon 2007 ou IPA Chart)
2. Choisir une clé compacte SAMPA-like
3. Remplir `params` avec uniquement les non-zero, valeurs entre 0 et 1
4. Documenter `description` (mode articulatoire en clair)
5. Ajouter `duration_ms` si non standard (sinon hérite de `default_durations_ms[type]`)
6. **Faire valider par un orthophoniste** avant intégration prod

## Comment valider la table

### Validation phonéticienne (à faire avec un orthophoniste)

Pour chaque phonème, comparer la position prédite par les params vs :
- Planche Borel-Maisonny correspondante
- Coupe sagittale dans Atlas d'anatomie phonétique
- Démonstration du phonème par l'orthophoniste devant caméra

Critères d'acceptation :
- ✅ Mâchoire dans le bon ordre de grandeur (±0.10)
- ✅ Position de langue conforme aux planches (catégories : tip alvéolaire / tip dental / dorsum palatal / dorsum vélaire / dorsum uvulaire)
- ✅ Lèvres : étirées vs neutres vs arrondies — corrigeable au sein des plages mi-ouvertes
- ✅ Voile dans la bonne direction pour les nasales

### Validation 3D

À implémenter dans `viewer/index.html` — afficher chaque phonème, capturer un screenshot, comparer aux 81 renders attendus du CDC § 11.1.

## Règles non-linéaires (V1.1)

Trois règles ajoutées dans `articulation_to_blendshapes.json > non_linear_rules` couvrent les morphs `logara_*` requis qui n'avaient pas de mapping linéaire évident.

| Règle | Cible | Conditions | Phonèmes typiques |
|---|---|---|---|
| `tip_low_rest` | `logara_tongueTipDown` | `tongue_tip_height ≤ 0.30` ET `tongue_dorsum_height ≥ 0.10` | /a/ /ɑ/ (voyelles ouvertes), /k/ /g/ (vélaires) où la pointe descend |
| `hard_plosive_closure` | `logara_lipsHardClose` | `lip_closure ≥ 0.7` ET `voicing == 0` | /p/ /t/ /k/ (plosives sourdes — sceau plus strict que les sonores /b/ /d/ /g/) |
| `breath_rest_pose` | `logara_breathRest` | tous params ≤ 0.10 (`jaw_open`, `lip_closure`, `tongue_tip_height`, `tongue_dorsum_height`) | frames de silence inter-phonémique (approximation V1, sans signal temporel) |

Limites V1 : la fonction JS `articulationToBlendshapes` du viewer hardcode actuellement les règles non-linéaires au lieu d'itérer sur le JSON. Les nouvelles règles sont déclaratives — elles documentent l'intention. L'évaluation effective dépendra de l'extraction du driver en module ESM (cf. plan U9-bis) qui pourra parser les actions `set`/`add`/`suppress`/`clamp_max`. Les expressions arithmétiques dans les valeurs (ex : `"1 - tongue_tip_height * 3.33"`) ne sont pas supportées en V1.1 ; toutes les nouvelles règles utilisent des valeurs scalaires fixes.

## Roadmap des paramètres

V0.1 (ce document) : 14 params couvrant le français standard.

V0.2 (envisagé) :
- `tongue_lateral_groove` (0..1) pour /l/ vs /ɫ/ (anglais sombre)
- `pharynx_constrict` (0..1) pour les emphatiques arabes (extension multilingue)
- `aspiration` (0..1) pour /pʰ tʰ kʰ/ (anglais)
- `pupil_dilate` (0..1) — bonus émotionnel hors phonétique

Ces extensions ne sont **pas** nécessaires pour Logara V1 (français uniquement, aphasie post-AVC).

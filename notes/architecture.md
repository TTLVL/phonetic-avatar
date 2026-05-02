# Architecture — `phonetic-avatar`

## Décision : combiner trois familles open source plutôt que recréer

### Options évaluées

**A. Avatars photoréalistes ARKit-ready** (MetaHuman, Eisko Louise, NVIDIA Claire, Ready Player Me, TalkingHead.js)
- ✅ Photoréalistes, gratuits, 52 blendshapes ARKit standards
- ❌ Aucun n'a de rig de langue détaillé : `tongueOut` 1D unique, pas de distinction tip alvéolaire vs dorsum vélaire vs uvulaire
- ❌ Insuffisant pour la rééducation phonétique française (besoins § 5.8 du CDC)

**B. Modèles articulatoires scientifiques** (VocalTractLab, ArtiSynth, dataset IRM Nature 2020)
- ✅ Anatomiquement exacts, paramétriques (donc exagérables proprement)
- ✅ Couvrent toutes les positions articulatoires françaises avec validation académique
- ❌ Pas photoréalistes (rendu mesh recherche)
- ❌ Licences à risque pour usage commercial (VocalTractLab GPL ; ArtiSynth Apache 2.0 mais Java)
- ❌ Trop lourds pour du runtime web (ArtiSynth = simulation FEM Java)

**C. Pipelines audio→animation** (NVIDIA Audio2Face-3D, Voice2Face cVAE)
- ✅ Animent skin + tongue + jaw depuis l'audio brut, plug-and-play
- ❌ Réseaux entraînés sur de la parole **naturelle** — exagérer post-prédiction donne du bruit, pas de la pédagogie
- ❌ Black box, pas paramétrique, donc impossible de "forcer la pointe contre les alvéoles" pour démontrer

### Choix retenu : B (moteur) + C (entrée) + A (rendu)

```
         INPUT (C)              MOTEUR (B)               RENDU (A)
   ┌────────────────────┐  ┌──────────────────────┐  ┌────────────────────┐
   │  texte FR          │  │ phoneme_to_          │  │ MetaHuman .glb     │
   │     ↓ TTS          │  │  articulation.json   │  │ ou Eisko Louise    │
   │  audio + IPA timés │→→│ (14 params × 37 ph)  │→→│ ou TalkingHead.js  │
   │                    │  │ × exaggeration       │  │ ARKit + logara_*   │
   └────────────────────┘  └──────────────────────┘  └────────────────────┘
                                     ↑
                            VocalTractLab + IRM 2020
                            (extraction OFFLINE,
                             pas d'embed runtime)
```

**Gains** :
- Le **moteur paramétrique** rend l'exagération native et scientifiquement correcte (Borel-Maisonny en mode "force la position")
- L'**entrée audio** se branche sur n'importe quel TTS (gratuit ou pro)
- Le **rendu** est interchangeable (V0 = avatar gratuit ; V1+ = modèle custom du CDC si besoin)

## Pourquoi VocalTractLab en offline

VocalTractLab (Birkholz, TU Dresden) est **le** simulateur articulatoire de référence académique pour le français. Il pourrait fournir le moteur runtime mais :

1. **Licence GPL** — incompatible avec Logara commercial sans contamination
2. **Rendu non photoréaliste** — pas le look attendu pour un patient
3. **Standalone Windows / Linux** — pas un module web embarquable
4. **Audio synthèse** : il fait la synthèse, on n'en a pas besoin (TTS neural moderne est meilleur en intelligibilité fr-FR)

**Solution** : on utilise VTL **comme outil de référence** pour calibrer la table `phoneme_to_articulation.json`. On lance VTL une fois, on extrait les valeurs articulatoires par phonème, on les saisit dans notre JSON, on jette VTL. Pas d'incorporation de code GPL → pas de contamination.

## Pourquoi cette table de 14 paramètres et pas directement les 66 blendshapes

Niveau d'abstraction → testabilité par un orthophoniste :

| Niveau | Lisible par ortho ? | Lisible par animateur 3D ? | Réutilisable cross-modèle ? |
|---|---|---|---|
| Phonème → blendshapes ARKit directs | ❌ | ✅ | ❌ (couplé au modèle) |
| Phonème → 14 params articulatoires | ✅ | ⚠️ (via mapping) | ✅ |
| Phonème → vecteurs neuraux Audio2Face | ❌ | ❌ | ❌ |

Les 14 params correspondent à **ce qu'un phonéticien sait dire** : "pointe à 0.9 sur les alvéoles, dorsum à 0.2, mâchoire à 0.2, voile relevé". Le mapping vers ARKit + logara_* est un détail d'implémentation, isolable et testable séparément.

## Pourquoi `mouthClose` ARKit est exclu en permanence

Le morph ARKit standard `mouthClose` a un défaut documenté (CDC § 6.3, ligne 394) : à 0.6 et au-delà, il distord le visage en "duck-beak" — la lèvre supérieure plonge en bec, la lèvre inférieure remonte vers le nez. Bug constaté sur plusieurs modèles (facecap.glb, Ready Player Me).

La fermeture des lèvres pour /p/ /b/ /m/ passe **exclusivement** par le morph d'extension `logara_lipPressTight` (CDC § 6.4). Le mapping JSON force `mouthClose: 0.0` quel que soit l'input — règle `avoid_mouthClose_bug`.

## Pourquoi sparse params

Stocker les 14 params explicitement par phonème (même les zéros) gonfle le JSON à 37×14 = 518 entrées dont ~70% à zéro. Sparse = ~150 entrées non triviales. Avantages :
- **Review humaine** : un phonème = ~5 lignes lisibles d'un coup d'œil
- **Diff git** : changement focalisé, pas de bruit
- **Sémantique** : on voit ce qui *est articulé*, pas ce qui ne l'est pas

Le pipeline (`visemes_builder.py`) normalise au runtime via `fill_params()`.

## Pourquoi convention SAMPA-like et pas IPA brut

IPA brut nécessite UTF-8 propre partout (encoding, fichiers, terminal Windows...) et certains aligneurs phonétiques (eSpeak, MFA) attendent des codes ASCII. Convention SAMPA-like (proche de X-SAMPA) :
- `E` = ɛ, `A` = ɑ, `O` = ɔ, `R` = ʁ, `S` = ʃ, `Z` = ʒ, `J` = ɲ, `N` = ŋ, `H` = ɥ
- `2` = ø, `9` = œ, `@` = ə (digits/symboles ASCII)
- `~` suffixe pour les nasales : `a~` = ɑ̃, `e~` = ɛ̃, `o~` = ɔ̃, `9~` = œ̃

Compromis : pas du X-SAMPA strict (lui-même imparfait pour le français), mais ASCII pur, lisible, et chaque entrée porte aussi le caractère IPA exact pour la traçabilité (`"ipa": "ʁ"`).

## Roadmap technique

### Phase 0 (en cours) — POC sans modèle
- [x] JSON params + JSON mapping
- [x] Pipeline Python stdlib
- [x] Documentation (SCHEMA, architecture, references)
- [ ] Viewer V0 (sliders + barres blendshapes, pas de Three.js encore)
- [ ] Smoke tests sur les 5 mots démo

### Phase 1 — Premier modèle 3D testé
- Charger un MetaHuman .glb gratuit dans Three.js
- Vérifier : 52 blendshapes ARKit présents ? Détecter les manquants `logara_*`
- Si `logara_*` manquants : alternatives = (a) injecter via Blender custom rig (b) approximation depuis ARKit existants (c) commander un modèle custom

### Phase 2 — TTS+aligneur réel
- Choisir TTS : `gTTS` (gratuit, basique) → `Azure neural fr-FR` (qualité prod) → `Coqui TTS` (offline)
- Aligneur : `whisper-timestamped` (intégré, simple) ou `montreal-forced-aligner` (précis, lourd)
- Output : phonèmes IPA timés au caractère, à 10ms de précision

### Phase 3 — Validation phonéticienne
- Imprimer la table 14×37 en grille
- Session avec orthophoniste : confronter aux planches Borel-Maisonny
- Itération sur les valeurs (V0.2, V0.3...)
- Validation des 5 mots démo en vidéo (cf. CDC § 11.1)

### Phase 4 — Intégration Logara
- Module `avatar/` dans le repo Logara
- Backend : endpoint `POST /tts-visemes` (texte → audio + timeline)
- Dashboard : composant `<AvatarPlayer>` pour les éducateurs (preview)
- iOS : intégration dans la vue exercice "répéter" (Phase D)

## Risques techniques identifiés

| Risque | Mitigation |
|---|---|
| Tongue rig 1D des modèles tiers (juste `tongueOut`) | Tester d'abord MetaHuman, sinon injecter `logara_*` via Blender ; sinon dégrader gracieusement à `tongueOut` |
| `mouthClose` duck-beak | Toujours forcé à 0, `logara_lipPressTight` à la place |
| Licence GPL VocalTractLab | Extraction offline uniquement, pas de code embedded |
| Aligneur phonétique imprécis | Ajustement manuel des durées dans la timeline ; validation auditive avant rendu |
| Performance Three.js iPad bas de gamme | LOD0/1/2 (cf. CDC § 7.2) ; fallback à un mesh schématique 2D si besoin |
| Validation orthophoniste donne des écarts massifs | La table est versionnée — itération facile sans toucher au reste du pipeline |

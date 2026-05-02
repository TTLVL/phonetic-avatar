# Références — `phonetic-avatar`

## Sources phonétiques (table de paramètres)

| Source | Type | Usage | Licence |
|---|---|---|---|
| Léon P. (2007), *Phonétisme et prononciations du français*, Armand Colin | Manuel | Tableau articulatoire de référence pour les voyelles + consonnes FR | Achat (ISBN 978-2-200-34685-1) |
| International Phonetic Association, [IPA Chart 2020](https://www.internationalphoneticassociation.org/IPAcharts/IPA_chart_orig/IPA_charts_E.html) | Référence officielle | Symboles IPA, classement par mode/lieu d'articulation | CC BY-SA 3.0 |
| Borel-Maisonny S. (1960), *Méthode phonétique et gestuelle* | Méthode orthophonique | Planches articulatoires de référence pour orthophonistes francophones | Reproductions internes (ISBN 978-2-7256-3043-1) |
| Wioland F. (1991), *Prononcer les mots du français*, Hachette | Manuel | Modes articulatoires, coarticulation FR | Achat (ISBN 978-2-01-018702-9) |
| Vaissière J. (2006), *La phonétique*, PUF Que sais-je ? | Synthèse | Articulation FR, IPA, structures syllabiques | Achat (ISBN 978-2-13-053924-3) |

## Outils 3D et frameworks

### Avatars photoréalistes ARKit-ready

| Outil | URL | Licence | Notes |
|---|---|---|---|
| **NVIDIA Claire** | nvidia.com/omniverse | Gratuit (Omniverse) | Tête photoréaliste, ARKit blendshapes, export USD/glTF |
| **Eisko Louise** | eisko.com/louise | Gratuit (limited license) | Tête photoréaliste pro, blendshapes ARKit |
| **MetaHuman** (Epic Games) | metahuman.unrealengine.com | Unreal license (gratuit pour Unreal projects) | Top qualité, export glTF via plugin Holotype |
| **MetaHuman Head free pack** | dragonboots.gumroad.com/l/metahumanhead | Gratuit | 52 ARKit blendshapes, head/teeth/eyes |
| **Ready Player Me** | readyplayer.me | Free / paid SDK | Avatars custom, ARKit, plus cartoon |
| **TalkingHead.js** ([met4citizen](https://github.com/met4citizen/talkinghead)) | GitHub | MIT | Driver lip-sync temps réel sur RPM/glTF, fr-FR supporté |

### Modèles articulatoires scientifiques

| Outil | URL | Licence | Notes |
|---|---|---|---|
| **VocalTractLab** (Birkholz) | vocaltractlab.de | **GPL** ⚠️ | Référence académique fr ; **utilisation offline uniquement** pour ce projet |
| **ArtiSynth** (UBC) | artisynth.org | Apache 2.0 | Simulation FEM Java tongue+jaw+pharynx ; trop lourd pour runtime web |
| **Pink Trombone** | dood.al/pinktrombone | MIT | Simulateur 2D temps réel, démo pédagogique web — pas FR mais cool |

### Datasets articulatoires

| Dataset | URL | Licence | Notes |
|---|---|---|---|
| **3D Vocal Tract Shapes from MRI** (Nature Sci. Data 2020) | [DOI](https://www.nature.com/articles/s41597-020-00597-w) | CC BY 4.0 | Meshes 3D imprimables par phonème, IRM réelles |
| **USC-TIMIT** | sail.usc.edu/span/usc-timit/ | Recherche | rt-MRI articulographie en parole |
| **MNGU0** | mngu0.org | Recherche | EMA (electromagnetic articulography) anglais |

### Pipelines audio → animation

| Outil | URL | Licence | Notes |
|---|---|---|---|
| **NVIDIA Audio2Face-3D** | [arxiv 2508.16401](https://arxiv.org/html/2508.16401v1) | Open source 2025 | Anime skin + tongue + jaw depuis audio |
| **Voice2Face cVAE** | [paper](https://www.researchgate.net/publication/369391468) | Recherche | cVAE audio → face + tongue rig |
| **Rhubarb Lip Sync** | github.com/DanielSWolf/rhubarb-lip-sync | MIT | Visemes depuis audio, anglais surtout |

## TTS fr-FR candidats

| TTS | Licence / coût | Qualité fr | Phonèmes timés | Notes |
|---|---|---|---|---|
| **gTTS** (Google Translate) | Gratuit, non-commercial | Bonne | Non | Pour POC uniquement |
| **Coqui TTS** | MPL 2.0 | Variable selon modèle | Via espeak phonemizer | Offline, contrôlable, fr-FR YourTTS |
| **Azure Cognitive Services Speech** | Pay-per-use | Excellente neural | Oui (SSML viseme events) | Le plus simple si budget OK |
| **Amazon Polly** | Pay-per-use | Excellente | Oui (speech marks) | Alternative AWS |
| **Piper** | MIT | Bonne | Non (mais aligneur séparé) | Offline, rapide, fr-FR dispo |

## Aligneurs phonétiques

| Outil | Licence | Précision | Usage |
|---|---|---|---|
| **Montreal Forced Aligner** | MIT | <50ms | Pro, lourd à installer (Kaldi) |
| **whisper-timestamped** | MIT | ~100ms | Léger, direct depuis audio |
| **eSpeak NG phonemizer** | GPL | n/a (pas d'alignement, seulement transcription IPA) | Pour le mapping graphème → phonème |
| **WhisperX** | MIT | <50ms | Alignement word-level, étendable phonème |

## Standards d'animation

| Standard | URL | Notes |
|---|---|---|
| **ARKit Face Blendshapes** (Apple) | [arkit-face-blendshapes.com](https://arkit-face-blendshapes.com/) | 52 morphs standards, naming convention de facto industrie |
| **Khronos glTF 2.0** | khronos.org/gltf | Format de livraison du modèle 3D |
| **MPEG-4 FAP** | ISO/IEC 14496-2 | Ancien standard d'animation faciale, peu utilisé aujourd'hui |
| **SSML viseme events** | W3C SSML 1.1 | Quand le TTS expose les visemes en sortie (Azure, Polly) |

## Articles techniques notables

- **Make-A-Character 2** (2025) — [arxiv 2501.07870](https://arxiv.org/html/2501.07870v1) — Génération avatar animable depuis 1 image
- **JALI** (Toronto, SIGGRAPH 2016) — [PDF](https://dgp.toronto.edu/~elf/JALISIG16.pdf) — Modèle viseme animator-centric
- **VisemeNet** (2018) — [arxiv 1805.09488](https://arxiv.org/pdf/1805.09488) — Audio → visemes
- **CDC Logara** — `Logara/CDC_MODELE_3D.md` — Cahier des charges du modèle 3D cible

## Récap statut licence (critique pour intégration commerciale Logara)

| Composant | Licence | Risque commercial |
|---|---|---|
| Données : table phonème (Léon, Wioland, IPA) | Connaissance académique publique | ✅ OK |
| `phoneme_to_articulation.json` (notre travail) | Privé Logara | ✅ OK |
| `articulation_to_blendshapes.json` (notre travail) | Privé Logara | ✅ OK |
| `visemes_builder.py` (notre travail, stdlib only) | Privé Logara | ✅ OK |
| Avatar MetaHuman | Unreal license (Lumen Terms) | ⚠️ Vérifier export glTF + redistribution |
| Avatar Eisko Louise | Limited Commercial License | ⚠️ Lire ToS |
| TalkingHead.js | MIT | ✅ OK |
| Three.js | MIT | ✅ OK |
| VocalTractLab (offline reference) | GPL | ✅ OK car pas embedded |
| Dataset IRM Nature 2020 | CC BY 4.0 | ✅ OK avec attribution |
| Audio2Face-3D NVIDIA | À vérifier (récent) | ⚠️ Lire la licence du release 2025 |

**Action requise avant prod** : audit licences détaillé pour MetaHuman et Eisko Louise.

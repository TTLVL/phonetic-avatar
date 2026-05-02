# Catalogue de modèles 3D candidats

> État du marché en mai 2026 — où trouver des avatars photoréalistes ARKit-ready, leurs licences et les pipelines audio→animation associés.

## TL;DR — recommandations Logara

| Cas d'usage | Recommandation | Pourquoi |
|---|---|---|
| **Démarrage POC immédiat** | `brunette.glb` (TalkingHead) déjà téléchargé dans `viewer/models/` + Web Speech API natif (V0.2) | Zéro friction, MIT, ARKit en place |
| **Photoréalisme + commercial OK** | **Avaturn T2** (selfie→avatar) ou **MetaHuman + plugin Holotype** | Qualité prod, licences B2B exploitables |
| **Tongue rig détaillé fr** | **Reallusion CC4** (52 ARKit + 11 tongue) ou **NVIDIA Audio2Face-3D** (52 ARKit + 16 tongue) | Seuls candidats avec un vrai rig langue pour la phonétique française |
| **Pipeline audio→ARKit qualité prod** | **Azure Speech viseme_blendshapes** (court terme) puis **Audio2Face-3D NIM** (moyen terme) | Streaming temps réel fr-FR + 52 ARKit natifs |
| **R&D / dataset orthophonique** | Live Link Face iPhone + fine-tuning Audio2Face-3D sur corpus orthophoniste | Open source MIT/Apache, fine-tuning autorisé |

**Verdict général** : ARKit n'a qu'un seul morph `tongueOut` (binaire). Pour le français qui demande une distinction tip alvéolaire vs dorsum vélaire vs uvulaire, il faut soit :
- Un modèle avec extension propriétaire (CC4, A2F-3D 16 tongue, Polywink custom)
- Soit notre propre rig `logara_*` greffé sur un modèle ARKit standard (cf. CDC §6.4)

## Modèles déjà téléchargés dans `viewer/models/`

| Fichier | Source | Taille | Licence | Visuel | ARKit | Notes |
|---|---|---|---|---|---|---|
| `facecap.glb` | Three.js examples (bannaflak Face Cap) | 332 KB | CC0 | Photoréaliste (scan) tête nue | 52 | Bug `mouthClose` → on force à 0 dans le pipeline |
| `brunette.glb` | TalkingHead repo | 4.7 MB | MIT | Mid stylisé/réaliste | 52 + Oculus visemes | Avatar par défaut TalkingHead, tongueOut basique |
| `avatarsdk.glb` | TalkingHead repo (vendor AvatarSDK) | 12.3 MB | Avatar SDK ToS | Photoréaliste (selfie) | 52 + visemes | À vérifier : ToS commercial médical |
| `avaturn.glb` | TalkingHead repo (vendor Avaturn) | 13.8 MB | Avaturn EULA | Photoréaliste (selfie, T2) | 52 + visemes + tongue mesh séparée | SDK B2B payant pour prod |

## Modèles photoréalistes téléchargeables (non installés)

### Pipeline MetaHuman → glTF

**MetaHuman** (Epic Games) reste le top-of-the-line photoréaliste gratuit dans l'écosystème Unreal. Hors Unreal, il faut un plugin de conversion :

- **Holotype Pte Ltd** (`MHARKitExport`) — plugin Unreal Engine vendu sur Fab.com (lien ci-dessous), exporte un MetaHuman vers glTF avec les 52 ARKit en place. Tongue mesh préservée mais pas le rig dynamique (juste blendshapes). Licence MetaHuman EULA = commercial OK uniquement *dans Unreal/Twinmotion* — pour usage hors Unreal en produit médical, **terrain juridique gris**, à valider avec un avocat IP.
- **Free MetaHuman Head pack** (Gumroad dragonboots) — FBX gratuit pré-converti, 52 ARKit, head + teeth + eyes. Statut MetaHuman EULA flou. **OK pour proto, risqué pour produit commercial médical**.

**Pipeline complet** : ouvrir un MetaHuman Creator preset (gratuit, web) → Quixel Bridge dans UE 5.6+ → installer plugin Holotype → `Tools → ARKit → Export ARKit Blend Shapes` → `.glb` prêt.

### NVIDIA Claire / Mark / James

État réel en 2026 : **NVIDIA n'expose pas publiquement les meshes Claire/Mark/James sous licence commerciale redistribuable**.

Ce qui est ouvert depuis sept 2025 :
- **Réseaux d'inférence ONNX** : `nvidia/Audio2Face-3D-v2.3.1-Claire`, `Mark`, `James`, `v3.0` (multi-identité). Licence **NVIDIA Open Model = commercial OK**, mais ne fournit que le réseau, pas le mesh.
- **Dataset Claire** : `nvidia/Audio2Face-3D-Dataset-v1.0.0-claire` (~658 MB, gated, login HF + accord). **License Sample Data = recherche only, NON commerciale, NON redistribuable**. Contient une scène Maya `.mb` mais conversion glTF complexe et juridiquement bloquante pour notre cas.

Le mesh "James vitrine" qu'on voit aux démos GTC NVIDIA n'est tout simplement **pas distribué**.

**Conclusion** : pour Logara commercial, on **n'utilise pas** les meshes NVIDIA. On peut utiliser le **réseau d'inférence Audio2Face** (commercial OK) avec **notre propre mesh ARKit** (MetaHuman, Avaturn, etc.).

### Autres candidats notables

| Modèle | Source | Format | Photoréalisme | ARKit | Tongue rig | Licence | Verdict |
|---|---|---|---|---|---|---|---|
| **Eisko Louise / Marcus** | eisko.com | Maya/FBX | Premium (scan 4D) | 0 ARKit, 236 FACS custom | Oui détaillé | **CC BY-NC-ND** | À ÉVITER (commercial bloqué) |
| **Ready Player Me** + `?morphTargets=ARKit` | api.readyplayer.me | glb | Semi-stylisé | 52 | tongueOut seulement | CC BY-NC par défaut, B2B payant | OK proto, payant prod |
| **Reallusion Character Creator 4** | reallusion.com | FBX → glTF | Photoréaliste | **52 ARKit + 11 tongue** | **Oui, le plus détaillé** | EULA Reallusion (trial gratuit, prod payant) | Top tongue rig si budget |
| **Daz3D Genesis 9** | daz3d.com | DUF → FBX/glTF | Photoréaliste | 52 ARKit (FACS-based) | Tongue Control = addon payant ($40) | Interactive License payante | Alternative budget moyen |
| **Microsoft Rocketbox + Headbox** | github.com/microsoft/Microsoft-Rocketbox | FBX | Mid stylisé | **52 ARKit (juin 2022)** | Minimal | **MIT — commercial OK** | Stylisé mais 100% libre |
| **MakeHuman + ARKitBlendshapeHelper** | makehumancommunity.org | Blender → glTF | Mid | 0 natif → générer via addon | Minimal | CC0 / AGPL | Top open source mais effort |
| **VRoid Studio + HANA Tool** | vroid.com | VRM (.glb-like) | Anime | 52 (Perfect Sync) | Pas natif | Commercial OK avec opt-in | **Anime — pas pour adultes aphasie** |
| **Polywink** (service custom) | polywink.com | Sur mesure | Selon mesh fourni | **236 blendshapes possible** | Sur demande | Service payant $$$ | Best-in-class si budget |
| **Mixamo** | mixamo.com | FBX | Stylisé low-poly | **0 blendshape facial** | Pas de tongue | Adobe gratuit + commercial OK | Animations corps seulement, à éviter |

## Pipelines audio → animation faciale

### Court terme : Azure Speech viseme_blendshapes ⭐

**Le plus rapide à intégrer pour upgrade le proto V0.2.**

- Mode `viseme_blendshapes` retourne **55 floats par frame** : les 52 ARKit + 3 head pose, **mêmes noms et même ordre que la convention ARKit Apple**.
- 60 FPS, streaming temps réel via SDK JS browser (`microsoft-cognitiveservices-speech-sdk`).
- **fr-FR/fr-CA + 100 langues** (voix neural Denise, Henri, Brigitte, Yvette, etc.)
- Custom Neural Voice possible si on veut capturer un accent/exagération orthophonique spécifique
- Coût : ~$16 / 1M caractères (free tier 500k chars/mois)
- **Limite documentée** : sortie ARKit parfois trop ample (mâchoire trop ouverte, lèvres ne touchent pas pour /p/ /b/ /m/). Pour orthophonie c'est plutôt **un avantage** — c'est de l'exagération native.

**Effort intégration** : 2-4 heures. SDK npm + event `visemeReceived` → push direct dans Three.js.

### Moyen terme : NVIDIA Audio2Face-3D ⭐⭐

**Le meilleur compromis qualité/licence/français en 2026.**

- **Open source 24 sept 2025** : SDK + plugins Maya/UE5 en MIT, training framework en Apache 2.0, modèles ONNX-TRT en NVIDIA Open Model License (commercial OK).
- **Output natif = 52 ARKit blendshapes** (+16 tongue blendshapes étendus si `enable_tongue_blendshapes=true`)
- 30 FPS streaming temps réel via gRPC NIM Docker, **GPU NVIDIA requis** (RTX 30+ minimum, idéal RTX 4090/A100)
- Émotions input (10 catégories : joy, sadness, pain, outofbreath, etc.)
- **fr-FR non officiellement testé** mais archi audio-features language-agnostic — devrait fonctionner ; à valider sur corpus
- Training framework permet le **fine-tuning sur corpus orthophonique exagéré**

**Les 16 blendshapes tongue étendus** (extension propriétaire NVIDIA, hors ARKit Apple standard) :
```
TongueTipUp, TongueTipDown, TongueTipLeft, TongueTipRight,
TongueRollUp, TongueRollDown, TongueRollLeft, TongueRollRight,
TongueUp, TongueDown, TongueLeft, TongueRight,
TongueIn, TongueStretch, TongueWide, TongueNarrow
```

C'est **excellent** pour le français : `/l/` `/n/` `/r/` `/t/` `/d/` peuvent être différenciés via `TongueTipUp` + `TongueIn` + `TongueStretch` + `TongueRollUp`. Compatible avec notre rig `logara_*` du CDC §6.4 (mapping direct possible).

**Effort intégration** : 1-2 semaines.
1. Stand up NIM container sur serveur GPU local (RTX 4090) ou cloud (A10G)
2. Bridge WS browser → gRPC NIM côté backend
3. Stream blendshapes vers Three.js, drive l'avatar

**Repo principal** : github.com/NVIDIA/Audio2Face-3D

### Fallback : Amazon Polly speech marks

Polly retourne `{time: ms, type: "viseme", value: "p"}` — codes IPA-like, **pas ARKit**. fr-FR supporté (Léa, Mathieu, Céline, Rémi). Engine `neural` ou `standard`, **pas dans `generative`**.

Tu écris ta propre table `viseme → 52 ARKit weights` (~150 lignes). Avantage : tu contrôles complètement la "morphologie" de chaque viseme — utile pour définir un mode "rééducation exagéré".

Effort : 1-2 jours dont la table custom + coarticulation.

### Pipelines académiques (R&D, pas pour prod V1)

- **FaceFormer** (CVPR 2022) — vertex offsets FLAME, auto-régressif, pas ARKit
- **MeshTalk** — Facebook ICCV 2021, vertex offsets, **CC BY-NC**, pas ARKit
- **FaceDiffuser** — diffusion non-déterministe, mauvais pour orthophonie répétable
- **SAiD** — diffusion, sortie **blendshapes BlendVOCA ARKit-compatibles**, pas de support fr documenté
- **Voice2Face cVAE / FACEGOOD** — chinois, doc partielle, mesh non-commercial
- **Hallo3 / AniPortrait** — sortie **vidéo 2D photoréaliste**, pas exploitable pour Three.js, **hors scope**

## Outils utiles GitHub

- [`elijah-atkins/ARKitBlendshapeHelper`](https://github.com/elijah-atkins/ARKitBlendshapeHelper) — Blender addon, génère les 52 ARKit shapes depuis n'importe quel rig facial
- [`vasiliskatr/deformation_transfer_ARkit_blendshapes`](https://github.com/vasiliskatr/deformation_transfer_ARkit_blendshapes) — implémente Sumner & Popovic deformation transfer pour transposer les 52 ARKit shapes sur n'importe quel mesh (utile pour Eisko si on obtenait une licence)
- [`Dylanyz/ARKitRemap`](https://github.com/Dylanyz/ARKitRemap) — remap MetaHuman Animator curves → ARKit
- [BlendShapeExporterV2 Epic Community](https://dev.epicgames.com/community/learning/tutorials/mm2L/) — convertit DNA MetaHuman → ARKit 52
- [`met4citizen/TalkingHead`](https://github.com/met4citizen/TalkingHead) — Three.js + Azure ARKit lipsync, pipeline complet, MIT
- [`makehumancommunity/mpfb2`](https://github.com/makehumancommunity/mpfb2) — MakeHuman successeur Blender-native

## Roadmap pour Logara

### Phase 1 — proto V0.2 (terminé)
- Web Speech API natif fr-FR + phonemizer rule-based maison + facecap.glb / brunette.glb
- Couvre 80% du besoin POC à coût zéro

### Phase 2 — qualité prosodique (1 semaine)
- Migrer Web Speech → **Azure Speech SDK viseme_blendshapes**
- Garder le pipeline phonemizer maison comme fallback offline
- Coût : free tier Azure suffit pour dev/démo

### Phase 3 — précision articulatoire pro (2-3 semaines)
- Ajouter **NVIDIA Audio2Face-3D NIM** côté backend (serveur GPU)
- Bridge WebSocket browser ↔ gRPC NIM
- Comparer Audio2Face vs Azure sur 10 phrases types orthophoniques fr → A/B test avec orthophoniste

### Phase 4 — modèle 3D pro (variable selon budget)
- Option A budget : Avaturn T2 SDK B2B (~$X/mois, à voir avec eux)
- Option B premium : MetaHuman + plugin Holotype + audit IP
- Option C custom : commande Polywink avec rig orthophonique custom (236 blendshapes incluant les positions linguales spécifiques fr)

### Phase 5 — fine-tuning orthophonique (R&D long terme)
- Capturer un dataset avec un orthophoniste qui exagère l'articulation devant un iPhone (Live Link Face)
- Fine-tune Audio2Face-3D Training Framework (Apache 2.0) sur ce dataset
- Mode "rééducation" sur-articulé natif → encore plus efficace pédagogiquement

## Sources principales

### NVIDIA
- [Audio2Face-3D GitHub](https://github.com/NVIDIA/Audio2Face-3D)
- [Audio2Face-3D-Samples](https://github.com/NVIDIA/Audio2Face-3D-Samples)
- [Annonce open source (NVIDIA Blog 2025)](https://developer.nvidia.com/blog/nvidia-open-sources-audio2face-animation-model/)
- [HF Audio2Face-3D-v3.0](https://huggingface.co/nvidia/Audio2Face-3D-v3.0)
- [NIM doc](https://docs.nvidia.com/nim/digital-human/a2f-3d/latest/index.html)
- [NIM build.nvidia.com james](https://build.nvidia.com/nvidia/audio2face-3d-james-notongue)

### Pipelines TTS
- [Azure Speech viseme doc](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme)
- [Polly viseme doc](https://docs.aws.amazon.com/polly/latest/dg/viseme.html)
- [TalkingHead lib (Azure + ARKit + Three.js)](https://github.com/met4citizen/TalkingHead)

### Modèles 3D
- [Holotype MetaHuman → glTF (forum Epic)](https://forums.unrealengine.com/t/holotype-pte-ltd-export-metahuman-as-gltf-arkit/2710791)
- [Free MetaHuman Head Gumroad](https://dragonboots.gumroad.com/l/metahumanhead)
- [Avaturn](https://avaturn.me)
- [Eisko Louise (CC BY-NC-ND, à éviter)](https://eisko.com/louise/)
- [Ready Player Me morph targets ARKit](https://docs.readyplayer.me/ready-player-me/api-reference/avatars/morph-targets/apple-arkit)
- [Reallusion CC4 ARKit + 11 tongue](https://manual.reallusion.com/Character_Creator_3/ENU/3/Content/Character_Creator_3/3.4/08_Animation/Creating-Character-with-ARKit-Profile.htm)
- [Microsoft Rocketbox MIT](https://github.com/microsoft/Microsoft-Rocketbox)
- [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets)
- [Polywink (236 blendshapes service)](https://polywink.com/en/)

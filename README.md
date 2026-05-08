# phonetic-avatar

> R&D séparée du repo Logara. Pipeline phonèmes → paramètres articulatoires exagérables → keyframes blendshapes ARKit. Driver indépendant du modèle 3D final.

## Pourquoi ce projet

Logara (rééducation aphasie) a besoin d'un avatar 3D montrant les positions articulatoires du français avec **exagération pédagogique** (×1.0 naturel → ×2.5 caricature pour patients sévères).

Recréer un modèle 3D à partir de zéro (cf. `Logara/CDC_MODELE_3D.md`) est coûteux. Plusieurs ressources open source mûres existent (MetaHuman, VocalTractLab, Audio2Face). On les **combine** plutôt que d'en refaire un :

- **Moteur articulatoire** (B) : table de paramètres extraite des modèles paramétriques scientifiques (VocalTractLab, dataset IRM Nature 2020)
- **Driver d'entrée** (C) : phonèmes IPA timés (depuis TTS+aligneur, ou manuel)
- **Rendu** (A) : avatar photoréaliste tiers (MetaHuman exporté glTF, Eisko Louise, etc.)

L'exagération s'applique au niveau **paramétrique** (jaw_open ×1.5 fait sens) plutôt qu'au niveau blendshape, ce qui évite les artefacts.

## Architecture

```
texte FR
   │
   ▼  TTS fr-FR (gTTS / Coqui / Azure)
audio.mp3 + phonèmes IPA timés
   │
   ▼  pipeline/visemes_builder.py
data/phoneme_to_articulation.json (37 phonèmes × 14 params)
   │
   ×  exaggeration_factor (1.0 → 2.5)
   │
   ▼  data/articulation_to_blendshapes.json (params → ARKit + logara_*)
keyframes timeline JSON
   │
   ▼  interpolation cosinus 60 fps
   │
   ▼  viewer Three.js
.glb avatar (MetaHuman / Eisko / RPM)
```

## Déploiement public en 5 minutes

Le proto est 100% client-side → GitHub Pages suffit, gratuit, HTTPS automatique.

```bash
gh repo create phonetic-avatar --public --source=. --push
# puis Settings → Pages → branch main → /(root) → Save
```

URL publique : `https://<username>.github.io/phonetic-avatar/`

Détail + alternatives (Cloudflare Pages, Surge, tunnels) : [notes/deploy.md](notes/deploy.md)

## Quick start (local)

```bash
# Smoke test — produit la timeline blendshapes pour "papa" en mode pédagogique
python pipeline/visemes_builder.py --demo papa --exaggeration 1.5

# Toutes les démos d'un coup
python pipeline/visemes_builder.py --demo all

# Timeline densifiée 60 fps prête pour viewer
python pipeline/visemes_builder.py --demo bonjour --densify --output bonjour.json

# Viewer (serveur statique requis pour les fetch CORS)
cd viewer && python -m http.server 8080
# → ouvrir http://localhost:8080
```

## Structure

```
phonetic-avatar/
├── README.md                              ← ce fichier
├── data/
│   ├── phoneme_to_articulation.json       table 37 phonèmes FR × 14 params (sparse)
│   ├── articulation_to_blendshapes.json   mapping params → blendshapes ARKit + logara_*
│   └── SCHEMA.md                          doc des 14 paramètres
├── pipeline/
│   └── visemes_builder.py                 stdlib only — phonèmes timés → keyframes
├── viewer/
│   ├── index.html                         sliders + barres blendshapes (V0)
│   └── README.md
└── notes/
    ├── architecture.md                    pourquoi B+C+A, choix de design
    └── references.md                      sources phonétiques, outils, datasets, licences
```

## Statut & roadmap

| Phase | État |
|---|---|
| **V0** — Pipeline JSON + Python + viewer barres | ✅ en cours |
| **V0.1** — Viewer charge un .glb tiers (facecap, RPM) | ⏭ |
| **V0.2** — Vraie intégration TTS fr-FR + aligneur (Whisper / MFA) | ⏭ |
| **V1** — Validation phonéticienne avec orthophoniste, itération sur la table | ⏭ |
| **V1.1** — Consolidation : lexique G2P étendu (~1399 mots), fix `--demo all --densify`, A2F mapping complet (16/16), 14/14 morphs `logara_*`, refactor `avatar-driver.js`, A/B viewer, protocole de validation orthophonique | ✅ cible (PRs U1–U14) |
| **V2** — Intégration au repo Logara (module `avatar/` côté dashboard + iOS) | ⏭ |

**Statut actuel** : table phonétique `0.1.1-draft` (post-U7) — les valeurs restent basées sur la phonétique articulatoire académique (Léon, Wioland, IPA), à confronter aux planches Borel-Maisonny via le protocole `notes/validation_protocol.md` (post-U14) avant prod.

## Décisions importantes

- **Stdlib Python uniquement** dans le pipeline V0 — zéro dépendance jusqu'au TTS réel
- **`mouthClose` ARKit désactivé** en permanence (bug duck-beak documenté CDC § 6.3) — fermeture via `logara_lipPressTight`
- **VocalTractLab utilisé en offline** seulement (extraction de valeurs) — évite la contamination GPL
- **Convention SAMPA-like** pour les clés JSON (compat aligneurs eSpeak/MFA)
- **Sparse params** dans le JSON (seulement les non-zero) — facilite la review humaine

## Liens

- [data/SCHEMA.md](data/SCHEMA.md) — documentation des 14 paramètres articulatoires
- [notes/architecture.md](notes/architecture.md) — pourquoi cette architecture et pas une autre
- [notes/references.md](notes/references.md) — sources, outils, licences
- [`Logara/CDC_MODELE_3D.md`](../Logara/CDC_MODELE_3D.md) — spec du modèle 3D cible (référence externe)

## Licence

Privé — R&D Logara. Statut licence des dépendances tracé dans `notes/references.md`.

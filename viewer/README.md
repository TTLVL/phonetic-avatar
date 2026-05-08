# Viewer V1 — Three.js + glTF + TTS Local/Azure + outils d'évaluation

Avatar 3D ARKit-ready piloté en temps réel par 3 pipelines audio/animation (Web Speech local, Azure Speech viseme_blendshapes, Audio2Face stub). Sélecteur de modèles, outils d'évaluation, persistance, mode séance.

## Lancer

```powershell
cd C:\Users\antoi\Desktop\phonetic-avatar
python -m http.server 8087
# → http://localhost:8087/viewer/
```

> Serveur HTTP requis — fetch CORS bloqué en `file://`. CDN Three.js + Azure Speech SDK chargés depuis jsdelivr (connexion internet requise au premier load, puis cache navigateur).

## 4 modèles candidats pré-installés

Sélecteur dans la toolbar centrale :

| Modèle | Taille | Licence | Photoréalisme |
|---|---|---|---|
| **Brunette · TalkingHead** | 4.7 MB | MIT | Mid stylisé/réaliste |
| **AvatarSDK · TalkingHead** | 12 MB | Avatar SDK ToS | Photoréaliste (selfie) |
| **Avaturn · TalkingHead** | 14 MB | Avaturn EULA | Photoréaliste (T2 + tongue mesh séparée) |
| **facecap · Three.js** | 332 KB | CC0 | Photoréaliste tête nue |

Imports `.glb` perso : drag-drop dans la zone canvas ou bouton "Importer .glb…".

## 3 pipelines audio/animation

### 1. **Local** (Web Speech API, défaut)
- 100% navigateur, gratuit, offline si voix locale disponible
- fr-FR : Hortense (Win), Sylvie/Brigitte (Edge Neural), Amélie/Thomas (Mac)
- Phonemizer FR rule-based maison (pipeline/g2p_fr.js, lexique ~1399 mots après extension U1)
- Animation pilotée par notre table `phoneme_to_articulation.json` + `articulation_to_blendshapes.json`
- Exagération paramétrique fonctionne pleinement (×1.0 à ×2.5)

### 2. **Azure ☁** (Azure Speech viseme_blendshapes)
- Cloud Microsoft, qualité Neural fr-FR (Denise, Henri, Brigitte, Yvette, Multilingual…)
- 55 floats par frame (52 ARKit + 3 head pose) à 60 fps streaming
- Lipsync précis aligné sur l'audio neural
- **Configurer** : clic Azure → coller clé Azure Speech (~32 chars) + région (`francecentral`, `westeurope`, etc.) → Enregistrer
- **Free tier** : 500 000 caractères/mois sur les voix Neural standards
- Clé stockée en `localStorage` (base64, en clair côté machine — ne pas utiliser en prod ainsi)
- **Limite** : ne peut pas piloter les morphs `logara_*` (Azure ne sort que les 52 ARKit). Notre exagération par-paramètre est désactivée en mode Azure.

### 3. **A2F-3D** (NVIDIA Audio2Face-3D NIM, stub avec feedback structuré)
- Stub avec wiring propre — le bouton reste désactivé MAIS au clic affiche un message structuré dans la card (plus de popup `alert()` depuis U12) précisant les pré-requis : (1) NIM Docker GPU côté serveur, (2) proxy à `A2F_PROXY_URL`. Voir `pipeline/audio2face_client.js`.
- Requiert serveur GPU NVIDIA + bridge backend pour activation réelle.
- Quand activé : 52 ARKit + 16 tongue blendshapes étendus (TongueTipUp, TongueIn, TongueRollUp…) → précision articulatoire française maximale. Mapping A2F→logara complet (16/16) post-U6 dans `pipeline/audio2face_client.js`.

## Outils d'évaluation

Panel droit, section "Outils d'évaluation" :

- **Test fit** — anime chaque morph détecté à 1.0 séquentiellement (0.6s chacun). Permet d'identifier visuellement quel morph fait quoi sur le modèle chargé. Utile pour debugger un modèle dont les morphs ARKit semblent inactifs.
- **Grille phonèmes** — applique chacun des 37 phonèmes français + capture une image. Compose une grille téléchargeable en PNG (256×280 par cellule, 6 colonnes). Utile pour : (a) générer les 81 renders de validation du CDC §11.1, (b) comparer 2 modèles côte à côte, (c) document le rendu actuel pour orthophoniste.
- **Export timeline** — télécharge la dernière timeline jouée en JSON (keyframes + phonèmes timés + métadonnées). Utile pour debug ou pour partager une lecture précise avec un orthophoniste.
- **Screenshot** — capture instantanée du canvas dans la pose courante.

## Mode séance

Case à cocher sous le slider de vitesse, dans la card speech.

Quand activé, cliquer sur n'importe quelle phrase d'exemple lance **toute la liste** dans l'ordre, avec 1.5s de pause entre chaque. Indicateur `n/N` affiché. Stop bouton arrête la séance.

Idéal pour simuler une vraie séquence d'orthophonie ou pour faire défiler les exemples sans interaction.

## Persistance

Settings sauvegardés en `localStorage` (clé `phonetic-avatar.settings.v1`) :
- `rate` (vitesse parole)
- `exag` (exagération articulatoire)
- `modelId` (modèle sélectionné dans le catalogue)
- `pipelineMode` (`webspeech` ou `azure`)
- `localVoice` / `azureVoice` (voix par mode)
- `azureKey` (base64) + `azureRegion`
- `sessionMode` (case à cocher)

Restauration automatique au reload de la page.

## Conformité du modèle

Score % global = (52 ARKit + 14 logara_*) trouvés / 66 requis CDC.

- 🟢 ≥ 95% — vert
- 🟡 50-94% — ambré
- 🔴 < 50% — rouge

Détails dans `<details>` :
- Manquants en rouge avec préfixe `✗`
- Détectés (✓ si requis CDC, · si extra)

Les morphs **requis non présents** dans le modèle apparaissent **surlignés rouge** dans la liste blendshapes calculés, à côté de leurs valeurs — feedback direct sur ce que ce modèle ne peut pas rendre fidèlement.

## Workflow d'évaluation d'un avatar candidat

1. **Charger** le `.glb` (sélecteur catalogue ou import)
2. **Lire la conformité** : score affiché sous le score, ARKit barre teal vs logara_* barre orange
3. **Test fit** pour vérifier qu'aucun morph n'est cassé (poke-through, distorsion)
4. **Capturer la grille des 37 phonèmes** → comparer à des planches Borel-Maisonny
5. **Faire parler en mode local** "Bonjour, je m'appelle Logara" → observer la qualité du rendu et la compréhension labiale
6. **Faire parler en mode Azure** (si configuré) pour comparer la qualité prosodique cloud vs local
7. **Décider** : (a) ce modèle suffit, (b) injecter les morphs manquants via Blender, (c) commander un modèle conforme CDC

## Limites V1.1 réelles

- **Pipeline `logara_*` désactivé en mode Azure** : Azure ne sort que les 52 ARKit. Notre extension `logara_tongueUvular` etc. n'est pas pilotée. Pour V2 (A2F-3D), les 16 tongue blendshapes NVIDIA sont mappés vers `logara_*` (mapping complet post-U6 dans `pipeline/audio2face_client.js`).
- **Phonemizer FR** : lexique ~1399 mots après extension U1. Précision réelle à valider sur jeu de test, voir `pipeline/test_g2p_fr.mjs` (post-U3). Pour la prod, remplacer par eSpeak NG WASM ou Lexique 3 complet reste l'option robuste.
- **A/B comparison** : disponible sur `viewer/ab.html` (V1.1, post-U13) — Local vs Azure même phrase, deux canvases côte à côte avec audio synchronisé.
- **Audio2Face-3D** : stub avec wiring propre — requiert NIM+GPU pour activation. Le bouton est désactivé et affiche un message structuré au clic (plus de popup `alert()`).

## Validation orthophonique

Le protocole de validation phonéticienne est documenté dans [`notes/validation_protocol.md`](../notes/validation_protocol.md) (V1.1, post-U14) : objectifs de session, 37 phonèmes × Borel-Maisonny, fiche de scoring binaire et textuel, critères d'acceptation chiffrés.

Pour générer une grille imprimable des 37 phonèmes (params + IPA + emplacement de scoring vide) à confronter avec un orthophoniste :

```powershell
python pipeline/gen_grille.py --output grille.html
```

## Roadmap (cf. notes/models.md pour le détail)

| Phase | État |
|---|---|
| **V0.2** Web Speech + phonemizer FR + facecap | ✅ |
| **V0.3** Sélecteur 4 modèles + catalogue | ✅ |
| **V1** Azure Speech viseme_blendshapes | ✅ ce viewer |
| **V2** Audio2Face-3D NIM bridge | ⏭ stub en place |
| **V3** Avatar pro (Avaturn T2 SDK / MetaHuman + Holotype) | ⏭ |
| **V4** Fine-tune A2F sur dataset orthophoniste FR (Apache 2.0) | ⏭ R&D |

## Modèles candidats supplémentaires testables

- **Reallusion CC4** — 52 ARKit + 11 tongue (le plus aligné orthophonie). Trial gratuit, prod payant.
- **MetaHuman + plugin Holotype** glTF — top photoréalisme. Vérifier EULA pour usage hors Unreal.
- **Avaturn T2 personnalisé** — générer un avatar à partir d'un selfie sur avaturn.me, télécharger le `.glb`, drag-drop dans le viewer.
- **Microsoft Rocketbox + Headbox** — 100% MIT mais stylisé moderne (pas photoréaliste).

## Debug

- F12 → Console : logs `[viewer]` à chaque étape (modules loaded, init3D, click load, etc.)
- Bandeau d'erreur sous "Blendshapes calculés" en cas de plantage JS sync ou async
- `localStorage` clear : `localStorage.removeItem("phonetic-avatar.settings.v1")` puis reload

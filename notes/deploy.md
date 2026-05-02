# Déployer le proto en ligne (gratuit, 5 minutes)

Le proto est **100% client-side** : HTML + JS + JSON + .glb. Pas de backend, pas de DB, pas de container. Donc tout hébergement statique gratuit fait l'affaire.

## Option recommandée : GitHub Pages

**Gratuit, HTTPS, durable, 5 minutes.**

### 1. Créer le repo distant

Via le CLI GitHub (recommandé) :

```bash
# Si gh CLI installé : crée le repo + push d'un coup
cd C:\Users\antoi\Desktop\phonetic-avatar
gh repo create phonetic-avatar --public --source=. --push
```

Sinon, créer le repo manuellement sur github.com (bouton **New repository**, nom `phonetic-avatar`, **public**, **sans README/gitignore**), puis :

```bash
cd C:\Users\antoi\Desktop\phonetic-avatar
git remote add origin https://github.com/<ton-username>/phonetic-avatar.git
git push -u origin main
```

### 2. Activer Pages

Sur la page du repo : **Settings → Pages**

- **Source** : `Deploy from a branch`
- **Branch** : `main` / `/ (root)`
- **Save**

GitHub déploie en 1-2 minutes. URL publique :

```
https://<ton-username>.github.io/phonetic-avatar/
```

### 3. Tester

```
https://<ton-username>.github.io/phonetic-avatar/                          → landing
https://<ton-username>.github.io/phonetic-avatar/viewer/                   → viewer simple
https://<ton-username>.github.io/phonetic-avatar/viewer/compare.html       → comparaison
```

Tout marche en HTTPS sans config supplémentaire :
- ✅ CDN jsdelivr (Three.js, Azure SDK)
- ✅ Web Speech API natif (HTTPS-only, mais Pages fournit HTTPS)
- ✅ Fetch JSON locaux (paths relatifs)
- ✅ Drag-drop `.glb`
- ✅ localStorage

### 4. Mises à jour

```bash
cd C:\Users\antoi\Desktop\phonetic-avatar
git add -A
git commit -m "feat: …"
git push
```

Pages redéploie automatiquement en ~1 minute.

---

## Alternative 1 : Cloudflare Pages

Idem GitHub Pages mais plus rapide (Cloudflare CDN), et permet de connecter directement le repo sans config de branche. [pages.cloudflare.com](https://pages.cloudflare.com).

Avantage : tu peux ajouter un domaine perso gratuit, redirections, etc. plus tard si besoin.

## Alternative 2 : Surge.sh (déploiement immédiat sans git)

```bash
npm install -g surge
cd C:\Users\antoi\Desktop\phonetic-avatar
surge .
# → te demande email + password (1ère fois) puis un sous-domaine
# → URL en 30 secondes : https://<ton-choix>.surge.sh
```

Idéal pour partager un lien immédiat sans setup. Limite : pas de HTTPS sur sous-domaines custom au plan gratuit.

## Alternative 3 : Tunnel localhost (démo live, pas durable)

Pour démo live depuis ton poste sans héberger :

```bash
# Via Cloudflare Tunnel (cloudflared, gratuit)
cd C:\Users\antoi\Desktop\phonetic-avatar
python -m http.server 8087  # un terminal
cloudflared tunnel --url http://localhost:8087  # autre terminal
# → URL HTTPS publique éphémère type https://random-words.trycloudflare.com
```

Avantage : zéro setup côté hébergement. Inconvénient : tant que le tunnel tourne. Bon pour démos en visioconférence.

---

## Limites du déploiement gratuit statique

| Limite | Impact | Workaround |
|---|---|---|
| Pas de backend | Pas d'Audio2Face NIM (V2) | Garder en V1 (Web Speech + Azure) ou louer une A10G ponctuellement et utiliser un tunnel |
| Repo public requis (Pages free) | Code visible | OK pour proto académique. Pour confidentiel : Cloudflare Pages free permet repo privé. |
| Taille max GitHub par fichier 100 MB | Aucun de nos `.glb` ne dépasse 14 MB | RAS |
| Bande passante Pages : 100 GB/mois soft cap | ~1000 visites avec les modèles 30 MB/visite | RAS pour proto |
| Pas de logs/analytics | Pas de mesure d'usage | Ajouter Plausible/Umami self-hosted ou GA4 si besoin |

---

## Pour V2 (Audio2Face) — déploiement avec backend

Le NIM A2F-3D nécessite un GPU NVIDIA. Options :

1. **Local + tunnel** : ton PC avec une RTX 30+, tunnel Cloudflare → URL HTTPS. Gratuit, mais bande passante perso et machine doit tourner.
2. **Cloud GPU on-demand** :
   - Lambda Labs A10G : $0.50/h
   - vast.ai RTX 4090 : ~$0.40/h
   - RunPod RTX 3090 : ~$0.30/h
3. **Modal.com** ou **Banana.dev** : serverless GPU, paiement à l'usage. Plus cher mais zéro maintenance.

Pour proto démontré 1× à un orthophoniste : option 1 ou 2 (~5€ pour une session de 10h). Pour usage régulier : self-host RTX 3090 d'occasion (~600€) reste rentable vs cloud sur 1 an.

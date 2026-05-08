#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Génère une grille HTML imprimable A4 des 37 phonèmes de la table V0.1.x.

Sortie : un HTML autocontenu (CSS inline) à imprimer en A4 portrait,
destiné à une session de validation orthophoniste.

Usage :
    python pipeline/gen_grille.py --output grille.html

Stack : stdlib uniquement (argparse, json, html, pathlib, datetime).
Pas de dépendance externe (pas de Jinja, pas de Pillow, pas de weasyprint).
Le rendu PDF se fait via la fonction "Imprimer en PDF" du navigateur.
"""

from __future__ import annotations

import argparse
import datetime as _dt
import html
import json
import sys
from pathlib import Path

# Étiquettes courtes pour la grille (les noms longs débordent en print A4)
PARAM_LABEL = {
    "jaw_open": "jaw",
    "lip_protrusion": "lip prot",
    "lip_rounding": "lip round",
    "lip_spread": "lip spread",
    "lip_closure": "lip close",
    "lip_bite": "lip bite",
    "tongue_tip_height": "tip h",
    "tongue_tip_advance": "tip adv",
    "tongue_dorsum_height": "dors h",
    "tongue_dorsum_backness": "dors back",
    "tongue_groove": "groove",
    "tongue_extended": "extend",
    "velum_lower": "velum",
    "voicing": "voice",
}

REPO_ROOT = Path(__file__).resolve().parent.parent
ARTICULATION_JSON = REPO_ROOT / "data" / "phoneme_to_articulation.json"


def _load_table() -> dict:
    """Charge la table V0.1.x. Source de vérité pour version, params_order, phonèmes."""
    with ARTICULATION_JSON.open(encoding="utf-8") as f:
        return json.load(f)


def _format_value(v: float) -> str:
    """Affichage compact des valeurs numériques."""
    if isinstance(v, bool):
        return "1" if v else "0"
    if isinstance(v, int):
        return str(v)
    return f"{v:.2f}"


def _esc(s: object) -> str:
    """Raccourci html.escape qui accepte non-str."""
    return html.escape(str(s), quote=True)


def _params_table(params: dict, param_order: list[str]) -> str:
    """Tableau des params (non-zéro mis en évidence)."""
    rows = []
    for p in param_order:
        v = params.get(p, 0)
        css_class = "param-cell active" if v != 0 else "param-cell zero"
        label = PARAM_LABEL.get(p, p)
        rows.append(
            f'<div class="{css_class}">'
            f'<span class="param-name">{_esc(label)}</span>'
            f'<span class="param-value">{_esc(_format_value(v))}</span>'
            f"</div>"
        )
    return '<div class="params-grid">' + "".join(rows) + "</div>"


def _phoneme_card(key: str, entry: dict, param_order: list[str]) -> str:
    """Carte d'un phonème (un par bloc, 4 par page A4)."""
    ipa = entry.get("ipa", "?")
    example = entry.get("example", "")
    ptype = entry.get("type", "")
    description = entry.get("description", "")
    duration = entry.get("duration_ms", "default")
    params = entry.get("params", {})
    n_params = len(param_order)

    return f"""
    <section class="phoneme-card" data-phoneme="{_esc(key)}">
      <header class="phoneme-header">
        <div class="phoneme-keys">
          <span class="phoneme-sampa">{_esc(key)}</span>
          <span class="phoneme-ipa">/{_esc(ipa)}/</span>
        </div>
        <div class="phoneme-meta">
          <span class="phoneme-example">ex : {_esc(example)}</span>
          <span class="phoneme-type">{_esc(ptype)}</span>
          <span class="phoneme-duration">durée : {_esc(duration)} ms</span>
        </div>
      </header>
      <p class="phoneme-description">{_esc(description)}</p>

      <h3 class="section-title">Paramètres articulatoires ({n_params})</h3>
      {_params_table(params, param_order)}

      <h3 class="section-title">Score Borel-Maisonny</h3>
      <div class="score-row">
        <label class="score-box"><input type="checkbox"> OK</label>
        <label class="score-box"><input type="checkbox"> WARN</label>
        <label class="score-box"><input type="checkbox"> FAIL</label>
      </div>

      <h3 class="section-title">Critères d'acceptation</h3>
      <div class="criteria">
        <label><input type="checkbox"> C1 jaw_open &plusmn;0.10</label>
        <label><input type="checkbox"> C2 langue catégorie correcte</label>
        <label><input type="checkbox"> C3 lèvres conformes</label>
        <label><input type="checkbox"> C4 voile direction correcte</label>
      </div>

      <h3 class="section-title">Commentaire</h3>
      <div class="comment-box"></div>
    </section>
    """


def _build_html(version: str, phonemes: dict[str, dict], param_order: list[str]) -> str:
    """Assemble le document HTML complet (autocontenu, CSS inline)."""
    today = _dt.date.today().isoformat()
    cards = "".join(_phoneme_card(k, v, param_order) for k, v in phonemes.items())
    count = len(phonemes)

    css = """
    @page { size: A4 portrait; margin: 14mm 12mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #111; }
    body { font-size: 10pt; line-height: 1.35; }
    .doc-header {
      border-bottom: 2px solid #111; padding-bottom: 6mm; margin-bottom: 6mm;
      page-break-after: avoid;
    }
    .doc-header h1 { margin: 0 0 2mm 0; font-size: 16pt; }
    .doc-header .subtitle { color: #555; font-size: 10pt; }
    .doc-header .meta { margin-top: 3mm; font-size: 9pt; color: #444; }
    .doc-header .meta span { margin-right: 6mm; }
    .instructions {
      border: 1px dashed #888; padding: 3mm 4mm; margin-bottom: 6mm;
      font-size: 9pt; color: #333; page-break-after: avoid;
    }
    .instructions strong { color: #111; }
    .phoneme-card {
      border: 1px solid #222; border-radius: 2mm; padding: 4mm 5mm;
      margin-bottom: 5mm; page-break-inside: avoid;
    }
    .phoneme-card:nth-of-type(2n) { page-break-after: auto; }
    .phoneme-header {
      display: flex; justify-content: space-between; align-items: baseline;
      border-bottom: 1px solid #999; padding-bottom: 2mm; margin-bottom: 2mm;
    }
    .phoneme-keys { font-size: 14pt; font-weight: bold; }
    .phoneme-sampa { font-family: 'Consolas', monospace; background: #eee;
      padding: 0 2mm; border-radius: 1mm; margin-right: 3mm; }
    .phoneme-ipa { color: #b0306e; }
    .phoneme-meta { font-size: 8pt; color: #555; text-align: right; }
    .phoneme-meta span { display: block; }
    .phoneme-description { font-style: italic; color: #333; margin: 2mm 0; }
    .section-title { font-size: 9pt; text-transform: uppercase; letter-spacing: 0.5pt;
      color: #555; margin: 3mm 0 1mm 0; }
    .params-grid {
      display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.5mm;
      font-size: 8pt;
    }
    .param-cell { border: 1px solid #ccc; padding: 1mm; display: flex;
      flex-direction: column; align-items: center; line-height: 1.1; }
    .param-cell.active { background: #fff4cc; border-color: #c28c00; font-weight: bold; }
    .param-cell.zero { background: #fafafa; color: #999; }
    .param-name { font-size: 7pt; }
    .param-value { font-family: 'Consolas', monospace; font-size: 8pt; }
    .score-row { display: flex; gap: 6mm; margin: 1mm 0; }
    .score-box { font-weight: bold; }
    .criteria { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 6mm;
      font-size: 9pt; }
    .comment-box { border: 1px solid #888; min-height: 18mm; border-radius: 1mm;
      background: repeating-linear-gradient(transparent, transparent 4mm, #eee 4mm, #eee 4.1mm); }
    .doc-footer {
      margin-top: 8mm; border-top: 1px solid #888; padding-top: 4mm;
      font-size: 9pt; page-break-inside: avoid;
    }
    .signature-block { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm;
      margin-top: 4mm; }
    .signature-line { border-bottom: 1px solid #111; min-height: 12mm; padding-top: 6mm;
      font-size: 8pt; color: #555; }
    @media print {
      .instructions { page-break-after: avoid; }
      .phoneme-card { break-inside: avoid; }
    }
    """

    instructions = (
        "<p><strong>Mode d'emploi.</strong> Pour chaque phonème (1 carte) : "
        "afficher dans le viewer à exagération 1.0, comparer avec planche Borel-Maisonny "
        "ou atlas anatomique, cocher OK / WARN / FAIL puis les 4 critères d'acceptation, "
        "noter un commentaire libre. Voir <em>notes/validation_protocol.md</em> pour les "
        "critères globaux et la décision V0.1.y vs V0.2.</p>"
    )

    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Grille de validation orthophoniste — phonetic-avatar</title>
  <style>{css}</style>
</head>
<body>
  <header class="doc-header">
    <h1>Grille de validation orthophoniste</h1>
    <div class="subtitle">Table phonétique <code>phoneme_to_articulation.json</code> — V1.1 R&amp;D Logara</div>
    <div class="meta">
      <span><strong>Version table :</strong> {_esc(version)}</span>
      <span><strong>Date génération :</strong> {_esc(today)}</span>
      <span><strong>Phonèmes :</strong> {count}</span>
    </div>
  </header>

  <div class="instructions">{instructions}</div>

  <main class="phonemes">
    {cards}
  </main>

  <footer class="doc-footer">
    <div><strong>Version table :</strong> {_esc(version)} &middot;
         <strong>Date :</strong> {_esc(today)} &middot;
         <strong>Phonèmes :</strong> {count} / 37 attendus</div>
    <div class="signature-block">
      <div>
        <div class="signature-line">Signature orthophoniste</div>
      </div>
      <div>
        <div class="signature-line">Date de validation</div>
      </div>
    </div>
  </footer>
</body>
</html>
"""


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Génère une grille HTML imprimable A4 des 37 phonèmes "
            "pour validation orthophoniste manuelle."
        )
    )
    parser.add_argument(
        "--output",
        "-o",
        default="grille.html",
        help="Chemin du fichier HTML de sortie (défaut: grille.html)",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv)
    table = _load_table()
    version = table.get("version", "?")
    phonemes = table["phonemes"]
    # params_order est la source de vérité pour l'ordre canonique des 14 params
    param_order = table.get("params_order") or list(PARAM_LABEL.keys())
    document = _build_html(version, phonemes, param_order)

    output_path = Path(args.output)
    if output_path.parent and not output_path.parent.exists():
        output_path.parent.mkdir(parents=True, exist_ok=True)
    # UTF-8 sans BOM, LF (write_bytes n'ajoute pas de BOM)
    output_path.write_bytes(document.encode("utf-8"))
    print(
        f"OK grille générée : {output_path} "
        f"(version table {version}, {len(phonemes)} phonèmes)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

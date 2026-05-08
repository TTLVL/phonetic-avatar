"""
visemes_builder — phonèmes timés → keyframes blendshapes.

Pipeline:
    [{"phoneme": "p", "start_ms": 0, "end_ms": 80}, ...]
        + exaggeration_factor (1.0..2.5)
        ↓
    keyframes = [{"time_ms": 40, "blendshapes": {"jawOpen": 0.05, "logara_lipPressTight": 1.0, ...}}, ...]
        ↓ (densify, optionnel)
    timeline 60 fps interpolée cosinus

Stdlib only. Lance directement pour voir une démo sur "papa" / "rouge" / "bonjour".
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).parent.parent / "data"
ARTICULATION_JSON = DATA_DIR / "phoneme_to_articulation.json"
BLENDMAP_JSON = DATA_DIR / "articulation_to_blendshapes.json"

ALL_PARAMS = [
    "jaw_open", "lip_protrusion", "lip_rounding", "lip_spread",
    "lip_closure", "lip_bite",
    "tongue_tip_height", "tongue_tip_advance",
    "tongue_dorsum_height", "tongue_dorsum_backness",
    "tongue_groove", "tongue_extended",
    "velum_lower", "voicing",
]


def load_tables(art_path: Path = ARTICULATION_JSON, blend_path: Path = BLENDMAP_JSON):
    with open(art_path, encoding="utf-8") as f:
        articulation = json.load(f)
    with open(blend_path, encoding="utf-8") as f:
        blendmap = json.load(f)
    return articulation, blendmap


def fill_params(sparse: dict[str, float]) -> dict[str, float]:
    """Complète une table sparse à 14 params avec des zéros."""
    return {p: float(sparse.get(p, 0)) for p in ALL_PARAMS}


def apply_exaggeration(params: dict[str, float], factor: float, policy: dict) -> dict[str, float]:
    """Multiplie les params selon la policy d'exagération du blendmap."""
    out = dict(params)
    for k in policy.get("clamp_to_max_1", []):
        out[k] = min(1.0, out.get(k, 0))
    for k in policy.get("soft_clamp_at_1_5", []):
        out[k] = min(1.5, out.get(k, 0) * factor)
    for k in policy.get("free_exaggeration", []):
        out[k] = out.get(k, 0) * factor
    return out


def articulation_to_blendshapes(params: dict[str, float], blendmap: dict) -> dict[str, float]:
    """Applique le mapping linéaire + les règles non-linéaires."""
    out: dict[str, float] = {}

    # 1. Mapping linéaire
    for param, contributions in blendmap["linear_map"].items():
        v = params.get(param, 0)
        for shape, coef in contributions.items():
            if shape.startswith("_"):  # meta keys (_resolved_by_rule, _non_visual)
                continue
            out[shape] = out.get(shape, 0) + v * coef

    # 2. Règles non-linéaires (codées en dur — la version JSON est descriptive)
    dorsum_h = params.get("tongue_dorsum_height", 0)
    dorsum_b = params.get("tongue_dorsum_backness", 0)
    tip_h = params.get("tongue_tip_height", 0)
    tip_a = params.get("tongue_tip_advance", 0)
    velum = params.get("velum_lower", 0)
    closure = params.get("lip_closure", 0)

    if dorsum_h >= 0.6 and dorsum_b >= 0.90:
        out["logara_tongueUvular"] = dorsum_h
        out.pop("logara_tongueDorsumUp", None)

    if dorsum_h >= 0.7 and dorsum_b <= 0.30:
        out["logara_tonguePalatal"] = max(out.get("logara_tonguePalatal", 0), dorsum_h)

    if 0.4 <= tip_h <= 0.7 and tip_a <= 0.5:
        out["logara_tongueRetract"] = max(out.get("logara_tongueRetract", 0), 0.7)

    out["logara_velumLift"] = max(0.0, 1.0 - 2.0 * velum)

    if closure >= 0.8:
        out["jawOpen"] = min(out.get("jawOpen", 0), 0.10)

    out["mouthClose"] = 0.0  # désactivé en permanence (bug duck-beak)

    # 3. Clamp final dans [0, 1]
    return {k: max(0.0, min(1.0, v)) for k, v in out.items()}


def build_keyframes(
    phonemes_timed: list[dict[str, Any]],
    exaggeration: float = 1.0,
    articulation: dict | None = None,
    blendmap: dict | None = None,
) -> list[dict[str, Any]]:
    """
    Pour chaque phonème timé, génère un keyframe au pic d'articulation (milieu du phonème).
    """
    if articulation is None or blendmap is None:
        articulation, blendmap = load_tables()

    policy = blendmap["exaggeration_policy"]
    keyframes = []

    rest_params = fill_params(articulation["rest_pose"]["params"])
    rest_blendshapes = articulation_to_blendshapes(rest_params, blendmap)
    keyframes.append({"time_ms": 0, "blendshapes": rest_blendshapes, "phoneme": "_rest"})

    for ph in phonemes_timed:
        key = ph["phoneme"]
        if key not in articulation["phonemes"]:
            print(f"[warn] phonème inconnu: {key!r}, skip", file=sys.stderr)
            continue
        entry = articulation["phonemes"][key]
        t_peak = (ph["start_ms"] + ph["end_ms"]) / 2
        params = fill_params(entry["params"])
        params = apply_exaggeration(params, exaggeration, policy)
        blendshapes = articulation_to_blendshapes(params, blendmap)
        keyframes.append({
            "time_ms": t_peak,
            "blendshapes": blendshapes,
            "phoneme": key,
            "ipa": entry["ipa"],
        })

    if phonemes_timed:
        last_end = phonemes_timed[-1]["end_ms"]
        keyframes.append({"time_ms": last_end + 100, "blendshapes": rest_blendshapes, "phoneme": "_rest"})

    return keyframes


def densify(keyframes: list[dict], fps: int = 60) -> list[dict]:
    """Interpole entre keyframes (cosinus) pour produire un échantillonnage régulier."""
    if not keyframes:
        return []
    duration_ms = keyframes[-1]["time_ms"]
    step_ms = 1000.0 / fps
    dense = []
    t = 0.0
    while t <= duration_ms:
        prev = next((k for k in reversed(keyframes) if k["time_ms"] <= t), keyframes[0])
        nxt = next((k for k in keyframes if k["time_ms"] > t), keyframes[-1])
        if prev is nxt or prev["time_ms"] == nxt["time_ms"]:
            blends = dict(prev["blendshapes"])
        else:
            alpha_lin = (t - prev["time_ms"]) / (nxt["time_ms"] - prev["time_ms"])
            alpha = (1 - math.cos(math.pi * alpha_lin)) / 2
            all_keys = set(prev["blendshapes"]) | set(nxt["blendshapes"])
            blends = {
                k: prev["blendshapes"].get(k, 0) * (1 - alpha) + nxt["blendshapes"].get(k, 0) * alpha
                for k in all_keys
            }
        dense.append({"time_ms": round(t, 2), "blendshapes": {k: round(v, 4) for k, v in blends.items() if v > 0.001}})
        t += step_ms
    return dense


def phonemes_from_durations(seq: list[tuple[str, int]]) -> list[dict]:
    """Helper: convertit [("p", 80), ("a", 100), ...] en phonèmes timés cumulatifs."""
    out = []
    cursor = 0
    for ph, dur in seq:
        out.append({"phoneme": ph, "start_ms": cursor, "end_ms": cursor + dur})
        cursor += dur
    return out


DEMOS = {
    "papa": [("p", 80), ("a", 110), ("p", 80), ("a", 130)],
    "rouge": [("R", 90), ("u", 130), ("Z", 110)],
    "bonjour": [("b", 80), ("o~", 130), ("Z", 90), ("u", 110), ("R", 100)],
    "manger": [("m", 90), ("a~", 140), ("Z", 100), ("e", 130)],
    "fou": [("f", 100), ("u", 150)],
}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--demo", choices=list(DEMOS) + ["all"], help="démo intégrée")
    p.add_argument("--phonemes", help="JSON file [{phoneme,start_ms,end_ms},...]")
    p.add_argument("--exaggeration", type=float, default=1.0)
    p.add_argument("--densify", action="store_true", help="interpoler à 60 fps")
    p.add_argument("--fps", type=int, default=60)
    p.add_argument("--output", help="fichier de sortie (sinon stdout)")
    args = p.parse_args()

    if args.demo == "all":
        result = {
            word: build_keyframes(phonemes_from_durations(seq), args.exaggeration)
            for word, seq in DEMOS.items()
        }
        if args.densify:
            result = {word: densify(kf, args.fps) for word, kf in result.items()}
    elif args.demo:
        seq = phonemes_from_durations(DEMOS[args.demo])
        result = build_keyframes(seq, args.exaggeration)
        if args.densify:
            result = densify(result, args.fps)
    elif args.phonemes:
        with open(args.phonemes, encoding="utf-8") as f:
            phonemes_timed = json.load(f)
        result = build_keyframes(phonemes_timed, args.exaggeration)
        if args.densify:
            result = densify(result, args.fps)
    else:
        p.error("--demo ou --phonemes requis")

    out_str = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        Path(args.output).write_text(out_str, encoding="utf-8")
        print(f"Écrit: {args.output}", file=sys.stderr)
    else:
        print(out_str)


if __name__ == "__main__":
    main()

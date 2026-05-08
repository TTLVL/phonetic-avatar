"""
Tests unitaires pour pipeline.visemes_builder.

Couvre les 5 mots démo (papa, rouge, bonjour, manger, fou) et vérifie :
- structure des keyframes (clés de timing, params, blendshapes)
- bornes des paramètres articulatoires (avec et sans exagération)
- bornes des blendshapes (clamp [0, 1])
- effet de densify (interpolation à 60 fps)
- alignement temporel à zéro
- voicing pour phonèmes voisés / non-voisés
- velum_lower pour phonèmes nasaux

Note de design : le builder stocke `time_ms` (équivalent du `t` mentionné
dans le contrat de tests) et `blendshapes` directement dans chaque keyframe.
Les paramètres articulatoires (`params`) ne sont pas attachés au keyframe
mais reconstructibles via `fill_params(articulation["phonemes"][ph]["params"])`
puis `apply_exaggeration(...)`. Les tests vérifient cette chaîne.

Stdlib only (unittest). Lance via `python -m unittest pipeline.test_visemes_builder -v`.
"""

from __future__ import annotations

import unittest

from pipeline.visemes_builder import (
    ALL_PARAMS,
    DEMOS,
    apply_exaggeration,
    articulation_to_blendshapes,
    build_keyframes,
    densify,
    fill_params,
    load_tables,
    phonemes_from_durations,
)


# Phonèmes voisés (cordes vocales actives)
VOICED_PHONEMES = ["b", "d", "g", "v", "z", "Z", "m", "n"]

# Phonèmes non-voisés (sourds)
VOICELESS_PHONEMES = ["p", "t", "k", "f", "s", "S"]

# Phonèmes nasaux (voile abaissé)
NASAL_PHONEMES = ["m", "n", "J", "N", "a~", "e~", "o~", "9~"]


class TestVisemesBuilder(unittest.TestCase):
    """Suite de tests pour le pipeline phonèmes → keyframes blendshapes."""

    @classmethod
    def setUpClass(cls):
        """Charge les tables une seule fois pour toute la suite."""
        cls.articulation, cls.blendmap = load_tables()
        cls.policy = cls.blendmap["exaggeration_policy"]

    # ------------------------------------------------------------------ #
    # Structure des keyframes
    # ------------------------------------------------------------------ #

    def test_demo_papa_keyframes_structure(self):
        """Chaque keyframe a les clés de timing, params (reconstructible) et blendshapes."""
        seq = phonemes_from_durations(DEMOS["papa"])
        keyframes = build_keyframes(
            seq, articulation=self.articulation, blendmap=self.blendmap
        )

        self.assertGreater(len(keyframes), 0, "papa doit produire au moins 1 keyframe")

        for kf in keyframes:
            # Clé de timing : `time_ms` (alias direct de `t` dans le contrat)
            self.assertIn("time_ms", kf, "keyframe doit avoir une clé de timing")
            self.assertIsInstance(
                kf["time_ms"], (int, float), "time_ms doit être un nombre"
            )

            # blendshapes : dict de morphs ARKit + logara_*
            self.assertIn("blendshapes", kf)
            self.assertIsInstance(kf["blendshapes"], dict)

            # Les params articulatoires sont reconstructibles depuis le phonème
            ph = kf.get("phoneme", "_rest")
            if ph != "_rest" and ph in self.articulation["phonemes"]:
                params = fill_params(self.articulation["phonemes"][ph]["params"])
                self.assertIsInstance(params, dict)
                # Tous les params canoniques doivent être présents
                for p in ALL_PARAMS:
                    self.assertIn(p, params)

    def test_demo_all_words_produce_keyframes(self):
        """Tous les mots démo produisent une liste non-vide de keyframes."""
        for word, seq_def in DEMOS.items():
            with self.subTest(word=word):
                seq = phonemes_from_durations(seq_def)
                keyframes = build_keyframes(
                    seq,
                    articulation=self.articulation,
                    blendmap=self.blendmap,
                )
                self.assertIsInstance(keyframes, list, f"{word} doit produire une liste")
                self.assertGreater(
                    len(keyframes), 0, f"{word} doit produire au moins 1 keyframe"
                )
                # Au minimum : rest + 1 phonème + rest = 3 keyframes
                self.assertGreaterEqual(len(keyframes), 3, f"{word} attendu ≥ 3 kf")

    # ------------------------------------------------------------------ #
    # Bornes des paramètres
    # ------------------------------------------------------------------ #

    def test_param_bounds_unexaggerated(self):
        """Sans exagération (factor=1.0), tous les params restent ∈ [0, 1]."""
        for word, seq_def in DEMOS.items():
            for phoneme, _dur in seq_def:
                with self.subTest(word=word, phoneme=phoneme):
                    entry = self.articulation["phonemes"][phoneme]
                    params = fill_params(entry["params"])
                    out = apply_exaggeration(params, 1.0, self.policy)
                    for k, v in out.items():
                        self.assertGreaterEqual(v, 0.0, f"{phoneme}.{k} = {v} < 0")
                        self.assertLessEqual(v, 1.0, f"{phoneme}.{k} = {v} > 1")

    def test_param_bounds_exaggerated(self):
        """
        Avec exagération=2.0, les params soumis à la policy respectent leurs bornes :
        - clamp_to_max_1 : ≤ 1.0
        - soft_clamp_at_1_5 : ≤ 1.5
        Les params en `free_exaggeration` peuvent dépasser ; ils ne sont pas testés
        ici car la policy l'autorise explicitement (cf. `exaggeration_policy`).
        """
        clamp1 = self.policy.get("clamp_to_max_1", [])
        clamp15 = self.policy.get("soft_clamp_at_1_5", [])

        for word, seq_def in DEMOS.items():
            for phoneme, _dur in seq_def:
                with self.subTest(word=word, phoneme=phoneme):
                    entry = self.articulation["phonemes"][phoneme]
                    params = fill_params(entry["params"])
                    out = apply_exaggeration(params, 2.0, self.policy)

                    # Tous les params restent ≥ 0
                    for k, v in out.items():
                        self.assertGreaterEqual(v, 0.0, f"{phoneme}.{k} = {v} < 0")

                    # clamp_to_max_1 : strictement ≤ 1.0
                    for k in clamp1:
                        self.assertLessEqual(
                            out[k], 1.0, f"{phoneme}.{k} = {out[k]} > 1.0 (clamp1)"
                        )

                    # soft_clamp_at_1_5 : strictement ≤ 1.5
                    for k in clamp15:
                        self.assertLessEqual(
                            out[k],
                            1.5,
                            f"{phoneme}.{k} = {out[k]} > 1.5 (soft_clamp_at_1_5)",
                        )

    def test_blendshapes_bounds(self):
        """Tous les blendshapes émis sont clampés dans [0, 1]."""
        for word, seq_def in DEMOS.items():
            seq = phonemes_from_durations(seq_def)
            keyframes = build_keyframes(
                seq, articulation=self.articulation, blendmap=self.blendmap
            )
            for i, kf in enumerate(keyframes):
                for shape, value in kf["blendshapes"].items():
                    with self.subTest(word=word, kf=i, shape=shape):
                        self.assertGreaterEqual(
                            value, 0.0, f"{word}#{i}.{shape} = {value} < 0"
                        )
                        self.assertLessEqual(
                            value, 1.0, f"{word}#{i}.{shape} = {value} > 1"
                        )

    # ------------------------------------------------------------------ #
    # Densification
    # ------------------------------------------------------------------ #

    def test_densify_increases_keyframe_count(self):
        """densify(papa, fps=60) produit ≥20 keyframes vs sparse <10."""
        seq = phonemes_from_durations(DEMOS["papa"])
        sparse = build_keyframes(
            seq, articulation=self.articulation, blendmap=self.blendmap
        )
        self.assertLess(len(sparse), 10, "sparse doit avoir <10 keyframes")

        dense = densify(sparse, fps=60)
        self.assertGreaterEqual(
            len(dense), 20, f"densify@60fps doit produire ≥20 kf, eu {len(dense)}"
        )

    # ------------------------------------------------------------------ #
    # Alignement temporel
    # ------------------------------------------------------------------ #

    def test_phonemes_from_durations_aligns_to_zero(self):
        """La première keyframe est alignée à t=0."""
        for word, seq_def in DEMOS.items():
            with self.subTest(word=word):
                seq = phonemes_from_durations(seq_def)
                self.assertEqual(
                    seq[0]["start_ms"], 0, f"{word}: 1er phonème doit commencer à 0"
                )

                keyframes = build_keyframes(
                    seq,
                    articulation=self.articulation,
                    blendmap=self.blendmap,
                )
                self.assertEqual(
                    keyframes[0]["time_ms"],
                    0,
                    f"{word}: 1ère keyframe doit avoir time_ms=0",
                )

    # ------------------------------------------------------------------ #
    # Voicing
    # ------------------------------------------------------------------ #

    def test_voicing_present_for_voiced_phonemes(self):
        """Pour b, d, g, v, z, Z, m, n : voicing > 0."""
        for ph in VOICED_PHONEMES:
            with self.subTest(phoneme=ph):
                self.assertIn(
                    ph, self.articulation["phonemes"], f"phonème {ph} absent du JSON"
                )
                params = fill_params(self.articulation["phonemes"][ph]["params"])
                self.assertGreater(
                    params["voicing"], 0, f"{ph} (voisé) doit avoir voicing > 0"
                )

    def test_voicing_absent_for_voiceless(self):
        """Pour p, t, k, f, s, S : voicing == 0."""
        for ph in VOICELESS_PHONEMES:
            with self.subTest(phoneme=ph):
                self.assertIn(
                    ph, self.articulation["phonemes"], f"phonème {ph} absent du JSON"
                )
                params = fill_params(self.articulation["phonemes"][ph]["params"])
                self.assertEqual(
                    params["voicing"], 0, f"{ph} (sourd) doit avoir voicing == 0"
                )

    # ------------------------------------------------------------------ #
    # Nasalité
    # ------------------------------------------------------------------ #

    def test_velum_lower_for_nasal_phonemes(self):
        """Phonèmes nasaux (m, n, J, N, a~, e~, o~, 9~) : velum_lower > 0.5."""
        for ph in NASAL_PHONEMES:
            with self.subTest(phoneme=ph):
                self.assertIn(
                    ph, self.articulation["phonemes"], f"phonème {ph} absent du JSON"
                )
                params = fill_params(self.articulation["phonemes"][ph]["params"])
                self.assertGreater(
                    params["velum_lower"],
                    0.5,
                    f"{ph} (nasal) doit avoir velum_lower > 0.5",
                )

    # ------------------------------------------------------------------ #
    # Tests additionnels de cohérence
    # ------------------------------------------------------------------ #

    def test_articulation_to_blendshapes_clamps_outputs(self):
        """articulation_to_blendshapes clamp toujours les sorties dans [0, 1]."""
        # Cas extrême : tous les params à 2.0 (au-delà de la borne soft)
        params = {p: 2.0 for p in ALL_PARAMS}
        out = articulation_to_blendshapes(params, self.blendmap)
        for k, v in out.items():
            with self.subTest(shape=k):
                self.assertGreaterEqual(v, 0.0)
                self.assertLessEqual(v, 1.0)


if __name__ == "__main__":
    unittest.main()

// avatar-driver.js — pipeline articulation → blendshapes partagé entre viewer/index.html et viewer/compare.html
// CDC § 6.x : 14 paramètres articulatoires → ARKit 52 + logara_*. Règles non-linéaires hardcodées
// (uvular_R, dorsum_palatal, tongue_retract_chuintante, velum_complement, lip_closure_implies_jaw_close,
//  avoid_mouthClose_bug). Aucune dépendance — ESM strict.

// ───────────── constantes ─────────────

export const ALL_PARAMS = [
  "jaw_open", "lip_protrusion", "lip_rounding", "lip_spread",
  "lip_closure", "lip_bite",
  "tongue_tip_height", "tongue_tip_advance",
  "tongue_dorsum_height", "tongue_dorsum_backness",
  "tongue_groove", "tongue_extended",
  "velum_lower", "voicing",
];

// ───────────── pipeline params ─────────────

export function fillParams(sparse) {
  const out = {};
  for (const p of ALL_PARAMS) out[p] = +(sparse[p] ?? 0);
  return out;
}

export function applyExaggeration(params, factor, policy) {
  const out = { ...params };
  for (const k of policy.clamp_to_max_1 || []) out[k] = Math.min(1.0, out[k] ?? 0);
  for (const k of policy.soft_clamp_at_1_5 || []) out[k] = Math.min(1.5, (out[k] ?? 0) * factor);
  for (const k of policy.free_exaggeration || []) out[k] = (out[k] ?? 0) * factor;
  return out;
}

// ───────────── articulation → blendshapes ─────────────

export function articulationToBlendshapes(params, blendmap) {
  const out = {};
  for (const [param, contributions] of Object.entries(blendmap.linear_map)) {
    const v = params[param] ?? 0;
    for (const [shape, coef] of Object.entries(contributions)) {
      if (shape.startsWith("_")) continue;
      out[shape] = (out[shape] ?? 0) + v * coef;
    }
  }
  const dh = params.tongue_dorsum_height ?? 0;
  const db = params.tongue_dorsum_backness ?? 0;
  const th = params.tongue_tip_height ?? 0;
  const ta = params.tongue_tip_advance ?? 0;
  const vel = params.velum_lower ?? 0;
  const cl = params.lip_closure ?? 0;
  if (dh >= 0.6 && db >= 0.90) {
    out.logara_tongueUvular = dh;
    delete out.logara_tongueDorsumUp;
  }
  if (dh >= 0.7 && db <= 0.30) {
    out.logara_tonguePalatal = Math.max(out.logara_tonguePalatal ?? 0, dh);
  }
  if (th >= 0.4 && th <= 0.7 && ta <= 0.5) {
    out.logara_tongueRetract = Math.max(out.logara_tongueRetract ?? 0, 0.7);
  }
  out.logara_velumLift = Math.max(0, 1 - 2 * vel);
  if (cl >= 0.8) out.jawOpen = Math.min(out.jawOpen ?? 0, 0.10);
  out.mouthClose = 0;
  for (const k in out) out[k] = Math.max(0, Math.min(1, out[k]));
  return out;
}

// ───────────── interpolation ─────────────

// Cosine ease entre deux jeux de blendshapes pour t ∈ [0, 1]. Le bracket-find sur une
// timeline reste à la charge de l'appelant.
export function lerpBlendshapes(a, b, t) {
  const alpha = (1 - Math.cos(Math.PI * t)) / 2;
  const all = new Set([...Object.keys(a), ...Object.keys(b)]);
  const out = {};
  for (const k of all) {
    out[k] = (a[k] || 0) * (1 - alpha) + (b[k] || 0) * alpha;
  }
  return out;
}

// ───────────── timeline keyframes ─────────────

// Construit les keyframes temporels (rest + phonèmes pic + rest) à partir d'une liste de
// phonèmes timés `[{ phoneme, start_ms, end_ms, idx, ... }]`. Chaque keyframe porte time_ms,
// blendshapes, phoneme, ipa et idx ; les bornes rest portent phoneme="_rest".
export function buildKeyframesFromTimed(phonemesTimed, articulation, blendmap, exag) {
  const policy = blendmap.exaggeration_policy;
  const keyframes = [];

  const restParams = fillParams(articulation.rest_pose.params);
  const restBlends = articulationToBlendshapes(restParams, blendmap);
  keyframes.push({ time_ms: 0, blendshapes: restBlends, phoneme: "_rest" });

  for (const p of phonemesTimed) {
    const entry = articulation.phonemes[p.phoneme];
    if (!entry) continue;
    const t_peak = (p.start_ms + p.end_ms) / 2;
    let params = fillParams(entry.params);
    params = applyExaggeration(params, exag, policy);
    const blends = articulationToBlendshapes(params, blendmap);
    keyframes.push({ time_ms: t_peak, blendshapes: blends, phoneme: p.phoneme, ipa: entry.ipa, idx: p.idx });
  }

  if (phonemesTimed.length > 0) {
    const lastEnd = phonemesTimed[phonemesTimed.length - 1].end_ms;
    keyframes.push({ time_ms: lastEnd + 150, blendshapes: restBlends, phoneme: "_rest" });
  }

  return keyframes;
}

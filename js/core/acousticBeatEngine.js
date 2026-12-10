// @ts-check
/**
 * acousticBeatEngine.js — Sayr Audio Labs Core Acoustics for Sayr FretLab (v9.2.0)
 * - Nearest Just Ratio & real acoustic beating in Hz (Sayr Melograph v2.7)
 * - Smoothstep magnetic pitch attraction applyZahfaMagneticSnap (Oud Visualizer v5.10)
 * - Experimental N-EDO & Free Ratios -> Scala (.scl) generator
 * - Standalone low-latency Dyad (Bicorde) Web Audio synth
 */
import { sanitizeSclText, sanitizeTextField } from './securityGuard.js';

export const JUST_RATIOS = Object.freeze([
  { p: 1, q: 1, label: '1/1', name: 'Uníssono', cents: 0 },
  { p: 16, q: 15, label: '16/15', name: '2ª menor justa', cents: 111.73 },
  { p: 12, q: 11, label: '12/11', name: '2ª neutra (12/11)', cents: 150.64 },
  { p: 9, q: 8, label: '9/8', name: 'Tom maior', cents: 203.91 },
  { p: 7, q: 6, label: '7/6', name: '3ª sub-menor (Blue)', cents: 266.87 },
  { p: 6, q: 5, label: '6/5', name: '3ª menor justa', cents: 315.64 },
  { p: 11, q: 9, label: '11/9', name: '3ª neutra (11/9)', cents: 347.41 },
  { p: 5, q: 4, label: '5/4', name: '3ª maior pura', cents: 386.31 },
  { p: 4, q: 3, label: '4/3', name: '4ª justa', cents: 498.04 },
  { p: 11, q: 8, label: '11/8', name: '11º harmônico', cents: 551.32 },
  { p: 7, q: 5, label: '7/5', name: 'Trítono septimal', cents: 582.51 },
  { p: 3, q: 2, label: '3/2', name: '5ª justa (3/2)', cents: 701.96 },
  { p: 8, q: 5, label: '8/5', name: '6ª menor justa', cents: 813.69 },
  { p: 13, q: 8, label: '13/8', name: '13º harmônico', cents: 840.53 },
  { p: 5, q: 3, label: '5/3', name: '6ª maior justa', cents: 884.36 },
  { p: 7, q: 4, label: '7/4', name: '7ª harmônica (Blue)', cents: 968.83 },
  { p: 11, q: 6, label: '11/6', name: '7ª neutra (11/6)', cents: 1049.36 },
  { p: 15, q: 8, label: '15/8', name: '7ª maior justa', cents: 1088.27 },
  { p: 2, q: 1, label: '2/1', name: 'Oitava pura', cents: 1200 }
]);

export const EDO_PRESETS = Object.freeze([12, 17, 19, 22, 24, 31, 41, 53]);

/**
 * Finds nearest Just Intonation ratio for an interval in cents [0..1200].
 * @param {number} centsMod
 */
export function findNearestJustRatio(centsMod) {
  const c = ((Number(centsMod) % 1200) + 1200) % 1200;
  let best = JUST_RATIOS[0];
  let bestDist = Infinity;
  for (const r of JUST_RATIOS) {
    const d = Math.abs(c - r.cents);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return {
    ratio: best,
    errorCents: Number((c - best.cents).toFixed(1)),
    absErrorCents: Number(bestDist.toFixed(1))
  };
}

/**
 * Computes real acoustic beating (Hz) and consonance class between freqHz and rootHz.
 * @param {number} freqHz
 * @param {number} rootHz
 * @param {number} [targetHz=NaN]
 */
export function analyzeHarmonicBeating(freqHz, rootHz, targetHz = NaN) {
  if (!Number.isFinite(freqHz) || freqHz <= 20 || !Number.isFinite(rootHz) || rootHz <= 20) {
    return null;
  }
  const centsFromRoot = 1200 * Math.log2(freqHz / rootHz);
  const octShift = Math.floor((centsFromRoot + 20) / 1200);
  const centsMod = ((centsFromRoot % 1200) + 1200) % 1200;
  const nearest = findNearestJustRatio(centsMod);
  const { p, q, label, name } = nearest.ratio;

  const rootInOctHz = rootHz * Math.pow(2, octShift);
  const justFreqHz = rootInOctHz * (p / q);

  let beatHz = 0;
  if (nearest.absErrorCents <= 38 && q <= 5) {
    beatHz = Math.abs(q * freqHz - p * rootInOctHz);
  } else if (Number.isFinite(targetHz) && targetHz > 20) {
    beatHz = Math.abs(freqHz - targetHz);
  } else {
    beatHz = Math.abs(freqHz - justFreqHz);
  }

  beatHz = Math.min(40, Number(beatHz.toFixed(2)));
  /** @type {'PURE' | 'SLOW' | 'FAST'} */
  const consonance = beatHz <= 0.35 ? 'PURE' : (beatHz <= 2.2 ? 'SLOW' : 'FAST');

  return {
    ratioLabel: label,
    ratioName: name,
    errorCents: nearest.errorCents,
    beatHz,
    consonance
  };
}

/**
 * Analyzes an interval pair (bicorde) between two pitches in Hz.
 * @param {{ label: string, cents: number, freqHz: number }} nodeA
 * @param {{ label: string, cents: number, freqHz: number }} nodeB
 */
export function analyzeIntervalPair(nodeA, nodeB) {
  if (!nodeA || !nodeB) return null;
  const low = nodeA.cents <= nodeB.cents ? nodeA : nodeB;
  const high = nodeA.cents <= nodeB.cents ? nodeB : nodeA;
  const deltaCents = Math.abs(high.cents - low.cents);
  const nearest = findNearestJustRatio(deltaCents);
  const beat = analyzeHarmonicBeating(high.freqHz, low.freqHz, low.freqHz * (nearest.ratio.p / nearest.ratio.q));
  return {
    low,
    high,
    deltaCents: Number(deltaCents.toFixed(1)),
    ratioLabel: nearest.ratio.label,
    ratioName: nearest.ratio.name,
    ratioErrorCents: nearest.errorCents,
    beatHz: beat ? beat.beatHz : 0,
    consonance: beat ? beat.consonance : 'SLOW'
  };
}

/**
 * Oud Visualizer v5.10 Smoothstep Magnetic Snap for continuous Zahfa glissando.
 * Gently pulls rawCents toward the nearest target in scaleCentsList when within pullWindowCents.
 * @param {number} rawCents
 * @param {number[]} scaleCentsList
 * @param {number} [pullWindowCents=21]
 * @param {number} [strength=0.72]
 */
export function applyZahfaMagneticSnap(rawCents, scaleCentsList, pullWindowCents = 21, strength = 0.72) {
  if (!Number.isFinite(rawCents) || !Array.isArray(scaleCentsList) || !scaleCentsList.length) {
    return { snappedCents: Number(rawCents) || 0, deltaCents: 0, lockedTargetCents: null };
  }
  const mod = ((rawCents % 1200) + 1200) % 1200;
  let bestTarget = null;
  let bestDiff = Infinity;

  for (const target of scaleCentsList) {
    const tMod = ((Number(target) % 1200) + 1200) % 1200;
    let diff = ((mod - tMod) % 1200 + 1200) % 1200;
    if (diff > 600) diff -= 1200;
    if (Math.abs(diff) < Math.abs(bestDiff)) {
      bestDiff = diff;
      bestTarget = tMod;
    }
  }

  const absDiff = Math.abs(bestDiff);
  if (bestTarget === null || absDiff >= pullWindowCents) {
    return { snappedCents: rawCents, deltaCents: 0, lockedTargetCents: null };
  }

  // Smoothstep falloff: 1 at center, 0 at pullWindowCents
  const u = 1 - absDiff / pullWindowCents;
  const smooth = u * u * (3 - 2 * u);
  const pull = -bestDiff * smooth * Math.max(0, Math.min(1, strength));
  return {
    snappedCents: Number((rawCents + pull).toFixed(2)),
    deltaCents: Number(pull.toFixed(2)),
    lockedTargetCents: bestTarget
  };
}

/**
 * Generates a valid Scala (.scl) text for any N-EDO (equal divisions of the octave or custom period).
 * @param {number} steps
 * @param {{ periodCents?: number, title?: string }} [opts]
 */
export function generateEdoScl(steps, opts = {}) {
  const n = Math.max(5, Math.min(72, Math.round(Number(steps) || 12)));
  const periodCents = Number.isFinite(opts.periodCents) && opts.periodCents > 100
    ? Number(opts.periodCents)
    : 1200;
  const title = sanitizeTextField(
    opts.title || `Sayr FretLab ${n}-EDO (${periodCents === 1200 ? '2/1' : periodCents.toFixed(1) + 'c'})`,
    72
  );
  const stepSize = periodCents / n;
  const pitches = [];
  for (let i = 1; i <= n; i += 1) {
    if (i === n && Math.abs(periodCents - 1200) < 0.001) {
      pitches.push('2/1');
    } else {
      pitches.push((stepSize * i).toFixed(4));
    }
  }
  return [
    `! sayr_${n}edo.scl`,
    title,
    ` ${pitches.length}`,
    '!',
    ...pitches.map((p) => ` ${p}`)
  ].join('\n');
}

/**
 * Generates a validated Scala (.scl) file from a comma/space/newline separated list of ratios or cents.
 * Example: "12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1"
 * @param {string} rawInput
 * @param {string} [title='Sayr FretLab Custom Ratios']
 */
export function generateRatiosScl(rawInput, title = 'Sayr FretLab Custom Ratios') {
  const tokens = String(rawInput || '')
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 72);

  /** @type {Array<{ raw: string, cents: number }>} */
  const entries = [];
  for (const tok of tokens) {
    if (/^\d+\/\d+$/.test(tok)) {
      const [a, b] = tok.split('/').map(Number);
      if (a > 0 && b > 0 && a / b > 1.0001) {
        entries.push({ raw: tok, cents: 1200 * Math.log2(a / b) });
      }
    } else if (/^\d+(?:\.\d+)?$/.test(tok)) {
      const c = Number(tok);
      if (c > 0.5 && c <= 3600) {
        entries.push({ raw: c.toFixed(3), cents: c });
      }
    }
  }

  if (!entries.length) {
    return { ok: false, scl: '', error: 'Informe razões válidas (ex.: 9/8, 11/9, 4/3, 3/2, 2/1) ou cents.' };
  }

  entries.sort((a, b) => a.cents - b.cents);
  if (entries[entries.length - 1].cents < 1199) {
    entries.push({ raw: '2/1', cents: 1200 });
  }

  const safeTitle = sanitizeTextField(title, 72) || 'Sayr FretLab Custom Ratios';
  const scl = [
    '! sayr_custom_ratios.scl',
    safeTitle,
    ` ${entries.length}`,
    '!',
    ...entries.map((e) => ` ${e.raw}`)
  ].join('\n');

  const check = sanitizeSclText(scl);
  if (!check.ok) return { ok: false, scl: '', error: check.error };
  return { ok: true, scl: check.text, noteCount: entries.length };
}

/**
 * Standalone gentle dyad (bicorde) synth to hear pure intervals and acoustic beating.
 */
export function createDyadSynth() {
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {Array<{ osc: OscillatorNode, gain: GainNode }>} */
  let active = [];

  function stop() {
    const now = ctx ? ctx.currentTime : 0;
    active.forEach(({ osc, gain }) => {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.025);
        osc.stop(now + 0.08);
      } catch {}
    });
    active = [];
  }

  function playDyad(hzA, hzB, durationMs = 1500) {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      stop();

      const now = ctx.currentTime;
      const dur = Math.max(0.4, Math.min(3.2, durationMs / 1000));
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1950;
      lp.connect(ctx.destination);

      [hzA, hzB].forEach((hz) => {
        if (!Number.isFinite(hz) || hz <= 20) return;
        const osc = /** @type {AudioContext} */ (ctx).createOscillator();
        const gain = /** @type {AudioContext} */ (ctx).createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hz, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
        gain.gain.setValueAtTime(0.095, now + Math.max(0.08, dur - 0.18));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(lp);
        osc.start(now);
        osc.stop(now + dur + 0.04);
        active.push({ osc, gain });
      });
      return true;
    } catch {
      return false;
    }
  }

  return { playDyad, stop };
}

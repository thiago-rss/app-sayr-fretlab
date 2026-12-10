#!/usr/bin/env node
// @ts-check
/**
 * Fase 3 (v9.2.0) — Inovações Ópticas, Xenharmônicas & Expressivas do Ecossistema Sayr
 * - js/core/acousticBeatEngine.js (Batimento Hz, Razões Justas, Bicorde, Zahfa Smoothstep, Gerador EDO & Razões -> .scl)
 * - js/views/polarAstrolabeView.js (Astrolábio Microtonal 360° com anel comparativo 53-TET/Scala & Bicorde)
 * - js/views/edoLabView.js (Laboratório Experimental EDO & Razões projetado no braço)
 * - js/audio/zahfaExpression.js (Glissando contínuo Zahfa com atração modal + Vibrato Hazza via LFO no braço SVG)
 * - Integração no HUD do Line Mode, js/main.js, styles/themes.css, sw.js, check.mjs & smoke-browser.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** @type {Array<{ relPath: string, action: string, content: string }>} */
const plannedWrites = [];
/** @type {string[]} */
const preflightErrors = [];

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    preflightErrors.push(`Arquivo ausente: ${relPath}`);
    return '';
  }
  return fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
}

function planWrite(relPath, content, action = 'CRIAR') {
  plannedWrites.push({ relPath, action, content });
}

function patchOnce(relPath, src, spec) {
  if (spec.marker && src.includes(spec.marker)) return src;
  if (!src.includes(spec.anchor)) {
    preflightErrors.push(`[${relPath}] Âncora não encontrada: ${spec.label}`);
    return src;
  }
  return src.replace(spec.anchor, spec.replacement);
}

// Detecta automaticamente a chave de ativação do Scala no store (ex.: scalaActive / scalaEnabled / scalaOverlayOn)
const storeSrcRaw = readText('js/state/store.js');
const scalaBoolKeyMatch = storeSrcRaw.match(/\b(scalaActive|scalaEnabled|scalaOverlayOn|scalaModeOn)\s*:/);
const SCALA_BOOL_KEY = scalaBoolKeyMatch ? scalaBoolKeyMatch[1] : 'scalaActive';

// =========================================================================
// 1. NOVO: js/core/acousticBeatEngine.js
// =========================================================================
planWrite(
  'js/core/acousticBeatEngine.js',
  `// @ts-check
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
  { p: 12, q: 11, label: '12/11', name: '2ª neutra (Bayati)', cents: 150.64 },
  { p: 9, q: 8, label: '9/8', name: 'Tom maior', cents: 203.91 },
  { p: 7, q: 6, label: '7/6', name: '3ª sub-menor (Blue)', cents: 266.87 },
  { p: 6, q: 5, label: '6/5', name: '3ª menor justa', cents: 315.64 },
  { p: 11, q: 9, label: '11/9', name: '3ª neutra (Zalzal)', cents: 347.41 },
  { p: 5, q: 4, label: '5/4', name: '3ª maior pura', cents: 386.31 },
  { p: 4, q: 3, label: '4/3', name: '4ª justa', cents: 498.04 },
  { p: 11, q: 8, label: '11/8', name: '11º harmônico', cents: 551.32 },
  { p: 7, q: 5, label: '7/5', name: 'Trítono septimal', cents: 582.51 },
  { p: 3, q: 2, label: '3/2', name: '5ª justa (Ghammaz)', cents: 701.96 },
  { p: 8, q: 5, label: '8/5', name: '6ª menor justa', cents: 813.69 },
  { p: 13, q: 8, label: '13/8', name: '13º harmônico', cents: 840.53 },
  { p: 5, q: 3, label: '5/3', name: '6ª maior justa', cents: 884.36 },
  { p: 7, q: 4, label: '7/4', name: '7ª harmônica (Blue)', cents: 968.83 },
  { p: 11, q: 6, label: '11/6', name: '7ª neutra (Rast)', cents: 1049.36 },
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
    opts.title || \`Sayr FretLab \${n}-EDO (\${periodCents === 1200 ? '2/1' : periodCents.toFixed(1) + 'c'})\`,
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
    \`! sayr_\${n}edo.scl\`,
    title,
    \` \${pitches.length}\`,
    '!',
    ...pitches.map((p) => \` \${p}\`)
  ].join('\\n');
}

/**
 * Generates a validated Scala (.scl) file from a comma/space/newline separated list of ratios or cents.
 * Example: "12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1"
 * @param {string} rawInput
 * @param {string} [title='Sayr FretLab Custom Ratios']
 */
export function generateRatiosScl(rawInput, title = 'Sayr FretLab Custom Ratios') {
  const tokens = String(rawInput || '')
    .split(/[\\s,;]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 72);

  /** @type {Array<{ raw: string, cents: number }>} */
  const entries = [];
  for (const tok of tokens) {
    if (/^\\d+\\/\\d+$/.test(tok)) {
      const [a, b] = tok.split('/').map(Number);
      if (a > 0 && b > 0 && a / b > 1.0001) {
        entries.push({ raw: tok, cents: 1200 * Math.log2(a / b) });
      }
    } else if (/^\\d+(?:\\.\\d+)?$/.test(tok)) {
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
    \` \${entries.length}\`,
    '!',
    ...entries.map((e) => \` \${e.raw}\`)
  ].join('\\n');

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
`,
  'CRIAR'
);

// =========================================================================
// 2. NOVO: js/views/polarAstrolabeView.js (Astrolábio Microtonal 360° + Bicorde)
// =========================================================================
planWrite(
  'js/views/polarAstrolabeView.js',
  `// @ts-check
/**
 * polarAstrolabeView.js — Astrolábio Microtonal 360° Interativo (Sayr Melograph v3.0 -> Sayr FretLab)
 * - 0¢..1200¢ no dial 360° (Tônica no zênite 12h)
 * - Régua Vernier 24-TET / 53-TET Otomano + anel comparativo com arcos caliper (Δ¢)
 * - Clique orbital para ouvir o grau; Shift+Clique ou Modo Bicorde para corda harmônica + Razão Justa + Batimento Hz
 */
import { mod24, qToFreq, qToNoteName } from '../core/theory24.js';
import { getScalaPresetById, parseSclText } from '../core/scalaEngine.js';
import { analyzeIntervalPair, createDyadSynth } from '../core/acousticBeatEngine.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveScale } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';

const dyadSynth = createDyadSynth();

const uiState = {
  compare53: true,
  dyadMode: false,
  anchorIdx: null,
  lastPair: null
};

// Aproximação canônica 53-TET Otomano (Holderian commas) para desvios microtonais relativos à tônica
const OTTOMAN_53_OFFSET_BY_RELQ = Object.freeze({
  1: 11.3,
  3: 31.1,
  7: 34.9,
  11: -18.9,
  13: 24.5,
  17: 34.9,
  21: 36.8,
  23: 11.3
});

/**
 * Converte cents (mod 1200) para ângulo em radianos (0¢ no zênite 12h = -π/2).
 * @param {number} cents
 */
export function centsToPolarAngle(cents) {
  const mod = ((Number(cents) % 1200) + 1200) % 1200;
  return -Math.PI / 2 + (mod / 1200) * Math.PI * 2;
}

/**
 * Calcula nós orbitais 360° para a escala ativa e anel comparativo (53-TET ou Scala ativo).
 * @param {{
 *   intervalsQ: number[],
 *   rootQ: number,
 *   compareMode?: '53tet' | 'scala' | 'none',
 *   scalaParsed?: any,
 *   cx?: number,
 *   cy?: number,
 *   rMain?: number
 * }} opts
 */
export function computeAstrolabeNodes(opts) {
  const intervalsQ = Array.isArray(opts.intervalsQ) && opts.intervalsQ.length ? opts.intervalsQ : [0, 4, 7, 10, 14, 18, 21];
  const rootQ = mod24(Number(opts.rootQ) || 0);
  const cx = Number.isFinite(opts.cx) ? Number(opts.cx) : 190;
  const cy = Number.isFinite(opts.cy) ? Number(opts.cy) : 190;
  const rMain = Number.isFinite(opts.rMain) ? Number(opts.rMain) : 122;
  const rCompare = rMain * 1.13;
  const compareMode = opts.compareMode || '53tet';
  const rootMidiQ = 96 + rootQ;
  const rootHz = qToFreq(rootMidiQ);

  const uniqueQ = [...new Set(intervalsQ.map((iv) => mod24(iv)))].sort((a, b) => a - b);

  return uniqueQ.map((relQ, idx) => {
    const pcQ = mod24(rootQ + relQ);
    const primaryCents = relQ * 50;
    const angle = centsToPolarAngle(primaryCents);
    const x = cx + Math.cos(angle) * rMain;
    const y = cy + Math.sin(angle) * rMain;
    const freqHz = rootHz * Math.pow(2, primaryCents / 1200);

    let compareCents = null;
    if (compareMode === '53tet' && Object.prototype.hasOwnProperty.call(OTTOMAN_53_OFFSET_BY_RELQ, relQ)) {
      compareCents = primaryCents + OTTOMAN_53_OFFSET_BY_RELQ[relQ];
    } else if (compareMode === 'scala' && opts.scalaParsed?.ok && Array.isArray(opts.scalaParsed.fullDegrees)) {
      let best = null;
      let bestDist = Infinity;
      for (const d of opts.scalaParsed.fullDegrees) {
        const cMod = ((d.cents % 1200) + 1200) % 1200;
        let diff = ((cMod - primaryCents) % 1200 + 1200) % 1200;
        if (diff > 600) diff -= 1200;
        if (Math.abs(diff) < bestDist) {
          bestDist = Math.abs(diff);
          best = primaryCents + diff;
        }
      }
      if (best !== null && bestDist >= 2 && bestDist <= 48) {
        compareCents = best;
      }
    }

    const deltaCents = compareCents !== null ? Number((compareCents - primaryCents).toFixed(1)) : 0;
    const hasCompare = compareCents !== null && Math.abs(deltaCents) >= 2;
    const cmpAngle = hasCompare ? centsToPolarAngle(compareCents) : null;

    return {
      idx,
      relQ,
      pcQ,
      label: qToNoteName(pcQ, false),
      cents: primaryCents,
      freqHz,
      isRoot: relQ === 0,
      isMicro: relQ % 2 !== 0,
      angle,
      x,
      y,
      hasCompare,
      compareCents,
      deltaCents,
      cxCmp: cmpAngle !== null ? cx + Math.cos(cmpAngle) * rCompare : null,
      cyCmp: cmpAngle !== null ? cy + Math.sin(cmpAngle) * rCompare : null
    };
  });
}

function buildAstrolabeSvg(nodes, opts) {
  const size = 380;
  const cx = 190;
  const cy = 190;
  const rMain = 122;
  const rCompare = rMain * 1.13;
  const rOuter = rMain * 1.24;
  const rInner = 46;
  const divisions = opts.compare53 ? 53 : 24;

  const parts = [];
  parts.push(\`<svg class="sayr-astrolabe-svg" viewBox="0 0 \${size} \${size}" role="img" aria-label="Sayr Astrolábio Microtonal 360°" dir="ltr">\`);
  parts.push(\`
    <defs>
      <radialGradient id="sayrAstroDisk" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="var(--accent-gold)" stop-opacity="0.11"/>
        <stop offset="68%" stop-color="var(--bg-panel)" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="var(--bg-primary)" stop-opacity="0.0"/>
      </radialGradient>
    </defs>
  \`);
  parts.push(\`<circle cx="\${cx}" cy="\${cy}" r="\${rOuter + 6}" fill="url(#sayrAstroDisk)"/>\`);
  parts.push(\`<circle cx="\${cx}" cy="\${cy}" r="\${rOuter}" fill="none" stroke="var(--border-strong)" stroke-opacity="0.45" stroke-width="1"/>\`);
  parts.push(\`<circle cx="\${cx}" cy="\${cy}" r="\${rMain}" fill="none" stroke="var(--border-strong)" stroke-width="1.35"/>\`);
  parts.push(\`<circle cx="\${cx}" cy="\${cy}" r="\${(rMain * 0.68).toFixed(1)}" fill="none" stroke="var(--border-subtle)" stroke-dasharray="3 5" stroke-width="0.9"/>\`);

  if (opts.compareMode !== 'none') {
    parts.push(\`<circle cx="\${cx}" cy="\${cy}" r="\${rCompare.toFixed(1)}" fill="none" stroke="var(--accent-compare)" stroke-opacity="0.34" stroke-dasharray="2 5" stroke-width="1"/>\`);
  }

  // Régua Vernier 360° (24-TET ou 53-TET)
  for (let i = 0; i < divisions; i += 1) {
    const a = -Math.PI / 2 + (i / divisions) * Math.PI * 2;
    const isCard = opts.compare53 ? (i === 0 || i === 22 || i === 31) : (i % 6 === 0);
    const tIn = rMain - (isCard ? 8 : 3.5);
    const tOut = rMain + (isCard ? 5 : 2.5);
    parts.push(\`<line x1="\${(cx + Math.cos(a) * tIn).toFixed(1)}" y1="\${(cy + Math.sin(a) * tIn).toFixed(1)}" x2="\${(cx + Math.cos(a) * tOut).toFixed(1)}" y2="\${(cy + Math.sin(a) * tOut).toFixed(1)}" stroke="\${isCard ? 'var(--accent-gold)' : 'var(--text-muted)'}" stroke-opacity="\${isCard ? '0.75' : '0.30'}" stroke-width="\${isCard ? '1.4' : '0.85'}"/>\`);
  }

  // Constelação curva do percurso da escala
  if (nodes.length >= 2) {
    for (let i = 0; i < nodes.length; i += 1) {
      const p0 = nodes[i];
      const p1 = nodes[(i + 1) % nodes.length];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      const qx = mx + (cx - mx) * 0.36;
      const qy = my + (cy - my) * 0.36;
      parts.push(\`<path d="M \${p0.x.toFixed(1)} \${p0.y.toFixed(1)} Q \${qx.toFixed(1)} \${qy.toFixed(1)} \${p1.x.toFixed(1)} \${p1.y.toFixed(1)}" fill="none" stroke="\${p1.isMicro ? 'var(--accent-micro)' : 'var(--accent-gold)'}" stroke-opacity="0.34" stroke-width="1.35"/>\`);
    }
  }

  // Corda harmônica do Bicorde (quando 2 graus foram inspecionados)
  if (opts.pair && opts.pair.low && opts.pair.high) {
    const nA = nodes.find((n) => n.cents === opts.pair.low.cents);
    const nB = nodes.find((n) => n.cents === opts.pair.high.cents);
    if (nA && nB) {
      parts.push(\`<line x1="\${nA.x.toFixed(1)}" y1="\${nA.y.toFixed(1)}" x2="\${nB.x.toFixed(1)}" y2="\${nB.y.toFixed(1)}" stroke="var(--status-ok)" stroke-width="2.4" stroke-linecap="round"/>\`);
    }
  }

  // Nós orbitais + arcos caliper comparativos
  for (const n of nodes) {
    const isAnchor = opts.anchorIdx === n.idx;
    const strokeCol = isAnchor
      ? 'var(--status-ok)'
      : (n.isRoot ? 'var(--accent-gold)' : (n.isMicro ? 'var(--accent-micro)' : 'var(--accent-compare)'));

    if (n.hasCompare && n.cxCmp !== null && n.cyCmp !== null) {
      parts.push(\`<line x1="\${n.x.toFixed(1)}" y1="\${n.y.toFixed(1)}" x2="\${n.cxCmp.toFixed(1)}" y2="\${n.cyCmp.toFixed(1)}" stroke="var(--accent-compare)" stroke-width="1.5" stroke-dasharray="2 2"/>\`);
      parts.push(\`<circle cx="\${n.cxCmp.toFixed(1)}" cy="\${n.cyCmp.toFixed(1)}" r="3.4" fill="var(--accent-compare)"/>\`);
    }

    const rLbl = rOuter + 18;
    const lx = cx + Math.cos(n.angle) * rLbl;
    const ly = cy + Math.sin(n.angle) * rLbl;

    parts.push(\`
      <g class="sayr-astro-node" data-astro-idx="\${n.idx}" style="cursor:pointer">
        <circle cx="\${n.x.toFixed(1)}" cy="\${n.y.toFixed(1)}" r="\${n.isRoot || isAnchor ? 10 : 7.5}" fill="\${n.isRoot || n.isMicro || isAnchor ? strokeCol : 'var(--bg-elevated)'}" stroke="\${strokeCol}" stroke-width="2"/>
        <text x="\${lx.toFixed(1)}" y="\${(ly - 4).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="\${n.isRoot || n.isMicro ? strokeCol : 'var(--text-primary)'}" font-size="11" font-weight="700">\${escapeHtml(n.label)}</text>
        <text x="\${lx.toFixed(1)}" y="\${(ly + 8).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="var(--text-muted)" font-size="8.5" font-family="var(--font-mono)">\${n.cents}¢\${n.hasCompare ? \` (\${n.deltaCents > 0 ? '+' : ''}\${Math.round(n.deltaCents)})\` : ''}</text>
      </g>
    \`);
  }

  // Núcleo central (Batimento / Leitura do Bicorde)
  const centerTop = opts.pair ? opts.pair.ratioLabel : '360°';
  const centerMid = opts.pair
    ? (opts.pair.consonance === 'PURE' ? 'PURO' : \`\${opts.pair.beatHz.toFixed(1)} Hz\`)
    : escapeHtml(opts.scaleName.slice(0, 16));
  const centerSub = opts.pair ? \`\${opts.pair.deltaCents}¢\` : (opts.compare53 ? '24 vs 53-TET' : '24-TET');

  parts.push(\`
    <circle cx="\${cx}" cy="\${cy}" r="\${rInner}" fill="var(--bg-elevated)" stroke="\${opts.pair ? 'var(--status-ok)' : 'var(--border-strong)'}" stroke-width="1.4"/>
    <text x="\${cx}" y="\${cy - 12}" text-anchor="middle" fill="\${opts.pair ? 'var(--status-ok)' : 'var(--accent-gold)'}" font-size="12" font-weight="800" font-family="var(--font-mono)">\${centerTop}</text>
    <text x="\${cx}" y="\${cy + 4}" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="700">\${centerMid}</text>
    <text x="\${cx}" y="\${cy + 19}" text-anchor="middle" fill="var(--text-muted)" font-size="9" font-family="var(--font-mono)">\${centerSub}</text>
  \`);

  parts.push('</svg>');
  return parts.join('');
}

export function renderPolarAstrolabeSection(state) {
  const tab = document.getElementById('tabRadar');
  if (!tab) return;

  let mount = document.getElementById('sayrAstrolabeCard');
  if (!mount) {
    mount = document.createElement('section');
    mount.id = 'sayrAstrolabeCard';
    mount.className = 'panel sayr-astrolabe-card';
    tab.prepend(mount);
  }

  const isEn = state.lang === 'en';
  const scale = getActiveScale();
  const intervalsQ = Array.isArray(state.customScaleIntervalsQ) && state.customScaleIntervalsQ.length
    ? state.customScaleIntervalsQ
    : scale.intervalsQ;
  const scalaParsed = state.scalaCustomText
    ? parseSclText(state.scalaCustomText)
    : parseSclText(getScalaPresetById(state.scalaPresetId).scl);

  const compareMode = uiState.compare53 ? '53tet' : (scalaParsed.ok ? 'scala' : 'none');
  const nodes = computeAstrolabeNodes({
    intervalsQ,
    rootQ: state.rootQ,
    compareMode,
    scalaParsed
  });

  const scaleName = isEn ? scale.nameEn : scale.namePt;
  const svgHtml = buildAstrolabeSvg(nodes, {
    compare53: uiState.compare53,
    compareMode,
    anchorIdx: uiState.anchorIdx,
    pair: uiState.lastPair,
    scaleName
  });

  const pairBanner = uiState.lastPair
    ? \`<div class="sayr-astro-readout" id="astroPairReadout" dir="ltr"><strong>\${escapeHtml(uiState.lastPair.low.label)} + \${escapeHtml(uiState.lastPair.high.label)}</strong> · \${uiState.lastPair.deltaCents}¢ · <em>\${uiState.lastPair.ratioLabel} (\${escapeHtml(uiState.lastPair.ratioName)})</em> · \${uiState.lastPair.consonance === 'PURE' ? 'PURO' : \`\${uiState.lastPair.beatHz.toFixed(1)} Hz\`}</div>\`
    : \`<div class="sayr-astro-readout" id="astroPairReadout">\${isEn ? 'Click any orbital degree to audition · Shift+Click (or Dyad mode) for Just Ratio & Beating (Hz).' : 'Clique em qualquer grau orbital para ouvir · Shift+Clique (ou Modo Bicorde) para Razão Justa e Batimento (Hz).'}</div>\`;

  mount.innerHTML = \`
    <div class="section-heading" style="flex-wrap:wrap">
      <span>✦ \${isEn ? 'Microtonal Astrolabe 360° (Sayr Optics)' : 'Astrolábio Microtonal 360° (Óptica Sayr)'}</span>
      <div class="pill-row">
        <button type="button" class="btn-mini \${uiState.compare53 ? 'active-mini' : ''}" id="btnAstrolabe53" data-astro-act="toggle53">
          \${uiState.compare53 ? 'Anel: 53-TET Otomano' : 'Anel: Scala .scl'}
        </button>
        <button type="button" class="btn-mini \${uiState.dyadMode ? 'active-mini' : ''}" id="btnAstrolabeDyad" data-astro-act="toggleDyad">
          \${isEn ? 'Dyad / Bicorde' : 'Modo Bicorde'}
        </button>
      </div>
    </div>
    <div class="sayr-astro-layout">
      \${svgHtml}
      \${pairBanner}
    </div>
  \`;

  mount.onclick = (e) => {
    const actBtn = e.target.closest('button[data-astro-act]');
    if (actBtn) {
      const act = actBtn.dataset.astroAct;
      if (act === 'toggle53') uiState.compare53 = !uiState.compare53;
      if (act === 'toggleDyad') {
        uiState.dyadMode = !uiState.dyadMode;
        uiState.anchorIdx = null;
      }
      renderPolarAstrolabeSection(state);
      return;
    }

    const nodeEl = e.target.closest('[data-astro-idx]');
    if (!nodeEl) return;
    const idx = Number(nodeEl.dataset.astroIdx);
    const node = nodes[idx];
    if (!node) return;

    const useDyad = uiState.dyadMode || Boolean(e.shiftKey);
    if (!useDyad) {
      uiState.anchorIdx = idx;
      synthEngine.pluckFreq(node.freqHz, { duration: 1.4, velocity: 0.34 });
      renderPolarAstrolabeSection(state);
      return;
    }

    if (uiState.anchorIdx === null || uiState.anchorIdx === idx) {
      uiState.anchorIdx = idx;
      synthEngine.pluckFreq(node.freqHz, { duration: 1.2, velocity: 0.32 });
      renderPolarAstrolabeSection(state);
      return;
    }

    const prevNode = nodes[uiState.anchorIdx];
    const pair = analyzeIntervalPair(prevNode, node);
    uiState.lastPair = pair;
    uiState.anchorIdx = idx;
    if (pair) {
      dyadSynth.playDyad(pair.low.freqHz, pair.high.freqHz, 1550);
    }
    renderPolarAstrolabeSection(state);
  };
}

export function stopAstrolabeAudio() {
  dyadSynth.stop();
}
`,
  'CRIAR'
);

// =========================================================================
// 3. NOVO: js/views/edoLabView.js (Gerador Experimental EDO & Razões -> .scl)
// =========================================================================
planWrite(
  'js/views/edoLabView.js',
  `// @ts-check
/**
 * edoLabView.js — Laboratório Experimental EDO & Razões -> Scala (.scl) (Sayr FretLab v9.2)
 * Gera instantaneamente 12/17/19/22/24/31/41/53-EDO ou frações livres e projeta no braço 6/7/8c.
 */
import { EDO_PRESETS, generateEdoScl, generateRatiosScl } from '../core/acousticBeatEngine.js';
import { parseSclText } from '../core/scalaEngine.js';
import { getState, setState } from '../state/store.js';
import { showToast } from './toastView.js';

const SCALA_ENABLE_KEY = '${SCALA_BOOL_KEY}';
let lastRatiosInput = '12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1';
let activeEdoTag = '';

export function renderEdoLabSection(state) {
  const tab = document.getElementById('tabScala');
  if (!tab) return;

  let card = document.getElementById('sayrEdoLabCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'sayrEdoLabCard';
    card.className = 'panel sayr-edo-lab';
    tab.prepend(card);
  }

  const isEn = state.lang === 'en';
  const edoButtons = EDO_PRESETS.map((n) => \`
    <button type="button" class="btn-mini \${activeEdoTag === String(n) ? 'active-mini' : ''}" data-edo-n="\${n}" id="btnEdo\${n}">
      \${n}-EDO
    </button>
  \`).join('');

  card.innerHTML = \`
    <div class="section-heading" style="flex-wrap:wrap">
      <span>⚗ \${isEn ? 'Experimental EDO & Just Ratios Lab → .scl' : 'Laboratório Experimental EDO & Razões → .scl'}</span>
      <span class="mono-tag">\${isEn ? 'Instant fretboard ±¢ projection' : 'Projeção instantânea ±¢ no braço'}</span>
    </div>

    <div class="pill-row" style="flex-wrap:wrap;margin-bottom:10px">
      \${edoButtons}
    </div>

    <div class="sayr-edo-ratios-row">
      <input type="text" id="inpSayrRatios" class="search-input" dir="ltr" value="\${lastRatiosInput}" placeholder="12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1" aria-label="Custom Ratios or Cents" />
      <button type="button" class="btn-primary" id="btnApplySayrRatios" data-edo-act="applyRatios">
        \${isEn ? 'Project Ratios (.scl)' : 'Projetar Razões (.scl)'}
      </button>
    </div>
  \`;

  card.onclick = (e) => {
    const edoBtn = e.target.closest('button[data-edo-n]');
    if (edoBtn) {
      const n = Number(edoBtn.dataset.edoN);
      const scl = generateEdoScl(n);
      const parsed = parseSclText(scl);
      if (!parsed.ok) return;
      activeEdoTag = String(n);
      setState({
        scalaCustomText: scl,
        [SCALA_ENABLE_KEY]: true
      });
      showToast(\`\${n}-EDO → .scl (\${(1200 / n).toFixed(1)}¢/step)\`, 'success');
      return;
    }

    const actBtn = e.target.closest('button[data-edo-act="applyRatios"]');
    if (actBtn) {
      const inp = /** @type {HTMLInputElement | null} */ (card.querySelector('#inpSayrRatios'));
      const raw = inp ? inp.value : lastRatiosInput;
      lastRatiosInput = raw;
      const res = generateRatiosScl(raw);
      if (!res.ok) {
        showToast(res.error || 'Razões inválidas', 'warn');
        return;
      }
      activeEdoTag = '';
      setState({
        scalaCustomText: res.scl,
        [SCALA_ENABLE_KEY]: true
      });
      showToast(
        getState().lang === 'en'
          ? \`Projected \${res.noteCount} custom ratios onto fretboard\`
          : \`\${res.noteCount} razões projetadas no braço (.scl)\`,
        'success'
      );
    }
  };
}
`,
  'CRIAR'
);

// =========================================================================
// 4. NOVO: js/audio/zahfaExpression.js (Zahfa Magnético + Hazza Vibrato LFO)
// =========================================================================
planWrite(
  'js/audio/zahfaExpression.js',
  `// @ts-check
/**
 * zahfaExpression.js — Continuous Fretboard Expression: Zahfa (Magnetic Glissando) + Hazza (LFO Vibrato)
 * Adapted from Oud Visualizer v5.10 for Sayr FretLab 6/7/8-string SVG stage.
 */
import { applyZahfaMagneticSnap } from '../core/acousticBeatEngine.js';
import { mod24, qToFreq, qToNoteName } from '../core/theory24.js';
import { getActiveScale, getActiveTuning, getEffectiveOrientation, getState } from '../state/store.js';

let zahfaEnabled = false;
let initialized = false;

/** @type {AudioContext | null} */
let ctx = null;
/** @type {OscillatorNode | null} */
let osc = null;
/** @type {OscillatorNode | null} */
let lfo = null;
/** @type {GainNode | null} */
let lfoGain = null;
/** @type {GainNode | null} */
let envGain = null;

let dragState = null;

export function isZahfaEnabled() {
  return zahfaEnabled;
}

export function setZahfaEnabled(on) {
  zahfaEnabled = Boolean(on);
  if (!zahfaEnabled) stopZahfaExpression();
  syncZahfaButtonUi();
}

function syncZahfaButtonUi() {
  const btn = document.getElementById('btnZahfaToggle');
  if (!btn) return;
  btn.classList.toggle('active-mini', zahfaEnabled);
  btn.setAttribute('aria-pressed', String(zahfaEnabled));
}

export function stopZahfaExpression() {
  dragState = null;
  if (!ctx) return;
  const now = ctx.currentTime;
  try {
    if (envGain) {
      envGain.gain.cancelScheduledValues(now);
      envGain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    if (osc) osc.stop(now + 0.09);
    if (lfo) lfo.stop(now + 0.09);
  } catch {}
  osc = null;
  lfo = null;
  lfoGain = null;
  envGain = null;
}

function startContinuousTone(freqHz) {
  const AudioCtx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
  if (!AudioCtx) return;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  stopZahfaExpression();

  const now = ctx.currentTime;
  osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freqHz, now);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1450, now);

  lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(5.6, now);
  lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(0, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.detune);

  envGain = ctx.createGain();
  envGain.gain.setValueAtTime(0.0001, now);
  envGain.gain.linearRampToValueAtTime(0.11, now + 0.03);

  osc.connect(filter);
  filter.connect(envGain);
  envGain.connect(ctx.destination);

  osc.start(now);
  lfo.start(now);
}

function ensureZahfaTogglePill() {
  const strip = document.getElementById('fretboardLegend');
  if (!strip || document.getElementById('btnZahfaToggle')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btnZahfaToggle';
  btn.className = 'btn-mini';
  btn.setAttribute('aria-pressed', String(zahfaEnabled));
  btn.title = 'Expressão Contínua: arraste sobre o braço para glissando Zahfa magnético e vibrato Hazza (LFO)';
  btn.textContent = '〜 Zahfa / Hazza';
  btn.addEventListener('click', () => {
    setZahfaEnabled(!zahfaEnabled);
    const insp = document.getElementById('inspectorStrip');
    if (insp) {
      insp.innerHTML = zahfaEnabled
        ? '<span class="mono-tag">〜 Zahfa Ativo: arraste ao longo do braço (glissando magnético ±21¢) e oscile perpendicularmente para Hazza (vibrato LFO).</span>'
        : '<span class="inspector-hint">Toque em qualquer nota no braço para ouvir e inspecionar.</span>';
    }
  });
  strip.prepend(btn);
  syncZahfaButtonUi();
}

export function initZahfaExpression() {
  if (typeof document === 'undefined') return;
  ensureZahfaTogglePill();
  if (initialized) return;
  initialized = true;

  const container = document.getElementById('fretboardContainer');
  if (!container) return;

  container.addEventListener('pointerdown', (ev) => {
    if (!zahfaEnabled && !ev.altKey) return;
    const svg = container.querySelector('svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;

    const st = getState();
    const tun = getActiveTuning();
    const isVert = getEffectiveOrientation(st) === 'vertical';
    const strCount = tun.stringsQ.length;
    const relCross = isVert
      ? (ev.clientX - rect.left) / rect.width
      : 1 - (ev.clientY - rect.top) / rect.height;
    const strIdx = Math.max(0, Math.min(strCount - 1, Math.floor(relCross * strCount)));
    const baseQ = tun.stringsQ[strIdx];
    const baseHz = qToFreq(baseQ);

    dragState = {
      pointerId: ev.pointerId,
      rect,
      isVert,
      startX: ev.clientX,
      startY: ev.clientY,
      baseQ,
      baseHz
    };
    startContinuousTone(baseHz);
  });

  window.addEventListener('pointermove', (ev) => {
    if (!dragState || !osc || !ctx) return;
    const st = getState();
    const scale = getActiveScale();
    const scaleCents = scale.intervalsQ.map((iv) => mod24(st.rootQ + iv) * 50);

    const alongRatio = dragState.isVert
      ? Math.max(0, Math.min(1, (ev.clientY - dragState.rect.top) / dragState.rect.height))
      : Math.max(0, Math.min(1, (ev.clientX - dragState.rect.left) / dragState.rect.width));
    const rawSpanCents = alongRatio * 1200;
    const baseAbsCents = (dragState.baseQ % 24) * 50 + rawSpanCents;
    const snapped = applyZahfaMagneticSnap(baseAbsCents, scaleCents, 21, 0.72);
    const effectiveSpan = rawSpanCents + snapped.deltaCents;
    const targetHz = dragState.baseHz * Math.pow(2, effectiveSpan / 1200);

    // Perpendicular displacement drives Hazza LFO depth (0..28 cents)
    const perpPx = Math.abs(dragState.isVert ? (ev.clientX - dragState.startX) : (ev.clientY - dragState.startY));
    const hazzaCents = Math.min(28, Math.round(Math.max(0, perpPx - 8) * 0.55));

    const now = ctx.currentTime;
    osc.frequency.setTargetAtTime(targetHz, now, 0.015);
    if (lfoGain) lfoGain.gain.setTargetAtTime(hazzaCents, now, 0.025);

    const insp = document.getElementById('inspectorStrip');
    if (insp) {
      const approxQ = Math.round(dragState.baseQ + effectiveSpan / 50);
      insp.innerHTML = \`<span class="mono-tag" dir="ltr">〜 Zahfa: <strong>\${qToNoteName(approxQ, true)}</strong> · \${targetHz.toFixed(1)} Hz · Snap \${snapped.deltaCents >= 0 ? '+' : ''}\${snapped.deltaCents.toFixed(1)}¢ · Hazza ±\${hazzaCents}¢</span>\`;
    }
  });

  window.addEventListener('pointerup', stopZahfaExpression);
  window.addEventListener('pointercancel', stopZahfaExpression);
}

export function refreshZahfaUi() {
  ensureZahfaTogglePill();
  syncZahfaButtonUi();
}
`,
  'CRIAR'
);

// =========================================================================
// 5. PATCH: js/views/lineModeView.js (Pílula de Batimento Acústico Hz no HUD)
// =========================================================================
{
  const relPath = 'js/views/lineModeView.js';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'import analyzeHarmonicBeating in lineModeView.js',
      marker: "from '../core/acousticBeatEngine.js'",
      anchor: "import { intervalQToLabel, mod24, qToFreq, qToNoteName } from '../core/theory24.js';",
      replacement:
        "import { intervalQToLabel, mod24, qToFreq, qToNoteName } from '../core/theory24.js';\n" +
        "import { analyzeHarmonicBeating } from '../core/acousticBeatEngine.js';"
    });

    // Injeta a pílula de batimento no Live Stage HUD e atualiza junto à chamada highlightFretboardLivePitch
    const liveCallMatch = src.match(/highlightFretboardLivePitch\(([^)]+)\);/);
    if (!src.includes('stageBeatPill')) {
      const hudAnchor = '<span class="stage-strobe-status" id="stageStrobeStatus">${t(state.lang, \'strobeIdle\')}</span>';
      if (src.includes(hudAnchor)) {
        src = src.replace(
          hudAnchor,
          hudAnchor + '\n        <span class="sayr-beat-pill" id="stageBeatPill" dir="ltr" hidden>—</span>'
        );
      } else {
        preflightErrors.push('[js/views/lineModeView.js] Âncora stageStrobeStatus não encontrada');
      }

      if (liveCallMatch) {
        const argExpr = liveCallMatch[1];
        src = src.replace(
          liveCallMatch[0],
          liveCallMatch[0] +
            `\n    const beatPill = document.getElementById('stageBeatPill');\n` +
            `    if (beatPill) {\n` +
            `      const curSt = getState();\n` +
            `      const hzVal = Number((${argExpr})?.freq || (${argExpr})?.freqHz || 0);\n` +
            `      const rootHz = qToFreq(96 + mod24(curSt.rootQ || 0));\n` +
            `      const b = hzVal > 20 ? analyzeHarmonicBeating(hzVal, rootHz) : null;\n` +
            `      if (b) {\n` +
            `        beatPill.hidden = false;\n` +
            `        beatPill.dataset.consonance = b.consonance;\n` +
            `        beatPill.textContent = b.consonance === 'PURE' ? (b.ratioLabel + ' · PURO') : (b.ratioLabel + ' · ' + b.beatHz.toFixed(1) + 'Hz');\n` +
            `      } else {\n` +
            `        beatPill.hidden = true;\n` +
            `      }\n` +
            `    }`
        );
      }
    }
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 6. PATCH: js/main.js (Montagem do Astrolábio 360°, EDO Lab & Zahfa/Hazza)
// =========================================================================
{
  const relPath = 'js/main.js';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'imports Phase 3 views & zahfaExpression in js/main.js',
      marker: './views/polarAstrolabeView.js',
      anchor: "import { renderRadarView } from './views/radarView.js';",
      replacement:
        "import { renderRadarView } from './views/radarView.js';\n" +
        "import { renderPolarAstrolabeSection, stopAstrolabeAudio } from './views/polarAstrolabeView.js';\n" +
        "import { renderEdoLabSection } from './views/edoLabView.js';\n" +
        "import { initZahfaExpression, refreshZahfaUi, stopZahfaExpression } from './audio/zahfaExpression.js';"
    });

    src = patchOnce(relPath, src, {
      label: 'call renderPolarAstrolabeSection after renderRadarView',
      marker: 'renderPolarAstrolabeSection(',
      anchor: 'renderRadarView(state);',
      replacement: 'renderRadarView(state);\n  renderPolarAstrolabeSection(state);'
    });

    src = patchOnce(relPath, src, {
      label: 'call renderEdoLabSection after renderScalaView',
      marker: 'renderEdoLabSection(',
      anchor: 'renderScalaView(state);',
      replacement: 'renderScalaView(state);\n  renderEdoLabSection(state);'
    });

    src = patchOnce(relPath, src, {
      label: 'call initZahfaExpression / refreshZahfaUi after renderFretboard',
      marker: 'refreshZahfaUi();',
      anchor: 'renderFretboard(state);',
      replacement: 'renderFretboard(state);\n  initZahfaExpression();\n  refreshZahfaUi();'
    });

    src = patchOnce(relPath, src, {
      label: 'stop Zahfa and Astrolabe audio on pagehide',
      marker: 'stopZahfaExpression();',
      anchor: '    try { stopAllAudioEngines(); } catch {}',
      replacement:
        '    try { stopAllAudioEngines(); } catch {}\n' +
        '    try { stopZahfaExpression(); stopAstrolabeAudio(); } catch {}'
    });

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 7. PATCH: styles/themes.css (Estilos Abstratos para Astrolábio, EDO Lab & Batimento)
// =========================================================================
{
  const relPath = 'styles/themes.css';
  let src = readText(relPath);
  if (src) {
    const MARKER = '/* === SAYR_PHASE3_OPTICS_V92 === */';
    if (!src.includes(MARKER)) {
      src += `

${MARKER}
.sayr-astrolabe-card,
.sayr-edo-lab {
  margin-bottom: 12px;
}

.sayr-astro-layout {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.sayr-astrolabe-svg {
  width: min(360px, 100%);
  height: auto;
  display: block;
}

.sayr-astro-node:hover circle {
  filter: drop-shadow(0 0 6px var(--accent-gold));
}

.sayr-astro-readout {
  font-size: 12px;
  color: var(--text-muted);
  text-align: center;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
}

.sayr-astro-readout strong {
  color: var(--accent-gold);
}

.sayr-edo-ratios-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.sayr-edo-ratios-row .search-input {
  flex: 1 1 240px;
}

.sayr-beat-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  margin-left: 8px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--accent-gold);
  background: var(--bg-control);
  border: 1px solid var(--border-strong);
}

.sayr-beat-pill[data-consonance="PURE"] {
  color: var(--status-ok);
  border-color: var(--status-ok);
}
`;
      planWrite(relPath, src, 'PATCH');
    }
  }
}

// =========================================================================
// 8. PATCH: index.html, package.json, sw.js, scripts/check.mjs & smoke-browser.mjs
// =========================================================================
{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    src = src.replace(
      /<span class="mono-tag">v9\.1\.0[^<]*<\/span>/,
      '<span class="mono-tag">v9.2.0 · Sayr Audio Labs · Astrolabe 360° · EDO/Ratios Lab · Zahfa/Hazza · Acoustic Beat Hz</span>'
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.version = '9.2.0';
    pkg.description =
      'Sayr FretLab — Modal & Microtonal Guitar Lab by Sayr Audio Labs (v9.2.0: 360° Astrolabe, EDO & Just Ratios Lab, Acoustic Beating Hz & Zahfa/Hazza Expression)';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v9.2.0';");
    src = patchOnce(relPath, src, {
      label: 'add Phase 3 files to sw.js CORE_ASSETS',
      marker: "'./js/core/acousticBeatEngine.js'",
      anchor: "  './js/core/sayrPack.js',",
      replacement:
        "  './js/core/sayrPack.js',\n" +
        "  './js/core/acousticBeatEngine.js',\n" +
        "  './js/audio/zahfaExpression.js',\n" +
        "  './js/views/polarAstrolabeView.js',\n" +
        "  './js/views/edoLabView.js',"
    });
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'import acousticBeatEngine & polarAstrolabeView in check.mjs',
      marker: "from '../js/core/acousticBeatEngine.js'",
      anchor: "import { SAYRPACK_SCHEMA, buildSayrPack, parseSayrPack } from '../js/core/sayrPack.js';",
      replacement:
        "import { SAYRPACK_SCHEMA, buildSayrPack, parseSayrPack } from '../js/core/sayrPack.js';\n" +
        "import { analyzeHarmonicBeating, analyzeIntervalPair, applyZahfaMagneticSnap, findNearestJustRatio, generateEdoScl, generateRatiosScl } from '../js/core/acousticBeatEngine.js';\n" +
        "import { centsToPolarAngle, computeAstrolabeNodes } from '../js/views/polarAstrolabeView.js';"
    });

    src = patchOnce(relPath, src, {
      label: 'add Phase 3 modules to jsFiles in check.mjs',
      marker: "'js/core/acousticBeatEngine.js'",
      anchor: "  'js/core/sayrPack.js',",
      replacement:
        "  'js/core/sayrPack.js',\n" +
        "  'js/core/acousticBeatEngine.js',\n" +
        "  'js/audio/zahfaExpression.js',\n" +
        "  'js/views/polarAstrolabeView.js',\n" +
        "  'js/views/edoLabView.js',"
    });

    src = patchOnce(relPath, src, {
      label: 'Section 5n Phase 3 unit tests in check.mjs',
      marker: '5n. Unit-test Phase 3 v9.2',
      anchor: '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk',
      replacement:
        "// 5n. Unit-test Phase 3 v9.2 (Acoustic Beat Hz, Zahfa Magnetic Snap, EDO/Ratios -> .scl & 360° Astrolabe)\n" +
        "const beatPure = analyzeHarmonicBeating(330.0, 220.0, 330.0);\n" +
        "if (!beatPure || beatPure.ratioLabel !== '3/2' || beatPure.consonance !== 'PURE' || beatPure.beatHz > 0.1) {\n" +
        "  fail('Acoustic beating check failed on pure 3/2 fifth');\n" +
        "}\n" +
        "const beatDetuned = analyzeHarmonicBeating(332.0, 220.0, 330.0);\n" +
        "if (!beatDetuned || beatDetuned.beatHz < 3.5 || beatDetuned.consonance !== 'FAST') {\n" +
        "  fail('Acoustic beating check failed on detuned fifth');\n" +
        "}\n" +
        "if (findNearestJustRatio(348).ratio.label !== '11/9') fail('findNearestJustRatio failed for 11/9 Zalzal');\n" +
        "const dyadRes = analyzeIntervalPair({ label: 'D', cents: 0, freqHz: 293.66 }, { label: 'A', cents: 700, freqHz: 440.0 });\n" +
        "if (!dyadRes || dyadRes.ratioLabel !== '3/2') fail('analyzeIntervalPair failed on D-A fifth');\n" +
        "const snapIn = applyZahfaMagneticSnap(358, [0, 200, 350, 500, 700]);\n" +
        "const snapOut = applyZahfaMagneticSnap(410, [0, 200, 350, 500, 700]);\n" +
        "if (!(snapIn.snappedCents < 358 && snapIn.snappedCents > 350 && snapOut.deltaCents === 0)) {\n" +
        "  fail('applyZahfaMagneticSnap smoothstep validation failed');\n" +
        "}\n" +
        "for (const edoN of [19, 31, 53]) {\n" +
        "  const sclTxt = generateEdoScl(edoN);\n" +
        "  const pEdo = parseSclText(sclTxt);\n" +
        "  if (!pEdo.ok || pEdo.noteCount !== edoN) fail(`generateEdoScl(${edoN}) failed round-trip`);\n" +
        "}\n" +
        "const ratiosOut = generateRatiosScl('12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1');\n" +
        "if (!ratiosOut.ok || !parseSclText(ratiosOut.scl).ok) fail('generateRatiosScl failed .scl generation');\n" +
        "if (Math.abs(centsToPolarAngle(0) - (-Math.PI / 2)) > 1e-6 || Math.abs(centsToPolarAngle(600) - (Math.PI / 2)) > 1e-6) {\n" +
        "  fail('Astrolabe polar angle geometry mismatch');\n" +
        "}\n" +
        "const astroNodes = computeAstrolabeNodes({ intervalsQ: [0, 4, 7, 10, 14, 18, 21], rootQ: 0, compareMode: '53tet' });\n" +
        "const rast3 = astroNodes.find((n) => n.relQ === 7);\n" +
        "if (!rast3 || !rast3.hasCompare || Math.abs(rast3.deltaCents) < 25) fail('Astrolabe 53-TET comparative ring delta missing');\n" +
        "ok('Unit-tested Phase 3 v9.2 (Acoustic Beat Hz, Zahfa Smoothstep, 19/31/53-EDO & Ratios -> .scl, 360° Astrolabe)');\n\n" +
        "// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk"
    });

    src = patchOnce(relPath, src, {
      label: 'update check.mjs v9.2 final message',
      marker: 'All Sayr FretLab v9.2 integrity checks passed.',
      anchor: "console.log('\\nAll Sayr FretLab v9.1 integrity checks passed.');",
      replacement: "console.log('\\nAll Sayr FretLab v9.2 integrity checks passed.');"
    });
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/smoke-browser.mjs';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'add Step 2C Phase 3 E2E (Astrolabe 360°, EDO Lab & Zahfa Toggle)',
      marker: 'phase3Flow.astroNodes',
      anchor: '    // 3. Command Palette (Cmd+K) & Esc',
      replacement:
        "    // 2C. Phase 3 v9.2 E2E: Astrolabe 360° + Bicorde, EDO Lab & Zahfa/Hazza toggle\n" +
        "    const phase3Flow = await cdp.evalJs(`(async () => {\n" +
        "      const wait = (ms) => new Promise((r) => setTimeout(r, ms));\n" +
        "      const zahfaBtn = document.getElementById('btnZahfaToggle');\n" +
        "      zahfaBtn?.click();\n" +
        "      await wait(80);\n" +
        "      const zahfaOn = zahfaBtn?.getAttribute('aria-pressed') === 'true';\n" +
        "      zahfaBtn?.click();\n" +
        "      // Abre zona Teoria/Explore -> Radar (Astrolábio 360°)\n" +
        "      const exploreBtn = [...document.querySelectorAll('#labTabs button')].find((b) => /teoria|theory|radar|explore/i.test(b.textContent || ''));\n" +
        "      exploreBtn?.click();\n" +
        "      await wait(160);\n" +
        "      const astroNodes = document.querySelectorAll('#sayrAstrolabeCard .sayr-astro-node').length;\n" +
        "      document.getElementById('btnAstrolabeDyad')?.click();\n" +
        "      await wait(80);\n" +
        "      const nEls = document.querySelectorAll('#sayrAstrolabeCard .sayr-astro-node');\n" +
        "      if (nEls.length >= 3) {\n" +
        "        nEls[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));\n" +
        "        await wait(60);\n" +
        "        document.querySelectorAll('#sayrAstrolabeCard .sayr-astro-node')[2]?.dispatchEvent(new MouseEvent('click', { bubbles: true }));\n" +
        "        await wait(100);\n" +
        "      }\n" +
        "      const dyadTxt = document.getElementById('astroPairReadout')?.textContent || '';\n" +
        "      // Abre aba Scala -> EDO Lab\n" +
        "      const scalaBtn = [...document.querySelectorAll('#labTabs button')].find((b) => /scala/i.test(b.textContent || ''));\n" +
        "      scalaBtn?.click();\n" +
        "      await wait(160);\n" +
        "      document.getElementById('btnEdo19')?.click();\n" +
        "      await wait(120);\n" +
        "      const hasEdoLab = Boolean(document.getElementById('sayrEdoLabCard'));\n" +
        "      return { zahfaOn, astroNodes, dyadHasRatio: /\\//.test(dyadTxt), hasEdoLab };\n" +
        "    })()`);\n" +
        "    assert.equal(phase3Flow.zahfaOn, true, 'Zahfa toggle falhou: ' + JSON.stringify(phase3Flow));\n" +
        "    assert.ok(phase3Flow.astroNodes >= 5, 'Astrolábio 360° deve renderizar nós orbitais: ' + JSON.stringify(phase3Flow));\n" +
        "    assert.equal(phase3Flow.dyadHasRatio, true, 'Bicorde no Astrolábio deve exibir razão justa: ' + JSON.stringify(phase3Flow));\n" +
        "    assert.equal(phase3Flow.hasEdoLab, true, 'EDO Lab deve montar em #tabScala: ' + JSON.stringify(phase3Flow));\n" +
        "    console.log('[OK] Fase 3 v9.2: Astrolábio 360° + Bicorde, EDO Lab (19-EDO → .scl) e Zahfa/Hazza validados');\n\n" +
        '    // 3. Command Palette (Cmd+K) & Esc'
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da Fase 3 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando Fase 3 — Sayr FretLab v9.2.0 (Astrolábio 360°, EDO/Razões Lab, Batimento Hz & Zahfa/Hazza)...\n');
for (const item of plannedWrites) {
  const full = path.join(ROOT, item.relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, item.content, 'utf8');
  console.log(`  [${item.action}] ${item.relPath}`);
}

console.log('\nExecutando bateria completa (npm run test:all)...\n');
try {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/check.mjs')], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/smoke-browser.mjs')], { stdio: 'inherit' });
} catch {
  process.exit(1);
}

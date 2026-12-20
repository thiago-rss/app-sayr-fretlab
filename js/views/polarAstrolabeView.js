// @ts-check
/**
 * polarAstrolabeView.js — Astrolábio Microtonal 360° Interativo (Sayr Melograph v3.0 -> Sayr FretLab)
 * - 0¢..1200¢ no dial 360° (Tônica no zênite 12h)
 * - Régua Vernier 24-TET / 53-TET Otomano + anel comparativo com arcos caliper (Δ¢)
 * - Clique orbital para ouvir o grau; Shift+Clique ou Intervalos (Dyads) para corda harmônica + Razão Justa + Batimento Hz
 */
import { mod24, qToFreq, qToNoteName } from '../core/theory24.js';
import { getScalaPresetById, parseSclText } from '../core/scalaEngine.js';
import { analyzeIntervalPair, createDyadSynth } from '../core/acousticBeatEngine.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveScale, getState } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';

import { setSafeHtml } from '../core/safeDom.js';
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
  parts.push(`<svg class="sayr-astrolabe-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Sayr Astrolábio Microtonal 360°" dir="ltr">`);
  parts.push(`
    <defs>
      <radialGradient id="sayrAstroDisk" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="var(--accent-gold)" stop-opacity="0.11"/>
        <stop offset="68%" stop-color="var(--bg-panel)" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="var(--bg-primary)" stop-opacity="0.0"/>
      </radialGradient>
    </defs>
  `);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${rOuter + 6}" fill="url(#sayrAstroDisk)"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="none" stroke="var(--border-strong)" stroke-opacity="0.45" stroke-width="1"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${rMain}" fill="none" stroke="var(--border-strong)" stroke-width="1.35"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${(rMain * 0.68).toFixed(1)}" fill="none" stroke="var(--border-subtle)" stroke-dasharray="3 5" stroke-width="0.9"/>`);

  if (opts.compareMode !== 'none') {
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${rCompare.toFixed(1)}" fill="none" stroke="var(--accent-compare)" stroke-opacity="0.34" stroke-dasharray="2 5" stroke-width="1"/>`);
  }

  // Régua Vernier 360° (24-TET ou 53-TET)
  for (let i = 0; i < divisions; i += 1) {
    const a = -Math.PI / 2 + (i / divisions) * Math.PI * 2;
    const isCard = opts.compare53 ? (i === 0 || i === 22 || i === 31) : (i % 6 === 0);
    const tIn = rMain - (isCard ? 8 : 3.5);
    const tOut = rMain + (isCard ? 5 : 2.5);
    parts.push(`<line x1="${(cx + Math.cos(a) * tIn).toFixed(1)}" y1="${(cy + Math.sin(a) * tIn).toFixed(1)}" x2="${(cx + Math.cos(a) * tOut).toFixed(1)}" y2="${(cy + Math.sin(a) * tOut).toFixed(1)}" stroke="${isCard ? 'var(--accent-gold)' : 'var(--text-muted)'}" stroke-opacity="${isCard ? '0.75' : '0.30'}" stroke-width="${isCard ? '1.4' : '0.85'}"/>`);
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
      parts.push(`<path d="M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}" fill="none" stroke="${p1.isMicro ? 'var(--accent-micro)' : 'var(--accent-gold)'}" stroke-opacity="0.34" stroke-width="1.35"/>`);
    }
  }

  // Corda harmônica do Bicorde (quando 2 graus foram inspecionados)
  if (opts.pair && opts.pair.low && opts.pair.high) {
    const nA = nodes.find((n) => n.cents === opts.pair.low.cents);
    const nB = nodes.find((n) => n.cents === opts.pair.high.cents);
    if (nA && nB) {
      parts.push(`<line x1="${nA.x.toFixed(1)}" y1="${nA.y.toFixed(1)}" x2="${nB.x.toFixed(1)}" y2="${nB.y.toFixed(1)}" stroke="var(--status-ok)" stroke-width="2.4" stroke-linecap="round"/>`);
    }
  }

  // Nós orbitais + arcos caliper comparativos
  for (const n of nodes) {
    const isAnchor = opts.anchorIdx === n.idx;
    const strokeCol = isAnchor
      ? 'var(--status-ok)'
      : (n.isRoot ? 'var(--accent-gold)' : (n.isMicro ? 'var(--accent-micro)' : 'var(--accent-compare)'));

    if (n.hasCompare && n.cxCmp !== null && n.cyCmp !== null) {
      parts.push(`<line x1="${n.x.toFixed(1)}" y1="${n.y.toFixed(1)}" x2="${n.cxCmp.toFixed(1)}" y2="${n.cyCmp.toFixed(1)}" stroke="var(--accent-compare)" stroke-width="1.5" stroke-dasharray="2 2"/>`);
      parts.push(`<circle cx="${n.cxCmp.toFixed(1)}" cy="${n.cyCmp.toFixed(1)}" r="3.4" fill="var(--accent-compare)"/>`);
    }

    const rLbl = rOuter + 18;
    const lx = cx + Math.cos(n.angle) * rLbl;
    const ly = cy + Math.sin(n.angle) * rLbl;

    parts.push(`
      <g class="sayr-astro-node" data-astro-idx="${n.idx}" style="cursor:pointer">
        <circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${n.isRoot || isAnchor ? 10 : 7.5}" fill="${n.isRoot || n.isMicro || isAnchor ? strokeCol : 'var(--bg-elevated)'}" stroke="${strokeCol}" stroke-width="2"/>
        <text x="${lx.toFixed(1)}" y="${(ly - 4).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${n.isRoot || n.isMicro ? strokeCol : 'var(--text-primary)'}" font-size="11" font-weight="700">${escapeHtml(n.label)}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 8).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="var(--text-muted)" font-size="8.5" font-family="var(--font-mono)">${n.cents}¢${n.hasCompare ? ` (${n.deltaCents > 0 ? '+' : ''}${Math.round(n.deltaCents)})` : ''}</text>
      </g>
    `);
  }

  // Núcleo central (Batimento / Leitura do Bicorde)
  const centerTop = opts.pair ? opts.pair.ratioLabel : '360°';
  const centerMid = opts.pair
    ? (opts.pair.consonance === 'PURE' ? 'PURO' : `${opts.pair.beatHz.toFixed(1)} Hz`)
    : escapeHtml(opts.scaleName.slice(0, 16));
  const centerSub = opts.pair ? `${opts.pair.deltaCents}¢` : (opts.compare53 ? '24 vs 53-TET' : '24-TET');

  parts.push(`
    <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="var(--bg-elevated)" stroke="${opts.pair ? 'var(--status-ok)' : 'var(--border-strong)'}" stroke-width="1.4"/>
    <text x="${cx}" y="${cy - 12}" text-anchor="middle" fill="${opts.pair ? 'var(--status-ok)' : 'var(--accent-gold)'}" font-size="12" font-weight="800" font-family="var(--font-mono)">${centerTop}</text>
    <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="700">${centerMid}</text>
    <text x="${cx}" y="${cy + 19}" text-anchor="middle" fill="var(--text-muted)" font-size="9" font-family="var(--font-mono)">${centerSub}</text>
  `);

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
    ? `<div class="sayr-astro-readout" id="astroPairReadout" dir="ltr"><strong>${escapeHtml(uiState.lastPair.low.label)} + ${escapeHtml(uiState.lastPair.high.label)}</strong> · ${uiState.lastPair.deltaCents}¢ · <em>${uiState.lastPair.ratioLabel} (${escapeHtml(uiState.lastPair.ratioName)})</em> · ${uiState.lastPair.consonance === 'PURE' ? 'PURO' : `${uiState.lastPair.beatHz.toFixed(1)} Hz`}</div>`
    : `<div class="sayr-astro-readout" id="astroPairReadout">${isEn ? 'Click any orbital degree to audition · Shift+Click (or Dyads) for Just Ratio & Beating (Hz).' : 'Clique em qualquer grau orbital para ouvir · Shift+Clique (ou Intervalos) para Razão Justa e Batimento (Hz).'}</div>`;

  setSafeHtml(mount, `
    <div class="section-heading" style="flex-wrap:wrap">
      <span>✦ ${isEn ? 'Harmonic Wheel 360°' : 'Roda Harmônica 360°'}</span>
      <div class="pill-row">
        <button type="button" class="btn-mini ${uiState.compare53 ? 'active-mini' : ''}" id="btnAstrolabe53" data-astro-act="toggle53">
          ${uiState.compare53 ? 'Anel: 53-TET' : 'Anel: Scala .scl'}
        </button>
        <button type="button" class="btn-mini ${uiState.dyadMode ? 'active-mini' : ''}" id="btnAstrolabeDyad" data-astro-act="toggleDyad">
          ${isEn ? 'Intervalos (Dyads)' : 'Modo Bicorde'}
        </button>
      </div>
    </div>
    <div class="sayr-astro-layout">
      ${svgHtml}
      ${pairBanner}
    </div>
  `);

  mount.onclick = (e) => {
    const actBtn = e.target.closest('button[data-astro-act]');
    if (actBtn) {
      const act = actBtn.dataset.astroAct;
      if (act === 'toggle53') uiState.compare53 = !uiState.compare53;
      if (act === 'toggleDyad') {
        uiState.dyadMode = !uiState.dyadMode;
        uiState.anchorIdx = null;
      }
      renderPolarAstrolabeSection(getState());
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
      renderPolarAstrolabeSection(getState());
      return;
    }

    if (uiState.anchorIdx === null || uiState.anchorIdx === idx) {
      uiState.anchorIdx = idx;
      synthEngine.pluckFreq(node.freqHz, { duration: 1.2, velocity: 0.32 });
      renderPolarAstrolabeSection(getState());
      return;
    }

    const prevNode = nodes[uiState.anchorIdx];
    const pair = analyzeIntervalPair(prevNode, node);
    uiState.lastPair = pair;
    uiState.anchorIdx = idx;
    if (pair) {
      dyadSynth.playDyad(pair.low.freqHz, pair.high.freqHz, 1550);
    }
    renderPolarAstrolabeSection(getState());
  };
}

export function stopAstrolabeAudio() {
  dyadSynth.stop();
}

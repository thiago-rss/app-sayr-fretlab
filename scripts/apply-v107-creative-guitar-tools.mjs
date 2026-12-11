#!/usr/bin/env node
// @ts-check
/**
 * v10.7.0 — Etapa 2: Ferramentas Criativas de Alto Impacto para Guitarra (6/7/8c · 12/24-TET)
 * 1. Construtor Interativo de Acordes & Voicings + Escalas Compatíveis (chordBuilderEngine.js + harmonyView.js)
 * 2. Comparador Modal A vs. B no Braço + Roda 360° com Deslocamentos Exatos (modalDiffEngine.js + modalDiffView.js)
 * 3. Gravador Rápido de Riffs & Motivos no Braço com Loop + Exportação MIDI 24-TET / MusicXML 4.0 (riffRecorderView.js)
 * 4. Sistemas de Digitação 3NPS & CAGED Dinâmicos para 6/7/8 Cordas (fingeringSystems.js + fretboardView.js + atelierChromeView.js)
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

function planWrite(relPath, content, action = 'PATCH') {
  plannedWrites.push({ relPath, action, content });
}

function findMatchingBraceEnd(src, openBraceIdx) {
  let depth = 0, s = false, d = false, t = false, lc = false, bc = false;
  for (let i = openBraceIdx; i < src.length; i += 1) {
    const ch = src[i], nx = src[i + 1];
    if (lc) { if (ch === '\n') lc = false; continue; }
    if (bc) { if (ch === '*' && nx === '/') { bc = false; i += 1; } continue; }
    if (s) { if (ch === '\\') { i += 1; continue; } if (ch === "'") s = false; continue; }
    if (d) { if (ch === '\\') { i += 1; continue; } if (ch === '"') d = false; continue; }
    if (t) { if (ch === '\\') { i += 1; continue; } if (ch === '`') t = false; continue; }
    if (ch === '/' && nx === '/') { lc = true; i += 1; continue; }
    if (ch === '/' && nx === '*') { bc = true; i += 1; continue; }
    if (ch === "'") { s = true; continue; }
    if (ch === '"') { d = true; continue; }
    if (ch === '`') { t = true; continue; }
    if (ch === '{') depth += 1;
    else if (ch === '}') { depth -= 1; if (depth === 0) return i + 1; }
  }
  return -1;
}

// =========================================================================
// 1. NOVO: js/core/chordBuilderEngine.js (Construtor Interativo + Escalas Compatíveis)
// =========================================================================
planWrite(
  'js/core/chordBuilderEngine.js',
  `// @ts-check
/**
 * chordBuilderEngine.js — Construtor Interativo de Acordes 12-TET & 24-TET (v10.7.0)
 */
import { mod24 } from './theory24.js';

export const CHORD_QUALITIES = Object.freeze([
  { id: 'maj',     sym: '',       pt: 'Maior',        en: 'Major',         intervalsQ: [0, 8, 14] },
  { id: 'min',     sym: 'm',      pt: 'Menor',        en: 'Minor',         intervalsQ: [0, 6, 14] },
  { id: 'sus2',    sym: 'sus2',   pt: 'Sus2',         en: 'Sus2',          intervalsQ: [0, 4, 14] },
  { id: 'sus4',    sym: 'sus4',   pt: 'Sus4',         en: 'Sus4',          intervalsQ: [0, 10, 14] },
  { id: 'dim',     sym: 'dim',    pt: 'Diminuto',     en: 'Diminished',    intervalsQ: [0, 6, 12] },
  { id: 'aug',     sym: 'aug',    pt: 'Aumentado',    en: 'Augmented',     intervalsQ: [0, 8, 16] },
  { id: 'power',   sym: '5',      pt: 'Power (5)',    en: 'Power (5)',     intervalsQ: [0, 14] },
  { id: 'quartal', sym: '4th',    pt: 'Quartal',      en: 'Quartal',       intervalsQ: [0, 10, 20] },
  { id: 'neutral', sym: 'n3',     pt: 'Neutro (24t)', en: 'Neutral (24t)', intervalsQ: [0, 7, 14] }
]);

export const CHORD_SEVENTHS = Object.freeze([
  { id: 'none',   sym: '',      pt: 'Tríade',  en: 'Triad',   intervalQ: null },
  { id: '6',      sym: '6',     pt: '6ª',      en: '6th',     intervalQ: 18 },
  { id: 'b7',     sym: '7',     pt: '♭7',      en: '♭7',      intervalQ: 20 },
  { id: 'maj7',   sym: 'maj7',  pt: '7M',      en: 'maj7',    intervalQ: 22 },
  { id: 'dim7',   sym: '°7',    pt: '°7',      en: '°7',      intervalQ: 18 },
  { id: 'neut7',  sym: '7½♭',   pt: '7½♭ (¼)', en: '7½♭ (¼)', intervalQ: 21 }
]);

export const CHORD_EXTENSIONS = Object.freeze([
  { id: '9',   sym: '9',   intervalQ: 4 },
  { id: 'b9',  sym: '♭9',  intervalQ: 2 },
  { id: 's9',  sym: '♯9',  intervalQ: 6 },
  { id: '11',  sym: '11',  intervalQ: 10 },
  { id: 's11', sym: '♯11', intervalQ: 12 },
  { id: '13',  sym: '13',  intervalQ: 18 },
  { id: 'b13', sym: '♭13', intervalQ: 16 }
]);

/**
 * Compila uma receita de acorde em símbolo + intervalos 24-TET ordenados.
 * @param {{ qualityId?: string, seventhId?: string, extensions?: string[] }} recipe
 */
export function buildChordRecipe({ qualityId = 'min', seventhId = 'b7', extensions = [] } = {}) {
  const qObj = CHORD_QUALITIES.find((x) => x.id === qualityId) || CHORD_QUALITIES[0];
  const sObj = CHORD_SEVENTHS.find((x) => x.id === seventhId) || CHORD_SEVENTHS[0];
  const extList = Array.isArray(extensions) ? extensions : [];

  const set = new Set(qObj.intervalsQ.map(mod24));
  if (sObj.intervalQ !== null) set.add(mod24(sObj.intervalQ));

  const extSyms = [];
  for (const extId of extList) {
    const eObj = CHORD_EXTENSIONS.find((x) => x.id === extId);
    if (eObj) {
      set.add(mod24(eObj.intervalQ));
      extSyms.push(eObj.sym);
    }
  }

  const intervalsQ = [...set].sort((a, b) => a - b);
  const hasMicrotones = intervalsQ.some((iv) => iv % 2 !== 0);
  const baseSym = qObj.sym + (sObj.id === 'dim7' && qObj.id === 'dim' ? '7' : sObj.sym);
  const extPart = extSyms.length ? \`(\${extSyms.join(',')})\` : '';
  const symbol = (baseSym || 'maj') + extPart;

  return {
    symbol: symbol === 'maj' && !extPart ? '' : symbol,
    intervalsQ,
    hasMicrotones
  };
}

/**
 * Encontra escalas do catálogo que contêm 100% das notas do acorde construído.
 * @param {number} rootQ
 * @param {number[]} chordIntervalsQ
 * @param {Array<any>} scales
 * @param {number} [limit=8]
 */
export function findCompatibleScales(rootQ, chordIntervalsQ, scales, limit = 8) {
  const chordSet = new Set((chordIntervalsQ || []).map(mod24));
  if (chordSet.size < 2 || !Array.isArray(scales)) return [];

  const matches = [];
  for (const sc of scales) {
    const scSet = new Set(sc.intervalsQ.map(mod24));
    let allPresent = true;
    for (const iv of chordSet) {
      if (!scSet.has(iv)) {
        allPresent = false;
        break;
      }
    }
    if (allPresent) {
      matches.push({
        scale: sc,
        extraNotes: scSet.size - chordSet.size
      });
    }
  }

  matches.sort((a, b) => a.extraNotes - b.extraNotes || a.scale.intervalsQ.length - b.scale.intervalsQ.length);
  return matches.slice(0, limit).map((m) => m.scale);
}

/**
 * Filtra voicings calculados por estilo/região no braço.
 * @param {Array<any>} voicings
 * @param {'all' | 'open' | 'low' | 'mid' | 'high'} filterId
 */
export function filterVoicingsByStyle(voicings, filterId = 'all') {
  if (!Array.isArray(voicings) || filterId === 'all') return voicings || [];
  if (filterId === 'open') return voicings.filter((v) => v.hasOpenString);
  if (filterId === 'low') return voicings.filter((v) => v.maxFret <= 6);
  if (filterId === 'mid') return voicings.filter((v) => v.minFret >= 4 && v.maxFret <= 11);
  if (filterId === 'high') return voicings.filter((v) => v.minFret >= 8);
  return voicings;
}
`,
  'CRIAR'
);

// =========================================================================
// 2. NOVO: js/core/modalDiffEngine.js (Comparador Modal A vs. B com Deslocamentos Exatos)
// =========================================================================
planWrite(
  'js/core/modalDiffEngine.js',
  `// @ts-check
/**
 * modalDiffEngine.js — Comparador Estrutural A vs. B em 24-TET (v10.7.0)
 * Calcula notas em comum, exclusivas de A, exclusivas de B e deslocamentos de condução de voz (±¼ / ±1st).
 */
import { NOTE_NAMES_24, mod24 } from './theory24.js';

/**
 * @param {{ rootA: number, scaleA: { intervalsQ: number[] }, rootB: number, scaleB: { intervalsQ: number[] } }} cfg
 */
export function computeModalDiff24({ rootA, scaleA, rootB, scaleB }) {
  const setA = new Set((scaleA?.intervalsQ || []).map((iv) => mod24(rootA + iv)));
  const setB = new Set((scaleB?.intervalsQ || []).map((iv) => mod24(rootB + iv)));

  const sharedPcs = [];
  const onlyAPcs = [];
  const onlyBPcs = [];

  for (let pc = 0; pc < 24; pc += 1) {
    const inA = setA.has(pc);
    const inB = setB.has(pc);
    if (inA && inB) sharedPcs.push(pc);
    else if (inA) onlyAPcs.push(pc);
    else if (inB) onlyBPcs.push(pc);
  }

  // Emparelha notas exclusivas próximas (distância circular 1q = ¼ tom ou 2q = 1 semitom)
  const usedB = new Set();
  const shifts = [];
  for (const pcA of onlyAPcs) {
    let bestB = -1;
    let bestDelta = 99;
    for (const pcB of onlyBPcs) {
      if (usedB.has(pcB)) continue;
      let d = mod24(pcB - pcA);
      if (d > 12) d -= 24;
      if (Math.abs(d) <= 2 && Math.abs(d) < Math.abs(bestDelta)) {
        bestDelta = d;
        bestB = pcB;
      }
    }
    if (bestB !== -1) {
      usedB.add(bestB);
      const sign = bestDelta > 0 ? '+' : '−';
      const absD = Math.abs(bestDelta);
      const deltaLabel = absD === 1 ? \`\${sign}¼t\` : \`\${sign}1st\`;
      shifts.push({
        fromPc: pcA,
        toPc: bestB,
        fromName: NOTE_NAMES_24[pcA],
        toName: NOTE_NAMES_24[bestB],
        deltaQ: bestDelta,
        deltaLabel
      });
    }
  }

  const unionSize = sharedPcs.length + onlyAPcs.length + onlyBPcs.length;
  const similarityPct = unionSize > 0 ? Math.round((sharedPcs.length / unionSize) * 100) : 0;

  return {
    sharedPcs,
    onlyAPcs,
    onlyBPcs,
    shifts,
    similarityPct
  };
}
`,
  'CRIAR'
);

// =========================================================================
// 3. NOVO: js/core/fingeringSystems.js (Sistemas 3NPS & CAGED Dinâmicos p/ 6/7/8c)
// =========================================================================
planWrite(
  'js/core/fingeringSystems.js',
  `// @ts-check
/**
 * fingeringSystems.js — Gerador Dinâmico de Sistemas 3NPS & CAGED para 6, 7 e 8 Cordas (v10.7.0)
 */
import { mod24 } from './theory24.js';

export const CAGED_FORMS = Object.freeze(['C', 'A', 'G', 'E', 'D']);

/**
 * Calcula padrão 3-Notas-Por-Corda (3NPS) para qualquer escala e afinação de 6/7/8 cordas.
 * @param {{ stringsQ: number[], rootQ: number, intervalsQ: number[], shapeIdx?: number, maxFret?: number }} cfg
 */
export function compute3npsPattern({ stringsQ, rootQ, intervalsQ, shapeIdx = 0, maxFret = 22 }) {
  const numStrings = stringsQ.length;
  const sortedIv = [...new Set((intervalsQ || []).map(mod24))].sort((a, b) => a - b);
  const scaleLen = sortedIv.length;
  const keys = new Set();
  if (!numStrings || scaleLen < 3) {
    return { keys, minFret: 0, maxFret: 5, shapeCount: 1, notesCount: 0 };
  }

  const scalePcs = sortedIv.map((iv) => mod24(rootQ + iv));
  const startDegIdx = ((shapeIdx % scaleLen) + scaleLen) % scaleLen;
  const targetStartPc = scalePcs[startDegIdx];

  // Encontra o primeiro traste (0..11) da corda mais grave que contém o grau inicial do shape
  const lowOpenQ = stringsQ[0];
  let anchorAbsQ = lowOpenQ;
  for (let stepQ = 0; stepQ <= 24; stepQ += 1) {
    if (mod24(lowOpenQ + stepQ) === targetStartPc) {
      anchorAbsQ = lowOpenQ + stepQ;
      break;
    }
  }

  // Constrói sequência ascendente de absQ da escala a partir de anchorAbsQ (3 notas por corda)
  const totalNotesNeeded = numStrings * 3;
  const seqAbsQ = [];
  let curAbsQ = anchorAbsQ;
  let degCursor = startDegIdx;

  for (let n = 0; n < totalNotesNeeded; n += 1) {
    seqAbsQ.push(curAbsQ);
    const nextDeg = (degCursor + 1) % scaleLen;
    const stepUp = mod24(scalePcs[nextDeg] - scalePcs[degCursor]) || 24;
    curAbsQ += stepUp;
    degCursor = nextDeg;
  }

  let minF = 99;
  let maxF = 0;

  for (let s = 0; s < numStrings; s += 1) {
    const openQ = stringsQ[s];
    for (let k = 0; k < 3; k += 1) {
      const targetAbsQ = seqAbsQ[s * 3 + k];
      let stepQ = targetAbsQ - openQ;
      // Ajusta oitava caso a afinação (ex.: drop/open) jogue o stepQ abaixo de 0 ou acima do limite
      while (stepQ < 0) stepQ += 24;
      while (stepQ > maxFret * 2) stepQ -= 24;
      if (stepQ >= 0 && stepQ <= maxFret * 2) {
        keys.add(\`\${s}:\${stepQ}\`);
        const fret = Math.floor(stepQ / 2);
        if (fret < minF) minF = fret;
        if (fret > maxF) maxF = fret;
      }
    }
  }

  return {
    keys,
    minFret: minF === 99 ? 0 : minF,
    maxFret: Math.min(maxFret, maxF),
    shapeCount: scaleLen,
    notesCount: keys.size
  };
}

/**
 * Calcula um dos 5 blocos CAGED (C, A, G, E, D) adaptado à tônica e à afinação de 6/7/8 cordas.
 * @param {{ stringsQ: number[], rootQ: number, intervalsQ: number[], shapeIdx?: number, maxFret?: number }} cfg
 */
export function computeCagedPattern({ stringsQ, rootQ, intervalsQ, shapeIdx = 0, maxFret = 22 }) {
  const numStrings = stringsQ.length;
  const allowedPcs = new Set((intervalsQ || []).map((iv) => mod24(rootQ + iv)));
  const keys = new Set();
  const formIdx = ((shapeIdx % 5) + 5) % 5;
  const formId = CAGED_FORMS[formIdx];

  if (!numStrings || allowedPcs.size < 2) {
    return { keys, minFret: 0, maxFret: 5, formId, notesCount: 0 };
  }

  // Encontra a tônica base na 6ª corda (ou equivalente na 7/8c: índice numStrings - 6)
  const refStrIdx = Math.max(0, numStrings - 6);
  const refOpenQ = stringsQ[refStrIdx];
  let eFormAnchorFret = 0;
  for (let f = 0; f <= 11; f += 1) {
    if (mod24(refOpenQ + f * 2) === mod24(rootQ) || mod24(refOpenQ + f * 2 + 1) === mod24(rootQ)) {
      eFormAnchorFret = f;
      break;
    }
  }

  // Deslocamentos característicos dos 5 blocos CAGED a partir do bloco E (em trastes)
  // Ordem ao longo do braço: E (+0) -> D (+2) -> C (+4) -> A (+7) -> G (+9)
  const OFFSET_BY_FORM = { E: 0, D: 2, C: 4, A: 7, G: 9 };
  let startFret = (eFormAnchorFret + OFFSET_BY_FORM[formId]) % 12;
  const span = 4;
  if (startFret + span > maxFret) startFret = Math.max(0, maxFret - span);
  const endFret = Math.min(maxFret, startFret + span);

  let minF = 99;
  let maxF = 0;
  for (let s = 0; s < numStrings; s += 1) {
    const openQ = stringsQ[s];
    for (let stepQ = startFret * 2; stepQ <= endFret * 2 + 1; stepQ += 1) {
      if (stepQ > maxFret * 2) break;
      const fret = Math.floor(stepQ / 2);
      if (fret < startFret || fret > endFret) continue;
      if (!allowedPcs.has(mod24(openQ + stepQ))) continue;
      keys.add(\`\${s}:\${stepQ}\`);
      if (fret < minF) minF = fret;
      if (fret > maxF) maxF = fret;
    }
  }

  return {
    keys,
    minFret: minF === 99 ? startFret : minF,
    maxFret: maxF || endFret,
    formId,
    notesCount: keys.size
  };
}
`,
  'CRIAR'
);

// =========================================================================
// 4. NOVO: js/views/modalDiffView.js (Comparador Modal A vs. B na Roda 360°)
// =========================================================================
planWrite(
  'js/views/modalDiffView.js',
  `// @ts-check
/**
 * modalDiffView.js — Comparador Modal A vs. B (Braço + Roda 360°) v10.7.0
 */
import { DB } from '../core/database.js';
import { NOTE_NAMES_24, mod24, qToNoteName } from '../core/theory24.js';
import { computeModalDiff24 } from '../core/modalDiffEngine.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveScale, getState, setState } from '../state/store.js';

export function renderModalComparatorCard(state) {
  const radarSection = document.getElementById('tabRadar');
  if (!radarSection) return;
  const panel = radarSection.querySelector(':scope > .panel');
  if (!panel) return;

  let mount = document.getElementById('modalDiffComparatorCard');
  if (!mount) {
    mount = document.createElement('div');
    mount.id = 'modalDiffComparatorCard';
    mount.className = 'at-diff-card';
    const heading = panel.querySelector('.section-heading');
    if (heading && heading.nextSibling) panel.insertBefore(mount, heading.nextSibling);
    else panel.prepend(mount);
  }

  const isEn = state.lang !== 'pt';
  const scaleA = getActiveScale();
  const rootA = mod24(state.rootQ);
  const scaleB = state.radarCompareScaleId
    ? (DB.scales.find((s) => s.id === state.radarCompareScaleId) || DB.scales[1] || DB.scales[0])
    : (DB.scales.find((s) => s.id !== scaleA.id) || DB.scales[0]);
  const rootB = state.radarCompareScaleId ? mod24(state.radarCompareRootQ) : rootA;
  const comparing = Boolean(state.radarCompareScaleId);

  const diff = computeModalDiff24({ rootA, scaleA, rootB, scaleB });
  const nameA = isEn ? scaleA.nameEn : scaleA.namePt;
  const nameB = isEn ? scaleB.nameEn : scaleB.namePt;

  const stripCells = NOTE_NAMES_24.map((lbl, pc) => {
    const isShared = diff.sharedPcs.includes(pc);
    const isA = diff.onlyAPcs.includes(pc);
    const isB = diff.onlyBPcs.includes(pc);
    const isMicro = pc % 2 !== 0;
    if (isMicro && !isShared && !isA && !isB) return '';
    const cls = isShared ? 'is-shared' : (isA ? 'is-a' : (isB ? 'is-b' : 'is-empty'));
    return \`<span class="at-diff-cell \${cls}" title="\${lbl}">\${lbl}</span>\`;
  }).join('');

  const shiftsHtml = diff.shifts.length
    ? diff.shifts.map((sh) => \`
        <span class="at-diff-shift-chip" dir="ltr">
          \${escapeHtml(sh.fromName)} → \${escapeHtml(sh.toName)} <strong>\${escapeHtml(sh.deltaLabel)}</strong>
        </span>
      \`).join('')
    : \`<span class="empty-hint">\${isEn ? 'Identical pitch-class set' : 'Mesmo conjunto de notas'}</span>\`;

  mount.innerHTML = \`
    <div class="at-diff-head">
      <div class="at-card-kicker">\${iconSvg('balance', 13)} \${isEn ? 'MODAL COMPARATOR A VS. B' : 'COMPARADOR MODAL A VS. B'}</div>
      <div class="pill-row">
        <span class="soft-tag" dir="ltr">\${diff.similarityPct}% \${isEn ? 'overlap' : 'em comum'}</span>
        <button type="button" class="btn-mini \${comparing && state.radarOverlayOnNeck ? 'active-mini' : ''}" id="btnDiffProjectNeck" data-diff-act="projectNeck">
          \${iconSvg('fretboard', 13)} \${comparing && state.radarOverlayOnNeck ? (isEn ? 'B on Fretboard: ON' : 'B no Braço: ON') : (isEn ? 'Project B on Fretboard' : 'Projetar B no Braço')}
        </button>
        <button type="button" class="btn-mini" id="btnDiffSwap" data-diff-act="swapAB" title="\${isEn ? 'Swap A and B' : 'Trocar A e B'}">A ⇄ B</button>
      </div>
    </div>

    <div class="at-diff-selectors">
      <div class="at-diff-side">
        <span class="at-diff-badge is-a">A</span>
        <span class="at-diff-static-name">\${escapeHtml(nameA)} (\${escapeHtml(qToNoteName(rootA, false))})</span>
      </div>
      <div class="at-diff-side-b">
        <span class="at-diff-badge is-b">B</span>
        <select id="selDiffScaleB" aria-label="Escala B">
          \${DB.scales.map((sc) => \`<option value="\${sc.id}" \${sc.id === scaleB.id ? 'selected' : ''}>\${escapeHtml(isEn ? sc.nameEn : sc.namePt)}</option>\`).join('')}
        </select>
        <select id="selDiffRootB" class="at-diff-root-sel" aria-label="Tônica B">
          \${NOTE_NAMES_24.map((n, q) => \`<option value="\${q}" \${q === rootB ? 'selected' : ''}>\${n}</option>\`).join('')}
        </select>
      </div>
    </div>

    <div class="at-diff-strip" dir="ltr">\${stripCells}</div>

    <div class="at-diff-footer">
      <div class="at-diff-legend">
        <span class="at-diff-pill is-shared">\${isEn ? 'Shared' : 'Comum'}: \${diff.sharedPcs.length}</span>
        <span class="at-diff-pill is-a">\${isEn ? 'Only A' : 'Só A'}: \${diff.onlyAPcs.length}</span>
        <span class="at-diff-pill is-b">\${isEn ? 'Only B' : 'Só B'}: \${diff.onlyBPcs.length}</span>
      </div>
      <div class="at-diff-shifts">
        \${shiftsHtml}
      </div>
    </div>
  \`;

  const selScaleB = mount.querySelector('#selDiffScaleB');
  const selRootB = mount.querySelector('#selDiffRootB');
  if (selScaleB) {
    selScaleB.addEventListener('change', (ev) => {
      const sid = /** @type {HTMLSelectElement} */ (ev.target).value;
      setState({ radarCompareScaleId: sid, radarCompareRootQ: rootB, radarOverlayOnNeck: true });
    });
  }
  if (selRootB) {
    selRootB.addEventListener('change', (ev) => {
      const rq = Number(/** @type {HTMLSelectElement} */ (ev.target).value);
      setState({ radarCompareScaleId: scaleB.id, radarCompareRootQ: rq, radarOverlayOnNeck: true });
    });
  }

  mount.onclick = (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('button[data-diff-act]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-diff-act');
    const st = getState();
    if (act === 'projectNeck') {
      if (!st.radarCompareScaleId) {
        setState({ radarCompareScaleId: scaleB.id, radarCompareRootQ: rootB, radarOverlayOnNeck: true });
      } else {
        setState({ radarOverlayOnNeck: !st.radarOverlayOnNeck });
      }
    } else if (act === 'swapAB') {
      const nextAId = scaleB.id;
      const nextARoot = rootB;
      const nextBId = scaleA.id === '__custom_set__' ? 'pent_minor' : scaleA.id;
      const nextBRoot = rootA;
      setState({
        scaleId: nextAId,
        rootQ: nextARoot,
        customScaleIntervalsQ: null,
        radarCompareScaleId: nextBId,
        radarCompareRootQ: nextBRoot,
        radarOverlayOnNeck: true
      });
    }
  };
}
`,
  'CRIAR'
);

// =========================================================================
// 5. NOVO: js/views/riffRecorderView.js (Gravador Rápido de Riffs & Motivos no Braço)
// =========================================================================
planWrite(
  'js/views/riffRecorderView.js',
  `// @ts-check
/**
 * riffRecorderView.js — Gravador Rápido de Riffs & Motivos no Braço (v10.7.0)
 * Captura cliques no braço SVG em tempo real, toca em loop destacando as notas e exporta MIDI 24-TET & MusicXML 4.0 TAB.
 */
import { intervalQToLabel, mod24, qToNoteName } from '../core/theory24.js';
import { exportEventsToMidi, exportEventsToMusicXML, triggerFileDownload } from '../core/exportEngine.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveTuning, getState, setState } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';
import { showToast } from './toastView.js';

const riffState = {
  open: false,
  recording: false,
  playing: false,
  loop: true,
  bpm: 108,
  activeStepIdx: -1,
  /** @type {Array<{ q: number, guitarStr: number, fret: number | string, isMicro: boolean, intervalQ: number }>} */
  steps: [],
  /** @type {ReturnType<typeof setInterval> | null} */
  timer: null,
  lastPhraseRef: null
};

export function isRiffRecorderOpen() {
  return riffState.open;
}

export function setRiffRecorderOpen(nextOpen) {
  riffState.open = Boolean(nextOpen);
  if (!riffState.open) {
    stopRiffPlayback();
    riffState.recording = false;
  }
  renderRiffRecorderDock(getState());
}

export function stopRiffPlayback() {
  if (riffState.timer) {
    clearInterval(riffState.timer);
    riffState.timer = null;
  }
  if (riffState.playing) {
    riffState.playing = false;
    riffState.activeStepIdx = -1;
    setState({ playingPcQ: null });
  }
}

function startRiffPlayback() {
  if (!riffState.steps.length) return;
  stopRiffPlayback();
  riffState.playing = true;
  let idx = 0;

  const fireStep = () => {
    if (!riffState.playing || !riffState.steps.length) {
      stopRiffPlayback();
      return;
    }
    const step = riffState.steps[idx];
    riffState.activeStepIdx = idx;
    synthEngine.pluckQ(step.q, { duration: 0.9, velocity: 0.36 });
    setState({ playingPcQ: mod24(step.q) });
    renderRiffRecorderDock(getState());

    idx += 1;
    if (idx >= riffState.steps.length) {
      if (riffState.loop) {
        idx = 0;
      } else {
        setTimeout(() => {
          stopRiffPlayback();
          renderRiffRecorderDock(getState());
        }, Math.round(30000 / riffState.bpm));
      }
    }
  };

  fireStep();
  const stepMs = Math.max(110, Math.round(30000 / riffState.bpm));
  riffState.timer = setInterval(fireStep, stepMs);
}

/**
 * Chamado pelo renderAll/patch quando phraseEvents muda: captura automaticamente a nota clicada no braço se REC estiver ligado.
 */
export function onPhraseEventsUpdated(state) {
  const arr = state.phraseEvents;
  if (!Array.isArray(arr) || arr === riffState.lastPhraseRef) return;
  riffState.lastPhraseRef = arr;
  if (!riffState.recording || arr.length === 0) return;

  const latest = arr[arr.length - 1];
  if (!latest || !Number.isFinite(latest.q)) return;
  riffState.steps = [...riffState.steps, { ...latest }].slice(-32);
  renderRiffRecorderDock(state);
}

function buildExportEvents(state) {
  const numStrings = state.customStringsQ.length;
  return riffState.steps.map((ev, idx) => {
    const strIdx = Math.max(0, Math.min(numStrings - 1, numStrings - ev.guitarStr));
    const fretNum = parseInt(String(ev.fret), 10) || 0;
    const stepQ = fretNum * 2 + (ev.isMicro ? 1 : 0);
    return {
      idx,
      absQ: ev.q,
      q: ev.q,
      strIdx,
      guitarStr: ev.guitarStr,
      fret: fretNum,
      stepQ,
      isMicro: Boolean(ev.isMicro),
      intervalQ: ev.intervalQ || 0,
      noteName: qToNoteName(ev.q, false),
      degree: intervalQToLabel(ev.intervalQ || 0)
    };
  });
}

export function renderRiffRecorderDock(state) {
  const dock = document.getElementById('riffRecorderDock');
  if (!dock) return;

  if (!riffState.open) {
    dock.hidden = true;
    dock.innerHTML = '';
    return;
  }

  dock.hidden = false;
  const isEn = state.lang !== 'pt';

  const stepsHtml = riffState.steps.length === 0
    ? \`<span class="empty-hint">\${riffState.recording
        ? (isEn ? 'Recording active — click notes directly on the fretboard!' : 'Gravação ativa — clique nas notas diretamente no braço!')
        : (isEn ? 'Press Record and click notes on the fretboard to capture a riff.' : 'Clique em Gravar e toque notas no braço para capturar seu riff.')}</span>\`
    : riffState.steps.map((st, idx) => {
        const note = qToNoteName(st.q, false);
        const active = idx === riffState.activeStepIdx;
        return \`
          <button type="button" class="at-riff-step \${active ? 'is-playing' : ''} \${st.isMicro ? 'is-micro' : ''}" data-riff-act="auditionStep" data-idx="\${idx}" title="\${isEn ? 'Click to hear' : 'Clique para ouvir'}">
            <strong>\${escapeHtml(note)}</strong>
            <small dir="ltr">\${st.guitarStr}ª:\${escapeHtml(String(st.fret))}</small>
          </button>
        \`;
      }).join('');

  dock.innerHTML = \`
    <div class="at-riff-head">
      <div class="at-riff-title">
        \${iconSvg('note', 15)}
        <strong>\${isEn ? 'Riff & Motif Recorder' : 'Gravador de Riffs & Motivos'}</strong>
        <span class="soft-tag" dir="ltr">\${riffState.steps.length}/32</span>
      </div>
      <div class="at-riff-controls">
        <button type="button" class="btn-mini \${riffState.recording ? 'is-recording' : ''}" id="btnRiffRec" data-riff-act="toggleRec">
          ● \${riffState.recording ? (isEn ? 'Recording...' : 'Gravando...') : (isEn ? 'Record' : 'Gravar')}
        </button>
        <button type="button" class="btn-mini \${riffState.playing ? 'active-mini' : ''}" id="btnRiffPlay" data-riff-act="togglePlay" \${riffState.steps.length ? '' : 'disabled'}>
          \${riffState.playing ? '■ ' + (isEn ? 'Stop' : 'Parar') : '▶ Loop'}
        </button>
        <label class="at-riff-bpm" dir="ltr">
          <span>BPM</span>
          <input type="range" id="rngRiffBpm" min="52" max="180" step="2" value="\${riffState.bpm}" />
          <strong id="lblRiffBpm">\${riffState.bpm}</strong>
        </label>
        <button type="button" class="btn-mini" data-riff-act="importRecent" title="\${isEn ? 'Import recent fretboard clicks' : 'Importar últimos cliques no braço'}">\${isEn ? 'Import' : 'Importar'}</button>
        <button type="button" class="btn-mini" data-riff-act="undo" \${riffState.steps.length ? '' : 'disabled'}>↶</button>
        <button type="button" class="btn-mini" data-riff-act="clear" \${riffState.steps.length ? '' : 'disabled'}>\${isEn ? 'Clear' : 'Limpar'}</button>
        <button type="button" class="btn-mini" data-riff-act="exportMidi" \${riffState.steps.length ? '' : 'disabled'}>MIDI</button>
        <button type="button" class="btn-mini" data-riff-act="exportXml" \${riffState.steps.length ? '' : 'disabled'}>XML</button>
        <button type="button" class="at-popover-close" data-riff-act="close" aria-label="Fechar">✕</button>
      </div>
    </div>
    <div class="at-riff-strip">\${stepsHtml}</div>
  \`;

  const bpmInp = dock.querySelector('#rngRiffBpm');
  if (bpmInp) {
    bpmInp.addEventListener('input', (ev) => {
      riffState.bpm = Number(/** @type {HTMLInputElement} */ (ev.target).value);
      const lbl = dock.querySelector('#lblRiffBpm');
      if (lbl) lbl.textContent = String(riffState.bpm);
      if (riffState.playing) startRiffPlayback();
    });
  }

  dock.onclick = (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('button[data-riff-act]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-riff-act');
    const st = getState();

    if (act === 'toggleRec') {
      riffState.recording = !riffState.recording;
      if (riffState.recording) riffState.lastPhraseRef = st.phraseEvents;
      renderRiffRecorderDock(st);
    } else if (act === 'togglePlay') {
      if (riffState.playing) {
        stopRiffPlayback();
        renderRiffRecorderDock(st);
      } else {
        startRiffPlayback();
      }
    } else if (act === 'importRecent') {
      if (Array.isArray(st.phraseEvents) && st.phraseEvents.length) {
        riffState.steps = st.phraseEvents.map((x) => ({ ...x })).slice(-32);
        renderRiffRecorderDock(st);
      }
    } else if (act === 'undo') {
      riffState.steps = riffState.steps.slice(0, -1);
      renderRiffRecorderDock(st);
    } else if (act === 'clear') {
      stopRiffPlayback();
      riffState.steps = [];
      renderRiffRecorderDock(st);
    } else if (act === 'auditionStep') {
      const idx = Number(btn.getAttribute('data-idx'));
      const item = riffState.steps[idx];
      if (item) {
        synthEngine.pluckQ(item.q, { duration: 1.1, velocity: 0.35 });
        setState({ playingPcQ: mod24(item.q) });
      }
    } else if (act === 'exportMidi') {
      const events = buildExportEvents(st);
      const bytes = exportEventsToMidi({ events, bpm: riffState.bpm, title: 'Sayr FretLab Riff' });
      triggerFileDownload(bytes, 'sayr-fretlab-riff.mid', 'audio/midi');
      showToast('MIDI 24-TET (.mid) exportado', 'success');
    } else if (act === 'exportXml') {
      const events = buildExportEvents(st);
      const tun = getActiveTuning();
      const xml = exportEventsToMusicXML({
        events,
        stringsQ: st.customStringsQ,
        bpm: riffState.bpm,
        title: \`Sayr FretLab Riff (\${tun.short})\`
      });
      triggerFileDownload(xml, 'sayr-fretlab-riff.musicxml', 'application/vnd.recordare.musicxml+xml');
      showToast('MusicXML 4.0 TAB exportado', 'success');
    } else if (act === 'close') {
      setRiffRecorderOpen(false);
    }
  };
}
`,
  'CRIAR'
);

// =========================================================================
// 6. ATUALIZAR: js/views/harmonyView.js (Construtor Interativo + Filtro de Voicings + Escalas Compatíveis)
// =========================================================================
planWrite(
  'js/views/harmonyView.js',
  `// @ts-check
/**
 * harmonyView.js — Construtor Interativo de Acordes, Catálogo, Matriz 24-TET & Voicings 6/7/8c (v10.7.0)
 */
import { DB } from '../core/database.js';
import {
  INTERVAL_NAMES_24,
  computeIntervalVector,
  intervalQToLabel,
  mod24,
  qToNoteName
} from '../core/theory24.js';
import {
  CHORD_EXTENSIONS,
  CHORD_QUALITIES,
  CHORD_SEVENTHS,
  buildChordRecipe,
  filterVoicingsByStyle,
  findCompatibleScales
} from '../core/chordBuilderEngine.js';
import { t } from '../core/i18n.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import {
  getActiveChord,
  getActiveChordIntervalsQ,
  getActiveVoicing,
  getState,
  setState
} from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';

const builderUi = {
  qualityId: 'min',
  seventhId: 'b7',
  /** @type {string[]} */
  extensions: ['9'],
  /** @type {'all' | 'open' | 'low' | 'mid' | 'high'} */
  voicingFilter: 'all'
};

export function renderHarmonyView(state) {
  const container = document.getElementById('tabHarmony');
  if (!container) return;

  const isEn = state.lang !== 'pt';
  const activeChord = getActiveChord();
  const activeIntervalsQ = getActiveChordIntervalsQ();
  const activeVoicing = getActiveVoicing();
  const ivVec = computeIntervalVector(activeIntervalsQ);
  const rootName = qToNoteName(state.rootQ, false);
  const recipe = buildChordRecipe(builderUi);
  const compatScales = findCompatibleScales(state.rootQ, activeIntervalsQ, DB.scales, 6);
  const filteredVoicings = filterVoicingsByStyle(state.computedVoicings, builderUi.voicingFilter);

  const vecBadge = ivVec
    ? \`<span class="soft-tag">\${escapeHtml(t(state.lang, 'intervalVector'))}: &lt;\${ivVec.join('')}&gt;</span>\`
    : \`<span class="soft-tag" style="color:var(--accent-micro)">\${escapeHtml(t(state.lang, 'microtonalSet'))}</span>\`;

  let modeSelectorHtml = '';
  if (state.harmonyMode === 'builder') {
    const chordNotesLine = recipe.intervalsQ.map((iv) => qToNoteName(mod24(state.rootQ + iv), false)).join(' – ');
    modeSelectorHtml = \`
      <div class="at-cb-box" id="chordBuilderBox">
        <div class="at-cb-preview">
          <div>
            <div class="at-cb-symbol" dir="ltr">\${escapeHtml(rootName)}\${escapeHtml(recipe.symbol)}</div>
            <div class="at-cb-notes" dir="ltr">\${escapeHtml(chordNotesLine)}</div>
          </div>
          <div class="pill-row">
            <button type="button" class="btn-primary" data-h-action="applyBuilderToNeck">
              \${iconSvg('fretboard', 13)} \${isEn ? 'Project on Fretboard' : 'Projetar no Braço'}
            </button>
          </div>
        </div>

        <div class="at-cb-rows">
          <div class="at-cb-row">
            <span class="at-section-kicker">\${isEn ? 'QUALITY' : 'QUALIDADE'}</span>
            <div class="at-chip-wrap">
              \${CHORD_QUALITIES.map((q) => \`
                <button type="button" class="btn-mini \${builderUi.qualityId === q.id ? 'active-mini' : ''}" data-h-action="setQuality" data-val="\${q.id}">\${escapeHtml(isEn ? q.en : q.pt)}</button>
              \`).join('')}
            </div>
          </div>

          <div class="at-cb-row">
            <span class="at-section-kicker">\${isEn ? '7TH / 6TH' : '7ª / 6ª'}</span>
            <div class="at-chip-wrap">
              \${CHORD_SEVENTHS.map((s) => \`
                <button type="button" class="btn-mini \${builderUi.seventhId === s.id ? 'active-mini' : ''}" data-h-action="setSeventh" data-val="\${s.id}">\${escapeHtml(isEn ? s.en : s.pt)}</button>
              \`).join('')}
            </div>
          </div>

          <div class="at-cb-row">
            <span class="at-section-kicker">\${isEn ? 'EXTENSIONS & ALTERATIONS' : 'EXTENSÕES & ALTERAÇÕES'}</span>
            <div class="at-chip-wrap" dir="ltr">
              \${CHORD_EXTENSIONS.map((ex) => \`
                <button type="button" class="btn-mini \${builderUi.extensions.includes(ex.id) ? 'active-mini' : ''}" data-h-action="toggleExt" data-val="\${ex.id}">\${escapeHtml(ex.sym)}</button>
              \`).join('')}
            </div>
          </div>
        </div>
      </div>
    \`;
  } else if (state.harmonyMode === 'catalog') {
    modeSelectorHtml = \`
      <div class="harmony-controls-row">
        <div class="control-group" style="flex:1;min-width:240px">
          <label class="control-label" for="selChord">\${escapeHtml(t(state.lang, 'chordStructureLabel'))}</label>
          <select id="selChord">
            \${DB.chords.map((c) => \`
              <option value="\${c.id}" \${c.id === state.chordId ? 'selected' : ''}>
                \${escapeHtml(rootName)} \${escapeHtml(c.symbol)} — \${escapeHtml(isEn ? c.nameEn : c.namePt)}
              </option>
            \`).join('')}
          </select>
        </div>
        <div class="harmony-meta-note">
          <p>\${escapeHtml(isEn ? activeChord.noteEn : activeChord.notePt)}</p>
        </div>
      </div>
    \`;
  } else {
    modeSelectorHtml = \`
      <div class="custom-set-box">
        <p class="custom-set-hint">\${escapeHtml(t(state.lang, 'customSetHint'))}</p>
        <div class="pitch-matrix">
          \${INTERVAL_NAMES_24.map((lbl, q) => {
            const isActive = state.customSetIntervalsQ.includes(q);
            const isMicro = q % 2 !== 0;
            const isRoot = q === 0;
            const noteLbl = qToNoteName(mod24(state.rootQ + q), false);
            return \`
              <button type="button" class="pitch-cell \${isActive ? 'is-on' : ''} \${isMicro ? 'is-micro' : ''} \${isRoot ? 'is-root' : ''}" data-h-action="toggleCustomQ" data-q="\${q}" \${isRoot ? 'disabled' : ''}>
                <span class="pitch-deg">\${lbl}</span>
                <span class="pitch-note">\${noteLbl}</span>
              </button>
            \`;
          }).join('')}
        </div>
        <div class="pill-row" style="margin-top:10px">
          <button type="button" class="btn-mini" data-h-action="resetCustomSet">\${escapeHtml(t(state.lang, 'customSetReset'))}</button>
          <button type="button" class="btn-pill active-teal" data-h-action="projectCustomToScale">\${escapeHtml(t(state.lang, 'customSetApplyScale'))}</button>
        </div>
      </div>
    \`;
  }

  const compatHtml = compatScales.length ? \`
    <div class="at-compat-strip">
      <span class="at-section-kicker">\${isEn ? 'COMPATIBLE SCALES' : 'ESCALAS COMPATÍVEIS'}</span>
      <div class="at-chip-wrap">
        \${compatScales.map((sc) => \`
          <button type="button" class="btn-mini" data-h-action="loadCompatScale" data-scale="\${sc.id}">
            \${iconSvg('note', 12)} \${escapeHtml(isEn ? sc.nameEn : sc.namePt)}
          </button>
        \`).join('')}
      </div>
    </div>
  \` : '';

  const voicingsHtml = filteredVoicings.length === 0
    ? \`<p class="empty-hint">\${escapeHtml(t(state.lang, 'noVoicingsFound'))}</p>\`
    : \`
      <div class="voicing-grid">
        \${filteredVoicings.map((v) => {
          const origIdx = state.computedVoicings.indexOf(v);
          const isSelected = origIdx === state.selectedVoicingIdx;
          const posRange = v.minFret === 0 && v.maxFret === 0 ? 'Open' : \`\${v.minFret}–\${v.maxFret}\`;
          return \`
            <button type="button" class="voicing-card \${isSelected ? 'is-selected' : ''}" data-h-action="selectVoicing" data-idx="\${origIdx}">
              <div class="voicing-card-top">
                <span class="voicing-pos">#\${origIdx + 1} · \${posRange}</span>
                <span class="voicing-bass">\${escapeHtml(t(state.lang, 'voicingBass'))}: \${escapeHtml(v.bassNoteName)} (\${escapeHtml(v.bassInterval)})</span>
              </div>
              <div class="voicing-tab-sig" dir="ltr">\${escapeHtml(v.signature)}</div>
              <div class="voicing-badges">
                \${v.hasOpenString ? \`<span class="micro-badge open">\${escapeHtml(t(state.lang, 'voicingOpenTag'))}</span>\` : ''}
                \${v.hasMicrotone ? \`<span class="micro-badge micro">\${escapeHtml(t(state.lang, 'voicingMicroTag'))}</span>\` : ''}
              </div>
            </button>
          \`;
        }).join('')}
      </div>
    \`;

  container.innerHTML = \`
    <div class="panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>\${escapeHtml(t(state.lang, 'harmonyTitle'))}</span>
        <div class="pill-row">
          <button type="button" class="btn-mini \${state.harmonyMode === 'builder' ? 'active-mini' : ''}" id="btnHarmonyBuilderTab" data-h-action="harmonyMode" data-val="builder">\${iconSvg('sliders', 13)} \${isEn ? 'Chord Builder' : 'Construtor'}</button>
          <button type="button" class="btn-mini \${state.harmonyMode === 'catalog' ? 'active-mini' : ''}" data-h-action="harmonyMode" data-val="catalog">\${escapeHtml(t(state.lang, 'harmonyModeCatalog'))}</button>
          <button type="button" class="btn-mini \${state.harmonyMode === 'custom' ? 'active-mini' : ''}" data-h-action="harmonyMode" data-val="custom">\${escapeHtml(t(state.lang, 'harmonyModeCustom'))}</button>
        </div>
      </div>

      <div class="tag-list">
        <span class="soft-tag" dir="ltr">\${activeIntervalsQ.map((iv) => intervalQToLabel(iv)).join(' · ')}</span>
        \${vecBadge}
        <span class="soft-tag">\${state.computedVoicings.length} \${escapeHtml(t(state.lang, 'voicingsFound'))}</span>
      </div>

      \${modeSelectorHtml}
      \${compatHtml}

      <div class="harmony-action-bar" style="justify-content:space-between;flex-wrap:wrap">
        <div class="pill-row">
          <button type="button" class="btn-primary" data-h-action="strum" \${activeVoicing ? '' : 'disabled'}>▶ \${escapeHtml(t(state.lang, 'btnStrum'))}</button>
          <button type="button" class="btn-mini" data-h-action="arpeggiate" \${activeVoicing ? '' : 'disabled'}>\${iconSvg('note', 13)} \${escapeHtml(t(state.lang, 'btnArpeggiate'))}</button>
          <button type="button" class="btn-mini \${state.voicingOverlayOn ? 'active-mini' : ''}" data-h-action="toggleOverlay">\${iconSvg('fretboard', 13)} \${escapeHtml(t(state.lang, 'btnToggleOverlay'))}</button>
        </div>
        <div class="pill-row">
          \${[
            { id: 'all', pt: 'Todos', en: 'All' },
            { id: 'open', pt: 'Soltas', en: 'Open' },
            { id: 'low', pt: '0–6', en: '0–6' },
            { id: 'mid', pt: '4–11', en: '4–11' },
            { id: 'high', pt: '8+', en: '8+' }
          ].map((f) => \`
            <button type="button" class="btn-mini \${builderUi.voicingFilter === f.id ? 'active-mini' : ''}" data-h-action="voicingFilter" data-val="\${f.id}">\${isEn ? f.en : f.pt}</button>
          \`).join('')}
        </div>
      </div>

      \${voicingsHtml}
    </div>
  \`;

  const selChord = container.querySelector('#selChord');
  if (selChord) {
    selChord.addEventListener('change', (e) => {
      setState({ chordId: /** @type {HTMLSelectElement} */ (e.target).value, selectedVoicingIdx: 0, voicingOverlayOn: true });
    });
  }

  container.onclick = (e) => {
    const btn = e.target instanceof Element ? e.target.closest('button[data-h-action]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-h-action');
    const st = getState();

    const applyRecipe = () => {
      const next = buildChordRecipe(builderUi);
      setState({
        harmonyMode: 'builder',
        customSetIntervalsQ: next.intervalsQ,
        selectedVoicingIdx: 0,
        voicingOverlayOn: true
      });
    };

    if (act === 'harmonyMode') {
      const nextMode = btn.getAttribute('data-val');
      if (nextMode === 'builder') {
        applyRecipe();
      } else {
        setState({ harmonyMode: nextMode, selectedVoicingIdx: 0 });
      }
    } else if (act === 'setQuality') {
      builderUi.qualityId = btn.getAttribute('data-val') || 'maj';
      applyRecipe();
    } else if (act === 'setSeventh') {
      builderUi.seventhId = btn.getAttribute('data-val') || 'none';
      applyRecipe();
    } else if (act === 'toggleExt') {
      const extId = btn.getAttribute('data-val') || '';
      builderUi.extensions = builderUi.extensions.includes(extId)
        ? builderUi.extensions.filter((x) => x !== extId)
        : [...builderUi.extensions, extId];
      applyRecipe();
    } else if (act === 'applyBuilderToNeck') {
      applyRecipe();
      const v = getActiveVoicing();
      if (v) synthEngine.strumVoicing(v);
    } else if (act === 'voicingFilter') {
      builderUi.voicingFilter = /** @type {any} */ (btn.getAttribute('data-val') || 'all');
      renderHarmonyView(st);
    } else if (act === 'loadCompatScale') {
      setState({
        scaleId: btn.getAttribute('data-scale'),
        customScaleIntervalsQ: null,
        fretDisplayMode: st.fretDisplayMode === 'clean' ? 'octave' : st.fretDisplayMode,
        inspectedNote: null
      });
    } else if (act === 'selectVoicing') {
      const idx = Number(btn.getAttribute('data-idx'));
      const chosen = st.computedVoicings[idx];
      setState({ selectedVoicingIdx: idx, voicingOverlayOn: true });
      if (chosen) synthEngine.strumVoicing(chosen);
    } else if (act === 'strum') {
      const v = getActiveVoicing();
      if (v) synthEngine.strumVoicing(v);
    } else if (act === 'arpeggiate') {
      const v = getActiveVoicing();
      if (v) synthEngine.arpeggiateVoicing(v);
    } else if (act === 'toggleOverlay') {
      setState({ voicingOverlayOn: !st.voicingOverlayOn });
    } else if (act === 'toggleCustomQ') {
      const q = Number(btn.getAttribute('data-q'));
      if (q === 0) return;
      const exists = st.customSetIntervalsQ.includes(q);
      const next = exists
        ? st.customSetIntervalsQ.filter((x) => x !== q)
        : [...st.customSetIntervalsQ, q].sort((a, b) => a - b);
      if (next.length >= 2) {
        synthEngine.pluckQ(96 + mod24(st.rootQ + q), { duration: 1.1, velocity: 0.3 });
        setState({ customSetIntervalsQ: next, selectedVoicingIdx: 0 });
      }
    } else if (act === 'resetCustomSet') {
      setState({ customSetIntervalsQ: [0, 2, 12], selectedVoicingIdx: 0 });
    } else if (act === 'projectCustomToScale') {
      setState({ customScaleIntervalsQ: [...st.customSetIntervalsQ] });
    }
  };
}
`,
  'ATUALIZAR'
);

// =========================================================================
// 7. PATCH: js/state/store.js (fingeringSystem, fingeringShapeIdx + harmonyMode !== 'catalog')
// =========================================================================
{
  const relPath = 'js/state/store.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('fingeringSystem:')) {
      const target = '  fretWindowSpan: (hashPayload && Number.isInteger(hashPayload.fl)) ? Math.max(4, Math.min(7, hashPayload.fl)) : 5,';
      if (!src.includes(target)) {
        preflightErrors.push('[js/state/store.js] fretWindowSpan não localizado');
      } else {
        src = src.replace(
          target,
          target + "\n  fingeringSystem: 'none', // 'none' | '3nps' | 'caged'\n  fingeringShapeIdx: 0,"
        );
      }
    }

    // Permite que tanto 'custom' quanto 'builder' alimentem generateVoicings via customSetIntervalsQ
    const fnIdx = src.indexOf('export function getActiveChordIntervalsQ()');
    if (fnIdx !== -1) {
      const openB = src.indexOf('{', fnIdx);
      const endB = findMatchingBraceEnd(src, openB);
      if (endB !== -1) {
        const replacement = `export function getActiveChordIntervalsQ() {
  if (state.harmonyMode !== 'catalog') {
    return state.customSetIntervalsQ;
  }
  return getActiveChord().intervalsQ;
}`;
        src = src.slice(0, fnIdx) + replacement + src.slice(endB);
      }
    }

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 8. PATCH: js/views/fretboardView.js (Projeção 3NPS & CAGED no Braço SVG)
// =========================================================================
{
  const relPath = 'js/views/fretboardView.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('./fingeringSystems.js')) {
      src = src.replace(
        "import { computeNoteGeometry, getNoteVisualTier, resolveFretDisplayPatch } from '../core/fretClarity.js';",
        "import { computeNoteGeometry, getNoteVisualTier, resolveFretDisplayPatch } from '../core/fretClarity.js';\n" +
        "import { compute3npsPattern, computeCagedPattern } from '../core/fingeringSystems.js';"
      );
    }

    const outWinTarget = 'const outsideWin = state.fretWindowOn && (fretNum < winMin || fretNum > winMax);';
    if (!src.includes('activeFingeringSet')) {
      if (!src.includes(outWinTarget)) {
        preflightErrors.push('[js/views/fretboardView.js] outsideWin não encontrado');
      } else {
        // Calcula activeFingeringSet logo antes do bloco de renderização do braço
        const artAnchor = 'const artFormId =';
        if (!src.includes(artAnchor)) {
          preflightErrors.push('[js/views/fretboardView.js] artFormId não encontrado');
        } else {
          src = src.replace(
            artAnchor,
            "const activeFingeringData = state.fingeringSystem === '3nps'\n" +
            '    ? compute3npsPattern({ stringsQ: state.customStringsQ, rootQ: state.rootQ, intervalsQ: scale.intervalsQ, shapeIdx: state.fingeringShapeIdx || 0, maxFret: maxFrets })\n' +
            "    : (state.fingeringSystem === 'caged'\n" +
            '      ? computeCagedPattern({ stringsQ: state.customStringsQ, rootQ: state.rootQ, intervalsQ: scale.intervalsQ, shapeIdx: state.fingeringShapeIdx || 0, maxFret: maxFrets })\n' +
            '      : null);\n' +
            '  const activeFingeringSet = activeFingeringData ? activeFingeringData.keys : null;\n  ' +
            artAnchor
          );
          src = src.replace(
            outWinTarget,
            'const outsideFingering = activeFingeringSet ? !activeFingeringSet.has(`${strIdx}:${stepQ}`) : false;\n        const outsideWin = (state.fretWindowOn && (fretNum < winMin || fretNum > winMax)) || outsideFingering;'
          );
        }
      }
    }

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 9. PATCH: js/views/atelierChromeView.js (Switch Posições | 3NPS | CAGED + Botão REC / Gravador de Riffs)
// =========================================================================
{
  const relPath = 'js/views/atelierChromeView.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('./riffRecorderView.js')) {
      src = src.replace(
        "import { setSetlistDrawerOpen } from './stageSetlistView.js';",
        "import { setSetlistDrawerOpen } from './stageSetlistView.js';\n" +
        "import { CAGED_FORMS } from '../core/fingeringSystems.js';\n" +
        "import { isRiffRecorderOpen, setRiffRecorderOpen } from './riffRecorderView.js';"
      );
    }

    // Adiciona item "Gravador de Riffs & Motivos" em STUDIO_TOOLS_MENU
    if (!src.includes("action: 'riff'")) {
      src = src.replace(
        "{ action: 'setlist', ico: 'guitar', pt: 'Setlist de Palco (Pedal BT)', en: 'Stage Setlist (BT Pedal)' }",
        "{ action: 'riff', ico: 'note', pt: 'Gravador de Riffs & Motivos', en: 'Riff & Motif Recorder' },\n  { action: 'setlist', ico: 'guitar', pt: 'Setlist de Palco (Pedal BT)', en: 'Stage Setlist (BT Pedal)' }"
      );
    }

    // Atualiza faixa #atelierPosStrip para suportar Posições | 3NPS | CAGED
    const posStart = '  // 2. Chaves de Posição acima do braço';
    const posEnd = '  // 3. Dock Inferior Flutuante';
    const i1 = src.indexOf(posStart);
    const i2 = src.indexOf(posEnd);
    if (i1 !== -1 && i2 !== -1) {
      const newPosBlock = `  // 2. Chaves de Posição + Sistemas 3NPS & CAGED acima do braço
  const posStrip = document.getElementById('atelierPosStrip');
  if (posStrip) {
    const fSys = state.fingeringSystem || 'none';
    const isPos = state.fretWindowOn && fSys === 'none';
    const shapeIdx = Number(state.fingeringShapeIdx || 0);

    let shapePillsHtml = '';
    if (fSys === '3nps') {
      const count = Math.max(3, Math.min(8, scale.intervalsQ.length));
      shapePillsHtml = Array.from({ length: count }, (_, idx) => \`
        <button type="button" class="atelier-pos-pill \${shapeIdx % count === idx ? 'is-active' : ''}" data-fing-shape="\${idx}">3NPS · P\${idx + 1}</button>
      \`).join('');
    } else if (fSys === 'caged') {
      shapePillsHtml = CAGED_FORMS.map((letter, idx) => \`
        <button type="button" class="atelier-pos-pill \${shapeIdx % 5 === idx ? 'is-active' : ''}" data-fing-shape="\${idx}">CAGED · \${letter}</button>
      \`).join('');
    } else {
      shapePillsHtml = POSITION_PRESETS.map((p) => {
        const active = isPos && state.fretWindowStart === p.start;
        return \`<button type="button" class="atelier-pos-pill \${active ? 'is-active' : ''}" data-pos-id="\${p.id}" data-start="\${p.start}" data-span="\${p.span}">\${isEn ? p.labelEn : p.labelPt}</button>\`;
      }).join('');
    }

    posStrip.innerHTML = \`
      <div class="atelier-sys-switch" role="group" aria-label="Sistema de Digitação">
        <button type="button" class="atelier-sys-btn \${fSys === 'none' ? 'is-active' : ''}" data-fing-sys="none">\${isEn ? 'Positions' : 'Posições'}</button>
        <button type="button" class="atelier-sys-btn \${fSys === '3nps' ? 'is-active' : ''}" id="btnSys3nps" data-fing-sys="3nps">3NPS</button>
        <button type="button" class="atelier-sys-btn \${fSys === 'caged' ? 'is-active' : ''}" id="btnSysCaged" data-fing-sys="caged">CAGED</button>
      </div>
      \${shapePillsHtml}
      <button type="button" class="atelier-pos-play" id="btnAtelierPosPlay" title="\${isEn ? 'Play Scale' : 'Tocar Escala'}" aria-label="Play Scale">\${state.isPlayingScale ? '■' : '▶'}</button>
    \`;

    if (!posStrip.dataset.bound) {
      posStrip.dataset.bound = '1';
      posStrip.addEventListener('click', (ev) => {
        const target = ev.target instanceof Element ? ev.target : null;
        if (!target) return;
        const playBtn = target.closest('#btnAtelierPosPlay');
        if (playBtn) {
          toggleScalePlayback(getState());
          return;
        }
        const sysBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-fing-sys]'));
        if (sysBtn) {
          const nextSys = sysBtn.dataset.fingSys || 'none';
          const st = getState();
          if (nextSys === 'none') {
            setState({ fingeringSystem: 'none' });
          } else {
            setState({
              fingeringSystem: nextSys,
              fingeringShapeIdx: 0,
              fretDisplayMode: st.fretDisplayMode === 'clean' ? 'full' : (nextSys === '3nps' ? 'full' : 'octave'),
              fretWindowOn: false,
              fretZoomOverride: nextSys === '3nps' ? 22 : 12
            });
          }
          return;
        }
        const shapeBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-fing-shape]'));
        if (shapeBtn) {
          const idx = Number(shapeBtn.dataset.fingShape) || 0;
          setState({ fingeringShapeIdx: idx });
          return;
        }
        const posBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-pos-id]'));
        if (!posBtn) return;
        const start = Number(posBtn.dataset.start) || 0;
        const span = Number(posBtn.dataset.span) || 5;
        const zoomNeeded = start + span > 12 ? 22 : 12;
        setState({
          fingeringSystem: 'none',
          fretDisplayMode: 'position',
          fretWindowOn: true,
          fretWindowStart: start,
          fretWindowSpan: span,
          fretZoomOverride: zoomNeeded
        });
      });
    }
  }

`;
      src = src.slice(0, i1) + newPosBlock + src.slice(i2);
    }

    // Adiciona chip rápido REC (Gravador de Riffs) na faixa de Clareza + ação 'riff'
    if (!src.includes('data-dock-act="toggleRiff"')) {
      src = src.replace(
        '<button type="button" class="atelier-clarity-chip ${state.notationOpen ? \'is-active\' : \'\'}" data-dock-act="toggleNotation">${iconSvg(\'staff\', 13)} ${isEn ? \'Staff\' : \'Pauta\'}</button>',
        '<button type="button" class="atelier-clarity-chip ${state.notationOpen ? \'is-active\' : \'\'}" data-dock-act="toggleNotation">${iconSvg(\'staff\', 13)} ${isEn ? \'Staff\' : \'Pauta\'}</button>\n' +
        '        <button type="button" class="atelier-clarity-chip ${isRiffRecorderOpen() ? \'is-active\' : \'\'}" id="btnClarityRiff" data-dock-act="toggleRiff">${iconSvg(\'note\', 13)} ${isEn ? \'Riff Rec\' : \'Riffs\'}</button>'
      );
      src = src.replace(
        "} else if (act === 'setlist') {\n          toolsMenuOpen = false;\n          setSetlistDrawerOpen(true);\n          renderAtelierChrome(getState());",
        "} else if (act === 'riff' || act === 'toggleRiff') {\n          toolsMenuOpen = false;\n          setRiffRecorderOpen(!isRiffRecorderOpen());\n          renderAtelierChrome(getState());\n        } else if (act === 'setlist') {\n          toolsMenuOpen = false;\n          setSetlistDrawerOpen(true);\n          renderAtelierChrome(getState());"
      );
    }

    // Ao clicar em Clareza (Livre/Posição/0-12/0-22), desativa 3NPS/CAGED p/ evitar filtro escondido
    src = src.replace(
      'setState(resolveFretDisplayPatch(clarityBtn.dataset.clarity, st));',
      "setState({ ...resolveFretDisplayPatch(clarityBtn.dataset.clarity, st), fingeringSystem: 'none' });"
    );

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 10. PATCH: index.html & js/main.js (Montagem do #riffRecorderDock + Comparador A vs. B)
// =========================================================================
{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('id="riffRecorderDock"')) {
      src = src.replace(
        '<section id="atelierBottomDock"',
        '<section id="riffRecorderDock" class="riff-recorder-dock" aria-label="Gravador de Riffs" hidden></section>\n      <section id="atelierBottomDock"'
      );
    }
    src = src.replace(
      /<span class="mono-tag">v10\.6\.0[^<]*<\/span>/,
      '<span class="mono-tag">v10.7.0 · Sayr FretLab · Chord Builder · Modal Diff A/B · Riff Recorder · 3NPS/CAGED</span>'
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/main.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('./views/modalDiffView.js')) {
      src = src.replace(
        "import { renderAtelierChrome } from './views/atelierChromeView.js';",
        "import { renderAtelierChrome } from './views/atelierChromeView.js';\n" +
        "import { renderModalComparatorCard } from './views/modalDiffView.js';\n" +
        "import { onPhraseEventsUpdated, renderRiffRecorderDock } from './views/riffRecorderView.js';"
      );
    }
    // Chama renderModalComparatorCard sempre junto com renderPolarAstrolabeSection
    if (!src.includes('renderModalComparatorCard(')) {
      src = src.replace(/([ \t]*)renderPolarAstrolabeSection\(([^)]+)\);/g, '$1renderPolarAstrolabeSection($2);\n$1renderModalComparatorCard($2);');
    }
    // Chama onPhraseEventsUpdated + renderRiffRecorderDock no renderAll
    if (!src.includes('onPhraseEventsUpdated(')) {
      src = src.replace(
        'function renderAll(state, patch = null) {',
        'function renderAll(state, patch = null) {\n  onPhraseEventsUpdated(state);'
      );
      src = src.replace(
        'renderNotationPanel(state);',
        'renderRiffRecorderDock(state);\n  renderNotationPanel(state);'
      );
    }
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 11. CSS ATELIER DOS 4 NOVOS RECURSOS: styles/atelier.css
// =========================================================================
{
  const relPath = 'styles/atelier.css';
  let src = readText(relPath);
  if (src) {
    const MARKER = '/* === SAYR_STAGE2_CREATIVE_TOOLS_V107 === */';
    const base = src.includes(MARKER) ? src.slice(0, src.indexOf(MARKER)).trimEnd() : src.trimEnd();

    const stage2Css = `

${MARKER}
/* Switch Posições | 3NPS | CAGED acima do braço */
.atelier-sys-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bg-elevated) 78%, transparent);
  border: 1px solid var(--border-subtle);
}

.atelier-sys-btn {
  padding: 4px 11px;
  border-radius: 999px !important;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.atelier-sys-btn.is-active {
  background: color-mix(in srgb, var(--accent-gold) 18%, var(--bg-panel));
  border-color: var(--accent-gold);
  color: var(--text-primary);
}

/* Construtor Interativo de Acordes */
.at-cb-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  margin-bottom: 14px;
  border-radius: 18px;
  background: color-mix(in srgb, var(--bg-control) 52%, transparent);
  border: 1px solid var(--border-subtle);
}

.at-cb-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.at-cb-symbol {
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 1.85rem;
  font-weight: 700;
  line-height: 1.05;
  color: var(--accent-gold);
}

.at-cb-notes {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.at-cb-rows {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.at-cb-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.at-compat-strip {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 12px 14px;
  margin-bottom: 12px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--bg-control) 44%, transparent);
  border: 1px solid var(--border-subtle);
}

/* Comparador Modal A vs. B */
.at-diff-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 15px 18px;
  margin-bottom: 16px;
  border-radius: 18px;
  background: color-mix(in srgb, var(--bg-control) 52%, transparent);
  border: 1px solid var(--border-subtle);
}

.at-diff-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.at-diff-selectors {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
  gap: 10px 14px;
  align-items: center;
}

.at-diff-side,
.at-diff-side-b {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.at-diff-static-name {
  font-weight: 700;
  font-size: 0.86rem;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.at-diff-root-sel {
  width: 96px !important;
  flex-shrink: 0;
}

.at-diff-badge {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  font-weight: 800;
  flex-shrink: 0;
}

.at-diff-badge.is-a,
.at-diff-pill.is-a,
.at-diff-cell.is-a {
  background: color-mix(in srgb, var(--accent-gold) 24%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent-gold) 65%, transparent);
  color: var(--text-primary);
}

.at-diff-badge.is-b,
.at-diff-pill.is-b,
.at-diff-cell.is-b {
  background: color-mix(in srgb, var(--accent-compare, #8b5cf6) 24%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent-compare, #8b5cf6) 65%, transparent);
  color: var(--text-primary);
}

.at-diff-pill.is-shared,
.at-diff-cell.is-shared {
  background: color-mix(in srgb, #2fa872 22%, transparent);
  border: 1px solid color-mix(in srgb, #2fa872 58%, transparent);
  color: var(--text-primary);
}

.at-diff-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.at-diff-cell {
  min-width: 34px;
  padding: 5px 6px;
  border-radius: 999px;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
}

.at-diff-cell.is-empty {
  border: 1px solid transparent;
  color: var(--text-muted);
  opacity: 0.42;
}

.at-diff-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.at-diff-legend,
.at-diff-shifts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.at-diff-pill,
.at-diff-shift-chip {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.73rem;
  font-weight: 600;
}

.at-diff-shift-chip {
  background: color-mix(in srgb, var(--bg-panel) 78%, transparent);
  border: 1px solid var(--border-subtle);
  font-family: var(--font-mono);
}

.at-diff-shift-chip strong {
  color: var(--accent-gold);
}

/* Gravador Rápido de Riffs & Motivos */
.riff-recorder-dock:not([hidden]) {
  max-width: 1040px;
  width: 100%;
  margin: 6px auto 2px;
  padding: 12px 16px;
  border-radius: 22px;
  background: color-mix(in srgb, var(--bg-elevated) 88%, transparent);
  border: 1px solid var(--border-strong);
  box-shadow: 0 16px 38px -14px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(20px);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.at-riff-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.at-riff-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 1.08rem;
}

.at-riff-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.at-riff-controls .is-recording {
  background: rgba(214, 58, 58, 0.24) !important;
  border-color: rgba(235, 92, 92, 0.78) !important;
  color: var(--text-primary) !important;
}

.at-riff-bpm {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  font-size: 0.72rem;
  font-family: var(--font-mono);
}

.at-riff-bpm input[type="range"] {
  width: 68px;
  accent-color: var(--accent-gold);
}

.at-riff-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.at-riff-step {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  min-width: 48px;
  padding: 5px 9px;
  border-radius: 12px !important;
  border: 1px solid var(--border-subtle);
  background: color-mix(in srgb, var(--bg-panel) 78%, transparent);
  color: var(--text-primary);
  cursor: pointer;
}

.at-riff-step strong {
  font-size: 0.8rem;
}

.at-riff-step small {
  font-size: 0.66rem;
  font-family: var(--font-mono);
  color: var(--text-muted);
}

.at-riff-step.is-playing {
  border-color: var(--accent-gold);
  background: color-mix(in srgb, var(--accent-gold) 24%, var(--bg-panel));
}

@media (max-width: 780px) {
  .at-diff-selectors {
    grid-template-columns: 1fr;
  }
}
`;
    planWrite(relPath, base + stage2Css, 'PATCH');
  }
}

// =========================================================================
// 12. ATUALIZAR package.json, sw.js, scripts/check.mjs & scripts/smoke-browser.mjs
// =========================================================================
{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.version = '10.7.0';
    pkg.description =
      'Sayr FretLab — Atelier Edition (v10.7.0: Interactive Chord Builder, Modal Comparator A vs. B, Riff Recorder with MIDI/MusicXML & 3NPS/CAGED Fingerings)';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v10.7.0';");
    const newAssets = [
      "  './js/core/chordBuilderEngine.js',",
      "  './js/core/modalDiffEngine.js',",
      "  './js/core/fingeringSystems.js',",
      "  './js/views/modalDiffView.js',",
      "  './js/views/riffRecorderView.js',"
    ];
    for (const entry of newAssets) {
      if (!src.includes(entry.trim())) {
        src = src.replace("  './js/core/uiIcons.js',", "  './js/core/uiIcons.js',\n" + entry);
      }
    }
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("from '../js/core/chordBuilderEngine.js'")) {
      src = src.replace(
        "import { UI_ICONS, iconSvg } from '../js/core/uiIcons.js';",
        "import { UI_ICONS, iconSvg } from '../js/core/uiIcons.js';\n" +
        "import { buildChordRecipe, findCompatibleScales } from '../js/core/chordBuilderEngine.js';\n" +
        "import { computeModalDiff24 } from '../js/core/modalDiffEngine.js';\n" +
        "import { compute3npsPattern, computeCagedPattern } from '../js/core/fingeringSystems.js';"
      );
    }
    for (const modPath of [
      "'js/core/chordBuilderEngine.js'",
      "'js/core/modalDiffEngine.js'",
      "'js/core/fingeringSystems.js'",
      "'js/views/modalDiffView.js'",
      "'js/views/riffRecorderView.js'"
    ]) {
      if (!src.includes(modPath)) {
        src = src.replace("  'js/core/uiIcons.js',", `  'js/core/uiIcons.js',\n  ${modPath},`);
      }
    }
    if (!src.includes('5r. Unit-test v10.7')) {
      src = src.replace(
        '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk',
        "// 5r. Unit-test v10.7 Stage 2 Creative Guitar Tools (Chord Builder, Modal Diff A/B, 3NPS/CAGED)\n" +
        "const min9 = buildChordRecipe({ qualityId: 'min', seventhId: 'b7', extensions: ['9'] });\n" +
        "if (min9.intervalsQ.length !== 5 || min9.symbol !== 'm7(9)') fail(`Unexpected m7(9) recipe: ${JSON.stringify(min9)}`);\n" +
        "const compat = findCompatibleScales(0, min9.intervalsQ, DB.scales, 6);\n" +
        "if (compat.length < 2) fail('Expected >= 2 compatible scales for m7(9)');\n" +
        "const scMajor = DB.scales.find((s) => s.id === 'ionian') || DB.scales[0];\n" +
        "const scDorian = DB.scales.find((s) => s.id === 'dorian') || DB.scales[1];\n" +
        "const diffRes = computeModalDiff24({ rootA: 0, scaleA: scMajor, rootB: 0, scaleB: scDorian });\n" +
        "if (diffRes.sharedPcs.length < 4 || diffRes.shifts.length < 1) fail(`Unexpected modal diff: ${JSON.stringify(diffRes)}`);\n" +
        "const pat3nps6 = compute3npsPattern({ stringsQ: DB.tunings[0].stringsQ, rootQ: 0, intervalsQ: scMajor.intervalsQ, shapeIdx: 0 });\n" +
        "if (pat3nps6.notesCount !== 18) fail(`Expected 18 notes for 6-string 3NPS, got ${pat3nps6.notesCount}`);\n" +
        "const tun8 = DB.tunings.find((x) => x.stringsQ.length === 8);\n" +
        "const pat3nps8 = compute3npsPattern({ stringsQ: tun8.stringsQ, rootQ: 0, intervalsQ: scMajor.intervalsQ, shapeIdx: 0 });\n" +
        "if (pat3nps8.notesCount !== 24) fail(`Expected 24 notes for 8-string 3NPS, got ${pat3nps8.notesCount}`);\n" +
        "const patCaged = computeCagedPattern({ stringsQ: DB.tunings[0].stringsQ, rootQ: 0, intervalsQ: scMajor.intervalsQ, shapeIdx: 3 });\n" +
        "if (patCaged.formId !== 'E' || patCaged.notesCount < 8) fail(`Unexpected CAGED E pattern: ${JSON.stringify(patCaged)}`);\n" +
        "ok(`Unit-tested v10.7 Stage 2 Tools (m7(9) -> ${compat.length} scales, Modal Diff shifts=${diffRes.shifts.length}, 3NPS 6c=18 / 8c=24 & CAGED=${patCaged.notesCount} notes)`);\n\n" +
        '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk'
      );
    }
    src = src.replace(
      "console.log('\\nAll Sayr FretLab v10.6 Faceted Jewels, Independent Forms & Atelier Tools checks passed.');",
      "console.log('\\nAll Sayr FretLab v10.7 Stage 2 Creative Guitar Tools checks passed.');"
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/smoke-browser.mjs';
  let src = readText(relPath);
  if (src && !src.includes('stage2Check.riffCaptured')) {
    const anchor = '    // 3. Command Palette (Cmd+K) & Esc';
    if (src.includes(anchor)) {
      const step2K = `    // 2K. Validação v10.7 (Etapa 2): 3NPS/CAGED, Construtor de Acordes, Comparador A vs. B & Gravador de Riffs
    const stage2Check = await cdp.evalJs(\`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));

      // 1) 3NPS & CAGED acima do braço
      document.getElementById('btnSys3nps')?.click();
      await wait(140);
      const npsPills = document.querySelectorAll('#atelierPosStrip button[data-fing-shape]').length;
      document.getElementById('btnSysCaged')?.click();
      await wait(140);
      const cagedPills = document.querySelectorAll('#atelierPosStrip button[data-fing-shape]').length;
      document.querySelector('#atelierPosStrip button[data-fing-sys="none"]')?.click();
      await wait(100);

      // 2) Comparador Modal A vs. B na Roda Harmônica 360°
      document.querySelector('#atelierBottomDock button[data-dock-tab="radar"]')?.click();
      await wait(160);
      const hasDiffCard = Boolean(document.getElementById('modalDiffComparatorCard'));
      document.getElementById('btnDiffProjectNeck')?.click();
      await wait(120);
      const diffCells = document.querySelectorAll('#modalDiffComparatorCard .at-diff-cell').length;

      // 3) Construtor Interativo de Acordes em Ferramentas -> Harmonia
      document.getElementById('btnAtelierTools')?.click();
      await wait(110);
      document.querySelector('#atelierToolsPopover button[data-dock-tab="harmony"]')?.click();
      await wait(160);
      document.getElementById('btnHarmonyBuilderTab')?.click();
      await wait(160);
      const hasBuilderBox = Boolean(document.getElementById('chordBuilderBox'));
      const builderCompatCount = document.querySelectorAll('#tabHarmony button[data-h-action="loadCompatScale"]').length;

      // Recolhe o Dock
      document.getElementById('btnDockExpand')?.click();
      await wait(100);

      // 4) Gravador Rápido de Riffs: abre, ativa REC, clica 2 notas no braço e verifica captura
      document.getElementById('btnClarityRiff')?.click();
      await wait(120);
      document.getElementById('btnRiffRec')?.click();
      await wait(80);
      const notes = document.querySelectorAll('#fretboardContainer .note-node:not(.is-ghost-node)');
      if (notes[0]) notes[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wait(90);
      if (notes[1]) notes[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wait(120);
      const riffCaptured = document.querySelectorAll('#riffRecorderDock .at-riff-step').length;
      document.querySelector('#riffRecorderDock button[data-riff-act="close"]')?.click();
      await wait(80);

      return { npsPills, cagedPills, hasDiffCard, diffCells, hasBuilderBox, builderCompatCount, riffCaptured };
    })()\`);
    const dump2K = JSON.stringify(stage2Check);
    assert.ok(stage2Check.npsPills >= 5, 'Esperados >= 5 shapes 3NPS: ' + dump2K);
    assert.equal(stage2Check.cagedPills, 5, 'Esperados 5 shapes CAGED (C/A/G/E/D): ' + dump2K);
    assert.equal(stage2Check.hasDiffCard, true, 'Comparador Modal A vs. B ausente na Roda 360°: ' + dump2K);
    assert.ok(stage2Check.diffCells >= 12, 'Mapa 24-TET do Comparador A vs. B incompleto: ' + dump2K);
    assert.equal(stage2Check.hasBuilderBox, true, 'Construtor Interativo de Acordes não montou: ' + dump2K);
    assert.ok(stage2Check.builderCompatCount >= 1, 'Escalas compatíveis ausentes no Construtor: ' + dump2K);
    assert.ok(stage2Check.riffCaptured >= 2, 'Gravador de Riffs não capturou 2 cliques do braço: ' + dump2K);
    console.log(\`[OK] v10.7 Etapa 2: 3NPS (\${stage2Check.npsPills}), CAGED (5), Comparador A/B, Construtor de Acordes (\${stage2Check.builderCompatCount} escalas) e Gravador de Riffs (\${stage2Check.riffCaptured} notas) validados\`);

`;
      src = src.replace(anchor, step2K + anchor);
      planWrite(relPath, src, 'PATCH');
    }
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da v10.7.0 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando v10.7.0 — Etapa 2: Construtor de Acordes, Comparador A/B, Gravador de Riffs & 3NPS/CAGED...\n');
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

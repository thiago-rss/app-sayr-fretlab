// @ts-check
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
        keys.add(`${s}:${stepQ}`);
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
      keys.add(`${s}:${stepQ}`);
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

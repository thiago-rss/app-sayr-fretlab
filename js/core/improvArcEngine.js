// @ts-check
/**
 * improvArcEngine.js — Coach de Improviso Modal em 4 Atos para Guitarra/Baixo (24-TET)
 * Adaptado do taqsimArcEngine.js do App Oud Visualizer.
 */
import { mod24 } from './theory24.js';

export const IMPROV_ACTS = Object.freeze([
  {
    id: 'exposition',
    order: 1,
    namePt: 'Ato 1 · Exposição (Qarar & Jins Base)',
    nameEn: 'Act 1 · Exposition (Tonic & Lower Axis)',
    tipPt: 'Estabeleça a tônica e a nota característica no registro grave/médio com frases curtas e respiração.',
    tipEn: 'Establish the tonic and characteristic degree in the low/mid register using short vocal phrases.'
  },
  {
    id: 'development',
    order: 2,
    namePt: 'Ato 2 · Desenvolvimento (Ghammaz & Pivot)',
    nameEn: 'Act 2 · Development (5th Pivot & Contrast)',
    tipPt: 'Conecte o motivo inicial à 5a ou 4a (Ghammaz), explorando slides horizontais e micro-bends +50c.',
    tipEn: 'Connect your opening motif to the 5th/4th pivot using horizontal slides and +50c micro-bends.'
  },
  {
    id: 'climax',
    order: 3,
    namePt: 'Ato 3 · Clímax (Oitava Superior & Tensão)',
    nameEn: 'Act 3 · Climax (Upper Octave & Peak)',
    tipPt: 'Atinja a oitava superior (Jawab) com maior densidade rítmica ou saltos intervalares antes de preparar o retorno.',
    tipEn: 'Reach the upper octave peak with wider intervallic leaps or rhythmic tension before descending.'
  },
  {
    id: 'resolution',
    order: 4,
    namePt: 'Ato 4 · Resolução (Qafla & Repouso)',
    nameEn: 'Act 4 · Resolution (Cadence & Home)',
    tipPt: 'Desça gradualmente pelos graus de atração da escala e repouse na tônica com vibrato controlado.',
    tipEn: 'Descend through the scale gravity tones and settle onto the tonic with controlled vibrato.'
  }
]);

/**
 * Cria uma sessão interativa do Coach de Improviso Modal em 4 Atos.
 * @param {{ scaleIntervalsQ?: number[], rootQ?: number }} [opts]
 */
export function createImprovArcSession(opts = {}) {
  const rootQ = mod24(Number(opts.rootQ) || 0);
  const intervals = Array.isArray(opts.scaleIntervalsQ) && opts.scaleIntervalsQ.length
    ? opts.scaleIntervalsQ
    : [0, 4, 7, 10, 14, 18, 21];
  const scaleSet = new Set(intervals.map((iv) => mod24(rootQ + iv)));
  const ghammazQ = mod24(rootQ + (intervals.includes(14) ? 14 : (intervals.includes(10) ? 10 : intervals[Math.min(3, intervals.length - 1)])));

  let currentActIdx = 0;
  let totalNotes = 0;
  let inScaleNotes = 0;
  let rootHits = 0;
  let ghammazHits = 0;
  /** @type {Set<number>} */
  const uniquePcs = new Set();

  return {
    getCurrentAct() {
      return IMPROV_ACTS[currentActIdx] || IMPROV_ACTS[0];
    },
    setActIndex(idx) {
      currentActIdx = Math.max(0, Math.min(IMPROV_ACTS.length - 1, Math.trunc(idx)));
      return this.getCurrentAct();
    },
    nextAct() {
      return this.setActIndex(currentActIdx + 1);
    },
    /**
     * Registra uma nota tocada (pcQ 0..23) e atualiza telemetria do arco.
     * @param {number} pcQ
     */
    recordNotePcQ(pcQ) {
      const norm = mod24(pcQ);
      totalNotes += 1;
      uniquePcs.add(norm);
      if (scaleSet.has(norm)) inScaleNotes += 1;
      if (norm === rootQ) rootHits += 1;
      if (norm === ghammazQ) ghammazHits += 1;

      if (currentActIdx === 0 && rootHits >= 2 && uniquePcs.size >= 3) currentActIdx = 1;
      else if (currentActIdx === 1 && ghammazHits >= 2 && uniquePcs.size >= 5) currentActIdx = 2;
      else if (currentActIdx === 2 && totalNotes >= 12) currentActIdx = 3;
      return this.getSummary();
    },
    getSummary() {
      const accuracyPct = totalNotes > 0 ? Math.round((inScaleNotes / totalNotes) * 100) : 100;
      const coveragePct = Math.min(100, Math.round((uniquePcs.size / Math.max(1, scaleSet.size)) * 100));
      return {
        actIndex: currentActIdx,
        act: this.getCurrentAct(),
        totalNotes,
        inScaleNotes,
        accuracyPct,
        coveragePct,
        rootHits,
        ghammazHits
      };
    }
  };
}

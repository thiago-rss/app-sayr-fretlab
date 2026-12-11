// @ts-check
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
      const deltaLabel = absD === 1 ? `${sign}¼t` : `${sign}1st`;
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

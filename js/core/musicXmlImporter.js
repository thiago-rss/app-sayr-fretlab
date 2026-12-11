// @ts-check
/**
 * musicXmlImporter.js — Importador MusicXML 24-TET (<alter> ±0.5) para Sayr FretLab (6/7/8 cordas)
 * Parser puro sem DOM (roda em Browser e Node.js), com guarda anti-payload 512KB e anti-XXE.
 */
import { sanitizeTextField } from './securityGuard.js';
import { mod24 } from './theory24.js';

export const MUSICXML_MAX_BYTES = 512 * 1024;

const STEP_SEMI = Object.freeze({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 });

/**
 * Mapeia um absQ (MIDI*2) para a melhor (guitarStr, fret) dentro de stringsQ (grave -> agudo).
 * @param {number} absQ
 * @param {number[]} stringsQ
 */
function mapAbsQToFretboard(absQ, stringsQ) {
  const arr = Array.isArray(stringsQ) && stringsQ.length ? stringsQ : [80, 90, 100, 110, 118, 128];
  let best = { guitarStr: 1, fret: 0, score: Infinity };
  for (let i = 0; i < arr.length; i += 1) {
    const openQ = Number(arr[i]);
    const diffQ = absQ - openQ;
    if (diffQ < 0 || diffQ > 44) continue; // 0..22 casas
    const fret = diffQ / 2;
    const score = fret + (fret === 0 ? -0.5 : 0);
    if (score < best.score) {
      best = { guitarStr: arr.length - i, fret, score };
    }
  }
  if (!Number.isFinite(best.score)) {
    const lowest = Number(arr[0]);
    const clampedFret = Math.max(0, Math.min(22, Math.round((absQ - lowest) / 2)));
    return { guitarStr: arr.length, fret: clampedFret };
  }
  return { guitarStr: best.guitarStr, fret: best.fret };
}

/**
 * Faz o parse seguro de MusicXML 24-TET e retorna eventos prontos para phraseEvents.
 * @param {string} xmlText
 * @param {number[]} [stringsQ]
 */
export function parseMusicXml24Tet(xmlText, stringsQ = [80, 90, 100, 110, 118, 128]) {
  if (typeof xmlText !== 'string' || !xmlText.trim()) {
    return { ok: false, error: 'EMPTY_XML', title: '', events: [] };
  }
  if (xmlText.length > MUSICXML_MAX_BYTES) {
    return { ok: false, error: 'PAYLOAD_TOO_LARGE', title: '', events: [] };
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xmlText)) {
    return { ok: false, error: 'XXE_BLOCKED', title: '', events: [] };
  }

  const titleMatch = xmlText.match(/<(?:work-title|movement-title)>([\s\S]*?)<\/(?:work-title|movement-title)>/i);
  const title = sanitizeTextField(
    (titleMatch ? titleMatch[1] : 'Imported MusicXML').replace(/<[^>]*>/g, ''),
    72
  ) || 'Imported MusicXML';

  const divMatch = xmlText.match(/<divisions>\s*(\d+(?:\.\d+)?)\s*<\/divisions>/i);
  const divisions = Math.max(1, Number(divMatch?.[1] || 1));

  const noteRegex = /<note\b[^>]*>([\s\S]*?)<\/note>/gi;
  /** @type {Array<{ q: number, absQ: number, guitarStr: number, fret: number, isMicro: boolean, intervalQ: number, kind: string, durationBeats: number }>} */
  const events = [];
  let match;
  while ((match = noteRegex.exec(xmlText)) !== null && events.length < 160) {
    const body = match[1];
    if (/<rest\b/i.test(body)) continue;
    const stepM = body.match(/<step>\s*([A-G])\s*<\/step>/i);
    const octM = body.match(/<octave>\s*(-?\d+)\s*<\/octave>/i);
    if (!stepM || !octM) continue;
    const alterM = body.match(/<alter>\s*(-?\d+(?:\.\d+)?)\s*<\/alter>/i);
    const durM = body.match(/<duration>\s*(\d+(?:\.\d+)?)\s*<\/duration>/i);

    const stepSemi = STEP_SEMI[stepM[1].toUpperCase()];
    const octave = Number(octM[1]);
    const alter = alterM ? Number(alterM[1]) : 0;
    if (!Number.isFinite(stepSemi) || !Number.isFinite(octave) || !Number.isFinite(alter)) continue;

    const midiFloat = (octave + 1) * 12 + stepSemi + alter;
    const absQ = Math.round(midiFloat * 2);
    if (absQ < 24 || absQ > 216) continue;

    const mapped = mapAbsQToFretboard(absQ, stringsQ);
    const durationBeats = durM ? Math.max(0.25, Math.min(8, Number(durM[1]) / divisions)) : 1;
    events.push({
      q: absQ,
      absQ,
      guitarStr: mapped.guitarStr,
      fret: mapped.fret,
      isMicro: Math.abs(absQ % 2) === 1,
      intervalQ: mod24(absQ),
      kind: 'note',
      durationBeats
    });
  }

  if (!events.length) {
    return { ok: false, error: 'NO_NOTES_FOUND', title, events: [] };
  }
  return { ok: true, error: null, title, events };
}

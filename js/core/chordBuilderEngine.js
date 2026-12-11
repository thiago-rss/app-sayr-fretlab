// @ts-check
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
  const extPart = extSyms.length ? `(${extSyms.join(',')})` : '';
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

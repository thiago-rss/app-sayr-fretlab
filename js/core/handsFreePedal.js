// @ts-check
/**
 * handsFreePedal.js — Mapeador de Pedal Mãos-Livres (Web MIDI CC/PC/Note + Bluetooth HID)
 * Portado do App Oud Visualizer e adaptado para os comandos do Sayr FretLab.
 */
import { safeParseUntrustedJson } from './securityGuard.js';

export const PEDAL_STORAGE_KEY = 'sayr_fretlab_pedal_v1';

export const PEDAL_ACTIONS = Object.freeze([
  { id: 'nextSetlist', labelPt: 'Próximo item do Setlist', labelEn: 'Next Setlist Item' },
  { id: 'prevSetlist', labelPt: 'Item anterior do Setlist', labelEn: 'Previous Setlist Item' },
  { id: 'toggleVamp', labelPt: 'Iniciar / Parar Vamp Modal', labelEn: 'Start / Stop Modal Vamp' },
  { id: 'toggleRhythm', labelPt: 'Iniciar / Parar Ritmo', labelEn: 'Start / Stop Rhythm' },
  { id: 'toggleScale', labelPt: 'Tocar / Parar Escala', labelEn: 'Play / Stop Scale' },
  { id: 'toggleZen', labelPt: 'Alternar Modo Imersivo (Zen)', labelEn: 'Toggle Immersive Zen Mode' }
]);

export const DEFAULT_PEDAL_CONFIG = Object.freeze({
  enabled: true,
  keyBindings: Object.freeze({
    PageDown: 'nextSetlist',
    PageUp: 'prevSetlist',
    F13: 'toggleVamp',
    F14: 'toggleRhythm'
  }),
  midiBindings: Object.freeze({
    'CC:64': 'toggleVamp',
    'CC:67': 'toggleRhythm',
    'PC:0': 'prevSetlist',
    'PC:1': 'nextSetlist'
  })
});

export function loadPedalConfig() {
  try {
    if (typeof localStorage === 'undefined') {
      return {
        enabled: DEFAULT_PEDAL_CONFIG.enabled,
        keyBindings: { ...DEFAULT_PEDAL_CONFIG.keyBindings },
        midiBindings: { ...DEFAULT_PEDAL_CONFIG.midiBindings }
      };
    }
    const raw = localStorage.getItem(PEDAL_STORAGE_KEY);
    const parsed = raw ? safeParseUntrustedJson(raw, { fallback: null }) : null;
    if (!parsed || typeof parsed !== 'object') {
      return {
        enabled: DEFAULT_PEDAL_CONFIG.enabled,
        keyBindings: { ...DEFAULT_PEDAL_CONFIG.keyBindings },
        midiBindings: { ...DEFAULT_PEDAL_CONFIG.midiBindings }
      };
    }
    return {
      enabled: parsed.enabled !== false,
      keyBindings: { ...DEFAULT_PEDAL_CONFIG.keyBindings, ...(parsed.keyBindings || {}) },
      midiBindings: { ...DEFAULT_PEDAL_CONFIG.midiBindings, ...(parsed.midiBindings || {}) }
    };
  } catch {
    return {
      enabled: true,
      keyBindings: { ...DEFAULT_PEDAL_CONFIG.keyBindings },
      midiBindings: { ...DEFAULT_PEDAL_CONFIG.midiBindings }
    };
  }
}

export function savePedalConfig(cfg) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PEDAL_STORAGE_KEY, JSON.stringify(cfg));
  } catch {}
}

/**
 * Converte bytes brutos de uma mensagem Web MIDI em token de pedal, filtrando releases.
 * @param {Uint8Array | number[]} data
 * @returns {string | null}
 */
export function parseMidiPedalToken(data) {
  if (!data || data.length < 2) return null;
  const status = data[0] & 0xf0;
  const d1 = data[1] & 0x7f;
  const d2 = data.length > 2 ? (data[2] & 0x7f) : 127;

  if (status === 0xb0) {
    if (d2 < 64) return null; // ignora release do pedal CC
    return `CC:${d1}`;
  }
  if (status === 0xc0) {
    return `PC:${d1}`;
  }
  if (status === 0x90) {
    if (d2 === 0) return null; // NoteOn vel 0 = release
    return `NOTE:${d1}`;
  }
  return null;
}

/**
 * Resolve a ação mapeada para um evento MIDI ou tecla HID.
 * @param {string | null} token
 * @param {'midi'|'key'} source
 * @param {ReturnType<typeof loadPedalConfig>} cfg
 */
export function resolvePedalAction(token, source, cfg) {
  if (!token || !cfg || !cfg.enabled) return null;
  const table = source === 'midi' ? cfg.midiBindings : cfg.keyBindings;
  const action = table?.[token] || null;
  return PEDAL_ACTIONS.some((a) => a.id === action) ? action : null;
}

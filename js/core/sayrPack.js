// @ts-check
/**
 * sayrPack.js — Portable Sayr Audio Labs Bundle (.sayrpack · sayrpack/v1)
 * Compatible with legacy string-atlas JSON backups and cross-app .sayrpack imports.
 */
import {
  safeParseUntrustedJson,
  sanitizeSclText,
  sanitizeTextField
} from './securityGuard.js';
import { extractShareablePayload } from './sessionCodec.js';
import { sanitizeCustomTuning } from './customTunings.js';

export const SAYRPACK_SCHEMA = 'sayrpack/v1';

/**
 * Serializes current Sayr FretLab studio state, scordaturas, snapshots & progress into sayrpack/v1.
 * @param {any} state
 */
export function buildSayrPack(state) {
  return {
    schema: SAYRPACK_SCHEMA,
    app: 'sayr-fretlab',
    version: '9.3.0',
    stageSetlist: Array.isArray(state?.stageSetlist) ? state.stageSetlist.slice(0, 40) : [],
    studyHistory: Array.isArray(state?.studyHistory) ? state.studyHistory.slice(-40) : [],
    exportedAt: new Date().toISOString(),
    session: extractShareablePayload(state || {}),
    scala: state?.scalaEnabled && state?.scalaRawText
      ? {
          enabled: true,
          presetId: sanitizeTextField(state.scalaPresetId || 'custom', 48),
          sclText: String(state.scalaRawText).slice(0, 64 * 1024)
        }
      : null,
    snapshots: Array.isArray(state?.snapshots) ? state.snapshots.slice(0, 24) : [],
    customTunings: Array.isArray(state?.customTunings) ? state.customTunings.slice(0, 32) : [],
    completedLessons: Array.isArray(state?.completedLessons)
      ? state.completedLessons.map((x) => sanitizeTextField(x, 48)).filter(Boolean).slice(0, 120)
      : [],
    earStats: state?.earStats && typeof state.earStats === 'object'
      ? {
          correct: Math.max(0, Math.trunc(Number(state.earStats.correct) || 0)),
          total: Math.max(0, Math.trunc(Number(state.earStats.total) || 0)),
          streak: Math.max(0, Math.trunc(Number(state.earStats.streak) || 0)),
          bestStreak: Math.max(0, Math.trunc(Number(state.earStats.bestStreak) || 0))
        }
      : { correct: 0, total: 0, streak: 0, bestStreak: 0 }
  };
}

/**
 * Parses and validates an imported .sayrpack or legacy string-atlas .json backup.
 * @param {string} rawText
 */
export function parseSayrPack(rawText) {
  const parsed = safeParseUntrustedJson(rawText, { maxBytes: 128 * 1024, fallback: null });
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Invalid or unsafe JSON/.sayrpack payload' };
  }

  const isSayrPack = parsed.schema === SAYRPACK_SCHEMA;
  const isLegacyBackup = parsed.app === 'string-atlas' || parsed.app === 'sayr-fretlab';
  const isOudPack = parsed.schema === 'oudpack/v1';

  if (!isSayrPack && !isLegacyBackup && !isOudPack) {
    return { ok: false, error: 'Unrecognized Sayr pack or backup format' };
  }

  /** @type {Record<string, any>} */
  const patch = {};

  if (Array.isArray(parsed.snapshots)) {
    patch.snapshots = parsed.snapshots
      .filter((s) => s && typeof s === 'object' && s.payload && typeof s.payload === 'object')
      .slice(0, 24)
      .map((s) => ({
        id: sanitizeTextField(s.id || `sn_${Date.now()}`, 40),
        name: sanitizeTextField(s.name || 'Snapshot', 48),
        meta: sanitizeTextField(s.meta || '', 64),
        payload: s.payload
      }));
  }

  if (Array.isArray(parsed.customTunings)) {
    patch.customTunings = parsed.customTunings
      .map((item, idx) => sanitizeCustomTuning(item, idx))
      .filter(Boolean)
      .slice(0, 32);
  }

  if (Array.isArray(parsed.completedLessons)) {
    patch.completedLessons = parsed.completedLessons
      .map((id) => sanitizeTextField(id, 48))
      .filter(Boolean)
      .slice(0, 120);
  }

  if (parsed.earStats && typeof parsed.earStats === 'object') {
    patch.earStats = {
      correct: Math.max(0, Math.trunc(Number(parsed.earStats.correct) || 0)),
      total: Math.max(0, Math.trunc(Number(parsed.earStats.total) || 0)),
      streak: Math.max(0, Math.trunc(Number(parsed.earStats.streak) || 0)),
      bestStreak: Math.max(0, Math.trunc(Number(parsed.earStats.bestStreak) || 0))
    };
  }

  let sclText = null;
  const rawScl = parsed.scala?.sclText || parsed.customSclText || null;
  if (typeof rawScl === 'string' && rawScl.trim()) {
    const checkScl = sanitizeSclText(rawScl);
    if (checkScl.ok) sclText = checkScl.text;
  }

  return {
    ok: true,
    schema: parsed.schema || 'legacy-backup',
    session: parsed.session && typeof parsed.session === 'object' ? parsed.session : null,
    sclText,
    patch
  };
}

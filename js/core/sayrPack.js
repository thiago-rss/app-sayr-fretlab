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

import { SAYRPACK_SCHEMA as CORE_SAYRPACK_SCHEMA, LEGACY_OUDPACK_SCHEMA } from './sayrpackCodec.js';
export const SAYRPACK_SCHEMA = CORE_SAYRPACK_SCHEMA;

/**
 * Serializes current Sayr FretLab studio state, scordaturas, snapshots & progress into sayrpack/v1.
 * @param {any} state
 */
export function buildSayrPack(state) {
  return {
    schema: SAYRPACK_SCHEMA,
    app: 'sayr-fretlab',
    version: '10.8.0',
    assignment: state?.activeAssignment || null,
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
  const isOudPack = parsed.schema === LEGACY_OUDPACK_SCHEMA;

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

  if (parsed.assignment && typeof parsed.assignment === 'object' && parsed.assignment.title) {
    patch.activeAssignment = {
      id: sanitizeTextField(parsed.assignment.id || `asg_${Date.now()}`, 40),
      title: sanitizeTextField(parsed.assignment.title, 80),
      teacher: sanitizeTextField(parsed.assignment.teacher || '', 60),
      instructions: sanitizeTextField(parsed.assignment.instructions || '', 360),
      targetBpm: Math.max(40, Math.min(220, Math.round(Number(parsed.assignment.targetBpm) || 96))),
      targetMinutes: Math.max(3, Math.min(120, Math.round(Number(parsed.assignment.targetMinutes) || 15))),
      scaleId: sanitizeTextField(parsed.assignment.scaleId || '', 48),
      rootQ: Number.isInteger(Number(parsed.assignment.rootQ)) ? ((Number(parsed.assignment.rootQ) % 24) + 24) % 24 : 0,
      tuningId: sanitizeTextField(parsed.assignment.tuningId || '', 48),
      fingeringSystem: ['none', '3nps', 'caged'].includes(parsed.assignment.fingeringSystem) ? parsed.assignment.fingeringSystem : 'none',
      fingeringShapeIdx: Math.max(0, Math.min(7, Math.trunc(Number(parsed.assignment.fingeringShapeIdx) || 0))),
      fretWindowOn: Boolean(parsed.assignment.fretWindowOn),
      fretWindowStart: Math.max(0, Math.min(18, Math.trunc(Number(parsed.assignment.fretWindowStart) || 0))),
      checklist: Array.isArray(parsed.assignment.checklist)
        ? parsed.assignment.checklist.map((x) => sanitizeTextField(x, 96)).filter(Boolean).slice(0, 6)
        : []
    };
  }

  if (parsed.studentReport && typeof parsed.studentReport === 'object') {
    const sr = parsed.studentReport;
    const totalSteps = Math.max(0, Math.min(20, Math.trunc(Number(sr.totalSteps) || 0)));
    const completedSteps = Math.max(0, Math.min(totalSteps || 20, Math.trunc(Number(sr.completedSteps) || 0)));
    patch.studentReport = {
      assignmentId: sanitizeTextField(sr.assignmentId || '', 48),
      assignmentTitle: sanitizeTextField(sr.assignmentTitle || parsed.assignment?.title || 'Tarefa', 80),
      studentName: sanitizeTextField(sr.studentName || 'Aluno', 60),
      teacher: sanitizeTextField(sr.teacher || parsed.assignment?.teacher || '', 60),
      completedSteps,
      totalSteps,
      checkedItems: Array.isArray(sr.checkedItems)
        ? sr.checkedItems.map((x) => sanitizeTextField(x, 96)).filter(Boolean).slice(0, 12)
        : [],
      scorePct: Math.max(0, Math.min(100, Math.round(Number(sr.scorePct) || 0))),
      practicedMinutes: Math.max(0, Math.min(360, Math.round(Number(sr.practicedMinutes) || 0))),
      achievedBpm: Math.max(0, Math.min(260, Math.round(Number(sr.achievedBpm) || 0))),
      notes: sanitizeTextField(sr.notes || '', 360),
      submittedAt: sanitizeTextField(sr.submittedAt || '', 40)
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
    kind: sanitizeTextField(parsed.kind || '', 32) || null,
    session: parsed.session && typeof parsed.session === 'object' ? parsed.session : null,
    sclText,
    patch
  };
}

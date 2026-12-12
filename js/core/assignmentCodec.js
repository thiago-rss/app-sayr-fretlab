// @ts-check
/**
 * assignmentCodec.js — Modo Professor <-> Aluno (.sayrpack & Link Compartilhável) v10.8.0
 */
import { safeParseUntrustedJson, sanitizeTextField } from './securityGuard.js';
import { buildSayrPack } from './sayrPack.js';
import { encodeSessionHash } from './sessionCodec.js';

/**
 * Sanitiza um objeto de tarefa vindo de arquivo .sayrpack ou URL.
 * @param {any} raw
 */
export function sanitizeAssignment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = sanitizeTextField(raw.title || '', 80);
  if (!title) return null;
  const checklist = Array.isArray(raw.checklist)
    ? raw.checklist.map((item) => sanitizeTextField(item, 96)).filter(Boolean).slice(0, 6)
    : [];
  return {
    id: sanitizeTextField(raw.id || `asg_${Date.now()}`, 40),
    title,
    teacher: sanitizeTextField(raw.teacher || '', 60),
    instructions: sanitizeTextField(raw.instructions || '', 360),
    targetBpm: Math.max(40, Math.min(220, Math.round(Number(raw.targetBpm) || 96))),
    targetMinutes: Math.max(3, Math.min(120, Math.round(Number(raw.targetMinutes) || 15))),
    scaleId: sanitizeTextField(raw.scaleId || '', 48),
    rootQ: Number.isInteger(Number(raw.rootQ)) ? ((Number(raw.rootQ) % 24) + 24) % 24 : 0,
    tuningId: sanitizeTextField(raw.tuningId || '', 48),
    fingeringSystem: ['none', '3nps', 'caged'].includes(raw.fingeringSystem) ? raw.fingeringSystem : 'none',
    fingeringShapeIdx: Math.max(0, Math.min(7, Math.trunc(Number(raw.fingeringShapeIdx) || 0))),
    fretWindowOn: Boolean(raw.fretWindowOn),
    fretWindowStart: Math.max(0, Math.min(18, Math.trunc(Number(raw.fretWindowStart) || 0))),
    checklist: checklist.length ? checklist : ['Memorizar o desenho no braço', 'Praticar no BPM alvo com metrônomo', 'Improvisar resolvendo na tônica'],
    createdAt: sanitizeTextField(raw.createdAt || new Date().toISOString(), 40)
  };
}

/**
 * Monta um bundle .sayrpack completo de Tarefa (Professor -> Aluno).
 * @param {any} state
 * @param {any} formMeta
 */
export function buildAssignmentBundle(state, formMeta) {
  const assignment = sanitizeAssignment({
    ...formMeta,
    scaleId: state.scaleId,
    rootQ: state.rootQ,
    tuningId: state.tuningId,
    fingeringSystem: state.fingeringSystem || 'none',
    fingeringShapeIdx: state.fingeringShapeIdx || 0,
    fretWindowOn: Boolean(state.fretWindowOn),
    fretWindowStart: state.fretWindowStart || 0
  });
  const basePack = buildSayrPack({ ...state, activeAssignment: assignment });
  return {
    ...basePack,
    kind: 'teacher-assignment',
    assignment
  };
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url) {
  const norm = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * Gera link completo (#s=...&asg=...) contendo estado do estúdio + tarefa do professor.
 * @param {any} state
 * @param {any} formMeta
 * @param {string} [baseUrl]
 */
export function encodeAssignmentLink(state, formMeta, baseUrl = '') {
  const assignment = sanitizeAssignment({
    ...formMeta,
    scaleId: state.scaleId,
    rootQ: state.rootQ,
    tuningId: state.tuningId,
    fingeringSystem: state.fingeringSystem || 'none',
    fingeringShapeIdx: state.fingeringShapeIdx || 0,
    fretWindowOn: Boolean(state.fretWindowOn),
    fretWindowStart: state.fretWindowStart || 0
  });
  const compact = {
    t: assignment?.title || 'Tarefa',
    p: assignment?.teacher || '',
    i: assignment?.instructions || '',
    b: assignment?.targetBpm || 96,
    m: assignment?.targetMinutes || 15,
    fg: assignment?.fingeringSystem || 'none',
    fi: assignment?.fingeringShapeIdx || 0,
    c: assignment?.checklist || []
  };
  const sessionHash = encodeSessionHash(state);
  const cleanHash = sessionHash.startsWith('#') ? sessionHash : `#${sessionHash}`;
  const asgParam = toBase64Url(JSON.stringify(compact));
  const prefix = baseUrl || (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '');
  return `${prefix}${cleanHash}&asg=${asgParam}`;
}

/**
 * Extrai tarefa de professor de um hash de URL (#s=...&asg=...) com sanitização estrita.
 * @param {string} hashStr
 */
export function parseAssignmentFromHash(hashStr) {
  if (!hashStr || !String(hashStr).includes('asg=')) return null;
  const m = String(hashStr).match(/(?:^|[#&])asg=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const json = fromBase64Url(m[1]);
    const raw = safeParseUntrustedJson(json, { maxBytes: 8192, fallback: null });
    if (!raw || typeof raw !== 'object') return null;
    return sanitizeAssignment({
      title: raw.t,
      teacher: raw.p,
      instructions: raw.i,
      targetBpm: raw.b,
      targetMinutes: raw.m,
      fingeringSystem: raw.fg,
      fingeringShapeIdx: raw.fi,
      checklist: raw.c
    });
  } catch {
    return null;
  }
}

/**
 * Sanitiza um relatório de sessão devolvido pelo aluno (.sayrpack).
 * @param {any} raw
 */
export function sanitizeStudentReport(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const totalSteps = Math.max(0, Math.min(20, Math.trunc(Number(raw.totalSteps) || 0)));
  const completedSteps = Math.max(0, Math.min(totalSteps || 20, Math.trunc(Number(raw.completedSteps) || 0)));
  const fallbackPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  const scorePct = Math.max(0, Math.min(100, Math.round(Number.isFinite(Number(raw.scorePct)) ? Number(raw.scorePct) : fallbackPct)));
  return {
    assignmentId: sanitizeTextField(raw.assignmentId || '', 48),
    assignmentTitle: sanitizeTextField(raw.assignmentTitle || 'Tarefa', 80),
    studentName: sanitizeTextField(raw.studentName || 'Aluno', 60),
    teacher: sanitizeTextField(raw.teacher || '', 60),
    completedSteps,
    totalSteps,
    checkedItems: Array.isArray(raw.checkedItems)
      ? raw.checkedItems.map((x) => sanitizeTextField(x, 96)).filter(Boolean).slice(0, 12)
      : [],
    scorePct,
    practicedMinutes: Math.max(0, Math.min(360, Math.round(Number(raw.practicedMinutes) || 0))),
    achievedBpm: Math.max(0, Math.min(260, Math.round(Number(raw.achievedBpm) || 0))),
    notes: sanitizeTextField(raw.notes || '', 360),
    submittedAt: sanitizeTextField(raw.submittedAt || new Date().toISOString(), 40)
  };
}

/**
 * Monta um bundle .sayrpack de Relatório de Sessão (Aluno -> Professor).
 * @param {any} state
 * @param {any} assignment
 * @param {any} reportMeta
 */
export function buildStudentReportBundle(state, assignment, reportMeta = {}) {
  const cleanAsg = sanitizeAssignment(assignment);
  const checklist = cleanAsg?.checklist || [];
  const checkedIndices = Array.isArray(reportMeta.checkedIndices) ? reportMeta.checkedIndices : [];
  const checkedItems = checkedIndices
    .map((idx) => checklist[idx])
    .filter((s) => typeof s === 'string' && s.trim());
  const studentReport = sanitizeStudentReport({
    assignmentId: cleanAsg?.id || '',
    assignmentTitle: cleanAsg?.title || reportMeta.assignmentTitle || 'Sessão de Estudo',
    studentName: reportMeta.studentName || 'Aluno',
    teacher: cleanAsg?.teacher || '',
    completedSteps: checkedItems.length,
    totalSteps: checklist.length,
    checkedItems,
    scorePct: checklist.length ? Math.round((checkedItems.length / checklist.length) * 100) : 100,
    practicedMinutes: reportMeta.practicedMinutes ?? cleanAsg?.targetMinutes ?? 15,
    achievedBpm: reportMeta.achievedBpm ?? state?.bpm ?? cleanAsg?.targetBpm ?? 96,
    notes: reportMeta.notes || '',
    submittedAt: new Date().toISOString()
  });
  const basePack = buildSayrPack({ ...state, activeAssignment: cleanAsg });
  return {
    ...basePack,
    kind: 'student-report',
    assignment: cleanAsg,
    studentReport
  };
}

// @ts-check
/**
 * spacedReview.js — Revisão Espaçada (SRS) para o Guia de Estudos do Sayr FretLab
 * Intervalos progressivos (1 · 3 · 7 · 14 · 30 dias), persistência segura sem JSON.parse cru.
 */
import { safeParseUntrustedJson } from './securityGuard.js';

export const SRS_STORAGE_KEY = 'sayr_fretlab_srs_v1';
export const SRS_INTERVALS_DAYS = Object.freeze([1, 3, 7, 14, 30]);
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * @returns {Record<string, { stage: number, lastReviewedAt: number, nextDueAt: number, reps: number }>}
 */
export function loadSrsMap() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = safeParseUntrustedJson(raw, { fallback: {} });
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * @param {Record<string, any>} map
 */
export function saveSrsMap(map) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(map || {}));
  } catch {}
}

/**
 * Registra conclusão ou revisão de uma lição e calcula o próximo vencimento.
 * @param {string} lessonId
 * @param {number} [quality=4] 1..5 (>=3 avança estágio, <3 reinicia em 1 dia)
 * @param {number} [nowMs=Date.now()]
 */
export function recordLessonReview(lessonId, quality = 4, nowMs = Date.now()) {
  if (!lessonId) return null;
  const map = loadSrsMap();
  const prev = map[lessonId] || { stage: -1, lastReviewedAt: 0, nextDueAt: 0, reps: 0 };
  const nextStage = quality >= 3
    ? Math.min(SRS_INTERVALS_DAYS.length - 1, Number(prev.stage ?? -1) + 1)
    : 0;
  const intervalDays = SRS_INTERVALS_DAYS[nextStage];
  const entry = {
    stage: nextStage,
    lastReviewedAt: nowMs,
    nextDueAt: nowMs + intervalDays * DAY_MS,
    reps: Number(prev.reps || 0) + 1
  };
  map[lessonId] = entry;
  saveSrsMap(map);
  return entry;
}

/**
 * Retorna a fila ordenada de lições vencidas (due) e próximas revisões.
 * @param {Array<{ id: string, titlePt?: string, titleEn?: string }>} lessons
 * @param {number} [nowMs=Date.now()]
 * @param {Record<string, any> | null} [mapOverride=null]
 */
export function getSrsReviewQueue(lessons, nowMs = Date.now(), mapOverride = null) {
  const map = mapOverride || loadSrsMap();
  const due = [];
  const upcoming = [];

  for (const l of lessons || []) {
    const rec = map[l.id];
    if (!rec || !Number.isFinite(rec.nextDueAt)) continue;
    const daysDelta = Math.ceil((rec.nextDueAt - nowMs) / DAY_MS);
    const item = {
      lessonId: l.id,
      titlePt: l.titlePt || l.id,
      titleEn: l.titleEn || l.id,
      stage: rec.stage,
      reps: rec.reps || 1,
      nextDueAt: rec.nextDueAt,
      daysUntilDue: daysDelta
    };
    if (rec.nextDueAt <= nowMs) due.push(item);
    else upcoming.push(item);
  }

  due.sort((a, b) => a.nextDueAt - b.nextDueAt);
  upcoming.sort((a, b) => a.nextDueAt - b.nextDueAt);
  return { due, upcoming, trackedCount: due.length + upcoming.length };
}

// @ts-check
/**
 * studyProgressLog.js — Histórico de Evolução de Estudo (Sayr FretLab v9.3)
 * Registra sessões de prática, lições concluídas e precisão auditiva com gráfico SVG CSP-safe.
 */
import { escapeHtml, safeParseUntrustedJson, sanitizeTextField } from './securityGuard.js';
import { t } from './i18n.js';

export const STUDY_HISTORY_KEY = 'sayr_fretlab_history_v9';

export function loadStudyHistory() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STUDY_HISTORY_KEY) : null;
    const parsed = safeParseUntrustedJson(raw, { fallback: [] });
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x === 'object' && Number.isFinite(Number(x.ts)))
      .slice(-40);
  } catch {
    return [];
  }
}

export function saveStudyHistory(entries) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STUDY_HISTORY_KEY, JSON.stringify((Array.isArray(entries) ? entries : []).slice(-40)));
    }
  } catch {}
}

/**
 * Records a concise practice event (Listen & See, Lesson complete, Ear session, Zahfa).
 * @param {{ kind: string, scaleName: string, tuningShort: string, scorePct?: number }} entry
 */
export function recordStudyEvent(entry) {
  const list = loadStudyHistory();
  const next = {
    ts: Date.now(),
    kind: sanitizeTextField(entry?.kind || 'practice', 24),
    scaleName: sanitizeTextField(entry?.scaleName || 'Scale', 48),
    tuningShort: sanitizeTextField(entry?.tuningShort || 'E Std', 24),
    scorePct: Math.max(0, Math.min(100, Math.round(Number(entry?.scorePct) || 85)))
  };
  list.push(next);
  saveStudyHistory(list);
  return list;
}

/**
 * Builds an inline SVG sparkline of study evolution scores.
 * @param {Array<{ scorePct: number, scaleName: string }>} entries
 */
export function buildEvolutionSparklineSvg(entries) {
  const pts = (Array.isArray(entries) ? entries : []).slice(-16);
  if (pts.length === 0) return '';
  const w = 320;
  const h = 64;
  const pad = 8;
  const stepX = pts.length > 1 ? (w - pad * 2) / (pts.length - 1) : 0;
  const coords = pts.map((p, i) => {
    const x = pts.length === 1 ? w / 2 : pad + i * stepX;
    const y = h - pad - ((Math.max(0, Math.min(100, Number(p.scorePct) || 0)) / 100) * (h - pad * 2));
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });
  const poly = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const dots = coords.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="2.8" fill="var(--accent-gold)"/>`).join('');
  return `<svg class="sayr-history-svg" viewBox="0 0 ${w} ${h}" dir="ltr" role="img" aria-label="Study Evolution Chart">
    <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="var(--border-subtle)" stroke-width="1"/>
    <polyline points="${poly}" fill="none" stroke="var(--accent-compare)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
  </svg>`;
}

export function renderStudyHistoryCard(state) {
  const tab = document.getElementById('tabStudyGuide');
  if (!tab) return;

  let card = document.getElementById('sayrStudyHistoryCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'sayrStudyHistoryCard';
    card.className = 'panel sayr-history-card';
    tab.prepend(card);
  }

  const list = loadStudyHistory();
  const completedCount = Array.isArray(state?.completedLessons) ? state.completedLessons.length : 0;
  const earTotal = Number(state?.earStats?.total || 0);
  const earAcc = earTotal > 0 ? Math.round((Number(state.earStats.correct || 0) / earTotal) * 100) : 0;

  const recentHtml = list.length === 0
    ? `<p class="empty-hint">${escapeHtml(t(state.lang, 'historyEmpty'))}</p>`
    : `
      <div class="sayr-history-body">
        ${buildEvolutionSparklineSvg(list)}
        <div class="sayr-history-chips" dir="ltr">
          ${list.slice(-4).reverse().map((ev) => `<span class="mono-tag">${escapeHtml(ev.scaleName)} · ${escapeHtml(ev.tuningShort)} (${ev.scorePct}%)</span>`).join('')}
        </div>
      </div>
    `;

  card.innerHTML = `
    <div class="section-heading" style="flex-wrap:wrap">
      <span>📈 ${escapeHtml(t(state.lang, 'historyTitle'))}</span>
      <div class="pill-row" dir="ltr">
        <span class="mono-tag">${completedCount}/40</span>
        <span class="mono-tag">Ear: ${earAcc}%</span>
        <span class="mono-tag">Sessões: ${list.length}</span>
      </div>
    </div>
    ${recentHtml}
  `;
}

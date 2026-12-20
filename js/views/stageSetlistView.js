// @ts-check
/**
 * stageSetlistView.js — Setlist de Palco com Alerta de Troca de Afinação & Pedal Bluetooth
 * Portado do Oud Visualizer v5.8 para o Sayr FretLab (PageDown = próxima, PageUp = anterior).
 */
import { escapeHtml, safeParseUntrustedJson, sanitizeTextField } from '../core/securityGuard.js';
import { extractShareablePayload } from '../core/sessionCodec.js';
import { qToNoteName } from '../core/theory24.js';
import { t } from '../core/i18n.js';
import { getActiveScale, getActiveTuning, getState, setState } from '../state/store.js';
import { applySnapshotPayload } from './snapshotsView.js';
import { iconSvg } from '../core/uiIcons.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
export const SETLIST_STORAGE_KEY = 'sayr_fretlab_setlist_v9';

let drawerOpen = false;
let activeIndex = -1;
let pedalAttached = false;

export function loadStageSetlist() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SETLIST_STORAGE_KEY) : null;
    const parsed = safeParseUntrustedJson(raw, { fallback: [] });
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && item.payload && typeof item.payload === 'object')
      .slice(0, 40)
      .map((item) => ({
        id: sanitizeTextField(item.id || `sl_${Date.now()}`, 40),
        title: sanitizeTextField(item.title || 'Track', 64),
        tuningId: sanitizeTextField(item.tuningId || 'standard', 40),
        tuningShort: sanitizeTextField(item.tuningShort || 'E Std', 28),
        scaleLabel: sanitizeTextField(item.scaleLabel || '', 48),
        payload: item.payload
      }));
  } catch {
    return [];
  }
}

export function saveStageSetlist(items) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SETLIST_STORAGE_KEY, JSON.stringify((Array.isArray(items) ? items : []).slice(0, 40)));
    }
  } catch {}
}

/**
 * Pure detector for physical tuning change alert between current and target setlist items.
 * @param {string} currentTuningId
 * @param {{ tuningId?: string, tuningShort?: string } | null | undefined} nextItem
 */
export function detectTuningChangeAlert(currentTuningId, nextItem) {
  if (!nextItem || !nextItem.tuningId || !currentTuningId) return { needed: false, label: '' };
  if (nextItem.tuningId === currentTuningId) return { needed: false, label: '' };
  return {
    needed: true,
    label: `${currentTuningId} → ${nextItem.tuningShort || nextItem.tuningId}`
  };
}

export function setSetlistDrawerOpen(open) {
  drawerOpen = Boolean(open);
  renderStageSetlistDrawer(getState());
}

export function isSetlistDrawerOpen() {
  return drawerOpen;
}

export function addCurrentSetupToSetlist(customTitle = '') {
  const st = getState();
  const sc = getActiveScale();
  const tun = getActiveTuning();
  const rootName = qToNoteName(st.rootQ, false);
  const scaleName = st.lang === 'pt' ? sc.namePt : sc.nameEn;
  const title = sanitizeTextField(customTitle || `${rootName} ${scaleName}`, 64);

  const list = loadStageSetlist();
  list.push({
    id: `sl_${Date.now()}_${list.length}`,
    title,
    tuningId: tun.id,
    tuningShort: tun.short,
    scaleLabel: `${rootName} ${scaleName}`,
    payload: extractShareablePayload(st)
  });
  saveStageSetlist(list);
  activeIndex = list.length - 1;
  renderStageSetlistDrawer(getState());
  return list;
}

export function jumpSetlistByDelta(delta) {
  const list = loadStageSetlist();
  if (!list.length) return null;
  const curIdx = activeIndex >= 0 && activeIndex < list.length ? activeIndex : 0;
  const nextIdx = (curIdx + delta + list.length) % list.length;
  return loadSetlistItem(nextIdx);
}

export function loadSetlistItem(idx) {
  const list = loadStageSetlist();
  const item = list[idx];
  if (!item) return null;
  const curTuningId = getState().tuningId;
  const alert = detectTuningChangeAlert(curTuningId, item);
  activeIndex = idx;
  applySnapshotPayload(item.payload);
  renderStageSetlistDrawer(getState());
  const st = getState();
  if (alert.needed) {
    showToast(`${t(st.lang, 'setlistTuningWarn')}: ${item.tuningShort} (${item.title})`, 'warn', 3600);
  } else {
    showToast(`Setlist [${idx + 1}/${list.length}]: ${item.title}`, 'info', 2200);
  }
  return { item, alert };
}

export function renderStageSetlistDrawer(state) {
  const drawer = document.getElementById('setlistDrawer');
  if (!drawer) return;

  if (!drawerOpen) {
    drawer.hidden = true;
    return;
  }
  drawer.hidden = false;

  const list = loadStageSetlist();
  const curTuningId = state.tuningId;
  const nextItem = list.length > 1 ? list[(Math.max(0, activeIndex) + 1) % list.length] : null;
  const nextAlert = detectTuningChangeAlert(curTuningId, nextItem);

  const itemsHtml = list.length === 0
    ? `<p class="empty-hint">${escapeHtml(t(state.lang, 'setlistEmpty'))}</p>`
    : `
      <div class="sayr-setlist-list">
        ${list.map((it, i) => {
          const isCur = i === activeIndex;
          const alt = detectTuningChangeAlert(curTuningId, it);
          return `
            <div class="sayr-setlist-row ${isCur ? 'is-active' : ''}">
              <button type="button" class="sayr-setlist-pick" data-sl-act="load" data-idx="${i}">
                <span class="mono-tag">#${i + 1}</span>
                <strong>${escapeHtml(it.title)}</strong>
                <span class="mono-tag" dir="ltr">${escapeHtml(it.tuningShort)}</span>
                ${alt.needed ? `<span class="sayr-retune-pill">${escapeHtml(t(state.lang, 'setlistTuningWarn'))}</span>` : ''}
              </button>
              <button type="button" class="btn-mini" data-sl-act="remove" data-idx="${i}" aria-label="Remove">✕</button>
            </div>
          `;
        }).join('')}
      </div>
    `;

  setSafeHtml(drawer, `
    <div class="panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>${iconSvg('guitar', 15)} ${escapeHtml(t(state.lang, 'setlistTitle'))}</span>
        <div class="pill-row">
          <button type="button" class="btn-mini" id="btnSetlistPrev" data-sl-act="prev">◀ PageUp</button>
          <button type="button" class="btn-mini" id="btnSetlistNext" data-sl-act="next">PageDown ▶</button>
          <button type="button" class="btn-mini" data-sl-act="close">✕</button>
        </div>
      </div>

      ${nextAlert.needed ? `<div class="sayr-retune-banner" id="setlistRetuneBanner">${escapeHtml(t(state.lang, 'setlistTuningWarn'))}: <strong>${escapeHtml(nextItem?.tuningShort || '')}</strong> (${escapeHtml(nextItem?.title || '')})</div>` : ''}

      <div class="snap-save-row">
        <input type="text" id="inpSetlistTitle" class="search-input" maxlength="64" placeholder="Nome da música / seção..." />
        <button type="button" class="btn-primary" id="btnSetlistAdd" data-sl-act="add">${escapeHtml(t(state.lang, 'setlistAdd'))}</button>
      </div>

      ${itemsHtml}
    </div>
  `);

  drawer.onclick = (e) => {
    const btn = e.target.closest('[data-sl-act]');
    if (!btn) return;
    const act = btn.dataset.slAct;
    if (act === 'close') {
      setSetlistDrawerOpen(false);
    } else if (act === 'add') {
      const inp = /** @type {HTMLInputElement | null} */ (drawer.querySelector('#inpSetlistTitle'));
      addCurrentSetupToSetlist(inp ? inp.value : '');
    } else if (act === 'load') {
      loadSetlistItem(Number(btn.dataset.idx));
    } else if (act === 'remove') {
      const idx = Number(btn.dataset.idx);
      const next = loadStageSetlist().filter((_, i) => i !== idx);
      saveStageSetlist(next);
      if (activeIndex >= next.length) activeIndex = next.length - 1;
      renderStageSetlistDrawer(getState());
    } else if (act === 'prev') {
      jumpSetlistByDelta(-1);
    } else if (act === 'next') {
      jumpSetlistByDelta(1);
    }
  };
}

export function initBluetoothPedalListener() {
  if (pedalAttached || typeof window === 'undefined') return;
  pedalAttached = true;
  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'PageDown' && ev.key !== 'PageUp') return;
    const tag = (ev.target && /** @type {HTMLElement} */ (ev.target).tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const list = loadStageSetlist();
    if (!list.length) return;
    ev.preventDefault();
    jumpSetlistByDelta(ev.key === 'PageDown' ? 1 : -1);
  });
}

// @ts-check
/**
 * modalDiffView.js — Comparador Modal A vs. B (Braço + Roda 360°) v10.7.0
 */
import { DB } from '../core/database.js';
import { NOTE_NAMES_24, mod24, qToNoteName } from '../core/theory24.js';
import { computeModalDiff24 } from '../core/modalDiffEngine.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveScale, getState, setState } from '../state/store.js';

import { setSafeHtml } from '../core/safeDom.js';
export function renderModalComparatorCard(state) {
  const radarSection = document.getElementById('tabRadar');
  if (!radarSection) return;
  const panel = radarSection.querySelector(':scope > .panel');
  if (!panel) return;

  let mount = document.getElementById('modalDiffComparatorCard');
  if (!mount) {
    mount = document.createElement('div');
    mount.id = 'modalDiffComparatorCard';
    mount.className = 'at-diff-card';
    const heading = panel.querySelector('.section-heading');
    if (heading && heading.nextSibling) panel.insertBefore(mount, heading.nextSibling);
    else panel.prepend(mount);
  }

  const isEn = state.lang !== 'pt';
  const scaleA = getActiveScale();
  const rootA = mod24(state.rootQ);
  const scaleB = state.radarCompareScaleId
    ? (DB.scales.find((s) => s.id === state.radarCompareScaleId) || DB.scales[1] || DB.scales[0])
    : (DB.scales.find((s) => s.id !== scaleA.id) || DB.scales[0]);
  const rootB = state.radarCompareScaleId ? mod24(state.radarCompareRootQ) : rootA;
  const comparing = Boolean(state.radarCompareScaleId);

  const diff = computeModalDiff24({ rootA, scaleA, rootB, scaleB });
  const nameA = isEn ? scaleA.nameEn : scaleA.namePt;
  const nameB = isEn ? scaleB.nameEn : scaleB.namePt;

  const stripCells = NOTE_NAMES_24.map((lbl, pc) => {
    const isShared = diff.sharedPcs.includes(pc);
    const isA = diff.onlyAPcs.includes(pc);
    const isB = diff.onlyBPcs.includes(pc);
    const isMicro = pc % 2 !== 0;
    if (isMicro && !isShared && !isA && !isB) return '';
    const cls = isShared ? 'is-shared' : (isA ? 'is-a' : (isB ? 'is-b' : 'is-empty'));
    return `<span class="at-diff-cell ${cls}" title="${lbl}">${lbl}</span>`;
  }).join('');

  const shiftsHtml = diff.shifts.length
    ? diff.shifts.map((sh) => `
        <span class="at-diff-shift-chip" dir="ltr">
          ${escapeHtml(sh.fromName)} → ${escapeHtml(sh.toName)} <strong>${escapeHtml(sh.deltaLabel)}</strong>
        </span>
      `).join('')
    : `<span class="empty-hint">${isEn ? 'Identical pitch-class set' : 'Mesmo conjunto de notas'}</span>`;

  setSafeHtml(mount, `
    <div class="at-diff-head">
      <div class="at-card-kicker">${iconSvg('balance', 13)} ${isEn ? 'MODAL COMPARATOR A VS. B' : 'COMPARADOR MODAL A VS. B'}</div>
      <div class="pill-row">
        <span class="soft-tag" dir="ltr">${diff.similarityPct}% ${isEn ? 'overlap' : 'em comum'}</span>
        <button type="button" class="btn-mini ${comparing && state.radarOverlayOnNeck ? 'active-mini' : ''}" id="btnDiffProjectNeck" data-diff-act="projectNeck">
          ${iconSvg('fretboard', 13)} ${comparing && state.radarOverlayOnNeck ? (isEn ? 'B on Fretboard: ON' : 'B no Braço: ON') : (isEn ? 'Project B on Fretboard' : 'Projetar B no Braço')}
        </button>
        <button type="button" class="btn-mini" id="btnDiffSwap" data-diff-act="swapAB" title="${isEn ? 'Swap A and B' : 'Trocar A e B'}">A ⇄ B</button>
      </div>
    </div>

    <div class="at-diff-selectors">
      <div class="at-diff-side">
        <span class="at-diff-badge is-a">A</span>
        <span class="at-diff-static-name">${escapeHtml(nameA)} (${escapeHtml(qToNoteName(rootA, false))})</span>
      </div>
      <div class="at-diff-side-b">
        <span class="at-diff-badge is-b">B</span>
        <select id="selDiffScaleB" aria-label="Escala B">
          ${DB.scales.map((sc) => `<option value="${sc.id}" ${sc.id === scaleB.id ? 'selected' : ''}>${escapeHtml(isEn ? sc.nameEn : sc.namePt)}</option>`).join('')}
        </select>
        <select id="selDiffRootB" class="at-diff-root-sel" aria-label="Tônica B">
          ${NOTE_NAMES_24.map((n, q) => `<option value="${q}" ${q === rootB ? 'selected' : ''}>${n}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="at-diff-strip" dir="ltr">${stripCells}</div>

    <div class="at-diff-footer">
      <div class="at-diff-legend">
        <span class="at-diff-pill is-shared">${isEn ? 'Shared' : 'Comum'}: ${diff.sharedPcs.length}</span>
        <span class="at-diff-pill is-a">${isEn ? 'Only A' : 'Só A'}: ${diff.onlyAPcs.length}</span>
        <span class="at-diff-pill is-b">${isEn ? 'Only B' : 'Só B'}: ${diff.onlyBPcs.length}</span>
      </div>
      <div class="at-diff-shifts">
        ${shiftsHtml}
      </div>
    </div>
  `);

  const selScaleB = mount.querySelector('#selDiffScaleB');
  const selRootB = mount.querySelector('#selDiffRootB');
  if (selScaleB) {
    selScaleB.addEventListener('change', (ev) => {
      const sid = /** @type {HTMLSelectElement} */ (ev.target).value;
      setState({ radarCompareScaleId: sid, radarCompareRootQ: rootB, radarOverlayOnNeck: true });
    });
  }
  if (selRootB) {
    selRootB.addEventListener('change', (ev) => {
      const rq = Number(/** @type {HTMLSelectElement} */ (ev.target).value);
      setState({ radarCompareScaleId: scaleB.id, radarCompareRootQ: rq, radarOverlayOnNeck: true });
    });
  }

  mount.onclick = (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('button[data-diff-act]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-diff-act');
    const st = getState();
    if (act === 'projectNeck') {
      if (!st.radarCompareScaleId) {
        setState({ radarCompareScaleId: scaleB.id, radarCompareRootQ: rootB, radarOverlayOnNeck: true });
      } else {
        setState({ radarOverlayOnNeck: !st.radarOverlayOnNeck });
      }
    } else if (act === 'swapAB') {
      const nextAId = scaleB.id;
      const nextARoot = rootB;
      const nextBId = scaleA.id === '__custom_set__' ? 'pent_minor' : scaleA.id;
      const nextBRoot = rootA;
      setState({
        scaleId: nextAId,
        rootQ: nextARoot,
        customScaleIntervalsQ: null,
        radarCompareScaleId: nextBId,
        radarCompareRootQ: nextBRoot,
        radarOverlayOnNeck: true
      });
    }
  };
}

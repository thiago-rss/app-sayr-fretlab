// @ts-check
/**
 * harmonyView.js — Construtor Interativo de Acordes, Catálogo, Matriz 24-TET & Voicings 6/7/8c (v10.7.0)
 */
import { DB } from '../core/database.js';
import {
  INTERVAL_NAMES_24,
  computeIntervalVector,
  intervalQToLabel,
  mod24,
  qToNoteName
} from '../core/theory24.js';
import {
  CHORD_EXTENSIONS,
  CHORD_QUALITIES,
  CHORD_SEVENTHS,
  buildChordRecipe,
  filterVoicingsByStyle,
  findCompatibleScales
} from '../core/chordBuilderEngine.js';
import { t } from '../core/i18n.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import {
  getActiveChord,
  getActiveChordIntervalsQ,
  getActiveVoicing,
  getState,
  setState
} from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';

import { setSafeHtml } from '../core/safeDom.js';
const builderUi = {
  qualityId: 'min',
  seventhId: 'b7',
  /** @type {string[]} */
  extensions: ['9'],
  /** @type {'all' | 'open' | 'low' | 'mid' | 'high'} */
  voicingFilter: 'all'
};

export function renderHarmonyView(state) {
  const container = document.getElementById('tabHarmony');
  if (!container) return;

  const isEn = state.lang !== 'pt';
  const activeChord = getActiveChord();
  const activeIntervalsQ = getActiveChordIntervalsQ();
  const activeVoicing = getActiveVoicing();
  const ivVec = computeIntervalVector(activeIntervalsQ);
  const rootName = qToNoteName(state.rootQ, false);
  const recipe = buildChordRecipe(builderUi);
  const compatScales = findCompatibleScales(state.rootQ, activeIntervalsQ, DB.scales, 6);
  const filteredVoicings = filterVoicingsByStyle(state.computedVoicings, builderUi.voicingFilter);

  const vecBadge = ivVec
    ? `<span class="soft-tag">${escapeHtml(t(state.lang, 'intervalVector'))}: &lt;${ivVec.join('')}&gt;</span>`
    : `<span class="soft-tag" style="color:var(--accent-micro)">${escapeHtml(t(state.lang, 'microtonalSet'))}</span>`;

  let modeSelectorHtml = '';
  if (state.harmonyMode === 'builder') {
    const chordNotesLine = recipe.intervalsQ.map((iv) => qToNoteName(mod24(state.rootQ + iv), false)).join(' – ');
    modeSelectorHtml = `
      <div class="at-cb-box" id="chordBuilderBox">
        <div class="at-cb-preview">
          <div>
            <div class="at-cb-symbol" dir="ltr">${escapeHtml(rootName)}${escapeHtml(recipe.symbol)}</div>
            <div class="at-cb-notes" dir="ltr">${escapeHtml(chordNotesLine)}</div>
          </div>
          <div class="pill-row">
            <button type="button" class="btn-primary" data-h-action="applyBuilderToNeck">
              ${iconSvg('fretboard', 13)} ${isEn ? 'Project on Fretboard' : 'Projetar no Braço'}
            </button>
          </div>
        </div>

        <div class="at-cb-rows">
          <div class="at-cb-row">
            <span class="at-section-kicker">${isEn ? 'QUALITY' : 'QUALIDADE'}</span>
            <div class="at-chip-wrap">
              ${CHORD_QUALITIES.map((q) => `
                <button type="button" class="btn-mini ${builderUi.qualityId === q.id ? 'active-mini' : ''}" data-h-action="setQuality" data-val="${q.id}">${escapeHtml(isEn ? q.en : q.pt)}</button>
              `).join('')}
            </div>
          </div>

          <div class="at-cb-row">
            <span class="at-section-kicker">${isEn ? '7TH / 6TH' : '7ª / 6ª'}</span>
            <div class="at-chip-wrap">
              ${CHORD_SEVENTHS.map((s) => `
                <button type="button" class="btn-mini ${builderUi.seventhId === s.id ? 'active-mini' : ''}" data-h-action="setSeventh" data-val="${s.id}">${escapeHtml(isEn ? s.en : s.pt)}</button>
              `).join('')}
            </div>
          </div>

          <div class="at-cb-row">
            <span class="at-section-kicker">${isEn ? 'EXTENSIONS & ALTERATIONS' : 'EXTENSÕES & ALTERAÇÕES'}</span>
            <div class="at-chip-wrap" dir="ltr">
              ${CHORD_EXTENSIONS.map((ex) => `
                <button type="button" class="btn-mini ${builderUi.extensions.includes(ex.id) ? 'active-mini' : ''}" data-h-action="toggleExt" data-val="${ex.id}">${escapeHtml(ex.sym)}</button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (state.harmonyMode === 'catalog') {
    modeSelectorHtml = `
      <div class="harmony-controls-row">
        <div class="control-group" style="flex:1;min-width:240px">
          <label class="control-label" for="selChord">${escapeHtml(t(state.lang, 'chordStructureLabel'))}</label>
          <select id="selChord">
            ${DB.chords.map((c) => `
              <option value="${c.id}" ${c.id === state.chordId ? 'selected' : ''}>
                ${escapeHtml(rootName)} ${escapeHtml(c.symbol)} — ${escapeHtml(isEn ? c.nameEn : c.namePt)}
              </option>
            `).join('')}
          </select>
        </div>
        <div class="harmony-meta-note">
          <p>${escapeHtml(isEn ? activeChord.noteEn : activeChord.notePt)}</p>
        </div>
      </div>
    `;
  } else {
    modeSelectorHtml = `
      <div class="custom-set-box">
        <p class="custom-set-hint">${escapeHtml(t(state.lang, 'customSetHint'))}</p>
        <div class="pitch-matrix">
          ${INTERVAL_NAMES_24.map((lbl, q) => {
            const isActive = state.customSetIntervalsQ.includes(q);
            const isMicro = q % 2 !== 0;
            const isRoot = q === 0;
            const noteLbl = qToNoteName(mod24(state.rootQ + q), false);
            return `
              <button type="button" class="pitch-cell ${isActive ? 'is-on' : ''} ${isMicro ? 'is-micro' : ''} ${isRoot ? 'is-root' : ''}" data-h-action="toggleCustomQ" data-q="${q}" ${isRoot ? 'disabled' : ''}>
                <span class="pitch-deg">${lbl}</span>
                <span class="pitch-note">${noteLbl}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="pill-row" style="margin-top:10px">
          <button type="button" class="btn-mini" data-h-action="resetCustomSet">${escapeHtml(t(state.lang, 'customSetReset'))}</button>
          <button type="button" class="btn-pill active-teal" data-h-action="projectCustomToScale">${escapeHtml(t(state.lang, 'customSetApplyScale'))}</button>
        </div>
      </div>
    `;
  }

  const compatHtml = compatScales.length ? `
    <div class="at-compat-strip">
      <span class="at-section-kicker">${isEn ? 'COMPATIBLE SCALES' : 'ESCALAS COMPATÍVEIS'}</span>
      <div class="at-chip-wrap">
        ${compatScales.map((sc) => `
          <button type="button" class="btn-mini" data-h-action="loadCompatScale" data-scale="${sc.id}">
            ${iconSvg('note', 12)} ${escapeHtml(isEn ? sc.nameEn : sc.namePt)}
          </button>
        `).join('')}
      </div>
    </div>
  ` : '';

  const voicingsHtml = filteredVoicings.length === 0
    ? `<p class="empty-hint">${escapeHtml(t(state.lang, 'noVoicingsFound'))}</p>`
    : `
      <div class="voicing-grid">
        ${filteredVoicings.map((v) => {
          const origIdx = state.computedVoicings.indexOf(v);
          const isSelected = origIdx === state.selectedVoicingIdx;
          const posRange = v.minFret === 0 && v.maxFret === 0 ? 'Open' : `${v.minFret}–${v.maxFret}`;
          return `
            <button type="button" class="voicing-card ${isSelected ? 'is-selected' : ''}" data-h-action="selectVoicing" data-idx="${origIdx}">
              <div class="voicing-card-top">
                <span class="voicing-pos">#${origIdx + 1} · ${posRange}</span>
                <span class="voicing-bass">${escapeHtml(t(state.lang, 'voicingBass'))}: ${escapeHtml(v.bassNoteName)} (${escapeHtml(v.bassInterval)})</span>
              </div>
              <div class="voicing-tab-sig" dir="ltr">${escapeHtml(v.signature)}</div>
              <div class="voicing-badges">
                ${v.hasOpenString ? `<span class="micro-badge open">${escapeHtml(t(state.lang, 'voicingOpenTag'))}</span>` : ''}
                ${v.hasMicrotone ? `<span class="micro-badge micro">${escapeHtml(t(state.lang, 'voicingMicroTag'))}</span>` : ''}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;

  setSafeHtml(container, `
    <div class="panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>${escapeHtml(t(state.lang, 'harmonyTitle'))}</span>
        <div class="pill-row">
          <button type="button" class="btn-mini ${state.harmonyMode === 'builder' ? 'active-mini' : ''}" id="btnHarmonyBuilderTab" data-h-action="harmonyMode" data-val="builder">${iconSvg('sliders', 13)} ${isEn ? 'Chord Builder' : 'Construtor'}</button>
          <button type="button" class="btn-mini ${state.harmonyMode === 'catalog' ? 'active-mini' : ''}" data-h-action="harmonyMode" data-val="catalog">${escapeHtml(t(state.lang, 'harmonyModeCatalog'))}</button>
          <button type="button" class="btn-mini ${state.harmonyMode === 'custom' ? 'active-mini' : ''}" data-h-action="harmonyMode" data-val="custom">${escapeHtml(t(state.lang, 'harmonyModeCustom'))}</button>
        </div>
      </div>

      <div class="tag-list">
        <span class="soft-tag" dir="ltr">${activeIntervalsQ.map((iv) => intervalQToLabel(iv)).join(' · ')}</span>
        ${vecBadge}
        <span class="soft-tag">${state.computedVoicings.length} ${escapeHtml(t(state.lang, 'voicingsFound'))}</span>
      </div>

      ${modeSelectorHtml}
      ${compatHtml}

      <div class="harmony-action-bar" style="justify-content:space-between;flex-wrap:wrap">
        <div class="pill-row">
          <button type="button" class="btn-primary" data-h-action="strum" ${activeVoicing ? '' : 'disabled'}>▶ ${escapeHtml(t(state.lang, 'btnStrum'))}</button>
          <button type="button" class="btn-mini" data-h-action="arpeggiate" ${activeVoicing ? '' : 'disabled'}>${iconSvg('note', 13)} ${escapeHtml(t(state.lang, 'btnArpeggiate'))}</button>
          <button type="button" class="btn-mini ${state.voicingOverlayOn ? 'active-mini' : ''}" data-h-action="toggleOverlay">${iconSvg('fretboard', 13)} ${escapeHtml(t(state.lang, 'btnToggleOverlay'))}</button>
        </div>
        <div class="pill-row">
          ${[
            { id: 'all', pt: 'Todos', en: 'All' },
            { id: 'open', pt: 'Soltas', en: 'Open' },
            { id: 'low', pt: '0–6', en: '0–6' },
            { id: 'mid', pt: '4–11', en: '4–11' },
            { id: 'high', pt: '8+', en: '8+' }
          ].map((f) => `
            <button type="button" class="btn-mini ${builderUi.voicingFilter === f.id ? 'active-mini' : ''}" data-h-action="voicingFilter" data-val="${f.id}">${isEn ? f.en : f.pt}</button>
          `).join('')}
        </div>
      </div>

      ${voicingsHtml}
    </div>
  `);

  const selChord = container.querySelector('#selChord');
  if (selChord) {
    selChord.addEventListener('change', (e) => {
      setState({ chordId: /** @type {HTMLSelectElement} */ (e.target).value, selectedVoicingIdx: 0, voicingOverlayOn: true });
    });
  }

  container.onclick = (e) => {
    const btn = e.target instanceof Element ? e.target.closest('button[data-h-action]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-h-action');
    const st = getState();

    const applyRecipe = () => {
      const next = buildChordRecipe(builderUi);
      setState({
        harmonyMode: 'builder',
        customSetIntervalsQ: next.intervalsQ,
        selectedVoicingIdx: 0,
        voicingOverlayOn: true
      });
    };

    if (act === 'harmonyMode') {
      const nextMode = btn.getAttribute('data-val');
      if (nextMode === 'builder') {
        applyRecipe();
      } else {
        setState({ harmonyMode: nextMode, selectedVoicingIdx: 0 });
      }
    } else if (act === 'setQuality') {
      builderUi.qualityId = btn.getAttribute('data-val') || 'maj';
      applyRecipe();
    } else if (act === 'setSeventh') {
      builderUi.seventhId = btn.getAttribute('data-val') || 'none';
      applyRecipe();
    } else if (act === 'toggleExt') {
      const extId = btn.getAttribute('data-val') || '';
      builderUi.extensions = builderUi.extensions.includes(extId)
        ? builderUi.extensions.filter((x) => x !== extId)
        : [...builderUi.extensions, extId];
      applyRecipe();
    } else if (act === 'applyBuilderToNeck') {
      applyRecipe();
      const v = getActiveVoicing();
      if (v) synthEngine.strumVoicing(v);
    } else if (act === 'voicingFilter') {
      builderUi.voicingFilter = /** @type {any} */ (btn.getAttribute('data-val') || 'all');
      renderHarmonyView(st);
    } else if (act === 'loadCompatScale') {
      setState({
        scaleId: btn.getAttribute('data-scale'),
        customScaleIntervalsQ: null,
        fretDisplayMode: st.fretDisplayMode === 'clean' ? 'octave' : st.fretDisplayMode,
        inspectedNote: null
      });
    } else if (act === 'selectVoicing') {
      const idx = Number(btn.getAttribute('data-idx'));
      const chosen = st.computedVoicings[idx];
      setState({ selectedVoicingIdx: idx, voicingOverlayOn: true });
      if (chosen) synthEngine.strumVoicing(chosen);
    } else if (act === 'strum') {
      const v = getActiveVoicing();
      if (v) synthEngine.strumVoicing(v);
    } else if (act === 'arpeggiate') {
      const v = getActiveVoicing();
      if (v) synthEngine.arpeggiateVoicing(v);
    } else if (act === 'toggleOverlay') {
      setState({ voicingOverlayOn: !st.voicingOverlayOn });
    } else if (act === 'toggleCustomQ') {
      const q = Number(btn.getAttribute('data-q'));
      if (q === 0) return;
      const exists = st.customSetIntervalsQ.includes(q);
      const next = exists
        ? st.customSetIntervalsQ.filter((x) => x !== q)
        : [...st.customSetIntervalsQ, q].sort((a, b) => a - b);
      if (next.length >= 2) {
        synthEngine.pluckQ(96 + mod24(st.rootQ + q), { duration: 1.1, velocity: 0.3 });
        setState({ customSetIntervalsQ: next, selectedVoicingIdx: 0 });
      }
    } else if (act === 'resetCustomSet') {
      setState({ customSetIntervalsQ: [0, 2, 12], selectedVoicingIdx: 0 });
    } else if (act === 'projectCustomToScale') {
      setState({ customScaleIntervalsQ: [...st.customSetIntervalsQ] });
    }
  };
}

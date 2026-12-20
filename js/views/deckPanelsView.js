// @ts-check
/**
 * deckPanelsView.js — 4 Popovers Compartimentais Enxutos (v10.5.0 · Padrão Oud Visualizer)
 *   1. tuning — Afinação & Tônica (selects pílula + 6/7/8c + favoritas + acordeão Ajuste Fino/Scordatura)
 *   2. scale  — Escala / Modo (select agrupado + busca + filtros + acordeão Catálogo Visual sob demanda)
 *   3. neck   — Braço & Guias (grid 2x2 selects pílula + chips Camadas & Ergonomia + Exportação)
 *   4. audio  — Som & Ritmo (Timbre + A4 + BPM/Master + Drone/Ritmo + acordeão Efeitos FX sob demanda)
 */
import { DB } from '../core/database.js';
import { createCustomTuning, stringsEqual } from '../core/customTunings.js';
import { resolveFretDisplayPatch } from '../core/fretClarity.js';
import { getThemeById } from '../core/themes.js';
import { exportFretboardPlatePng, exportFretboardPlateSvg } from '../core/plateExporter.js';
import { buildScalaPlayFrequencies, getScalaPresetById, parseSclText } from '../core/scalaEngine.js';
import {
  A4_PRESETS,
  NOTE_NAMES_24,
  formatStepFormula,
  intervalQToLabel,
  mod24,
  qToFreq,
  qToNoteName
} from '../core/theory24.js';
import { t } from '../core/i18n.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import {
  getActiveChord,
  getActiveScale,
  getActiveVoicing,
  findTuningById,
  getActiveTuning,
  getEffectiveFretZoom,
  getFilteredScales,
  getState,
  scaleIsMicrotonal,
  setState
} from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';
import { midiMpeBridge } from '../audio/midiMpeBridge.js';
import { isAudioWorkletCapable } from '../audio/workletPitchBridge.js';
import { GUITAR_ARTISTIC_FORMS } from './guitarFormRenderer.js';
import { startLineMode } from './lineModeView.js';
import { toggleRhythmPlayback } from './rhythmView.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
/** Estado local leve dos acordeões secundários (sempre fechados por padrão) */
const popUi = {
  fineTuneOpen: false,
  atlasOpen: false,
  scaleSubTab: 'scales',
  chordDisplayMode: 'voicing',
  fxOpen: false,
  midiOpen: false
};

function groupScalesBySubfamily(scales, lang) {
  const isEn = lang !== 'pt';
  const groups = new Map();
  scales.forEach((s) => {
    const key = isEn ? (s.subfamilyEn || s.category) : (s.subfamilyPt || s.category);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  });
  const ordered = new Map();
  scales.forEach((s) => {
    const key = isEn ? (s.subfamilyEn || s.category) : (s.subfamilyPt || s.category);
    if (!ordered.has(key) && groups.has(key)) ordered.set(key, groups.get(key));
  });
  return ordered;
}


const CHORD_FAMILY_LABELS = {
  triad: { pt: 'Tríades Essenciais', en: 'Essential Triads' },
  tetrad: { pt: 'Tétrades & Sétimas', en: 'Tetrads & Sevenths' },
  suspended: { pt: 'Suspensos & Add9', en: 'Suspended & Add9' },
  jazz: { pt: 'Jazz & Estendidos', en: 'Jazz & Extended' },
  nonTercial: { pt: 'Quartais, Quintais & Modais', en: 'Quartal, Quintal & Modal' },
  microtonal: { pt: 'Microtonais 24-TET (Maqam)', en: 'Microtonal 24-TET (Maqam)' },
  cluster: { pt: 'Clusters Secundais', en: 'Secundal Clusters' },
  postTonal: { pt: 'Pós-Tonais (Set Theory)', en: 'Post-Tonal (Set Theory)' }
};

function buildChordSelectOptionsHtml(state) {
  const isEn = state.lang !== 'pt';
  const groups = new Map();
  DB.chords.forEach((c) => {
    const fam = c.family || 'triad';
    if (!groups.has(fam)) groups.set(fam, []);
    groups.get(fam).push(c);
  });
  const famOrder = ['triad', 'tetrad', 'suspended', 'jazz', 'microtonal', 'nonTercial', 'cluster', 'postTonal'];
  const parts = [];
  famOrder.forEach((fam) => {
    const list = groups.get(fam);
    if (!list || !list.length) return;
    const lblObj = CHORD_FAMILY_LABELS[fam] || { pt: fam, en: fam };
    parts.push(`<optgroup label="${escapeHtml(isEn ? lblObj.en : lblObj.pt)}">`);
    list.forEach((c) => {
      const name = isEn ? c.nameEn : c.namePt;
      const isMicro = c.intervalsQ.some((q) => q % 2 !== 0);
      const sel = c.id === state.chordId ? 'selected' : '';
      parts.push(`<option value="${c.id}" ${sel}>${escapeHtml(name)}${isMicro ? ' [24-TET]' : ''}</option>`);
    });
    parts.push('</optgroup>');
  });
  return parts.join('');
}

function closeScaleCatalogModal() {
  popUi.atlasOpen = false;
  document.getElementById('scaleCatalogModal')?.remove();
  const btn = document.getElementById('btnToggleAtlas');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function renderScaleCatalogModal(state) {
  let backdrop = document.getElementById('scaleCatalogModal');
  if (!popUi.atlasOpen) {
    backdrop?.remove();
    return;
  }
  const isEn = state.lang !== 'pt';
  const filteredScales = getFilteredScales(state);
  const categoryBtns = DB.categories.map((cat) => {
    const label = isEn ? cat.labelEn : cat.labelPt;
    const count = DB.scales.filter((s) => {
      if (cat.id !== 'all' && s.category !== cat.id) return false;
      const isMicro = scaleIsMicrotonal(s);
      if (state.temperamentFilter === '24tet' && !isMicro) return false;
      if (state.temperamentFilter === '12tet' && isMicro) return false;
      return true;
    }).length;
    return `<button type="button" class="btn-mini ${state.category === cat.id ? 'active-mini' : ''}" data-cat-action="category" data-val="${cat.id}">${escapeHtml(label)} <span class="cat-count">${count}</span></button>`;
  }).join('');

  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'scaleCatalogModal';
    backdrop.className = 'sayr-catalog-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    document.body.appendChild(backdrop);
  }

  setSafeHtml(backdrop, `
    <div class="sayr-catalog-sheet panel" id="scaleCatalogSheet">
      <div class="sayr-catalog-head">
        <div class="at-popover-title">
          ${iconSvg('book', 17)}
          <h3>${isEn ? 'Visual Scale & Mode Catalog' : 'Catálogo Visual de Escalas & Modos'}</h3>
          <span class="mono-tag" id="catalogModalCount">${filteredScales.length} / ${DB.scales.length}</span>
        </div>
        <button type="button" class="at-popover-close" data-cat-action="closeCatalog" aria-label="${isEn ? 'Close' : 'Fechar'}">✕</button>
      </div>

      <div class="sayr-catalog-toolbar">
        <input type="search" id="inpCatalogModalSearch" class="search-input sayr-catalog-search" placeholder="${escapeHtml(t(state.lang, 'searchPlaceholder'))}" value="${escapeHtml(state.scaleSearch || '')}" autocomplete="off" />
        <div class="pill-row">
          <button type="button" class="btn-mini ${state.temperamentFilter === 'all' ? 'active-mini' : ''}" data-cat-action="tempFilter" data-val="all">${t(state.lang, 'tempAll')}</button>
          <button type="button" class="btn-mini ${state.temperamentFilter === '12tet' ? 'active-mini' : ''}" data-cat-action="tempFilter" data-val="12tet">12-TET</button>
          <button type="button" class="btn-mini ${state.temperamentFilter === '24tet' ? 'active-mini' : ''}" data-cat-action="tempFilter" data-val="24tet">24-TET</button>
        </div>
      </div>

      <div class="at-chip-wrap sayr-catalog-cats">${categoryBtns}</div>

      <div class="sayr-catalog-body" id="scaleAtlasBody">
        ${buildScaleAtlasBodyHtml(filteredScales, state)}
      </div>
    </div>
  `);

  backdrop.onclick = (ev) => {
    if (ev.target === backdrop) {
      closeScaleCatalogModal();
      return;
    }
    const target = ev.target instanceof Element ? ev.target : null;
    if (!target) return;
    const catBtn = target.closest('button[data-cat-action]');
    const st = getState();
    if (catBtn) {
      const act = catBtn.getAttribute('data-cat-action');
      if (act === 'closeCatalog') {
        closeScaleCatalogModal();
      } else if (act === 'tempFilter') {
        const tf = catBtn.getAttribute('data-val') || 'all';
        const nextF = getFilteredScales({ ...st, temperamentFilter: tf });
        const keep = nextF.some((s) => s.id === st.scaleId);
        setState({ temperamentFilter: tf, customScaleIntervalsQ: null, scalaOverlayOn: false, scaleId: keep ? st.scaleId : (nextF[0]?.id || st.scaleId) });
        renderScaleCatalogModal(getState());
      } else if (act === 'category') {
        const cat = catBtn.getAttribute('data-val') || 'all';
        const nextF = getFilteredScales({ ...st, category: cat });
        const keep = nextF.some((s) => s.id === st.scaleId);
        setState({ category: cat, customScaleIntervalsQ: null, scalaOverlayOn: false, scaleId: keep ? st.scaleId : (nextF[0]?.id || st.scaleId) });
        renderScaleCatalogModal(getState());
      }
      return;
    }
    const pickBtn = target.closest('button[data-action="pickScale"]');
    if (pickBtn) {
      const id = pickBtn.getAttribute('data-id');
      if (id) {
        if (st.isPlayingScale) synthEngine.stopAll();
        const revealPatch = st.fretDisplayMode === 'clean' ? resolveFretDisplayPatch('position', st) : {};
        setState({
          ...revealPatch,
          scaleId: id,
          customScaleIntervalsQ: null,
          scalaOverlayOn: false,
          voicingOverlayOn: false,
          isPlayingScale: false,
          inspectedNote: null,
          deckCompartment: null
        });
        closeScaleCatalogModal();
      }
      return;
    }
    const clearBtn = target.closest('button[data-action="clearFilters"]');
    if (clearBtn) {
      setState({ category: 'all', temperamentFilter: 'all', scaleSearch: '' });
      renderScaleCatalogModal(getState());
    }
  };

  backdrop.oninput = (ev) => {
    const tEl = ev.target;
    if (tEl instanceof HTMLInputElement && tEl.id === 'inpCatalogModalSearch') {
      setState({ scaleSearch: tEl.value });
      const nextList = getFilteredScales(getState());
      const cntEl = document.getElementById('catalogModalCount');
      if (cntEl) cntEl.textContent = `${nextList.length} / ${DB.scales.length}`;
    }
  };

  if (!window.__saCatalogEscBound) {
    window.__saCatalogEscBound = true;
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && popUi.atlasOpen) {
        ev.preventDefault();
        closeScaleCatalogModal();
      }
    });
  }
}

function buildScaleSelectOptionsHtml(filteredScales, state) {
  if (!filteredScales.length) {
    return `<option value="" disabled selected>${escapeHtml(t(state.lang, 'noScaleMatches'))}</option>`;
  }
  const isEn = state.lang !== 'pt';
  const grouped = groupScalesBySubfamily(filteredScales, state.lang);
  const parts = [];
  grouped.forEach((list, groupLabel) => {
    parts.push(`<optgroup label="${escapeHtml(groupLabel)}">`);
    list.forEach((s) => {
      const name = isEn ? s.nameEn : s.namePt;
      const microTag = scaleIsMicrotonal(s) ? ' [24-TET]' : '';
      const selected = !state.customScaleIntervalsQ && s.id === state.scaleId ? 'selected' : '';
      parts.push(`<option value="${s.id}" ${selected}>${escapeHtml(name)}${microTag}</option>`);
    });
    parts.push('</optgroup>');
  });
  return parts.join('');
}

function buildScaleAtlasBodyHtml(filteredScales, state) {
  if (!filteredScales.length) {
    return `
      <div class="atlas-empty">
        <p class="empty-hint">${escapeHtml(t(state.lang, 'noScaleMatches'))}</p>
        <button type="button" class="btn-mini" data-action="clearFilters">${escapeHtml(t(state.lang, 'clearFilters'))}</button>
      </div>
    `;
  }
  const isEn = state.lang !== 'pt';
  const grouped = groupScalesBySubfamily(filteredScales, state.lang);
  const sections = [];
  grouped.forEach((list, groupLabel) => {
    const cards = list.map((s) => {
      const isSelected = !state.customScaleIntervalsQ && s.id === state.scaleId;
      const isMicro = scaleIsMicrotonal(s);
      const name = isEn ? s.nameEn : s.namePt;
      const formula = formatStepFormula(s.intervalsQ);
      return `
        <button type="button" class="atlas-card ${isSelected ? 'is-selected' : ''} ${isMicro ? 'is-micro' : ''}" data-action="pickScale" data-id="${s.id}">
          <div class="atlas-card-head">
            <strong>${escapeHtml(name)}</strong>
            <span class="atlas-badge ${isMicro ? 'micro' : 'tet12'}">${isMicro ? '24-TET' : '12-TET'}</span>
          </div>
          <div class="atlas-card-meta">
            <span>${s.intervalsQ.length} ${escapeHtml(t(state.lang, 'notesUnit'))}</span>
            <span class="mono-tag" dir="ltr">${escapeHtml(formula)}</span>
          </div>
        </button>
      `;
    }).join('');
    sections.push(`
      <div class="atlas-group">
        <h4 class="atlas-group-title">${escapeHtml(groupLabel)} <span class="mono-tag">(${list.length})</span></h4>
        <div class="atlas-cards-grid">${cards}</div>
      </div>
    `);
  });
  return sections.join('');
}

function buildTuningOptionsHtml(state) {
  const isEn = state.lang !== 'pt';
  const count = state.stringCount || state.customStringsQ.length;
  const customForCount = (state.customTunings || []).filter((tun) => tun.stringsQ.length === count);

  const customGroupHtml = customForCount.length
    ? `<optgroup label="✦ ${escapeHtml(t(state.lang, 'customTuningsGroup'))}">${customForCount.map((tun) => `
        <option value="${tun.id}" ${tun.id === state.tuningId ? 'selected' : ''}>✦ ${escapeHtml(tun.namePt)}</option>
      `).join('')}</optgroup>`
    : '';

  const builtInGroupsHtml = DB.tuningGroups.map((grp) => {
    const label = isEn ? grp.labelEn : grp.labelPt;
    const list = DB.tunings.filter((tun) => tun.group === grp.id && tun.stringsQ.length === count);
    if (!list.length) return '';
    const opts = list.map((tun) => `
      <option value="${tun.id}" ${tun.id === state.tuningId ? 'selected' : ''}>${escapeHtml(isEn ? tun.nameEn : tun.namePt)}</option>
    `).join('');
    return `<optgroup label="${escapeHtml(label)}">${opts}</optgroup>`;
  }).join('');

  return customGroupHtml + builtInGroupsHtml;
}

export function refreshScaleBrowserInPlace(state) {
  const filteredScales = getFilteredScales(state);
  const sel = document.getElementById('selScale');
  if (sel) setSafeHtml(sel, buildScaleSelectOptionsHtml(filteredScales, state));
  const countBadge = document.getElementById('scaleMatchCount');
  if (countBadge) countBadge.textContent = `${filteredScales.length} ${t(state.lang, 'scalesUnit')}`;
  const atlasBody = document.getElementById('scaleAtlasBody');
  if (atlasBody) setSafeHtml(atlasBody, buildScaleAtlasBodyHtml(filteredScales, state));
}

export function renderDeckPanel(state) {
  if (popUi.atlasOpen) renderScaleCatalogModal(state);
  const shell = document.getElementById('deckShell');
  const panel = document.getElementById('deckPanel');
  if (!panel) return;

  const rawComp = state.deckCompartment;
  if (!rawComp) {
    if (shell) shell.hidden = true;
    panel.replaceChildren();
    return;
  }
  if (shell) shell.hidden = false;

  // Compatibilidade: 'setup' legado -> 'scale'
  const openComp = rawComp === 'setup' ? 'scale' : rawComp;
  const isEn = state.lang !== 'pt';
  const activeTuning = getActiveTuning();
  const activeStrCount = state.stringCount || state.customStringsQ.length;
  const isRetuned = !stringsEqual(state.customStringsQ, activeTuning.stringsQ);
  const filteredScales = getFilteredScales(state);

  panel.classList.add('is-expanded');

  let titleIcon = 'tuning';
  let titleText = '';
  let bodyHtml = '';

  // =========================================================================
  // POPOVER 1: AFINAÇÃO & TÔNICA
  // =========================================================================
  if (openComp === 'tuning') {
    titleIcon = 'tuning';
    titleText = isEn ? 'Tuning & Root Note' : 'Afinação & Nota Base';
    const rootOptions = NOTE_NAMES_24.map((name, q) => {
      const tag = q % 2 !== 0 ? ' (¼)' : '';
      return `<option value="${q}" ${q === state.rootQ ? 'selected' : ''}>${name}${tag}</option>`;
    }).join('');
    const tuningOptions = buildTuningOptionsHtml(state);
    const pinnedTunings = [
      ...(state.customTunings || []).filter((tun) => tun.stringsQ.length === activeStrCount),
      ...DB.tunings.filter((tun) => tun.pinned && tun.stringsQ.length === activeStrCount)
    ].slice(0, 8);

    const fineTuneBody = popUi.fineTuneOpen ? `
      <div class="at-accordion-body" id="atFineTuneBody">
        <div class="at-retune-grid" dir="ltr">
          ${state.customStringsQ.map((sq, idx) => {
            const num = activeStrCount - idx;
            return `
              <div class="at-retune-chip">
                <span class="mono-tag">${num}ª</span>
                <button type="button" class="at-step-mini" data-action="retune" data-idx="${idx}" data-delta="-2" aria-label="Down">−</button>
                <strong>${escapeHtml(qToNoteName(sq, true))}</strong>
                <button type="button" class="at-step-mini" data-action="retune" data-idx="${idx}" data-delta="2" aria-label="Up">+</button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="at-save-scord-row">
          <input type="text" id="inpCustomTuningName" class="search-input" maxlength="32" placeholder="${isEn ? 'Save custom scordatura...' : 'Nome da scordatura personalizada...'}" />
          <button type="button" class="btn-mini" data-action="saveCustomTuning">${isEn ? 'Save' : 'Salvar'}</button>
          ${isRetuned ? `<button type="button" class="btn-mini" data-action="resetTuning">${isEn ? 'Reset' : 'Restaurar'}</button>` : ''}
        </div>
      </div>
    ` : '';

    bodyHtml = `
      <div class="at-pop-body" id="compTuning">
        <div class="at-pop-grid-2">
          <div class="at-field">
            <label for="selTuning">${isEn ? 'Guitar Tuning' : 'Afinação da Guitarra'}</label>
            <select id="selTuning">${tuningOptions}</select>
          </div>
          <div class="at-field">
            <label for="selRoot">${isEn ? 'Root Note (Tonic)' : 'Nota Base (Tônica)'}</label>
            <select id="selRoot">${rootOptions}</select>
          </div>
        </div>

        <div class="at-pop-section">
          <div class="at-section-row">
            <span class="at-section-kicker">${isEn ? 'STRINGS & QUICK TUNINGS' : 'CORDAS & AFINAÇÕES RÁPIDAS'}</span>
            <div class="pill-row">
              ${[6, 7, 8].map((cnt) => `
                <button type="button" class="btn-mini ${activeStrCount === cnt ? 'active-mini' : ''}" data-action="setStringCount" data-val="${cnt}">${cnt}${t(state.lang, 'strSuffix')}</button>
              `).join('')}
            </div>
          </div>
          <div class="at-chip-wrap">
            ${pinnedTunings.map((tun) => `
              <button type="button" class="btn-mini ${tun.id === state.tuningId ? 'active-mini' : ''}" data-action="quickTuning" data-id="${tun.id}">
                ${tun.custom ? '✦ ' : ''}${escapeHtml(tun.short)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="at-accordion">
          <button type="button" class="at-accordion-trigger" id="btnToggleFineTune" data-action="toggleFineTune" aria-expanded="${popUi.fineTuneOpen}">
            <span>${iconSvg('sliders', 14)} ${isEn ? 'Fine Retune & Custom Scordatura' : 'Ajuste Fino Corda a Corda & Scordatura'}${isRetuned ? ' · •' : ''}</span>
            <span>${popUi.fineTuneOpen ? '▴' : '▾'}</span>
          </button>
          ${fineTuneBody}
        </div>

        <div class="at-pop-footer-ribbon">
          <span class="at-section-kicker">${isEn ? 'TUNER & PHYSICS' : 'AFINADOR & LUTHIERIA'}</span>
          <div class="pill-row">
            <button type="button" class="btn-mini" data-action="openLiveTuner">${iconSvg('mic', 13)} ${isEn ? 'Tune Strings' : 'Afinar Cordas'}</button>
            <button type="button" class="btn-mini" data-action="openTensionTab">${iconSvg('wrench', 13)} ${isEn ? 'String Tension' : 'Tensão'}</button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // POPOVER 2: ESCALA / MODO
  // =========================================================================
  else if (openComp === 'scale') {
    titleIcon = popUi.scaleSubTab === 'chords' ? 'spark' : 'note';
    titleText = isEn ? 'Scales, Modes & Chords' : 'Escalas, Modos & Acordes';
    const scaleOptions = buildScaleSelectOptionsHtml(filteredScales, state);

    const categoryBtns = DB.categories.map((cat) => {
      const label = isEn ? cat.labelEn : cat.labelPt;
      const count = DB.scales.filter((s) => {
        if (cat.id !== 'all' && s.category !== cat.id) return false;
        const isMicro = scaleIsMicrotonal(s);
        if (state.temperamentFilter === '24tet' && !isMicro) return false;
        if (state.temperamentFilter === '12tet' && isMicro) return false;
        return true;
      }).length;
      return `
        <button type="button" class="btn-mini ${state.category === cat.id ? 'active-mini' : ''}" data-action="category" data-val="${cat.id}">
          ${escapeHtml(label)} <span class="cat-count">${count}</span>
        </button>
      `;
    }).join('');

    const activeChord = getActiveChord();
    const activeVoicing = getActiveVoicing();
    const rootName = NOTE_NAMES_24[mod24(state.rootQ)] || 'C';
    const chordOptions = buildChordSelectOptionsHtml(state);
    const voicingCount = state.computedVoicings?.length || 0;
    const curVoicingNum = voicingCount ? ((state.selectedVoicingIdx || 0) + 1) : 0;
    const isArpFullMode = popUi.chordDisplayMode === 'all' && Boolean(state.customScaleIntervalsQ);
    const chordIntervalsLabel = (activeChord?.intervalsQ || [0]).map((q) => intervalQToLabel(q)).join(' – ');

    const scalesTabHtml = `
      <div class="at-pop-grid-2">
        <div class="at-field">
          <label for="selScale">${isEn ? 'Active Scale / Mode' : 'Escala / Modo Ativo'}</label>
          <select id="selScale">${scaleOptions}</select>
        </div>
        <div class="at-field">
          <label for="inpScaleSearch">${isEn ? 'Quick Search' : 'Busca Rápida'} <span class="mono-tag" id="scaleMatchCount">${filteredScales.length} ${t(state.lang, 'scalesUnit')}</span></label>
          <input type="search" id="inpScaleSearch" class="search-input" placeholder="${escapeHtml(t(state.lang, 'searchPlaceholder'))}" value="${escapeHtml(state.scaleSearch || '')}" autocomplete="off" />
        </div>
      </div>

      <div class="at-pop-section">
        <div class="at-section-row">
          <span class="at-section-kicker">${isEn ? 'TEMPERAMENT & FAMILIES' : 'TEMPERAMENTO & FAMÍLIAS'}</span>
          <div class="pill-row">
            <button type="button" class="btn-mini ${state.temperamentFilter === 'all' ? 'active-mini' : ''}" data-action="tempFilter" data-val="all">${t(state.lang, 'tempAll')}</button>
            <button type="button" class="btn-mini ${state.temperamentFilter === '12tet' ? 'active-mini' : ''}" data-action="tempFilter" data-val="12tet">12-TET</button>
            <button type="button" class="btn-mini ${state.temperamentFilter === '24tet' ? 'active-mini' : ''}" data-action="tempFilter" data-val="24tet">24-TET</button>
          </div>
        </div>
        <div class="at-chip-wrap">${categoryBtns}</div>
      </div>

      <button type="button" class="at-accordion-trigger sayr-catalog-launch-btn" id="btnToggleAtlas" data-action="toggleAtlas" aria-expanded="${popUi.atlasOpen}">
        <span>${iconSvg('book', 14)} ${isEn ? 'Open Visual Scale Catalog' : 'Explorar Catálogo Visual'} (${filteredScales.length})</span>
        <span class="sayr-launch-hint">${isEn ? 'Full Grid ↗' : 'Grade Ampla ↗'}</span>
      </button>
    `;

    const chordsTabHtml = `
      <div class="at-field">
        <label for="selDeckChord">${isEn ? 'Chord Dictionary' : 'Dicionário Completo de Acordes'} <span class="mono-tag">${DB.chords.length}</span></label>
        <select id="selDeckChord">${chordOptions}</select>
      </div>

      <div class="sayr-chord-mode-row" role="group" aria-label="${isEn ? 'Chord Display Mode' : 'Modo de Exibição do Acorde'}">
        <button type="button" class="btn-mini ${!isArpFullMode ? 'active-mini' : ''}" data-action="chordModeVoicing">${isEn ? '1 Note / String (Voicing)' : '1 Nota / Corda (Voicing)'}</button>
        <button type="button" class="btn-mini ${isArpFullMode ? 'active-mini' : ''}" data-action="chordModeAll">${isEn ? 'Full Neck Arpeggio' : 'Arpejo Completo'}</button>
        <button type="button" class="btn-mini" data-action="openChordBuilderTab">${iconSvg('spark', 13)} ${isEn ? 'Chord Builder' : 'Construir Acorde'}</button>
      </div>

      <div class="sayr-chord-info-box">
        <div class="sayr-chord-info-head">
          <strong dir="ltr">${escapeHtml(rootName + (activeChord?.symbol || ''))}</strong>
          <span class="mono-tag" dir="ltr">${escapeHtml(chordIntervalsLabel)}</span>
        </div>
        <p class="sayr-chord-desc">${escapeHtml(isEn ? (activeChord?.noteEn || '') : (activeChord?.notePt || ''))}</p>
      </div>

      <div class="sayr-chord-actions-row">
        <button type="button" class="btn-primary" data-action="deckStrumChord" ${activeVoicing ? '' : 'disabled'}>▶ ${isEn ? 'Strum' : 'Rasguear'}</button>
        <button type="button" class="btn-mini" data-action="deckArpChord">${iconSvg('note', 13)} ${isEn ? 'Arpeggiate' : 'Arpejar'}</button>
        ${voicingCount > 1 ? `
          <div class="sayr-voicing-pager">
            <button type="button" class="btn-mini" data-action="deckPrevVoicing" aria-label="Anterior">◀</button>
            <span class="mono-tag">${curVoicingNum}/${voicingCount}</span>
            <button type="button" class="btn-mini" data-action="deckNextVoicing" aria-label="Próximo">▶</button>
          </div>
        ` : ''}
        <button type="button" class="btn-mini" data-action="deckClearChord">${isEn ? 'Clear' : 'Limpar'}</button>
      </div>
    `;

    bodyHtml = `
      <div class="at-pop-body" id="compScale">
        <div class="sayr-scale-subtabs" role="tablist">
          <button type="button" role="tab" class="sayr-subtab-btn ${popUi.scaleSubTab !== 'chords' ? 'is-active' : ''}" data-action="setScaleSubTab" data-val="scales" aria-selected="${popUi.scaleSubTab !== 'chords'}">
            ${iconSvg('note', 13)} ${isEn ? 'Scales & Modes' : 'Escalas & Modos'} <span class="cat-count">${DB.scales.length}</span>
          </button>
          <button type="button" role="tab" class="sayr-subtab-btn ${popUi.scaleSubTab === 'chords' ? 'is-active' : ''}" data-action="setScaleSubTab" data-val="chords" aria-selected="${popUi.scaleSubTab === 'chords'}">
            ${iconSvg('spark', 13)} ${isEn ? 'Chords' : 'Acordes'} <span class="cat-count">${DB.chords.length}</span>
          </button>
        </div>
        ${popUi.scaleSubTab === 'chords' ? chordsTabHtml : scalesTabHtml}
      </div>
    `;
  }

  // =========================================================================
  // POPOVER 3: BRAÇO & GUIAS (Espelhando 1:1 o Print 1 do Oud Visualizer!)
  // =========================================================================
  else if (openComp === 'neck') {
    titleIcon = 'fretboard';
    titleText = isEn ? 'Fretboard, Positions & Guides' : 'Braço, Posições & Visualização';
    const effZoom = getEffectiveFretZoom(state);
    const maxFrets = effZoom === 12 ? 12 : 22;
    const endFret = Math.min(maxFrets, state.fretWindowStart + state.fretWindowSpan);

    bodyHtml = `
      <div class="at-pop-body" id="compNeck">
        <div class="at-pop-grid-2">
          <div class="at-field">
            <label for="selNeckClarity">${isEn ? 'Fretboard Region / Clarity' : 'Região & Clareza'}</label>
            <select id="selNeckClarity">
              <option value="position" ${state.fretDisplayMode === 'position' ? 'selected' : ''}>${isEn ? 'Position Window (Most used)' : 'Posição Focada (Mais usada)'}</option>
              <option value="octave" ${state.fretDisplayMode === 'octave' ? 'selected' : ''}>${isEn ? '1st Octave (Frets 0–12)' : '1ª Oitava (Casas 0–12)'}</option>
              <option value="full" ${state.fretDisplayMode === 'full' ? 'selected' : ''}>${isEn ? 'Full Neck (Frets 0–22)' : 'Braço Completo (Casas 0–22)'}</option>
              <option value="clean" ${state.fretDisplayMode === 'clean' ? 'selected' : ''}>${isEn ? 'Free Exploration (Clean Neck)' : 'Exploração Livre (Braço Limpo)'}</option>
            </select>
          </div>

          <div class="at-field">
            <label for="selLabelMode">${isEn ? 'Note Labels' : 'Rótulo nas Notas'}</label>
            <select id="selLabelMode">
              <option value="note" ${state.labelMode === 'note' ? 'selected' : ''}>${isEn ? 'Note Names (C, E♭, F♯)' : 'Cifra (C, E♭, F♯)'}</option>
              <option value="interval" ${state.labelMode === 'interval' ? 'selected' : ''}>${isEn ? 'Intervals (1, ♭3, 5)' : 'Intervalos (1, ♭3, 5)'}</option>
              <option value="degree" ${state.labelMode === 'degree' ? 'selected' : ''}>${isEn ? 'Scale Degrees (1–7)' : 'Graus da Escala (1–7)'}</option>
              <option value="cents" ${state.labelMode === 'cents' ? 'selected' : ''}>${isEn ? 'Microtonal Cents (¢)' : 'Cents Microtonais (¢)'}</option>
            </select>
          </div>

          <div class="at-field">
            <label for="selOrientation">${isEn ? 'Orientation' : 'Orientação do Braço'}</label>
            <select id="selOrientation">
              <option value="auto" ${state.fretOrientationMode === 'auto' ? 'selected' : ''}>${isEn ? 'Automatic (Responsive)' : 'Automática (Responsiva)'}</option>
              <option value="horizontal" ${state.fretOrientationMode === 'horizontal' ? 'selected' : ''}>${isEn ? 'Horizontal' : 'Horizontal'}</option>
              <option value="vertical" ${state.fretOrientationMode === 'vertical' ? 'selected' : ''}>${isEn ? 'Vertical' : 'Vertical'}</option>
            </select>
          </div>

          <div class="at-field">
            <label for="selMicroMode">${isEn ? 'Quarter-Tone Display' : 'Exibição de Microtons'}</label>
            <select id="selMicroMode">
              <option value="bend" ${state.microMode === 'bend' ? 'selected' : ''}>${isEn ? 'Micro-Bend (+50¢)' : 'Micro-Bend (+50¢)'}</option>
              <option value="frets24" ${state.microMode === 'frets24' ? 'selected' : ''}>${isEn ? '24-TET Quarter Frets' : 'Trastes 24-TET (¼ Tom)'}</option>
              <option value="slide" ${state.microMode === 'slide' ? 'selected' : ''}>${isEn ? 'Fretless / Slide' : 'Slide / Fretless'}</option>
            </select>
          </div>
        </div>

        <div class="at-field">
          <label for="selArtisticForm">${isEn ? 'Instrument Artistic Form' : 'Forma Artística do Instrumento'}</label>
          <select id="selArtisticForm">
            <option value="auto" ${(!state.artisticFormPref || state.artisticFormPref === 'auto') ? 'selected' : ''}>${isEn ? 'Automatic (follow active theme)' : 'Automática (acompanhar tema ativo)'}</option>
            ${GUITAR_ARTISTIC_FORMS.map((f) => `<option value="${f.id}" ${state.artisticFormPref === f.id ? 'selected' : ''}>${escapeHtml(isEn ? f.nameEn : f.namePt)}</option>`).join('')}
          </select>
        </div>


        <div class="at-pop-section">
          <span class="at-section-kicker">${isEn ? 'LAYERS & ERGONOMICS' : 'CAMADAS & ERGONOMIA'}</span>
          <div class="at-chip-wrap" style="margin-top:8px">
            <button type="button" class="btn-mini ${state.notationOpen ? 'active-mini' : ''}" data-action="toggleNotation">${iconSvg('staff', 13)} ${isEn ? 'Staff / TAB' : 'Partitura / Tab'}</button>
            <button type="button" class="btn-mini ${state.fretWindowOn ? 'active-mini' : ''}" data-action="fwToggle">${iconSvg('fretboard', 13)} ${isEn ? 'Position Box' : 'Janela de Posição'}</button>
            <button type="button" class="btn-mini ${state.harmonicsOn ? 'active-mini' : ''}" data-action="toggleHarmonics">${iconSvg('spark', 13)} ${isEn ? 'Harmonics' : 'Harmônicos'}</button>
            <button type="button" class="btn-mini ${state.voicingOverlayOn ? 'active-mini' : ''}" data-action="toggleVoicingOverlay">${iconSvg('note', 13)} Voicings</button>
            <button type="button" class="btn-mini ${state.scalaOverlayOn ? 'active-mini' : ''}" data-action="toggleScalaOverlay">${iconSvg('flask', 13)} Scala (.scl)</button>
            <button type="button" class="btn-mini ${state.leftHanded ? 'active-mini' : ''}" data-action="toggleLeftHand">${state.leftHanded ? (isEn ? 'Left-Handed' : 'Canhoto') : (isEn ? 'Right-Handed' : 'Destro')}</button>
            <button type="button" class="btn-mini ${state.colorblindMode ? 'active-mini' : ''}" id="btnToggleColorblind" data-action="toggleColorblind">${iconSvg('eye', 13)} ${isEn ? 'Colorblind Shapes' : 'Formas & Daltonismo'}</button>
          </div>
        </div>

        ${state.fretWindowOn ? `
          <div class="at-pop-footer-ribbon">
            <span class="at-section-kicker" dir="ltr">${isEn ? 'WINDOW' : 'JANELA'}: ${state.fretWindowStart}–${endFret}</span>
            <div class="pill-row">
              <button type="button" class="btn-mini" data-action="fwShift" data-delta="-1">◀</button>
              <button type="button" class="btn-mini" data-action="fwShift" data-delta="1">▶</button>
              ${[4, 5, 6].map((sp) => `
                <button type="button" class="btn-mini ${state.fretWindowSpan === sp ? 'active-mini' : ''}" data-action="fwSpan" data-val="${sp}">${sp}c</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="at-pop-footer-ribbon">
          <span class="at-section-kicker">${isEn ? 'EXPORT PLATE' : 'EXPORTAR PRANCHA'}</span>
          <div class="pill-row">
            <button type="button" class="btn-mini" data-action="exportPng">PNG 2×</button>
            <button type="button" class="btn-mini" data-action="exportSvg">SVG</button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // POPOVER 4: SOM, TIMBRE & RITMO
  // =========================================================================
  else {
    titleIcon = 'rhythm';
    titleText = isEn ? 'Sound, Tone & Rhythm' : 'Som, Timbre & Ritmo';
    const tones = [
      { id: 'clean', pt: 'Clean', en: 'Clean' },
      { id: 'jazz', pt: 'Jazz', en: 'Jazz' },
      { id: 'acoustic', pt: 'Acústico', en: 'Acoustic' },
      { id: 'swell', pt: 'Ambient', en: 'Ambient' }
    ];

    const midiSt = midiMpeBridge.getStatus();
    const workletCapable = isAudioWorkletCapable();
    const midiBody = popUi.midiOpen ? `
      <div class="at-accordion-body" id="atMidiBody">
        <div class="at-section-row" style="margin-bottom:10px">
          <span class="soft-tag">${midiSt.connected ? (isEn ? 'Web MIDI Connected' : 'Web MIDI Conectado') : (midiSt.supported ? (isEn ? 'Disconnected' : 'Desconectado') : 'Web MIDI N/A')}</span>
          <div class="pill-row">
            <button type="button" class="btn-mini ${midiSt.connected ? 'active-mini' : ''}" data-action="midiConnect">${iconSvg('cable', 13)} ${midiSt.connected ? (isEn ? 'Reconnect' : 'Reconectar') : (isEn ? 'Connect MIDI' : 'Conectar MIDI')}</button>
            <button type="button" class="btn-mini" data-action="midiTestNote" ${midiSt.connected && midiSt.selectedOutputId ? '' : 'disabled'}>${isEn ? 'Test Note' : 'Testar Nota'}</button>
          </div>
        </div>
        ${midiSt.error ? `<p class="empty-hint" style="margin-bottom:8px">${escapeHtml(midiSt.error)}</p>` : ''}
        <div class="at-pop-grid-2" style="margin-bottom:10px">
          <div class="at-field">
            <label for="selMidiOut">${isEn ? 'MIDI Output (MPE)' : 'Saída MIDI (MPE)'}</label>
            <select id="selMidiOut">
              <option value="">${midiSt.outputs.length ? (isEn ? 'Off' : 'Desativada') : (isEn ? 'No MIDI outputs' : 'Nenhuma saída MIDI')}</option>
              ${midiSt.outputs.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === midiSt.selectedOutputId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div class="at-field">
            <label for="selMidiIn">${isEn ? 'MIDI Input (Controller)' : 'Entrada MIDI (Controlador)'}</label>
            <select id="selMidiIn">
              <option value="">${midiSt.inputs.length ? (isEn ? 'Off' : 'Desativada') : (isEn ? 'No MIDI inputs' : 'Nenhuma entrada MIDI')}</option>
              ${midiSt.inputs.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === midiSt.selectedInputId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="at-chip-wrap">
          <button type="button" class="btn-mini ${midiSt.mpeEnabled ? 'active-mini' : ''}" id="btnToggleMpeMode" data-action="midiToggleMpe">MPE (Ch 2–16): ${midiSt.mpeEnabled ? 'ON' : 'OFF'}</button>
          <button type="button" class="btn-mini ${midiSt.bendRangeSemitones === 2 ? 'active-mini' : ''}" data-action="midiBendRange" data-val="2">Bend ±2st</button>
          <button type="button" class="btn-mini ${midiSt.bendRangeSemitones === 48 ? 'active-mini' : ''}" data-action="midiBendRange" data-val="48">MPE ±48st</button>
          <button type="button" class="btn-mini ${midiSt.inputThruAudio ? 'active-mini' : ''}" data-action="midiToggleThru">MIDI Thru: ${midiSt.inputThruAudio ? 'ON' : 'OFF'}</button>
        </div>
      </div>
    ` : '';

    const fxBody = popUi.fxOpen ? `
      <div class="at-accordion-body">
        <div class="at-slider-grid">
          <label class="at-slider-row">
            <span>Reverb</span>
            <input type="range" id="rngReverb" min="0" max="1" step="0.02" value="${state.reverbMix ?? 0.22}" />
          </label>
          <label class="at-slider-row">
            <span>Delay</span>
            <input type="range" id="rngDelay" min="0" max="0.85" step="0.02" value="${state.delayMix ?? 0.14}" />
          </label>
          <label class="at-slider-row">
            <span>Tremolo</span>
            <input type="range" id="rngTremolo" min="0" max="0.9" step="0.02" value="${state.tremoloDepth ?? 0}" />
          </label>
        </div>
      </div>
    ` : '';

    bodyHtml = `
      <div class="at-pop-body" id="compAudio">
        <div class="at-pop-section" style="margin-top:0;padding-top:0;border-top:0">
          <div class="at-section-row">
            <span class="at-section-kicker">${isEn ? 'TONE PROFILE' : 'TIMBRE'}</span>
            <div class="pill-row">
              ${tones.map((tn) => `
                <button type="button" class="btn-mini ${state.tonePreset === tn.id ? 'active-mini' : ''}" data-action="tonePreset" data-val="${tn.id}">${isEn ? tn.en : tn.pt}</button>
              `).join('')}
            </div>
          </div>
          <div class="at-section-row" style="margin-top:8px">
            <span class="at-section-kicker">A4</span>
            <div class="pill-row" dir="ltr">
              ${A4_PRESETS.map((hz) => `
                <button type="button" class="btn-mini ${Number(state.refA4Hz || 440) === hz ? 'active-mini' : ''}" data-action="setRefA4" data-val="${hz}">${hz} Hz</button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="at-slider-grid">
          <label class="at-slider-row">
            <span>BPM <strong id="lblDeckBpm" dir="ltr">${state.bpm}</strong></span>
            <input type="range" id="rngBpm" min="48" max="200" step="1" value="${state.bpm}" />
          </label>
          <label class="at-slider-row">
            <span>${isEn ? 'Volume' : 'Volume'}</span>
            <input type="range" id="rngMasterVol" min="0.1" max="1" step="0.02" value="${state.masterVolume ?? 0.85}" />
          </label>
        </div>

        <div class="at-pop-section">
          <span class="at-section-kicker">${isEn ? 'PLAYBACK & ACCOMPANIMENT' : 'REPRODUÇÃO & ACOMPANHAMENTO'}</span>
          <div class="at-chip-wrap" style="margin-top:8px">
            <button type="button" class="btn-mini ${state.isPlayingScale ? 'active-mini' : ''}" data-action="playScale">${state.isPlayingScale ? '■ ' + (isEn ? 'Stop' : 'Parar') : '▶ ' + (isEn ? 'Play Scale' : 'Tocar Escala')}</button>
            <button type="button" class="btn-mini ${state.droneOn ? 'active-mini' : ''}" data-action="toggleDrone">${iconSvg('volume', 13)} Drone</button>
            <button type="button" class="btn-mini ${state.droneFifth ? 'active-mini' : ''}" data-action="toggleDroneFifth">+5ª</button>
            <button type="button" class="btn-mini ${state.rhythmPlaying ? 'active-mini' : ''}" data-action="toggleRhythm">${iconSvg('rhythm', 13)} ${isEn ? 'Rhythm' : 'Ritmo'}</button>
            <button type="button" class="btn-mini" data-action="recoverAudio">${iconSvg('bolt', 13)} ${isEn ? 'Reset Audio' : 'Reativar Áudio'}</button>
          </div>
        </div>

        <div class="at-accordion">
          <button type="button" class="at-accordion-trigger" id="btnToggleMidi" data-action="toggleMidi" aria-expanded="${popUi.midiOpen}">
            <span>${iconSvg('cable', 14)} ${isEn ? 'Web MIDI / MPE & Low-Latency DSP' : 'Web MIDI / MPE & DSP Baixa Latência'} · <small class="mono-tag">${workletCapable ? 'AudioWorklet' : 'Analyser'}</small></span>
            <span>${popUi.midiOpen ? '▴' : '▾'}</span>
          </button>
          ${midiBody}
        </div>

        <div class="at-accordion">
          <button type="button" class="at-accordion-trigger" id="btnToggleFx" data-action="toggleFx" aria-expanded="${popUi.fxOpen}">
            <span>${iconSvg('sliders', 14)} ${isEn ? 'Studio Effects (Reverb · Delay · Tremolo)' : 'Efeitos de Estúdio (Reverb · Delay · Tremolo)'}</span>
            <span>${popUi.fxOpen ? '▴' : '▾'}</span>
          </button>
          ${fxBody}
        </div>
      </div>
    `;
  }

  setSafeHtml(panel, `
    <div class="at-popover-header">
      <div class="at-popover-title">
        ${iconSvg(titleIcon, 16)}
        <h3>${escapeHtml(titleText)}</h3>
      </div>
      <button type="button" class="at-popover-close" data-action="closeCompartment" aria-label="Fechar">✕</button>
    </div>
    ${bodyHtml}
  `);

  // --- Delegação única de Selects ---
  panel.onchange = (ev) => {
    const target = ev.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const st = getState();
    const id = target.id;
    const val = target.value;

    if (id === 'selScale') {
      stopPlaybackIfNeeded();
      const reveal = st.fretDisplayMode === 'clean' ? resolveFretDisplayPatch('position', st) : {};
      setState({ ...reveal, scaleId: val, customScaleIntervalsQ: null, scalaOverlayOn: false, voicingOverlayOn: false, inspectedNote: null });
    } else if (id === 'selDeckChord') {
      stopPlaybackIfNeeded();
      const chosen = DB.chords.find((c) => c.id === val) || DB.chords[0];
      const reveal = st.fretDisplayMode === 'clean' ? resolveFretDisplayPatch('position', st) : {};
      if (popUi.chordDisplayMode === 'all' && chosen) {
        setState({
          ...reveal,
          harmonyMode: 'catalog',
          chordId: chosen.id,
          voicingOverlayOn: false,
          customScaleIntervalsQ: [...chosen.intervalsQ],
          customScaleNamePt: chosen.namePt,
          customScaleNameEn: chosen.nameEn,
          selectedVoicingIdx: 0,
          inspectedNote: null
        });
      } else {
        setState({
          ...reveal,
          harmonyMode: 'catalog',
          chordId: val,
          customScaleIntervalsQ: null,
          voicingOverlayOn: true,
          selectedVoicingIdx: 0,
          inspectedNote: null
        });
      }
    } else if (id === 'selRoot') {
      const nextRoot = Number(val);
      if (st.droneOn) synthEngine.updateDrone(true, nextRoot, st.droneFifth);
      setState({ rootQ: nextRoot, inspectedNote: null });
    } else if (id === 'selTuning') {
      applyTuningById(val);
    } else if (id === 'selNeckClarity') {
      setState(resolveFretDisplayPatch(val, st));
    } else if (id === 'selLabelMode') {
      setState({ labelMode: val });
    } else if (id === 'selOrientation') {
      setState({ fretOrientationMode: val, fretZoomOverride: null });
    } else if (id === 'selMicroMode') {
      setState({ microMode: val });
    } else if (id === 'selArtisticForm') {
      setState({ artisticFormPref: val || 'auto' });
    } else if (id === 'selMidiOut') {
      midiMpeBridge.setOutputPort(val);
      renderDeckPanel(st);
    } else if (id === 'selMidiIn') {
      midiMpeBridge.setInputPort(val);
      renderDeckPanel(st);
    }
  };

  // --- Delegação única de Inputs (Busca & Sliders) ---
  panel.oninput = (ev) => {
    const target = ev.target;
    if (!(target instanceof HTMLInputElement)) return;
    const id = target.id;

    if (id === 'inpScaleSearch') {
      setState({ scaleSearch: target.value });
    } else if (id === 'rngBpm') {
      const bpm = Number(target.value);
      const lbl = panel.querySelector('#lblDeckBpm');
      if (lbl) lbl.textContent = String(bpm);
      setState({ bpm });
    } else if (id === 'rngMasterVol') {
      const v = Number(target.value);
      synthEngine.updateToneFx({ masterVolume: v });
      setState({ masterVolume: v });
    } else if (id === 'rngReverb') {
      const v = Number(target.value);
      synthEngine.updateToneFx({ reverbMix: v });
      setState({ reverbMix: v });
    } else if (id === 'rngDelay') {
      const v = Number(target.value);
      synthEngine.updateToneFx({ delayMix: v });
      setState({ delayMix: v });
    } else if (id === 'rngTremolo') {
      const v = Number(target.value);
      synthEngine.updateToneFx({ tremoloDepth: v });
      setState({ tremoloDepth: v });
    }
  };

  // --- Delegação única de Botões ---
  panel.onclick = (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('button[data-action]') : null;
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const st = getState();

    if (action === 'closeCompartment') {
      setState({ deckCompartment: null });
    } else if (action === 'toggleFineTune') {
      popUi.fineTuneOpen = !popUi.fineTuneOpen;
      renderDeckPanel(st);
    } else if (action === 'toggleAtlas') {
      popUi.atlasOpen = !popUi.atlasOpen;
      if (popUi.atlasOpen) {
        setState({ deckCompartment: null });
        renderScaleCatalogModal(getState());
      } else {
        closeScaleCatalogModal();
      }
    } else if (action === 'setScaleSubTab') {
      const tab = btn.getAttribute('data-val') === 'chords' ? 'chords' : 'scales';
      popUi.scaleSubTab = tab;
      if (tab === 'chords' && !st.voicingOverlayOn && !st.customScaleIntervalsQ) {
        const reveal = st.fretDisplayMode === 'clean' ? resolveFretDisplayPatch('position', st) : {};
        setState({ ...reveal, harmonyMode: 'catalog', voicingOverlayOn: true });
      } else {
        renderDeckPanel(st);
      }
    } else if (action === 'chordModeVoicing') {
      popUi.chordDisplayMode = 'voicing';
      const reveal = st.fretDisplayMode === 'clean' ? resolveFretDisplayPatch('position', st) : {};
      setState({ ...reveal, harmonyMode: 'catalog', customScaleIntervalsQ: null, voicingOverlayOn: true });
    } else if (action === 'chordModeAll') {
      popUi.chordDisplayMode = 'all';
      const ch = getActiveChord();
      const reveal = st.fretDisplayMode === 'clean' ? resolveFretDisplayPatch('position', st) : {};
      setState({
        ...reveal,
        harmonyMode: 'catalog',
        voicingOverlayOn: false,
        customScaleIntervalsQ: ch ? [...ch.intervalsQ] : null,
        customScaleNamePt: ch?.namePt || 'Acorde',
        customScaleNameEn: ch?.nameEn || 'Chord'
      });
    } else if (action === 'openChordBuilderTab') {
      setState({ deckCompartment: null, activeTab: 'harmony', workspaceOpen: true });
    } else if (action === 'deckStrumChord') {
      const v = getActiveVoicing();
      if (v) synthEngine.strumVoicing(v);
    } else if (action === 'deckArpChord') {
      const v = getActiveVoicing();
      if (v) {
        synthEngine.arpeggiateVoicing(v);
      } else {
        const ch = getActiveChord();
        (ch?.intervalsQ || []).forEach((q, idx) => {
          setTimeout(() => synthEngine.pluckQ(96 + mod24(st.rootQ + q), { duration: 1.1, velocity: 0.35 }), idx * 140);
        });
      }
    } else if (action === 'deckPrevVoicing' || action === 'deckNextVoicing') {
      const len = st.computedVoicings?.length || 0;
      if (len > 1) {
        const delta = action === 'deckNextVoicing' ? 1 : -1;
        const nextIdx = ((st.selectedVoicingIdx || 0) + delta + len) % len;
        setState({ voicingOverlayOn: true, customScaleIntervalsQ: null, selectedVoicingIdx: nextIdx });
        const v = getState().computedVoicings[nextIdx];
        if (v) synthEngine.strumVoicing(v);
      }
    } else if (action === 'deckClearChord') {
      popUi.chordDisplayMode = 'voicing';
      setState({ voicingOverlayOn: false, customScaleIntervalsQ: null });
    } else if (action === 'toggleFx') {
      popUi.fxOpen = !popUi.fxOpen;
      renderDeckPanel(st);
    } else if (action === 'toggleMidi') {
      popUi.midiOpen = !popUi.midiOpen;
      renderDeckPanel(st);
    } else if (action === 'midiConnect') {
      midiMpeBridge.connect().then(() => renderDeckPanel(getState()));
    } else if (action === 'midiTestNote') {
      midiMpeBridge.sendNoteQ(96 + mod24(st.rootQ), { durationSec: 0.7, velocity: 0.8 });
      showToast('MIDI MPE Note enviada', 'info');
    } else if (action === 'midiToggleMpe') {
      midiMpeBridge.setConfig({ mpeEnabled: !midiMpeBridge.mpeEnabled });
      renderDeckPanel(st);
    } else if (action === 'midiBendRange') {
      midiMpeBridge.setConfig({ bendRangeSemitones: Number(btn.getAttribute('data-val')) || 2 });
      renderDeckPanel(st);
    } else if (action === 'midiToggleThru') {
      midiMpeBridge.setConfig({ inputThruAudio: !midiMpeBridge.inputThruAudio });
      renderDeckPanel(st);
    } else if (action === 'openLiveTuner') {
      setState({ deckCompartment: null });
      startLineMode();
    } else if (action === 'openTensionTab') {
      setState({ deckCompartment: null, activeTab: 'tension', workspaceOpen: true });
    } else if (action === 'toggleNotation') {
      setState({ notationOpen: !st.notationOpen });
    } else if (action === 'category') {
      const cat = btn.getAttribute('data-val') || 'all';
      const nextFiltered = getFilteredScales({ ...st, category: cat });
      const stillVisible = nextFiltered.some((s) => s.id === st.scaleId);
      setState({
        category: cat,
        customScaleIntervalsQ: null,
        scalaOverlayOn: false,
        scaleId: stillVisible ? st.scaleId : (nextFiltered[0]?.id || st.scaleId)
      });
    } else if (action === 'tempFilter') {
      const tf = btn.getAttribute('data-val') || 'all';
      const nextFiltered = getFilteredScales({ ...st, temperamentFilter: tf });
      const stillVisible = nextFiltered.some((s) => s.id === st.scaleId);
      setState({
        temperamentFilter: tf,
        customScaleIntervalsQ: null,
        scalaOverlayOn: false,
        scaleId: stillVisible ? st.scaleId : (nextFiltered[0]?.id || st.scaleId)
      });
    } else if (action === 'pickScale') {
      stopPlaybackIfNeeded();
      const revealPatch = st.fretDisplayMode === 'clean' ? resolveFretDisplayPatch('position', st) : {};
      setState({
        ...revealPatch,
        scaleId: btn.getAttribute('data-id'),
        customScaleIntervalsQ: null,
        scalaOverlayOn: false,
        inspectedNote: null
      });
    } else if (action === 'clearFilters') {
      setState({ category: 'all', temperamentFilter: 'all', scaleSearch: '' });
    } else if (action === 'setStringCount') {
      const nextCnt = Number(btn.getAttribute('data-val'));
      const firstMatch = DB.tunings.find((tun) => tun.stringsQ.length === nextCnt);
      if (firstMatch) {
        stopPlaybackIfNeeded();
        setState({
          stringCount: nextCnt,
          tuningId: firstMatch.id,
          customStringsQ: [...firstMatch.stringsQ],
          inspectedNote: null
        });
      }
    } else if (action === 'quickTuning') {
      applyTuningById(btn.getAttribute('data-id'));
    } else if (action === 'toggleLeftHand') {
      setState({ leftHanded: !st.leftHanded });
    } else if (action === 'toggleColorblind') {
      setState({ colorblindMode: !st.colorblindMode });
    } else if (action === 'fwToggle') {
      const nextMode = st.fretWindowOn ? 'octave' : 'position';
      setState(resolveFretDisplayPatch(nextMode, st));
    } else if (action === 'fwShift') {
      const curMax = getEffectiveFretZoom(st);
      const d = Number(btn.getAttribute('data-delta'));
      const maxStart = Math.max(0, curMax - st.fretWindowSpan);
      setState({ fretWindowStart: Math.max(0, Math.min(maxStart, st.fretWindowStart + d)) });
    } else if (action === 'fwSpan') {
      const curMax = getEffectiveFretZoom(st);
      const sp = Number(btn.getAttribute('data-val'));
      const maxStart = Math.max(0, curMax - sp);
      setState({ fretWindowSpan: sp, fretWindowStart: Math.min(st.fretWindowStart, maxStart) });
    } else if (action === 'exportPng' || action === 'exportSvg') {
      const sc = getActiveScale();
      const tun = getActiveTuning();
      const th = getThemeById(st.theme);
      const meta = {
        title: `${qToNoteName(st.rootQ, false)} ${st.lang === 'en' ? sc.nameEn : sc.namePt}`,
        formula: sc.intervalsQ.map((iv) => intervalQToLabel(iv)).join(' · '),
        tuningLabel: `${st.customStringsQ.length}c ${tun.short}`,
        themeName: st.lang === 'en' ? th.nameEn : th.namePt
      };
      if (action === 'exportPng') exportFretboardPlatePng(meta);
      else exportFretboardPlateSvg(meta);
    } else if (action === 'playScale') {
      toggleScalePlayback(st);
    } else if (action === 'toggleDrone') {
      const next = !st.droneOn;
      synthEngine.updateDrone(next, st.rootQ, st.droneFifth);
      setState({ droneOn: next });
    } else if (action === 'toggleDroneFifth') {
      const next = !st.droneFifth;
      if (st.droneOn) synthEngine.updateDrone(true, st.rootQ, next);
      setState({ droneFifth: next });
    } else if (action === 'toggleRhythm') {
      toggleRhythmPlayback();
    } else if (action === 'toggleVoicingOverlay') {
      setState({ voicingOverlayOn: !st.voicingOverlayOn });
    } else if (action === 'toggleHarmonics') {
      setState({ harmonicsOn: !st.harmonicsOn });
    } else if (action === 'toggleScalaOverlay') {
      setState({ scalaOverlayOn: !st.scalaOverlayOn, inspectedNote: null });
    } else if (action === 'setRefA4') {
      const hz = Number(btn.getAttribute('data-val'));
      setState({ refA4Hz: hz });
      const cur = getState();
      if (cur.droneOn) synthEngine.updateDrone(true, cur.rootQ, cur.droneFifth);
      synthEngine.pluckQ(114, { duration: 1.0, velocity: 0.3 });
      showToast(`A4 = ${hz} Hz`, 'info');
    } else if (action === 'recoverAudio') {
      synthEngine.recoverAudioEngine().then(() => {
        synthEngine.pluckQ(96 + mod24(st.rootQ), { duration: 1.0, velocity: 0.28 });
        showToast(t(st.lang, 'toastAudioRecovered'), 'success');
      });
    } else if (action === 'tonePreset') {
      const preset = btn.getAttribute('data-val');
      const delayMix = preset === 'swell' ? Math.max(st.delayMix, 0.42) : st.delayMix;
      synthEngine.updateToneFx({ tonePreset: preset, delayMix });
      synthEngine.pluckQ(96 + mod24(st.rootQ), { duration: 1.3, velocity: 0.34 });
      setState({ tonePreset: preset, delayMix });
    } else if (action === 'saveCustomTuning') {
      const inp = /** @type {HTMLInputElement | null} */ (panel.querySelector('#inpCustomTuningName'));
      const created = createCustomTuning({ name: (inp?.value || '').trim(), stringsQ: st.customStringsQ });
      if (!created) return;
      const nextList = [created, ...(st.customTunings || []).filter((x) => x.short.toLowerCase() !== created.short.toLowerCase())].slice(0, 32);
      setState({ customTunings: nextList, tuningId: created.id, stringCount: created.stringsQ.length, customStringsQ: [...created.stringsQ] });
      showToast(`${t(st.lang, 'toastScordSaved')}: ${created.short}`, 'success');
    } else if (action === 'resetTuning') {
      const tun = getActiveTuning();
      setState({ customStringsQ: [...tun.stringsQ] });
    } else if (action === 'retune') {
      const idx = Number(btn.getAttribute('data-idx'));
      const delta = Number(btn.getAttribute('data-delta'));
      const updated = [...st.customStringsQ];
      updated[idx] = Math.max(46, Math.min(168, updated[idx] + delta));
      synthEngine.pluckQ(updated[idx], { duration: 1.1, velocity: 0.34 });
      setState({ customStringsQ: updated });
    }
  };
}

function applyTuningById(tuningId) {
  stopPlaybackIfNeeded();
  const tun = findTuningById(tuningId) || DB.tunings[0];
  setState({ stringCount: tun.stringsQ.length, tuningId: tun.id, customStringsQ: [...tun.stringsQ], inspectedNote: null });
}

export function stopPlaybackIfNeeded() {
  synthEngine.stopScaleSequence();
  synthEngine.stopEtudeSequencer();
  setState({ isPlayingScale: false, playingPcQ: null, etudePlaying: false, etudeActiveIdx: -1 });
}

export function toggleScalePlayback(state) {
  if (state.isPlayingScale) {
    stopPlaybackIfNeeded();
    return;
  }

  if (state.fretDisplayMode === 'clean' && !state.scalaOverlayOn) {
    const openItems = state.customStringsQ.map((sq) => ({ freq: qToFreq(sq), pc: mod24(sq) }));
    setState({ isPlayingScale: true });
    synthEngine.playFreqSequence(openItems, {
      bpm: Math.max(96, state.bpm),
      onStep: (item) => setState({ playingPcQ: item.pc }),
      onComplete: () => setState({ isPlayingScale: false, playingPcQ: null })
    });
    return;
  }

  if (state.scalaOverlayOn) {
    const parsed = parseSclText(state.scalaCustomText || getScalaPresetById(state.scalaPresetId).scl);
    if (parsed.ok) {
      const seq = buildScalaPlayFrequencies({ parsed, rootQ: state.rootQ });
      setState({ isPlayingScale: true });
      synthEngine.playFreqSequence(seq, {
        bpm: state.bpm,
        onComplete: () => setState({ isPlayingScale: false, playingPcQ: null })
      });
      return;
    }
  }

  const scale = getActiveScale();
  setState({ isPlayingScale: true });
  synthEngine.playScaleSequence({
    rootQ: state.rootQ,
    intervalsQ: scale.intervalsQ,
    bpm: state.bpm,
    onStep: (pcQ) => setState({ playingPcQ: pcQ }),
    onComplete: () => setState({ isPlayingScale: false, playingPcQ: null })
  });
}

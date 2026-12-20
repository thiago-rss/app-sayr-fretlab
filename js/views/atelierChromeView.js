// @ts-check
/**
 * atelierChromeView.js — Cromagem Arquitetural Estilo Oud Visualizer para o Sayr FretLab v10.4
 * - Cabeçalho: Tocar Escala + 4 botões circulares somente ícone (Mic, Legenda, Temas, Opções)
 * - Barra Flutuante de 4 Segmentos em pílula (Afinação & Tônica | Escala / Modo | Braço & Guias | Som & Ritmo)
 * - Chaves de Posição Clicáveis acima do braço (I · 0–5 | II · 5–10 | III · 10–15)
 * - Dock Inferior Unificado (pílula recolhida <-> folha editorial expandida) + Popover Ferramentas ▾
 */
import { resolveFretDisplayPatch } from '../core/fretClarity.js';
import { qToNoteName } from '../core/theory24.js';
import { escapeHtml } from '../core/securityGuard.js';
import { iconSvg } from '../core/uiIcons.js';
import {
  getActiveScale,
  getActiveTuning,
  getState,
  setState
} from '../state/store.js';
import { toggleScalePlayback } from './deckPanelsView.js';
import { setSetlistDrawerOpen } from './stageSetlistView.js';
import { CAGED_FORMS } from '../core/fingeringSystems.js';
import { isRiffRecorderOpen, setRiffRecorderOpen } from './riffRecorderView.js';
import { setAssignmentModalOpen } from './assignmentView.js';
import { STUDY_LESSONS } from '../core/studyGuide.js';
import { exportFretboardPlateSvg } from '../core/plateExporter.js';

import { setSafeHtml } from '../core/safeDom.js';
const POSITION_PRESETS = Object.freeze([
  { id: 'p1', labelPt: 'I · 1ª Pos (0–5)', labelEn: 'I · Open (0–5)', start: 0, span: 5 },
  { id: 'p2', labelPt: 'II · 2ª Pos (5–10)', labelEn: 'II · Mid (5–10)', start: 5, span: 5 },
  { id: 'p3', labelPt: 'III · 3ª Pos (10–15)', labelEn: 'III · High (10–15)', start: 10, span: 5 }
]);

const LABEL_SHORT = Object.freeze({
  pt: { note: 'Notas', interval: 'Intervalos', degree: 'Graus', cents: 'Cents' },
  en: { note: 'Notes', interval: 'Intervals', degree: 'Degrees', cents: 'Cents' }
});

const CLARITY_SHORT = Object.freeze({
  pt: { clean: 'Livre', position: 'Posição', octave: '0–12', full: '0–22' },
  en: { clean: 'Free', position: 'Position', octave: '0–12', full: '0–22' }
});

const STUDIO_TOOLS_MENU = Object.freeze([
  { tab: 'scala', ico: 'flask', pt: 'Scala (.scl) & Lab EDO', en: 'Scala (.scl) & EDO Lab' },
  { tab: 'tension', ico: 'wrench', pt: 'Tensão de Cordas & Luthieria', en: 'String Tension & Luthier' },
  { tab: 'harmony', ico: 'note', pt: 'Harmonia & Voicings', en: 'Harmony & Voicings' },
  { tab: 'etude', ico: 'staff', pt: 'Gerador de Estudos (Etudes)', en: 'Etude Generator' },
  { tab: 'vamp', ico: 'rhythm', pt: 'Vamp & Progressões', en: 'Vamp & Progressions' },
  { tab: 'rhythm', ico: 'rhythm', pt: 'Ciclos Rítmicos', en: 'Rhythm Cycles' },
  { tab: 'ear', ico: 'headphones', pt: 'Treino Auditivo', en: 'Ear Trainer' },
  { tab: 'glossary', ico: 'book', pt: 'Glossário Interativo', en: 'Interactive Glossary' },
  { tab: 'line', ico: 'mic', pt: 'Afinador & Line Mode (DI)', en: 'Tuner & Line Mode (DI)' },
  { action: 'riff', ico: 'note', pt: 'Gravador de Riffs & Motivos', en: 'Riff & Motif Recorder' },
  { action: 'assignment', ico: 'grad', pt: 'Criar Tarefa (Professor)', en: 'Create Assignment (Teacher)' },
  { action: 'setlist', ico: 'guitar', pt: 'Setlist de Palco (Pedal BT)', en: 'Stage Setlist (BT Pedal)' }
]);

const LEGEND_STORAGE_KEY = 'sayr_fretlab_legend_visible_v10';

let toolsMenuOpen = false;
let legendVisible = true;
try {
  if (typeof localStorage !== 'undefined' && localStorage.getItem(LEGEND_STORAGE_KEY) === '0') {
    legendVisible = false;
  }
} catch {}

function syncStageLegendVisibility() {
  if (typeof document === 'undefined') return;
  const footerBar = document.querySelector('.stage-footer-bar');
  if (footerBar) {
    footerBar.setAttribute('data-legend-hidden', legendVisible ? 'false' : 'true');
  }
  const legendBtn = document.getElementById('btnTopLegend');
  if (legendBtn) {
    legendBtn.classList.toggle('is-active', legendVisible);
    legendBtn.setAttribute('aria-pressed', String(legendVisible));
  }
}

export function setToolsMenuOpen(open) {
  toolsMenuOpen = Boolean(open);
  renderAtelierChrome(getState());
}

export function renderAtelierChrome(state) {
  if (typeof document === 'undefined') return;
  const isEn = state.lang !== 'pt';
  const scale = getActiveScale();
  const tuning = getActiveTuning();
  const rootName = qToNoteName(state.rootQ, false);
  const scaleName = isEn ? scale.nameEn : scale.namePt;
  const clarityLbl = (isEn ? CLARITY_SHORT.en : CLARITY_SHORT.pt)[state.fretDisplayMode] || 'Posição';
  const labelLbl = (isEn ? LABEL_SHORT.en : LABEL_SHORT.pt)[state.labelMode] || 'Notas';
  const toneLbl = String(state.tonePreset || 'clean').replace(/^./, (c) => c.toUpperCase());

  // 1. Barra de Comando Flutuante de 4 Segmentos em Pílula
  const cmdBar = document.getElementById('atelierCommandBar');
  if (cmdBar) {
    const openComp = state.deckCompartment;
    setSafeHtml(cmdBar, `
      <button type="button" class="atelier-cmd-seg ${openComp === 'tuning' ? 'is-active' : ''}" id="cmdSegTuning" data-cmd-seg="tuning" aria-expanded="${openComp === 'tuning'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${iconSvg('tuning', 12)} ${isEn ? 'Tuning & Root' : 'Afinação & Tônica'}</span>
          <span class="atelier-cmd-val" dir="ltr">${escapeHtml(tuning.short)} (${state.customStringsQ.length}c) · ${escapeHtml(rootName)}</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>

      <button type="button" class="atelier-cmd-seg ${openComp === 'scale' || openComp === 'setup' ? 'is-active' : ''}" id="cmdSegScale" data-cmd-seg="scale" aria-expanded="${openComp === 'scale' || openComp === 'setup'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${iconSvg('note', 12)} ${isEn ? 'Scale / Mode' : 'Escala / Modo'}</span>
          <span class="atelier-cmd-val">${escapeHtml(scaleName)} (${escapeHtml(rootName)})</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>

      <button type="button" class="atelier-cmd-seg ${openComp === 'neck' ? 'is-active' : ''}" id="cmdSegNeck" data-cmd-seg="neck" aria-expanded="${openComp === 'neck'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${iconSvg('fretboard', 12)} ${isEn ? 'Fretboard & Guides' : 'Braço & Guias'}</span>
          <span class="atelier-cmd-val">${escapeHtml(clarityLbl)} · ${escapeHtml(labelLbl)}</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>

      <button type="button" class="atelier-cmd-seg ${openComp === 'audio' ? 'is-active' : ''}" id="cmdSegAudio" data-cmd-seg="audio" aria-expanded="${openComp === 'audio'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${iconSvg('rhythm', 12)} ${isEn ? 'Sound & Rhythm' : 'Som & Ritmo'}</span>
          <span class="atelier-cmd-val" dir="ltr">${escapeHtml(toneLbl)} · ${state.bpm} BPM</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>
    `);

    if (!cmdBar.dataset.bound) {
      cmdBar.dataset.bound = '1';
      cmdBar.addEventListener('click', (ev) => {
        const btn = /** @type {HTMLElement | null} */ (ev.target instanceof Element ? ev.target.closest('button[data-cmd-seg]') : null);
        if (!btn) return;
        ev.stopPropagation();
        toolsMenuOpen = false;
        const seg = btn.dataset.cmdSeg;
        const st = getState();
        const targetComp = seg === 'tuning' ? 'tuning' : (seg === 'neck' ? 'neck' : (seg === 'audio' ? 'audio' : 'scale'));
        const nextComp = st.deckCompartment === targetComp ? null : targetComp;
        setState({
          deckCompartment: nextComp,
          headerMenuOpen: false,
          themeDrawerOpen: false,
          snapshotsOpen: false
        });
        if (nextComp === 'scale') {
          setTimeout(() => { document.getElementById('selScale')?.focus(); }, 40);
        } else if (nextComp === 'tuning') {
          setTimeout(() => { document.getElementById('selTuning')?.focus(); }, 40);
        }
      });
    }
  }

  // 2. Chaves de Posição + Sistemas 3NPS & CAGED acima do braço
  const posStrip = document.getElementById('atelierPosStrip');
  if (posStrip) {
    const fSys = state.fingeringSystem || 'none';
    const isPos = state.fretWindowOn && fSys === 'none';
    const shapeIdx = Number(state.fingeringShapeIdx || 0);

    let shapePillsHtml = '';
    if (fSys === '3nps') {
      const count = Math.max(3, Math.min(8, scale.intervalsQ.length));
      shapePillsHtml = Array.from({ length: count }, (_, idx) => `
        <button type="button" class="atelier-pos-pill ${shapeIdx % count === idx ? 'is-active' : ''}" data-fing-shape="${idx}">3NPS · P${idx + 1}</button>
      `).join('');
    } else if (fSys === 'caged') {
      shapePillsHtml = CAGED_FORMS.map((letter, idx) => `
        <button type="button" class="atelier-pos-pill ${shapeIdx % 5 === idx ? 'is-active' : ''}" data-fing-shape="${idx}">CAGED · ${letter}</button>
      `).join('');
    } else {
      shapePillsHtml = POSITION_PRESETS.map((p) => {
        const active = isPos && state.fretWindowStart === p.start;
        return `<button type="button" class="atelier-pos-pill ${active ? 'is-active' : ''}" data-pos-id="${p.id}" data-start="${p.start}" data-span="${p.span}">${isEn ? p.labelEn : p.labelPt}</button>`;
      }).join('');
    }

    setSafeHtml(posStrip, `
      <div class="atelier-sys-switch" role="group" aria-label="Sistema de Digitação">
        <button type="button" class="atelier-sys-btn ${fSys === 'none' ? 'is-active' : ''}" data-fing-sys="none">${isEn ? 'Positions' : 'Posições'}</button>
        <button type="button" class="atelier-sys-btn ${fSys === '3nps' ? 'is-active' : ''}" id="btnSys3nps" data-fing-sys="3nps">3NPS</button>
        <button type="button" class="atelier-sys-btn ${fSys === 'caged' ? 'is-active' : ''}" id="btnSysCaged" data-fing-sys="caged">CAGED</button>
      </div>
      ${shapePillsHtml}
      <button type="button" class="atelier-pos-play" id="btnAtelierPosPlay" title="${isEn ? 'Play Scale' : 'Tocar Escala'}" aria-label="Play Scale">${state.isPlayingScale ? '■' : '▶'}</button>
    `);

    if (!posStrip.dataset.bound) {
      posStrip.dataset.bound = '1';
      posStrip.addEventListener('click', (ev) => {
        const target = ev.target instanceof Element ? ev.target : null;
        if (!target) return;
        const playBtn = target.closest('#btnAtelierPosPlay');
        if (playBtn) {
          toggleScalePlayback(getState());
          return;
        }
        const sysBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-fing-sys]'));
        if (sysBtn) {
          const nextSys = sysBtn.dataset.fingSys || 'none';
          const st = getState();
          if (nextSys === 'none') {
            setState({ fingeringSystem: 'none' });
          } else {
            setState({
              fingeringSystem: nextSys,
              fingeringShapeIdx: 0,
              fretDisplayMode: st.fretDisplayMode === 'clean' ? 'full' : (nextSys === '3nps' ? 'full' : 'octave'),
              fretWindowOn: false,
              fretZoomOverride: nextSys === '3nps' ? 22 : 12
            });
          }
          return;
        }
        const shapeBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-fing-shape]'));
        if (shapeBtn) {
          const idx = Number(shapeBtn.dataset.fingShape) || 0;
          setState({ fingeringShapeIdx: idx });
          return;
        }
        const posBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-pos-id]'));
        if (!posBtn) return;
        const start = Number(posBtn.dataset.start) || 0;
        const span = Number(posBtn.dataset.span) || 5;
        const zoomNeeded = start + span > 12 ? 22 : 12;
        setState({
          fingeringSystem: 'none',
          fretDisplayMode: 'position',
          fretWindowOn: true,
          fretWindowStart: start,
          fretWindowSpan: span,
          fretZoomOverride: zoomNeeded
        });
      });
    }
  }

  // 3. Dock Inferior Flutuante em 2 Níveis + Popover "Ferramentas ▾" (Padrão Oud Visualizer)
  const dock = document.getElementById('atelierBottomDock');
  if (dock) {
    const doneCount = Array.isArray(state.completedLessons) ? state.completedLessons.length : 0;
    const totalLessons = STUDY_LESSONS.length || 40;
    const isOpen = Boolean(state.workspaceOpen);
    const activeTab = state.activeTab || 'dossier';
    const auxTool = STUDIO_TOOLS_MENU.find((x) => x.tab === activeTab);

    dock.classList.toggle('is-expanded', isOpen);
    document.body.classList.toggle('atelier-workspace-open', isOpen);

    const toolsPopoverHtml = toolsMenuOpen ? `
      <div class="atelier-tools-popover" id="atelierToolsPopover" role="menu">
        <div class="atelier-tools-head">
          <span>${isEn ? 'Studio Tools' : 'Ferramentas do Estúdio'}</span>
          <button type="button" class="atelier-tools-close" data-dock-act="closeTools" aria-label="Fechar">✕</button>
        </div>
        <div class="atelier-tools-grid">
          ${STUDIO_TOOLS_MENU.map((item) => {
            const isActiveTool = isOpen && item.tab && activeTab === item.tab;
            const attr = item.tab ? `data-dock-tab="${item.tab}"` : `data-dock-act="${item.action}"`;
            return `<button type="button" class="atelier-tool-row ${isActiveTool ? 'is-active' : ''}" ${attr} role="menuitem">${iconSvg(item.ico, 15)}<span>${escapeHtml(isEn ? item.en : item.pt)}</span></button>`;
          }).join('')}
        </div>
      </div>
    ` : '';

    setSafeHtml(dock, `
      <div class="atelier-dock-clarity" role="group" aria-label="Clareza do Braço">
        <span class="atelier-clarity-label">${isEn ? 'CLARITY' : 'CLAREZA'}</span>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'clean' ? 'is-active' : ''}" data-clarity="clean">${isEn ? 'Free' : 'Livre'}</button>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'position' ? 'is-active' : ''}" data-clarity="position">${isEn ? 'Position' : 'Posição'}</button>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'octave' ? 'is-active' : ''}" data-clarity="octave">0–12</button>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'full' ? 'is-active' : ''}" data-clarity="full">0–22</button>
        <button type="button" class="atelier-clarity-chip ${state.fretWindowOn && state.fretWindowStart > 0 ? 'is-active' : ''}" id="btnCapoBoxCycle" data-dock-act="cycleCapoBox" dir="ltr" title="${isEn ? 'Virtual Capo / Box Filter' : 'Capotraste Virtual / Filtro de Casas'}">Capo: ${state.fretWindowOn && state.fretWindowStart > 0 ? state.fretWindowStart : 'OFF'}</button>
        <button type="button" class="atelier-clarity-chip" id="btnPocketDiagramSvg" data-dock-act="exportPocketSvg" title="${isEn ? 'Quick Pocket Diagram (.svg)' : 'Exportar Diagrama de Bolso (.svg)'}">${iconSvg('download', 13)} SVG</button>
        <span class="atelier-clarity-sep" aria-hidden="true"></span>
        <button type="button" class="atelier-clarity-chip ${state.notationOpen ? 'is-active' : ''}" data-dock-act="toggleNotation">${iconSvg('staff', 13)} ${isEn ? 'Staff' : 'Pauta'}</button>
        <button type="button" class="atelier-clarity-chip ${isRiffRecorderOpen() ? 'is-active' : ''}" id="btnClarityRiff" data-dock-act="toggleRiff">${iconSvg('note', 13)} ${isEn ? 'Riff Rec' : 'Riffs'}</button>
        <div class="atelier-tools-anchor">
          <button type="button" class="atelier-clarity-chip ${toolsMenuOpen || (isOpen && auxTool) ? 'is-active' : ''}" id="btnAtelierTools" data-dock-act="toggleTools" aria-expanded="${toolsMenuOpen}">
            ${iconSvg('sliders', 13)} ${isEn ? 'Tools' : 'Ferramentas'} ▾
          </button>
          ${toolsPopoverHtml}
        </div>
        <button type="button" class="atelier-clarity-chip" data-dock-act="openPalette" dir="ltr">⌘K</button>
      </div>

      <div class="atelier-dock-primary ${isOpen ? 'is-sheet-header' : ''}" role="toolbar" aria-label="Estúdio">
        <div class="atelier-dock-tabs">
          <button type="button" class="atelier-dock-tab ${isOpen && activeTab === 'dossier' ? 'is-active' : ''}" data-dock-tab="dossier">
            ${iconSvg('book', 14)}<span>${isEn ? 'About Scale' : 'Sobre a Escala'}</span>
          </button>
          <button type="button" class="atelier-dock-tab ${isOpen && activeTab === 'radar' ? 'is-active' : ''}" data-dock-tab="radar">
            ${iconSvg('wheel', 14)}<span>${isEn ? 'Harmonic Wheel' : 'Roda Harmônica 360°'}</span>
          </button>
          <button type="button" class="atelier-dock-tab ${isOpen && activeTab === 'study' ? 'is-active' : ''}" data-dock-tab="study">
            ${iconSvg('grad', 14)}<span>${isEn ? 'Study Guide' : 'Guia de Estudos'}</span>
            <span class="atelier-dock-count" dir="ltr">${doneCount}/${totalLessons}</span>
          </button>
          ${isOpen && auxTool ? `
            <span class="atelier-dock-aux-pill">${iconSvg(auxTool.ico, 13)} ${escapeHtml(isEn ? auxTool.en : auxTool.pt)}</span>
          ` : ''}
        </div>
        <div class="atelier-dock-right">
          <span class="atelier-dock-summary">${escapeHtml(scaleName)} · ${escapeHtml(rootName)}</span>
          <button type="button" class="atelier-dock-expand" id="btnDockExpand" data-dock-act="toggleWorkspace">
            ${isOpen ? (isEn ? '▾ Collapse' : '▾ Recolher') : (isEn ? '▸ Expand' : '▸ Expandir')}
          </button>
        </div>
      </div>
    `);

    if (!dock.dataset.bound) {
      dock.dataset.bound = '1';
      dock.addEventListener('click', (ev) => {
        const target = ev.target instanceof Element ? ev.target : null;
        if (!target) return;
        const st = getState();

        const clarityBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-clarity]'));
        if (clarityBtn) {
          toolsMenuOpen = false;
          setState({ ...resolveFretDisplayPatch(clarityBtn.dataset.clarity, st), fingeringSystem: 'none' });
          return;
        }

        const tabBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-dock-tab]'));
        if (tabBtn) {
          const nextTab = tabBtn.dataset.dockTab;
          const fromTools = Boolean(tabBtn.closest('#atelierToolsPopover'));
          toolsMenuOpen = false;
          const toggleClose = !fromTools && st.workspaceOpen && st.activeTab === nextTab;
          setState({
            workspaceOpen: !toggleClose,
            activeTab: nextTab
          });
          return;
        }

        const actBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-dock-act]'));
        if (!actBtn) return;
        const act = actBtn.dataset.dockAct;
        if (act === 'toggleWorkspace') {
          toolsMenuOpen = false;
          const nextOpen = !st.workspaceOpen;
          setState({
            workspaceOpen: nextOpen,
            activeTab: st.activeTab || 'dossier'
          });
        } else if (act === 'toggleNotation') {
          toolsMenuOpen = false;
          setState({ notationOpen: !st.notationOpen });
        } else if (act === 'openPalette') {
          toolsMenuOpen = false;
          setState({ paletteOpen: true, shortcutsOpen: false });
        } else if (act === 'toggleTools') {
          ev.stopPropagation();
          toolsMenuOpen = !toolsMenuOpen;
          renderAtelierChrome(getState());
        } else if (act === 'closeTools') {
          toolsMenuOpen = false;
          renderAtelierChrome(getState());
        } else if (act === 'riff' || act === 'toggleRiff') {
          toolsMenuOpen = false;
          setRiffRecorderOpen(!isRiffRecorderOpen());
          renderAtelierChrome(getState());
        } else if (act === 'assignment') {
          toolsMenuOpen = false;
          setAssignmentModalOpen(true);
          renderAtelierChrome(getState());
        } else if (act === 'setlist') {
          toolsMenuOpen = false;
          setSetlistDrawerOpen(true);
          renderAtelierChrome(getState());
        
        } else if (act === 'cycleCapoBox') {
          toolsMenuOpen = false;
          const stops = [0, 2, 5, 7, 9];
          const cur = st.fretWindowOn ? (Number(st.fretWindowStart) || 0) : 0;
          const idx = stops.indexOf(cur);
          const next = stops[(idx + 1) % stops.length];
          if (next === 0) {
            setState({ fretDisplayMode: 'octave', fretWindowOn: false, fretWindowStart: 0, fingeringSystem: 'none' });
          } else {
            setState({ fretDisplayMode: 'position', fretWindowOn: true, fretWindowStart: next, fretWindowSpan: 5, fingeringSystem: 'none' });
          }
        } else if (act === 'exportPocketSvg') {
          toolsMenuOpen = false;
          const sc = getActiveScale(st);
          const tu = getActiveTuning(st);
          const rName = qToNoteName(st.rootQ || 0);
          const sName = sc ? (st.lang === 'en' ? (sc.nameEn || sc.namePt || sc.id) : (sc.namePt || sc.id)) : 'Scale';
          const boxTag = st.fretWindowOn ? (' · Box ' + st.fretWindowStart + '-' + (st.fretWindowStart + (st.fretWindowSpan || 5))) : '';
          exportFretboardPlateSvg({
            title: rName + ' ' + sName + boxTag,
            formula: sc?.formula || '',
            tuningLabel: tu?.name || '',
            themeName: st.theme || 'damascus_oud'
          });
        }
      });
    }
  }

  // 4. Botão do Olho no Cabeçalho: Exibir / Ocultar Legenda (1:1 com Oud Visualizer!)
  const legendBtn = document.getElementById('btnTopLegend');
  if (legendBtn) {
    legendBtn.title = isEn ? 'Show / Hide Legend' : 'Exibir / Ocultar Legenda';
    if (!legendBtn.dataset.bound) {
      legendBtn.dataset.bound = '1';
      legendBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        legendVisible = !legendVisible;
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(LEGEND_STORAGE_KEY, legendVisible ? '1' : '0');
          }
        } catch {}
        syncStageLegendVisibility();
      });
    }
  }
  syncStageLegendVisibility();

  // 5. Botão de Temas no Cabeçalho (somente ícone circular)
  const themeBtn = document.getElementById('btnTopTheme');
  if (themeBtn) {
    themeBtn.classList.toggle('is-open', Boolean(state.themeDrawerOpen));
    themeBtn.title = isEn ? 'Themes (T)' : 'Temas (T)';
    if (!themeBtn.dataset.bound) {
      themeBtn.dataset.bound = '1';
      themeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        toolsMenuOpen = false;
        const st = getState();
        setState({
          themeDrawerOpen: !st.themeDrawerOpen,
          headerMenuOpen: false,
          deckCompartment: null,
          snapshotsOpen: false
        });
      });
    }
  }
}

// Fecha o popover de Ferramentas ao clicar fora dele
if (typeof document !== 'undefined' && !window.__sayrToolsOutsideBound) {
  window.__sayrToolsOutsideBound = true;
  document.addEventListener('click', (ev) => {
    if (!toolsMenuOpen) return;
    const t = ev.target instanceof Element ? ev.target : null;
    if (t && t.closest('#atelierToolsPopover, #btnAtelierTools')) return;
    toolsMenuOpen = false;
    renderAtelierChrome(getState());
  });
}

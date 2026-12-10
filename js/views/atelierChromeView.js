// @ts-check
/**
 * atelierChromeView.js — Cromagem Arquitetural Estilo Oud Visualizer para o Sayr FretLab v10.0
 * - Barra Flutuante de 4 Segmentos (Afinação & Tônica | Escala / Modo | Braço & Guias | Som & Ritmo)
 * - Chaves de Posição Clicáveis acima do braço (I · 0–5 | II · 5–10 | III · 10–15)
 * - Dock Inferior Flutuante em 2 Níveis (Sobre · Roda 360° · Guia X/40 · Expandir + Faixa de Clareza)
 */
import { DB } from '../core/database.js';
import { resolveFretDisplayPatch } from '../core/fretClarity.js';
import { qToNoteName } from '../core/theory24.js';
import { escapeHtml } from '../core/securityGuard.js';
import {
  getActiveScale,
  getActiveTuning,
  getEffectiveFretZoom,
  getState,
  setState
} from '../state/store.js';
import { toggleScalePlayback } from './deckPanelsView.js';
import { STUDY_LESSONS } from '../core/studyGuide.js';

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

  // 1. Barra de Comando Flutuante de 4 Segmentos
  const cmdBar = document.getElementById('atelierCommandBar');
  if (cmdBar) {
    const openComp = state.deckCompartment;
    cmdBar.innerHTML = `
      <button type="button" class="atelier-cmd-seg ${openComp === 'setup' ? 'is-active' : ''}" id="cmdSegTuning" data-cmd-seg="tuning" aria-expanded="${openComp === 'setup'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${isEn ? 'Tuning & Root' : 'Afinação & Tônica'}</span>
          <span class="atelier-cmd-val" dir="ltr">${escapeHtml(tuning.short)} (${state.customStringsQ.length}c) · ${escapeHtml(rootName)}</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>

      <button type="button" class="atelier-cmd-seg ${openComp === 'setup' ? 'is-active' : ''}" id="cmdSegScale" data-cmd-seg="scale" aria-expanded="${openComp === 'setup'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${isEn ? 'Scale / Mode' : 'Escala / Modo'}</span>
          <span class="atelier-cmd-val">${escapeHtml(scaleName)} (${escapeHtml(rootName)})</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>

      <button type="button" class="atelier-cmd-seg ${openComp === 'neck' ? 'is-active' : ''}" id="cmdSegNeck" data-cmd-seg="neck" aria-expanded="${openComp === 'neck'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${isEn ? 'Fretboard & Guides' : 'Braço & Guias'}</span>
          <span class="atelier-cmd-val">${escapeHtml(clarityLbl)} · ${escapeHtml(labelLbl)}</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>

      <button type="button" class="atelier-cmd-seg ${openComp === 'audio' ? 'is-active' : ''}" id="cmdSegAudio" data-cmd-seg="audio" aria-expanded="${openComp === 'audio'}">
        <span class="atelier-cmd-text">
          <span class="atelier-cmd-kicker">${isEn ? 'Sound & Rhythm' : 'Som & Ritmo'}</span>
          <span class="atelier-cmd-val" dir="ltr">${escapeHtml(toneLbl)} · ${state.bpm} BPM</span>
        </span>
        <span class="atelier-cmd-caret" aria-hidden="true">▾</span>
      </button>
    `;

    if (!cmdBar.dataset.bound) {
      cmdBar.dataset.bound = '1';
      cmdBar.addEventListener('click', (ev) => {
        const btn = /** @type {HTMLElement | null} */ (ev.target instanceof Element ? ev.target.closest('button[data-cmd-seg]') : null);
        if (!btn) return;
        ev.stopPropagation();
        const seg = btn.dataset.cmdSeg;
        const st = getState();
        const targetComp = seg === 'neck' ? 'neck' : (seg === 'audio' ? 'audio' : 'setup');
        const nextComp = st.deckCompartment === targetComp ? null : targetComp;
        setState({
          deckCompartment: nextComp,
          headerMenuOpen: false,
          themeDrawerOpen: false,
          snapshotsOpen: false
        });
        if (nextComp === 'setup' && seg === 'scale') {
          setTimeout(() => { document.getElementById('selScale')?.focus(); }, 40);
        } else if (nextComp === 'setup' && seg === 'tuning') {
          setTimeout(() => { document.getElementById('selTuning')?.focus(); }, 40);
        }
      });
    }
  }

  // 2. Chaves de Posição acima do braço (I · 0–5 | II · 5–10 | III · 10–15)
  const posStrip = document.getElementById('atelierPosStrip');
  if (posStrip) {
    const isPos = state.fretWindowOn;
    posStrip.innerHTML = `
      ${POSITION_PRESETS.map((p) => {
        const active = isPos && state.fretWindowStart === p.start;
        return `<button type="button" class="atelier-pos-pill ${active ? 'is-active' : ''}" data-pos-id="${p.id}" data-start="${p.start}" data-span="${p.span}">${isEn ? p.labelEn : p.labelPt}</button>`;
      }).join('')}
      <button type="button" class="atelier-pos-play" id="btnAtelierPosPlay" title="${isEn ? 'Play Scale' : 'Tocar Escala'}" aria-label="Play Scale">${state.isPlayingScale ? '■' : '▶'}</button>
    `;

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
        const posBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-pos-id]'));
        if (!posBtn) return;
        const start = Number(posBtn.dataset.start) || 0;
        const span = Number(posBtn.dataset.span) || 5;
        const st = getState();
        const zoomNeeded = start + span > 12 ? 22 : 12;
        setState({
          fretDisplayMode: 'position',
          fretWindowOn: true,
          fretWindowStart: start,
          fretWindowSpan: span,
          fretZoomOverride: zoomNeeded
        });
      });
    }
  }

  // 3. Dock Inferior Flutuante em 2 Níveis (Espelhando o Oud Visualizer)
  const dock = document.getElementById('atelierBottomDock');
  if (dock) {
    const doneCount = Array.isArray(state.completedLessons) ? state.completedLessons.length : 0;
    const totalLessons = STUDY_LESSONS.length || 40;
    const isOpen = Boolean(state.workspaceOpen);
    const activeTab = state.activeTab || 'radar';

    dock.innerHTML = `
      <div class="atelier-dock-primary" role="toolbar" aria-label="Estúdio">
        <button type="button" class="atelier-dock-tab ${isOpen && activeTab === 'dossier' ? 'is-active' : ''}" data-dock-tab="dossier">
          <span>📖</span><span>${isEn ? 'About Scale' : 'Sobre a Escala'}</span>
        </button>
        <button type="button" class="atelier-dock-tab ${isOpen && activeTab === 'radar' ? 'is-active' : ''}" data-dock-tab="radar">
          <span>◎</span><span>${isEn ? 'Harmonic Wheel 360°' : 'Roda Harmônica 360°'}</span>
        </button>
        <button type="button" class="atelier-dock-tab ${isOpen && activeTab === 'study' ? 'is-active' : ''}" data-dock-tab="study">
          <span>🎓</span><span>${isEn ? 'Study Guide' : 'Guia de Estudos'}</span>
          <span class="atelier-dock-count" dir="ltr">${doneCount}/${totalLessons}</span>
        </button>
        <span class="atelier-dock-summary">${escapeHtml(scaleName)} · ${escapeHtml(rootName)}</span>
        <button type="button" class="atelier-dock-expand" id="btnDockExpand" data-dock-act="toggleWorkspace">
          ${isOpen ? (isEn ? '▾ Collapse' : '▾ Recolher') : (isEn ? '▸ Expand' : '▸ Expandir')}
        </button>
      </div>

      <div class="atelier-dock-clarity" role="group" aria-label="Clareza do Braço">
        <span class="atelier-clarity-label">${isEn ? 'CLARITY' : 'CLAREZA'}</span>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'clean' ? 'is-active' : ''}" data-clarity="clean">${isEn ? 'Free' : 'Livre'}</button>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'position' ? 'is-active' : ''}" data-clarity="position">${isEn ? 'Position' : 'Posição'}</button>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'octave' ? 'is-active' : ''}" data-clarity="octave">0–12</button>
        <button type="button" class="atelier-clarity-chip ${state.fretDisplayMode === 'full' ? 'is-active' : ''}" data-clarity="full">0–22</button>
        <span class="atelier-clarity-sep" aria-hidden="true"></span>
        <button type="button" class="atelier-clarity-chip ${state.notationOpen ? 'is-active' : ''}" data-dock-act="toggleNotation">🎼 ${isEn ? 'Staff / TAB' : 'Pauta / Tab'}</button>
        <button type="button" class="atelier-clarity-chip" data-dock-tab="scala">⚗ Scala / EDO</button>
        <button type="button" class="atelier-clarity-chip" data-dock-tab="tension">🔧 ${isEn ? 'Tension' : 'Tensão'}</button>
        <button type="button" class="atelier-clarity-chip" data-dock-act="openPalette" dir="ltr">⌘K</button>
      </div>
    `;

    if (!dock.dataset.bound) {
      dock.dataset.bound = '1';
      dock.addEventListener('click', (ev) => {
        const target = ev.target instanceof Element ? ev.target : null;
        if (!target) return;
        const st = getState();

        const clarityBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-clarity]'));
        if (clarityBtn) {
          setState(resolveFretDisplayPatch(clarityBtn.dataset.clarity, st));
          return;
        }

        const tabBtn = /** @type {HTMLElement | null} */ (target.closest('button[data-dock-tab]'));
        if (tabBtn) {
          const nextTab = tabBtn.dataset.dockTab;
          const toggleClose = st.workspaceOpen && st.activeTab === nextTab;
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
          setState({ workspaceOpen: !st.workspaceOpen });
        } else if (act === 'toggleNotation') {
          setState({ notationOpen: !st.notationOpen });
        } else if (act === 'openPalette') {
          setState({ paletteOpen: true, shortcutsOpen: false });
        }
      });
    }
  }

  // 4. Sincroniza botões circulares do topo (Zen & Temas)
  const zenBtn = document.getElementById('btnTopZen');
  if (zenBtn) {
    zenBtn.classList.toggle('is-active', Boolean(state.zenMode));
    if (!zenBtn.dataset.bound) {
      zenBtn.dataset.bound = '1';
      zenBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        setState({ zenMode: !getState().zenMode });
      });
    }
  }
  const themeBtn = document.getElementById('btnTopTheme');
  if (themeBtn) {
    themeBtn.classList.toggle('is-open', Boolean(state.themeDrawerOpen));
    if (!themeBtn.dataset.bound) {
      themeBtn.dataset.bound = '1';
      themeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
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

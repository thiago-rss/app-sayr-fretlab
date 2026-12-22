import { initSayrTrailBanner } from './views/sayrTrailBanner.js';
import { applyRuntimeProfileToDom } from './views/runtimeProfile.js';
import { initSayrTermPopover } from './views/termPopover.js';
import { createSayrSyncBridge } from './core/sayrSyncBridge.js';
/**
 * String Atlas — Modal Guitar Lab Bootstrap v8.2
 * Pure Oud-Visualizer Compartment Ergonomics + Automatic Responsive Vertical Mobile Fretboard
 */
import { iconSvg } from './core/uiIcons.js';
import { t } from './core/i18n.js';
import {
  getEffectiveOrientation,
  getState,
  setState,
  subscribe
} from './state/store.js';
import { synthEngine } from './audio/synthEngine.js';
import { rhythmEngine } from './audio/rhythmEngine.js';
import { pitchDetector } from './audio/pitchDetector.js';
import { mobileAudioGuard } from './audio/mobileAudioGuard.js';
import {
  renderDeckPanel,
  refreshScaleBrowserInPlace,
  toggleScalePlayback
} from './views/deckPanelsView.js';
import {
  renderFretboard,
  renderInspector,
  highlightFretboardEtudeEvent
} from './views/fretboardView.js';
import { renderNotationPanel, highlightNotationStep } from './views/notationView.js';
import { renderRadarView } from './views/radarView.js';
import { renderPolarAstrolabeSection, stopAstrolabeAudio } from './views/polarAstrolabeView.js';
import { renderEdoLabSection } from './views/edoLabView.js';
import { initZahfaExpression, refreshZahfaUi, stopZahfaExpression } from './audio/zahfaExpression.js';
import { applyLanguageToDocument } from './core/i18n.js';
import { refreshListenAndSeeUi, stopListenAndSee } from './core/listenAndSee.js';
import { renderStudyHistoryCard } from './core/studyProgressLog.js';
import { initBluetoothPedalListener, renderStageSetlistDrawer } from './views/stageSetlistView.js';
import { renderScalaView } from './views/scalaView.js';
import { initMobilePwaInstall, renderMobileBottomNav } from './views/mobileNavView.js';
import { renderVampView, toggleVampPlayback, updateVampBadge } from './views/vampView.js';
import { renderEarLabView } from './views/earLabView.js';
import { applySnapshotPayload, renderSnapshotsDrawer, renderZenBar } from './views/snapshotsView.js';
import { decodeSessionHash } from './core/sessionCodec.js';
import { guardDeepLinkHash } from './core/securityGuard.js';
import { renderThemeDrawer, cycleNextTheme, updateThemeHeaderButton } from './views/themeDrawerView.js';
import { renderHeaderMenuDrawer } from './views/headerMenuView.js';
import { initHandsFreePedalBridge } from './views/studioUtilitiesModalView.js';
import { renderAtelierChrome } from './views/atelierChromeView.js';
import { renderModalComparatorCard } from './views/modalDiffView.js';
import { onPhraseEventsUpdated, renderRiffRecorderDock } from './views/riffRecorderView.js';
import { midiMpeBridge } from './audio/midiMpeBridge.js';
import { enhancePitchDetectorWithWorklet } from './audio/workletPitchBridge.js';
import { hydrateAssignmentFromLocation, renderAssignmentUi } from './views/assignmentView.js';
import { renderStudyGuideView } from './views/studyGuideView.js';
import { renderGlossaryView, refreshGlossaryListInPlace } from './views/glossaryView.js';
import {
  initAudioDeviceWatcher,
  renderLineModeView,
  renderLiveStageHud,
  startLineMode,
  stopLineMode
} from './views/lineModeView.js';
import { renderHarmonyView } from './views/harmonyView.js';
import {
  renderEtudeView,
  highlightEtudeStep,
  regenerateEtude,
  stopEtudePlayback,
  toggleEtudePlayback
} from './views/etudeView.js';
import {
  renderRhythmView,
  toggleRhythmPlayback,
  updateRhythmBadge
} from './views/rhythmView.js';
import { renderTensionView } from './views/tensionView.js';
import { renderDossierAndOblique } from './views/dossierView.js';
import {
  renderAudioTransportDock,
  renderCommandPalette,
  renderShortcutsModal,
  stopAllAudioEngines,
  updatePaletteResultsList
} from './views/commandPaletteView.js';

import { setSafeHtml } from './core/safeDom.js';
const WORKSPACE_ZONES = [
  {
    id: 'explore',
    icon: '',
    labelKey: 'zoneExplore',
    shortPt: 'Teoria',
    shortEn: 'Theory',
    tools: [
      { id: 'radar', labelKey: 'tabRadar' },
      { id: 'scala', labelKey: 'tabScala' },
      { id: 'harmony', labelKey: 'tabHarmony' },
      { id: 'dossier', labelKey: 'tabDossier' }
    ]
  },
  {
    id: 'jam',
    icon: '▶',
    labelKey: 'zoneJam',
    shortPt: 'Jam',
    shortEn: 'Jam',
    tools: [
      { id: 'vamp', labelKey: 'tabVamp' },
      { id: 'etude', labelKey: 'tabEtude' },
      { id: 'rhythm', labelKey: 'tabRhythm' }
    ]
  },
  {
    id: 'practice',
    icon: '',
    labelKey: 'zonePractice',
    shortPt: 'Estudo',
    shortEn: 'Study',
    tools: [
      { id: 'study', labelKey: 'tabStudyGuide' },
      { id: 'glossary', labelKey: 'tabGlossary' },
      { id: 'line', labelKey: 'tabLineMode' },
      { id: 'ear', labelKey: 'tabEarLab' }
    ]
  },
  {
    id: 'luthier',
    icon: '',
    labelKey: 'zoneLuthier',
    shortPt: 'Tensão',
    shortEn: 'Tension',
    tools: [
      { id: 'tension', labelKey: 'tabTension' }
    ]
  }
];

const TAB_TO_SECTION_ID = {
  radar: 'tabRadar',
  scala: 'tabScala',
  vamp: 'tabVamp',
  ear: 'tabEarLab',
  study: 'tabStudyGuide',
  glossary: 'tabGlossary',
  line: 'tabLineMode',
  etude: 'tabEtude',
  harmony: 'tabHarmony',
  rhythm: 'tabRhythm',
  tension: 'tabTension',
  dossier: 'tabDossier'
};

const lastToolByZone = {
  explore: 'radar',
  jam: 'vamp',
  practice: 'study',
  luthier: 'tension'
};

function findZoneForTab(tabId) {
  return WORKSPACE_ZONES.find((z) => z.tools.some((tool) => tool.id === tabId)) || WORKSPACE_ZONES[0];
}

function isToolLive(state, toolId) {
  if (toolId === 'vamp') return Boolean(state.vampPlaying);
  if (toolId === 'etude') return Boolean(state.etudePlaying);
  if (toolId === 'rhythm') return Boolean(state.rhythmPlaying);
  if (toolId === 'line') return Boolean(state.lineModeRunning);
  return false;
}

function applyStaticI18nAndTheme(state) {
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'pt-BR';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(state.lang, key);
  });

  updateThemeHeaderButton(state);
}

function updateTopbarActionButtons(state) {
  const btnPlay = document.getElementById('btnTopPlay');
  if (btnPlay) {
    btnPlay.classList.toggle('is-active-top', Boolean(state.isPlayingScale));
    btnPlay.textContent = state.isPlayingScale ? `■ ${t(state.lang, 'topStopBtn')}` : (state.lang === 'pt' ? '▶ Tocar Escala' : `▶ ${t(state.lang, 'topPlayBtn')}`);
  }

  const btnMic = document.getElementById('btnTopMic');
  if (btnMic) {
    const isLive = Boolean(state.lineModeRunning);
    btnMic.classList.toggle('is-live-top', isLive);
    btnMic.classList.toggle('is-active', isLive);
    btnMic.setAttribute('aria-pressed', String(isLive));
    btnMic.title = isLive ? t(state.lang, 'topMicLive') : t(state.lang, 'topMicBtn');
    setSafeHtml(btnMic, `${iconSvg('mic', 17)}${isLive ? '<span class="atelier-status-dot" aria-hidden="true"></span>' : ''}`);
  }

  const btnCtrl = document.getElementById('btnTopControls');
  if (btnCtrl) {
    const isOpen = Boolean(state.deckCompartment);
    btnCtrl.classList.toggle('is-open', isOpen);
    setSafeHtml(btnCtrl, `${isOpen ? '✕' : iconSvg('sliders', 14)} <span>${t(state.lang, 'topControlsBtn')}</span>`);
  }
}

function renderLabTabs(state) {
  const nav = document.getElementById('labTabs');
  if (!nav) return;

  const isEn = state.lang === 'en';
  const activeZone = findZoneForTab(state.activeTab);
  lastToolByZone[activeZone.id] = state.activeTab;

  const zoneBtnsHtml = WORKSPACE_ZONES.map((z) => {
    const isSelected = state.workspaceOpen && z.id === activeZone.id;
    const hasLive = z.tools.some((tool) => isToolLive(state, tool.id));
    return `
      <button type="button" class="zone-tab-btn ${isSelected ? 'is-active' : ''}" data-zone="${z.id}">
        <span class="zone-icon" aria-hidden="true">${z.icon}</span>
        <span class="zone-label-full">${t(state.lang, z.labelKey)}</span>
        <span class="zone-label-short">${isEn ? z.shortEn : z.shortPt}</span>
        ${hasLive ? '<span class="live-pulse-dot" aria-hidden="true"></span>' : ''}
      </button>
    `;
  }).join('');

  const subToolsHtml = state.workspaceOpen && activeZone.tools.length > 1
    ? `
      <div class="zone-subtools-bar">
        ${activeZone.tools.map((tool) => {
          const isCur = state.activeTab === tool.id;
          const live = isToolLive(state, tool.id);
          return `
            <button type="button" class="subtool-pill ${isCur ? 'is-active' : ''}" data-tab="${tool.id}">
              <span>${t(state.lang, tool.labelKey)}</span>
              ${live ? '<span class="live-pulse-dot" aria-hidden="true"></span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    `
    : '';

  const trayOpen = Boolean(state.studioTrayOpen || state.workspaceOpen);
  const anyStudioLive = WORKSPACE_ZONES.some((z) => z.tools.some((tool) => isToolLive(state, tool.id)));

  if (!trayOpen) {
    setSafeHtml(nav, `
      <div class="studio-tray-collapsed">
        <button type="button" class="studio-tray-trigger" data-tray-open="1">
          <span aria-hidden="true">${iconSvg('compass', 14)}</span>
          <span>${t(state.lang, 'studioTrayOpenBtn')}</span>
          <span class="studio-tray-hint">${t(state.lang, 'studioTrayHint')}</span>
          ${anyStudioLive ? '<span class="live-pulse-dot" aria-hidden="true"></span>' : ''}
          <span class="studio-tray-caret" aria-hidden="true">▾</span>
        </button>
      </div>
    `);
  } else {
    setSafeHtml(nav, `
      <div class="zone-primary-bar">
        <div class="zone-pills-group zone-grid-4">${zoneBtnsHtml}</div>
        <button type="button" class="btn-mini zone-collapse-btn" data-ws-toggle="1" title="${t(state.lang, 'wsCollapse')}">
          ✕
        </button>
      </div>
      ${subToolsHtml}
    `);
  }

  nav.onclick = (e) => {
    const openTrayBtn = e.target.closest('button[data-tray-open]');
    if (openTrayBtn) {
      setState({ studioTrayOpen: true });
      return;
    }

    const toggleBtn = e.target.closest('button[data-ws-toggle]');
    if (toggleBtn) {
      setState({ workspaceOpen: false, studioTrayOpen: false });
      return;
    }

    const zoneBtn = e.target.closest('button[data-zone]');
    if (zoneBtn) {
      const zId = zoneBtn.dataset.zone;
      const st = getState();
      const targetTab = lastToolByZone[zId] || WORKSPACE_ZONES.find((z) => z.id === zId)?.tools[0]?.id || 'radar';
      if (st.workspaceOpen && findZoneForTab(st.activeTab).id === zId) {
        // Pure toggle compartment: clicking active zone collapses cleanly
        setState({ workspaceOpen: false });
      } else {
        setState({ activeTab: targetTab, workspaceOpen: true });
      }
      return;
    }

    const toolBtn = e.target.closest('button[data-tab]');
    if (toolBtn) {
      setState({ activeTab: toolBtn.dataset.tab, workspaceOpen: true });
    }
  };

  Object.entries(TAB_TO_SECTION_ID).forEach(([tabId, secId]) => {
    const el = document.getElementById(secId);
    if (el) {
      el.hidden = !state.workspaceOpen || state.activeTab !== tabId;
    }
  });
}

const SILENT_SLIDER_KEYS = new Set([
  'bpm', 'etudeBpm', 'lineInputGain', 'lineRmsGate',
  'reverbMix', 'delayMix', 'delayTime', 'tremoloDepth', 'tremoloRate', 'masterVolume', 'tensionTargetLbs'
]);

function renderAll(state, patch = null) {
  onPhraseEventsUpdated(state);
  if (patch) {
    const keys = Object.keys(patch);

    if (keys.length === 1 && SILENT_SLIDER_KEYS.has(keys[0])) {
      return;
    }
    if (keys.length === 1 && keys[0] === 'vampBpm') {
      updateVampBadge(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'refA4Hz') {
      if (document.activeElement?.id !== 'rngRefA4') {
        renderDeckPanel(state);
        renderAtelierChrome(state);
      }
      renderLiveStageHud(state);
      renderLineModeView(state);
      renderTensionView(state);
      renderScalaView(state);
      renderEdoLabSection(state);
      renderInspector(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'scaleSearch') {
      refreshScaleBrowserInPlace(state);
      return;
    }
    if (keys.every((k) => k === 'glossarySearch' || k === 'glossaryFocusId') && 'glossarySearch' in patch) {
      refreshGlossaryListInPlace(state);
      return;
    }
    if (keys.every((k) => ['glossaryCategory', 'glossarySearch', 'glossaryFocusId'].includes(k))) {
      renderGlossaryView(state);
      return;
    }
    if (keys.every((k) => ['lineHudMode', 'lineTrailOn', 'lineClampToWindow', 'lineShowOnNeck', 'lineChannel', 'audioInputDevices'].includes(k))) {
      renderDeckPanel(state);
      renderAtelierChrome(state);
      renderLiveStageHud(state);
      renderLineModeView(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'rhythmBpm') {
      updateRhythmBadge(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'etudeActiveIdx') {
      highlightEtudeStep(state.etudeActiveIdx);
      highlightNotationStep(state.etudeActiveIdx);
      const ev = state.etudeActiveIdx >= 0 ? state.currentEtude?.events?.[state.etudeActiveIdx] : null;
      highlightFretboardEtudeEvent(ev, state.microMode);
      return;
    }
    if (keys.every((k) => k === 'inspectedNote' || k === 'phraseEvents')) {
      renderInspector(state);
      renderRiffRecorderDock(state);
  renderAssignmentUi(state);
  renderNotationPanel(state);
      renderDeckPanel(state);
      renderAtelierChrome(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'playingPcQ') {
      renderFretboard(state);
      initZahfaExpression();
      refreshZahfaUi();
      refreshListenAndSeeUi();
      applyLanguageToDocument(getState().lang);
      initBluetoothPedalListener();
  renderLiveStageHud(state);
      return;
    }
    if (keys.every((k) => k === 'deckCompartment' || k === 'headerMenuOpen' || k === 'themeDrawerOpen' || k === 'snapshotsOpen')) {
      updateTopbarActionButtons(state);
      renderDeckPanel(state);
      renderAtelierChrome(state);
      renderHeaderMenuDrawer(state);
      renderAtelierChrome(state);
      renderStageSetlistDrawer(state);
      renderThemeDrawer(state);
      renderSnapshotsDrawer(state);
      renderMobileBottomNav(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'notationOpen') {
      renderDeckPanel(state);
      renderAtelierChrome(state);
      renderNotationPanel(state);
      return;
    }
    if (keys.every((k) => ['activeTab', 'workspaceOpen', 'studioTrayOpen'].includes(k))) {
      renderLabTabs(state);
      renderMobileBottomNav(state);
      if (state.activeTab === 'glossary' && state.glossaryFocusId) {
        renderGlossaryView(state);
      }
      return;
    }
    if (keys.length === 1 && keys[0] === 'zenMode') {
      renderZenBar(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'paletteQuery') {
      updatePaletteResultsList(state);
      return;
    }
    if (keys.every((k) => k === 'paletteOpen' || k === 'paletteQuery')) {
      renderCommandPalette(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'shortcutsOpen') {
      renderShortcutsModal(state);
      return;
    }
    if (keys.length === 1 && keys[0] === 'pwaInstallable') {
      renderHeaderMenuDrawer(state);
      renderAtelierChrome(state);
      renderStageSetlistDrawer(state);
      return;
    }
    if (keys.every((k) => ['fretWindowOn', 'fretWindowStart', 'fretWindowSpan', 'leftHanded', 'fretZoomOverride', 'fretOrientationMode', 'viewportTick'].includes(k))) {
      renderFretboard(state);
      initZahfaExpression();
      refreshZahfaUi();
      refreshListenAndSeeUi();
      applyLanguageToDocument(getState().lang);
      initBluetoothPedalListener();
  renderLiveStageHud(state);
      renderDeckPanel(state);
      renderAtelierChrome(state);
      renderZenBar(state);
      renderMobileBottomNav(state);
      return;
    }
    if (keys.every((k) => ['theme', 'architectureShape', 'themeDrawerOpen', 'headerMenuOpen', 'snapshotsOpen'].includes(k))) {
      document.documentElement.setAttribute('data-theme', state.theme);
      renderHeaderMenuDrawer(state);
      renderAtelierChrome(state);
      renderStageSetlistDrawer(state);
      renderThemeDrawer(state);
      renderSnapshotsDrawer(state);
      renderMobileBottomNav(state);
      if ('theme' in patch) {
        renderFretboard(state);
        initZahfaExpression();
        refreshZahfaUi();
        refreshListenAndSeeUi();
        applyLanguageToDocument(getState().lang);
        initBluetoothPedalListener();
  renderLiveStageHud(state);
      }
      return;
    }
    if (keys.every((k) => k === 'snapshotsOpen' || k === 'snapshots')) {
      renderSnapshotsDrawer(state);
      return;
    }
    if (keys.every((k) => ['studyLevelFilter', 'studyModuleFilter', 'studyStatusFilter', 'openDossierLessonId', 'completedLessons'].includes(k))) {
      renderStudyGuideView(state);
      renderStudyHistoryCard(state);
  renderGlossaryView(state);
      return;
    }
    if (keys.every((k) => ['earMode', 'earIntervalSet', 'earScalePool', 'earQuestion', 'earSelectedId', 'earStats'].includes(k))) {
      renderEarLabView(state);
      return;
    }
    if (keys.every((k) => k.startsWith('tension'))) {
      renderTensionView(state);
      return;
    }
    if (keys.every((k) => k.startsWith('scala'))) {
      renderScalaView(state);
      renderEdoLabSection(state);
      renderFretboard(state);
      initZahfaExpression();
      refreshZahfaUi();
      refreshListenAndSeeUi();
      applyLanguageToDocument(getState().lang);
      initBluetoothPedalListener();
  renderLiveStageHud(state);
      return;
    }
    if (keys.every((k) => ['radarPivotFilter', 'radarCompareScaleId', 'radarCompareRootQ', 'radarOverlayOnNeck'].includes(k))) {
      renderRadarView(state);
      renderPolarAstrolabeSection(state);
      renderModalComparatorCard(state);
      renderFretboard(state);
      initZahfaExpression();
      refreshZahfaUi();
      refreshListenAndSeeUi();
      applyLanguageToDocument(getState().lang);
      initBluetoothPedalListener();
  renderLiveStageHud(state);
      return;
    }
  }

  applyStaticI18nAndTheme(state);
  updateTopbarActionButtons(state);
  renderHeaderMenuDrawer(state);
  renderAtelierChrome(state);
  renderStageSetlistDrawer(state);
  renderThemeDrawer(state);
  renderSnapshotsDrawer(state);
  renderZenBar(state);
  renderDeckPanel(state);
  renderAtelierChrome(state);
  renderFretboard(state);
  initZahfaExpression();
  refreshZahfaUi();
  refreshListenAndSeeUi();
  applyLanguageToDocument(getState().lang);
  initBluetoothPedalListener();
  renderLiveStageHud(state);
  renderNotationPanel(state);
  renderLabTabs(state);
  renderRadarView(state);
  renderPolarAstrolabeSection(state);
  renderModalComparatorCard(state);
  renderScalaView(state);
  renderEdoLabSection(state);
  renderVampView(state);
  renderEarLabView(state);
  renderStudyGuideView(state);
  renderStudyHistoryCard(state);
  renderGlossaryView(state);
  renderLineModeView(state);
  renderHarmonyView(state);
  renderEtudeView(state);
  renderRhythmView(state);
  renderTensionView(state);
  renderDossierAndOblique(state);
  renderAudioTransportDock(state);
  renderCommandPalette(state);
  renderShortcutsModal(state);
  renderMobileBottomNav(state);

  // Keep screen awake cleanly while audio playback or Line Mode is running
  const anyActive = Boolean(
    state.droneOn || state.vampPlaying || state.etudePlaying || state.rhythmPlaying || state.lineModeRunning
  );
  mobileAudioGuard.syncWakeLock(anyActive);
}

/**
 * Live Responsive Viewport Watcher:
 * Automatically flips the fretboard between Vertical (mobile portrait) and Horizontal (desktop/landscape)
 * whenever the viewport resizes, rotates, or switches into mobile DevTools mode!
 */
function bindResponsiveViewportListener() {
  let lastEffective = getEffectiveOrientation(getState());
  let timer = null;

  const checkOrientation = () => {
    const st = getState();
    if (st.fretOrientationMode !== 'auto') return;
    const nextEffective = getEffectiveOrientation(st);
    if (nextEffective !== lastEffective) {
      lastEffective = nextEffective;
      setState({ viewportTick: st.viewportTick + 1 });
    }
  };

  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(checkOrientation, 90);
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(checkOrientation, 120);
  });
}

function bindGlobalControls() {
  const topbarEl = document.querySelector('.topbar');
  if (topbarEl && !topbarEl.dataset.saTopbarBound) {
    topbarEl.dataset.saTopbarBound = '1';
    let lastTopToggleMs = 0;
    topbarEl.addEventListener('click', (ev) => {
      const btn = ev.target.closest('#btnTopPlay, #btnTopMic, #btnTopControls, #btnHeaderMenu');
      if (!btn || !topbarEl.contains(btn)) return;
      ev.stopPropagation();

      const now = performance.now();
      if ((btn.id === 'btnTopControls' || btn.id === 'btnHeaderMenu') && now - lastTopToggleMs < 75) {
        return;
      }
      if (btn.id === 'btnTopControls' || btn.id === 'btnHeaderMenu') {
        lastTopToggleMs = now;
      }

      const st = getState();
      if (btn.id === 'btnTopPlay') {
        if (st.etudePlaying) stopEtudePlayback();
        toggleScalePlayback(st);
      } else if (btn.id === 'btnTopMic') {
        if (st.lineModeRunning) stopLineMode();
        else startLineMode();
      } else if (btn.id === 'btnTopControls') {
        setState({
          deckCompartment: st.deckCompartment === 'setup' ? null : 'setup',
          headerMenuOpen: false,
          themeDrawerOpen: false,
          snapshotsOpen: false
        });
      } else if (btn.id === 'btnHeaderMenu') {
        setState({
          headerMenuOpen: !st.headerMenuOpen,
          deckCompartment: null,
          themeDrawerOpen: false,
          snapshotsOpen: false
        });
      }
    });
  }

  document.getElementById('btnStageScalePicker')?.addEventListener('click', () => {
    const st = getState();
    setState({
      deckCompartment: st.deckCompartment === 'setup' ? null : 'setup',
      headerMenuOpen: false,
      themeDrawerOpen: false,
      snapshotsOpen: false
    });
  });

// === SAYR ANCHORED DECK POSITIONER (Patch B1) ===
  if (!window.__saDeckAnchorBound) {
    window.__saDeckAnchorBound = true;
    const positionAnchoredDeckPopover = () => {
      const shell = document.getElementById('deckShell');
      const panel = document.getElementById('deckPanel');
      if (!shell || !panel || shell.hidden) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw <= 720) {
        panel.style.left = '';
        panel.style.top = '';
        panel.style.maxHeight = '';
        return;
      }
      const cmdBar = document.getElementById('atelierCommandBar');
      const activeBtn = cmdBar?.querySelector('.is-active, [aria-expanded="true"]');
      const barRect = cmdBar ? cmdBar.getBoundingClientRect() : null;
      const btnRect = activeBtn ? activeBtn.getBoundingClientRect() : barRect;
      const panelW = Math.min(468, vw - 24);
      const top = Math.max(66, Math.round((barRect ? barRect.bottom : 114) + 8));
      let left = Math.round((vw - panelW) / 2);
      if (btnRect) {
        const btnCenter = btnRect.left + btnRect.width / 2;
        if (btnCenter > vw * 0.56) {
          left = Math.round(btnRect.right - panelW);
        } else {
          left = Math.round(btnRect.left);
        }
      }
      left = Math.max(12, Math.min(left, vw - panelW - 12));
      panel.style.top = top + 'px';
      panel.style.left = left + 'px';
      panel.style.maxHeight = Math.max(240, vh - top - 16) + 'px';
    };
    const shellEl = document.getElementById('deckShell');
    const panelEl = document.getElementById('deckPanel');
    if (shellEl && typeof MutationObserver === 'function') {
      const mo = new MutationObserver(() => requestAnimationFrame(positionAnchoredDeckPopover));
      mo.observe(shellEl, { attributes: true, attributeFilter: ['hidden'] });
      if (panelEl) mo.observe(panelEl, { childList: true });
    }
    window.addEventListener('resize', positionAnchoredDeckPopover);
    document.addEventListener('click', (ev) => {
      if (ev.target instanceof Element && ev.target.closest('#atelierCommandBar')) {
        requestAnimationFrame(positionAnchoredDeckPopover);
      }
    });
  }

    if (!window.__saClickOutsideBound) {
    window.__saClickOutsideBound = true;
    const SAFE_DRAWER_SELECTOR = '#atelierCommandBar, #deckPanel, #headerMenuDrawer, #themeDrawer, #snapshotsDrawer, #setlistDrawer, #btnTopControls, #btnStageScalePicker, #btnHeaderMenu, #btnTopTheme, #btnTopLegend, #atelierToolsPopover, #btnAtelierTools, #scaleCatalogModal, [data-mob-nav]';
    document.addEventListener('click', (ev) => {
      const st = getState();
      const hasOpenDrawer = Boolean(
        st.deckCompartment || st.headerMenuOpen || st.themeDrawerOpen || st.snapshotsOpen
      );
      if (!hasOpenDrawer) return;
      const target = ev.target;
      if (!(target instanceof Element)) return;
      // Se o clique já disparou um re-render que desconectou o botão do DOM, o clique FOI dentro de um controle ativo
      if (!target.isConnected) return;
      const path = typeof ev.composedPath === 'function' ? ev.composedPath() : [];
      const inSafePath = path.some((node) => node instanceof Element && typeof node.matches === 'function' && node.matches(SAFE_DRAWER_SELECTOR));
      if (inSafePath || target.closest(SAFE_DRAWER_SELECTOR)) return;
      setState({
        deckCompartment: null,
        headerMenuOpen: false,
        themeDrawerOpen: false,
        snapshotsOpen: false
      });
    });
  }

  window.addEventListener('keydown', (ev) => {
    const st = getState();

    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      setState({ paletteOpen: !st.paletteOpen, shortcutsOpen: false });
      return;
    }

    if (ev.key === 'Escape') {
      if (st.paletteOpen || st.shortcutsOpen || st.headerMenuOpen || st.themeDrawerOpen || st.snapshotsOpen || st.deckCompartment) {
        setState({ paletteOpen: false, paletteQuery: '', shortcutsOpen: false, headerMenuOpen: false, themeDrawerOpen: false, snapshotsOpen: false, deckCompartment: null });
        return;
      }
      if (st.droneOn || st.vampPlaying || st.etudePlaying || st.rhythmPlaying || st.isPlayingScale || st.lineModeRunning) {
        stopAllAudioEngines();
        return;
      }
      if (st.zenMode) {
        setState({ zenMode: false });
      }
      return;
    }

    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

    if (ev.key === '/' && !ev.metaKey && !ev.ctrlKey) {
      ev.preventDefault();
      setState({ paletteOpen: true, shortcutsOpen: false });
      return;
    }

    if (ev.key === '?') {
      ev.preventDefault();
      setState({ shortcutsOpen: !st.shortcutsOpen, paletteOpen: false });
      return;
    }

    const key = ev.key.toLowerCase();
    if (ev.code === 'Space') {
      ev.preventDefault();
      if (st.etudePlaying) stopEtudePlayback();
      toggleScalePlayback(st);
    } else if (key === 'm') {
      toggleVampPlayback();
    } else if (key === 'e') {
      toggleEtudePlayback();
    } else if (key === 'n') {
      regenerateEtude();
    } else if (key === 't') {
      cycleNextTheme();
    } else if (key === 'z') {
      setState({ zenMode: !st.zenMode });
    } else if (key === 'l') {
      if (st.lineModeRunning) stopLineMode();
      else startLineMode();
    } else if (key === 'd') {
      const next = !st.droneOn;
      synthEngine.updateDrone(next, st.rootQ, st.droneFifth);
      setState({ droneOn: next });
    } else if (key === 'h') {
      setState({ harmonicsOn: !st.harmonicsOn });
    } else if (key === 'v') {
      setState({ voicingOverlayOn: !st.voicingOverlayOn });
    } else if (key === 'r') {
      toggleRhythmPlayback();
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore in restricted contexts
      });
    });
  }
}

function boot() {
  midiMpeBridge.attachSynthOutput(synthEngine);
  midiMpeBridge.onInputNote = ({ absQ, pcQ, velocity }) => {
    if (midiMpeBridge.inputThruAudio) {
      synthEngine.pluckQ(absQ, { duration: 1.2, velocity: Math.max(0.18, velocity * 0.45), fromMidiIn: true });
    }
    setState({ playingPcQ: pcQ });
  };
  enhancePitchDetectorWithWorklet(pitchDetector);
  hydrateAssignmentFromLocation();

  const initial = getState();
  synthEngine.updateToneFx({
    tonePreset: initial.tonePreset,
    reverbMix: initial.reverbMix,
    delayMix: initial.delayMix,
    delayTime: initial.delayTime,
    tremoloDepth: initial.tremoloDepth,
    tremoloRate: initial.tremoloRate,
    masterVolume: initial.masterVolume
  });
  mobileAudioGuard.init({
    getContexts: () => [synthEngine.ctx, pitchDetector.ctx],
    onWakeRecovery: () => {
      synthEngine.resyncActiveSequencers();
      rhythmEngine.resyncClock();
    }
  });
  subscribe(renderAll);
  bindGlobalControls();
  bindResponsiveViewportListener();
  initMobilePwaInstall();
  initAudioDeviceWatcher();
  initHandsFreePedalBridge();
  renderAll(initial);
  registerServiceWorker();
}

boot();

// SAYR_FRETLAB_LIFECYCLE_GUARD_V9
if (typeof window !== 'undefined') {
  if (window.location.hash) {
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}
  }
  window.addEventListener('hashchange', () => {
    const h = window.location.hash;
    if (!h) return;
    if (guardDeepLinkHash(h).ok) {
      const decoded = decodeSessionHash(h);
      if (decoded) applySnapshotPayload(decoded);
    }
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}
  });
  // === ONDA M3: RELEASE IOS AUDIO SESSION ON HIDE/FREEZE ===
  const releaseIosSession = () => {
    try { stopAllAudioEngines(); } catch {}
    try { stopZahfaExpression(); stopAstrolabeAudio(); stopListenAndSee(); } catch {}
    try {
      const nav = /** @type {any} */ (navigator);
      if (nav?.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {}
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseIosSession();
  });
  window.addEventListener('freeze', releaseIosSession);
  window.addEventListener('pagehide', releaseIosSession);
}


const __fretSyncBridge = createSayrSyncBridge({
  appId: 'fretlab',
  onContextPatch: (patch) => {
    if (!patch || typeof setState !== 'function') return;
    const statePatch = {};
    if (patch.lang) statePatch.lang = patch.lang;
    if (patch.themeId) statePatch.theme = patch.themeId;
    if (patch.archId) statePatch.architectureShape = patch.archId;
    if (Number.isFinite(patch.a4Hz)) statePatch.refA4Hz = patch.a4Hz;
    if (Number.isFinite(patch.rootQ)) statePatch.rootQ = patch.rootQ;
    if (Number.isFinite(patch.bpm)) {
      statePatch.rhythmBpm = patch.bpm;
      statePatch.vampBpm = patch.bpm;
    }
    if (Object.keys(statePatch).length) setState(statePatch);
  },
  onTransportEvent: (tr) => {
    if (!tr || typeof setState !== 'function' || typeof getState !== 'function') return;
    const st = getState();
    if (Number.isFinite(tr.bpm) && tr.bpm !== st.rhythmBpm) {
      setState({ rhythmBpm: tr.bpm, vampBpm: tr.bpm });
    }
    if (tr.action === 'start' && !st.rhythmPlaying && typeof toggleRhythmPlayback === 'function') {
      toggleRhythmPlayback();
    } else if (tr.action === 'stop' && st.rhythmPlaying && typeof toggleRhythmPlayback === 'function') {
      toggleRhythmPlayback();
    }
  },
  onLiveNote: (note) => {
    if (!note || typeof setState !== 'function') return;
    if (note.kind === 'off') {
      setState({ playingPcQ: null });
      return;
    }
    if (note.kind === 'on' && Number.isFinite(note.midi)) {
      const qOffset = Math.round((Number(note.centsFrom12Tet) || 0) / 50);
      const pcQ = (((note.midi * 2 + qOffset) % 24) + 24) % 24;
      setState({ playingPcQ: pcQ });
    }
  }
});
if (typeof window !== 'undefined') {
  window.addEventListener('pointerup', () => {
    if (typeof getState === 'function') {
      const st = getState();
      if (st) {
        __fretSyncBridge.publishContext({
          themeId: st.theme,
          archId: st.architectureShape,
          lang: st.lang,
          a4Hz: st.refA4Hz,
          rootQ: st.rootQ
        });
      }
    }
  }, { passive: true });
  window.addEventListener('pagehide', () => __fretSyncBridge.close(), { once: true });
}

// Onda 4+5 (v2.14.0): Foco no Braço 24-TET com persistência local
if (typeof document !== 'undefined') {
  const fretFocusKey = 'sayr_fret_stage_focus_v1';
  const fretFocusBtn = document.getElementById('btnFretStageFocus');
  const applyFretFocus = (on) => {
    document.body.classList.toggle('fret-stage-focus', Boolean(on));
    if (fretFocusBtn) fretFocusBtn.setAttribute('aria-pressed', String(Boolean(on)));
    try { window.localStorage?.setItem(fretFocusKey, on ? '1' : '0'); } catch {}
  };
  try { if (window.localStorage?.getItem(fretFocusKey) === '1') applyFretFocus(true); } catch {}
  fretFocusBtn?.addEventListener('click', () => applyFretFocus(!document.body.classList.contains('fret-stage-focus')));
}

initSayrTermPopover();

applyRuntimeProfileToDom();

initSayrTrailBanner({ studioId: 'fretlab' });

import { iconSvg } from '../core/uiIcons.js';
/**
 * Header Options & Studio Menu Compartment (#headerMenuDrawer)
 * Gramática unificada Sayr Audio Labs (4 seções: Estúdio · Preferências · Sessão · Sayr Hub).
 */
import { getThemeById } from '../core/themes.js';
import { LANG_META, SUPPORTED_LANGS, t } from '../core/i18n.js';
import { buildMelographHubUrl, buildOudHubUrl } from '../core/sessionCodec.js';
import { escapeHtml } from '../core/securityGuard.js';
import { setSetlistDrawerOpen } from './stageSetlistView.js';
import { getState, setState } from '../state/store.js';
import { cycleNextTheme } from './themeDrawerView.js';
import { isPwaInstallAvailable, triggerPwaInstall } from './mobileNavView.js';
import { openStudioUtilityModal } from './studioUtilitiesModalView.js';

export function renderHeaderMenuDrawer(state) {
  const btn = document.getElementById('btnHeaderMenu');
  if (btn) {
    btn.classList.toggle('is-open', Boolean(state.headerMenuOpen || state.themeDrawerOpen || state.snapshotsOpen));
    btn.innerHTML = `${iconSvg('more', 18)}`;
    btn.title = t(state.lang, 'headerMenuBtn');
  }

  const drawer = document.getElementById('headerMenuDrawer');
  if (!drawer) return;

  if (!state.headerMenuOpen) {
    drawer.hidden = true;
    return;
  }
  drawer.hidden = false;

  const th = getThemeById(state.theme);
  const isEn = state.lang === 'en';
  const themeName = isEn ? th.nameEn : th.namePt;
  const canInstall = isPwaInstallAvailable();
  const oudUrl = buildOudHubUrl(state);
  const meloUrl = buildMelographHubUrl(state);

  drawer.innerHTML = `
    <div class="panel header-menu-panel">
      <div class="compartment-head">
        <span class="control-label">${t(state.lang, 'headerMenuTitle')}</span>
        <button type="button" class="btn-mini" data-hm-action="close">${t(state.lang, 'compClose')}</button>
      </div>

      <div class="hm-section-label">${isEn ? 'Studio & Study' : 'Estúdio & Estudo'}</div>
      <div class="header-menu-grid">
        <button type="button" class="hm-tile" data-hm-action="openPalette">
          <span class="hm-tile-icon">${iconSvg('search', 16)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'cpBtnHeader')}</strong>
            <small>${t(state.lang, 'hmPaletteSub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" id="btnOpenSetlistMenu" data-hm-action="openSetlist">
          <span class="hm-tile-icon">${iconSvg('guitar', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmSetlistTitle')}</strong>
            <small>${t(state.lang, 'hmSetlistSub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openGlossary">
          <span class="hm-tile-icon">${iconSvg('book', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmGlossaryTitle')}</strong>
            <small>${t(state.lang, 'hmGlossarySub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openImprov">
          <span class="hm-tile-icon">${iconSvg('spark', 17)}</span>
          <span class="hm-tile-text">
            <strong>${isEn ? 'Modal Improv Coach' : 'Coach de Improviso (4 Atos)'}</strong>
            <small>${isEn ? 'Exposition -> Peak -> Cadence' : 'Exposição -> Clímax -> Resolução'}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openPedal">
          <span class="hm-tile-icon">${iconSvg('bolt', 17)}</span>
          <span class="hm-tile-text">
            <strong>${isEn ? 'Hands-Free Pedal' : 'Pedal Mãos-Livres (MIDI/BT)'}</strong>
            <small>${isEn ? 'Map MIDI CC/PC & Bluetooth HID' : 'Mapear pedal MIDI e Bluetooth'}</small>
          </span>
        </button>

                <button type="button" class="hm-tile" id="btnOpenAssignmentMenu" data-hm-action="openAssignment">
          <span class="hm-tile-icon">${iconSvg('grad', 17)}</span>
          <span class="hm-tile-text">
            <strong>${isEn ? 'Create Assignment' : 'Criar Tarefa (Professor)'}</strong>
            <small>${isEn ? 'Share .sayrpack or link' : 'Exportar .sayrpack ou link'}</small>
          </span>
        </button>
      </div>

      <div class="hm-section-divider"></div>
      <div class="hm-section-label">${isEn ? 'Preferences' : 'Preferências'}</div>
      <div class="header-menu-grid">
        <button type="button" class="hm-tile" data-hm-action="toggleZen">
          <span class="hm-tile-icon">${iconSvg('zen', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmZenTitle')}</strong>
            <small>${t(state.lang, 'hmZenSub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openThemes">
          <span class="hm-tile-icon">${iconSvg('palette', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmDesignTitle')}</strong>
            <small>${themeName}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="cycleTheme">
          <span class="hm-tile-icon">${iconSvg('spark', 16)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'themeCycleBtn')}</strong>
            <small>${t(state.lang, 'themeGalleryHint')}</small>
          </span>
        </button>

        <div class="hm-tile sayr-lang-tile" role="group" aria-label="Language (6)">
          <span class="hm-tile-icon">${iconSvg('globe', 17)}</span>
          <span class="hm-tile-text">
            <strong>${LANG_META[state.lang]?.native || 'Português'}</strong>
            <div class="sayr-lang-pills">
              ${SUPPORTED_LANGS.map((code) => `<button type="button" class="btn-mini ${state.lang === code ? 'active-mini' : ''}" data-hm-lang="${code}">${LANG_META[code].short}</button>`).join('')}
            </div>
          </span>
        </div>
      </div>

      <div class="hm-section-divider"></div>
      <div class="hm-section-label">${isEn ? 'Session & App' : 'Sessão & Aplicativo'}</div>
      <div class="header-menu-grid">
        <button type="button" class="hm-tile" data-hm-action="openSnapshots">
          <span class="hm-tile-icon">${iconSvg('link', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'snapBtnHeader')}</strong>
            <small>${t(state.lang, 'hmSnapshotsSub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openManual">
          <span class="hm-tile-icon">${iconSvg('book', 17)}</span>
          <span class="hm-tile-text">
            <strong>${isEn ? 'Instruction Manual (8 Ch.)' : 'Manual de Instruções (8 Cap.)'}</strong>
            <small>${isEn ? 'Searchable studio guide' : 'Guia completo com busca'}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openOnboarding">
          <span class="hm-tile-icon">${iconSvg('compass', 17)}</span>
          <span class="hm-tile-text">
            <strong>${isEn ? 'Guided Tutorial' : 'Como usar o app (Tutorial)'}</strong>
            <small>${isEn ? 'Quick 3-step walkthrough' : 'Passo a passo em 3 etapas'}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openDiagnostics">
          <span class="hm-tile-icon">${iconSvg('chart', 17)}</span>
          <span class="hm-tile-text">
            <strong>${isEn ? 'Studio Diagnostics' : 'Diagnóstico do Estúdio'}</strong>
            <small>${isEn ? 'Audio, Worklet, MIDI & PWA' : 'Áudio, Worklet, MIDI e PWA'}</small>
          </span>
        </button>

                <button type="button" class="hm-tile" data-hm-action="openShortcuts">
          <span class="hm-tile-icon">${iconSvg('keyboard', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmShortcutsTitle')}</strong>
            <small>${t(state.lang, 'hmShortcutsSub')}</small>
          </span>
        </button>

        ${canInstall ? `
          <button type="button" class="hm-tile is-accent" data-hm-action="installPwa">
            <span class="hm-tile-icon">${iconSvg('download', 17)}</span>
            <span class="hm-tile-text">
              <strong>${t(state.lang, 'pwaInstallBtn')}</strong>
              <small>PWA Offline</small>
            </span>
          </button>
        ` : ''}
      </div>

      <div class="hm-section-divider"></div>
      <div class="hm-section-label">Sayr Audio Labs Hub</div>
      <div class="header-menu-grid">
        ${oudUrl ? `
          <a class="hm-tile hm-tile-link" id="hmLinkHubOud" href="${escapeHtml(oudUrl)}" target="_blank" rel="noopener noreferrer">
            <span class="hm-tile-icon">${iconSvg('oud', 17)}</span>
            <span class="hm-tile-text">
              <strong>Oud Visualizer</strong>
              <small>${isEn ? 'Open current scale & theme' : 'Abrir escala e tema atuais'}</small>
            </span>
          </a>
        ` : ''}
        ${meloUrl ? `
          <a class="hm-tile hm-tile-link" id="hmLinkHubMelograph" href="${escapeHtml(meloUrl)}" target="_blank" rel="noopener noreferrer">
            <span class="hm-tile-icon">${iconSvg('melograph', 17)}</span>
            <span class="hm-tile-text">
              <strong>Sayr Melograph</strong>
              <small>${isEn ? 'Intonation lab (24/53-TET)' : 'Afinação microtonal ao vivo'}</small>
            </span>
          </a>
        ` : ''}
        <a class="hm-tile hm-tile-link" id="hmLinkHubPortal" href="./hub.html" target="_blank" rel="noopener noreferrer">
          <span class="hm-tile-icon">${iconSvg('compass', 17)}</span>
          <span class="hm-tile-text">
            <strong>Sayr Hub</strong>
            <small>${isEn ? 'All Sayr Audio Labs studios' : 'Portal dos estúdios Sayr'}</small>
          </span>
        </a>
      </div>
    </div>
  `;

  drawer.onclick = (e) => {
    const langBtn = e.target.closest('button[data-hm-lang]');
    if (langBtn) {
      setState({ lang: langBtn.dataset.hmLang });
      return;
    }
    const btnEl = e.target.closest('button[data-hm-action]');
    if (btnEl?.dataset.hmAction === 'openSetlist') {
      setState({ headerMenuOpen: false, themeDrawerOpen: false, snapshotsOpen: false });
      setSetlistDrawerOpen(true);
      return;
    }
    if (!btnEl) return;
    const act = btnEl.dataset.hmAction;
    const st = getState();

    if (act === 'close') {
      setState({ headerMenuOpen: false });
    } else if (act === 'openThemes') {
      setState({ headerMenuOpen: false, themeDrawerOpen: !st.themeDrawerOpen, snapshotsOpen: false });
    } else if (act === 'cycleTheme') {
      cycleNextTheme();
    } else if (act === 'openSnapshots') {
      setState({ headerMenuOpen: false, snapshotsOpen: !st.snapshotsOpen, themeDrawerOpen: false });
    } else if (act === 'openPalette') {
      setState({ headerMenuOpen: false, paletteOpen: true, shortcutsOpen: false });
    } else if (act === 'toggleZen') {
      setState({ headerMenuOpen: false, zenMode: !st.zenMode });
    } else if (act === 'toggleLang') {
      setState({ lang: st.lang === 'pt' ? 'en' : 'pt' });
    } else if (act === 'openGlossary') {
      setState({ headerMenuOpen: false, activeTab: 'glossary', workspaceOpen: true });
    } else if (act === 'openManual') {
      setState({ headerMenuOpen: false });
      openStudioUtilityModal('manual');
    } else if (act === 'openOnboarding') {
      setState({ headerMenuOpen: false });
      openStudioUtilityModal('onboarding');
    } else if (act === 'openDiagnostics') {
      setState({ headerMenuOpen: false });
      openStudioUtilityModal('diagnostics');
    } else if (act === 'openPedal') {
      setState({ headerMenuOpen: false });
      openStudioUtilityModal('pedal');
    } else if (act === 'openImprov') {
      setState({ headerMenuOpen: false });
      openStudioUtilityModal('improv');
        } else if (act === 'openShortcuts') {
      setState({ headerMenuOpen: false, shortcutsOpen: true, paletteOpen: false });
    } else if (act === 'installPwa') {
      triggerPwaInstall();
      setState({ headerMenuOpen: false });
    }
  };
}

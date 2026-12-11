import { iconSvg } from '../core/uiIcons.js';
/**
 * Header Options & Studio Menu Compartment (#headerMenuDrawer) v8.1
 * Keeps the topbar serene and uncluttered (Oud Visualizer pattern):
 * Visual Design, Presets/Link, Command Palette, Zen Mode, Language, Shortcuts & PWA Install
 * live neatly inside a single on-demand compartment drawer.
 */
import { getThemeById } from '../core/themes.js';
import { LANG_META, SUPPORTED_LANGS, t } from '../core/i18n.js';
import { setSetlistDrawerOpen } from './stageSetlistView.js';
import { getState, setState } from '../state/store.js';
import { cycleNextTheme } from './themeDrawerView.js';
import { isPwaInstallAvailable, triggerPwaInstall } from './mobileNavView.js';

export function renderHeaderMenuDrawer(state) {
  const btn = document.getElementById('btnHeaderMenu');
  if (btn) {
    const th = getThemeById(state.theme);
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
  const themeName = state.lang === 'en' ? th.nameEn : th.namePt;
  const canInstall = isPwaInstallAvailable();

  drawer.innerHTML = `
    <div class="panel header-menu-panel">
      <div class="compartment-head">
        <span class="control-label">${t(state.lang, 'headerMenuTitle')}</span>
        <button type="button" class="btn-mini" data-hm-action="close">${t(state.lang, 'compClose')}</button>
      </div>

      <div class="header-menu-grid">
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

        <button type="button" class="hm-tile" data-hm-action="openSnapshots">
          <span class="hm-tile-icon">${iconSvg('link', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'snapBtnHeader')}</strong>
            <small>${t(state.lang, 'hmSnapshotsSub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openPalette">
          <span class="hm-tile-icon">${iconSvg('search', 16)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'cpBtnHeader')}</strong>
            <small>${t(state.lang, 'hmPaletteSub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="toggleZen">
          <span class="hm-tile-icon">${iconSvg('eye', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmZenTitle')}</strong>
            <small>${t(state.lang, 'hmZenSub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" id="btnOpenAssignmentMenu" data-hm-action="openAssignment">
          <span class="hm-tile-icon">${iconSvg('grad', 17)}</span>
          <span class="hm-tile-text">
            <strong>${state.lang === 'en' ? 'Create Assignment' : 'Criar Tarefa (Professor)'}</strong>
            <small>${state.lang === 'en' ? 'Share .sayrpack or link' : 'Exportar .sayrpack ou link'}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" id="btnOpenSetlistMenu" data-hm-action="openSetlist">
          <span class="hm-tile-icon">${iconSvg('guitar', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmSetlistTitle')}</strong>
            <small>${t(state.lang, 'hmSetlistSub')}</small>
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

        <button type="button" class="hm-tile" data-hm-action="openGlossary">
          <span class="hm-tile-icon">${iconSvg('book', 17)}</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmGlossaryTitle')}</strong>
            <small>${t(state.lang, 'hmGlossarySub')}</small>
          </span>
        </button>

        <button type="button" class="hm-tile" data-hm-action="openShortcuts">
          <span class="hm-tile-icon">?</span>
          <span class="hm-tile-text">
            <strong>${t(state.lang, 'hmShortcutsTitle')}</strong>
            <small>${t(state.lang, 'hmShortcutsSub')}</small>
          </span>
        </button>

        ${canInstall ? `
          <button type="button" class="hm-tile is-accent" data-hm-action="installPwa">
            <span class="hm-tile-icon">⬇</span>
            <span class="hm-tile-text">
              <strong>${t(state.lang, 'pwaInstallBtn')}</strong>
              <small>PWA Offline</small>
            </span>
          </button>
        ` : ''}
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
    } else if (act === 'openShortcuts') {
      setState({ headerMenuOpen: false, shortcutsOpen: true, paletteOpen: false });
    } else if (act === 'installPwa') {
      triggerPwaInstall();
      setState({ headerMenuOpen: false });
    }
  };
}

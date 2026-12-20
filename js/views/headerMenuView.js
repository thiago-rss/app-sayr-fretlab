import { iconSvg } from '../core/uiIcons.js';
/**
 * Header Options & Studio Menu Compartment (#headerMenuDrawer)
 * Gramática unificada Sayr Audio Labs (4 seções: Estúdio · Preferências · Sessão · Sayr Hub).
 */
import { getThemeById } from '../core/themes.js';
import { LANG_META, SUPPORTED_LANGS, t } from '../core/i18n.js';
import { buildMelographHubUrl, buildOudHubUrl, buildMicrolabHubUrl, buildIqaHubUrl } from '../core/sessionCodec.js';
import { escapeHtml } from '../core/securityGuard.js';
import { setSetlistDrawerOpen } from './stageSetlistView.js';
import { getState, setState } from '../state/store.js';
import { cycleNextTheme } from './themeDrawerView.js';
import { isPwaInstallAvailable, triggerPwaInstall } from './mobileNavView.js';
import { openStudioUtilityModal } from './studioUtilitiesModalView.js';

import { setSafeHtml } from '../core/safeDom.js';
const FRET_MENU_COPY = {
  pt: { langSec: 'Idioma', viewSec: 'Visual & Sessão', studioSec: 'Estúdio & Ajuda', assign: 'Criar Tarefa (Professor)', improv: 'Improviso', pedal: 'Pedal MIDI', manual: 'Manual', tutorial: 'Tutorial', shortcuts: 'Atalhos (?)', diag: 'Diagnóstico', colorblind: 'Formas & Daltonismo', panic: 'Panic Stop (Esc)' },
  en: { langSec: 'Language', viewSec: 'View & Session', studioSec: 'Studio & Help', assign: 'Create Assignment', improv: 'Improv Coach', pedal: 'MIDI Pedal', manual: 'Manual', tutorial: 'Tutorial', shortcuts: 'Shortcuts (?)', diag: 'Diagnostics', colorblind: 'Shapes & Colorblind', panic: 'Panic Stop (Esc)' },
  es: { langSec: 'Idioma', viewSec: 'Vista y Sesión', studioSec: 'Estudio y Ayuda', assign: 'Crear Tarea (Profesor)', improv: 'Improvisación', pedal: 'Pedal MIDI', manual: 'Manual', tutorial: 'Tutorial', shortcuts: 'Atajos (?)', diag: 'Diagnóstico', colorblind: 'Formas y Daltonismo', panic: 'Panic Stop (Esc)' },
  fr: { langSec: 'Langue', viewSec: 'Vue et Session', studioSec: 'Studio et Aide', assign: 'Créer un Devoir', improv: 'Improvisation', pedal: 'Pédale MIDI', manual: 'Manuel', tutorial: 'Tutoriel', shortcuts: 'Raccourcis (?)', diag: 'Diagnostic', colorblind: 'Formes & Daltonisme', panic: 'Panic Stop (Esc)' },
  ar: { langSec: 'اللغة', viewSec: 'العرض والجلسة', studioSec: 'الاستوديو والمساعدة', assign: 'إنشاء واجب (أستاذ)', improv: 'مدرب التقسيم', pedal: 'دواسة MIDI', manual: 'الدليل', tutorial: 'جولة سريعة', shortcuts: 'الاختصارات (?)', diag: 'التشخيص', colorblind: 'الأشكال وعمى الألوان', panic: 'إيقاف الصوت (Esc)' },
  tr: { langSec: 'Dil', viewSec: 'Görünüm ve Oturum', studioSec: 'Stüdyo ve Yardım', assign: 'Ödev Oluştur (Öğretmen)', improv: 'Doğaçlama', pedal: 'MIDI Pedal', manual: 'Kılavuz', tutorial: 'Eğitim', shortcuts: 'Kısayollar (?)', diag: 'Tanılama', colorblind: 'Şekiller ve Renk Körlüğü', panic: 'Sesi Durdur (Esc)' }
};

export function renderHeaderMenuDrawer(state) {
  const btn = document.getElementById('btnHeaderMenu');
  if (btn) {
    btn.classList.toggle('is-open', Boolean(state.headerMenuOpen || state.themeDrawerOpen || state.snapshotsOpen));
    setSafeHtml(btn, `${iconSvg('more', 18)}`);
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
  const mc = FRET_MENU_COPY[state.lang] || FRET_MENU_COPY.pt;
  const themeName = isEn ? th.nameEn : th.namePt;
  const canInstall = isPwaInstallAvailable();
  const oudUrl = buildOudHubUrl(state);
  const meloUrl = buildMelographHubUrl(state);
  const microUrl = buildMicrolabHubUrl(state);
  const iqaUrl = buildIqaHubUrl(state);

  setSafeHtml(drawer, `
    <div class="panel header-menu-panel sayr-unified-menu">
      <div class="sayr-pop-top">
        <span class="control-label">${t(state.lang, 'headerMenuTitle')}</span>
        <button type="button" class="btn-mini sayr-pop-close" data-hm-action="close" aria-label="${t(state.lang, 'compClose')}">✕</button>
      </div>

      <div class="hm-section-label">${mc.langSec}</div>
      <div class="sayr-lang-pills-6" role="group" aria-label="Language (6)">
        ${SUPPORTED_LANGS.map((code) => `<button type="button" class="sayr-lang-pill-btn ${state.lang === code ? 'is-active' : ''}" data-hm-lang="${code}" title="${LANG_META[code].native}">${LANG_META[code].short}</button>`).join('')}
      </div>

      <div class="hm-section-divider"></div>
      <div class="hm-section-label">${mc.viewSec}</div>
      <div class="sayr-menu-list">
        <button type="button" class="sayr-menu-row" data-hm-action="toggleZen">
          <span class="sayr-row-ico">${iconSvg('zen', 15)}</span>
          <span class="sayr-row-label">${t(state.lang, 'hmZenTitle')}</span>
          <kbd class="sayr-row-kbd">Z</kbd>
        </button>
        <button type="button" class="sayr-menu-row" data-hm-action="openSnapshots">
          <span class="sayr-row-ico">${iconSvg('link', 15)}</span>
          <span class="sayr-row-label">${t(state.lang, 'snapBtnHeader')}</span>
        </button>
        <button type="button" class="sayr-menu-row" id="btnOpenAssignmentMenu" data-hm-action="openAssignment">
          <span class="sayr-row-ico">${iconSvg('grad', 15)}</span>
          <span class="sayr-row-label">${mc.assign}</span>
        </button>
        <button type="button" class="sayr-menu-row" data-hm-action="openPalette">
          <span class="sayr-row-ico">${iconSvg('search', 15)}</span>
          <span class="sayr-row-label">${t(state.lang, 'cpBtnHeader')}</span>
          <kbd class="sayr-row-kbd">⌘K</kbd>
        </button>
        <button type="button" class="sayr-menu-row ${state.colorblindMode ? 'is-active' : ''}" id="btnToggleColorblindMenu" data-hm-action="toggleColorblind" aria-pressed="${Boolean(state.colorblindMode)}">
          <span class="sayr-row-ico">${iconSvg('spark', 15)}</span>
          <span class="sayr-row-label">${mc.colorblind}: ${state.colorblindMode ? 'ON' : 'OFF'}</span>
        </button>
        <button type="button" class="sayr-menu-row" id="btnPanicStopMenu" data-hm-action="panicStop">
          <span class="sayr-row-ico">${iconSvg('bolt', 15)}</span>
          <span class="sayr-row-label">${mc.panic}</span>
          <kbd class="sayr-row-kbd">Esc</kbd>
        </button>
      </div>

      <div class="hm-section-divider"></div>
      <div class="hm-section-label">${mc.studioSec}</div>
      <div class="sayr-menu-grid-2">
        <button type="button" class="sayr-menu-compact-btn" id="btnOpenSetlistMenu" data-hm-action="openSetlist">
          <span class="sayr-row-ico">${iconSvg('guitar', 14)}</span>
          <span>${t(state.lang, 'hmSetlistTitle')}</span>
        </button>
        <button type="button" class="sayr-menu-compact-btn" data-hm-action="openGlossary">
          <span class="sayr-row-ico">${iconSvg('book', 14)}</span>
          <span>${t(state.lang, 'hmGlossaryTitle')}</span>
        </button>
        <button type="button" class="sayr-menu-compact-btn" data-hm-action="openImprov">
          <span class="sayr-row-ico">${iconSvg('spark', 14)}</span>
          <span>${mc.improv}</span>
        </button>
        <button type="button" class="sayr-menu-compact-btn" data-hm-action="openPedal">
          <span class="sayr-row-ico">${iconSvg('bolt', 14)}</span>
          <span>${mc.pedal}</span>
        </button>
        <button type="button" class="sayr-menu-compact-btn" data-hm-action="openManual">
          <span class="sayr-row-ico">${iconSvg('book', 14)}</span>
          <span>${mc.manual}</span>
        </button>
        <button type="button" class="sayr-menu-compact-btn" data-hm-action="openOnboarding">
          <span class="sayr-row-ico">${iconSvg('compass', 14)}</span>
          <span>${mc.tutorial}</span>
        </button>
        <button type="button" class="sayr-menu-compact-btn" data-hm-action="openShortcuts">
          <span class="sayr-row-ico">${iconSvg('keyboard', 14)}</span>
          <span>${mc.shortcuts}</span>
        </button>
        <button type="button" class="sayr-menu-compact-btn" data-hm-action="openDiagnostics">
          <span class="sayr-row-ico">${iconSvg('chart', 14)}</span>
          <span>${mc.diag}</span>
        </button>
        ${canInstall ? `
          <button type="button" class="sayr-menu-compact-btn is-accent sayr-span-2" data-hm-action="installPwa">
            <span class="sayr-row-ico">${iconSvg('download', 14)}</span>
            <span>${t(state.lang, 'pwaInstallBtn')}</span>
          </button>
        ` : ''}
      </div>

      <div class="hm-section-divider"></div>
      <div class="hm-section-label">Sayr Audio Labs Hub</div>
      <div class="sayr-hub-row">
        ${oudUrl ? `
          <a class="sayr-hub-pill" id="hmLinkHubOud" href="${escapeHtml(oudUrl)}" target="_blank" rel="noopener noreferrer" title="Oud Visualizer">
            <span class="sayr-row-ico">${iconSvg('oud', 14)}</span>
            <span>Oud</span>
          </a>
        ` : ''}
        ${meloUrl ? `
          <a class="sayr-hub-pill" id="hmLinkHubMelograph" href="${escapeHtml(meloUrl)}" target="_blank" rel="noopener noreferrer" title="Sayr Melograph">
            <span class="sayr-row-ico">${iconSvg('melograph', 14)}</span>
            <span>Melograph</span>
          </a>
        ` : ''}
        ${microUrl ? `
          <a class="sayr-hub-pill" id="hmLinkHubMicrolab" href="${escapeHtml(microUrl)}" target="_blank" rel="noopener noreferrer" title="Sayr MicroLab">
            <span class="sayr-row-ico">${iconSvg('melograph', 14)}</span>
            <span>MicroLab</span>
          </a>
          <a class="sayr-hub-pill" id="hmLinkHubIqa" href="${escapeHtml(iqaUrl)}" target="_blank" rel="noopener noreferrer" title="Sayr Iqa' Studio & DrumLab">
            <span class="sayr-row-ico">${iconSvg('melograph', 14)}</span>
            <span>Iqa' Studio</span>
          </a>
        ` : ''}
        <a class="sayr-hub-pill" id="hmLinkHubPortal" href="./hub.html" target="_blank" rel="noopener noreferrer" title="Sayr Audio Labs Hub">
          <span class="sayr-row-ico">${iconSvg('compass', 14)}</span>
          <span>Hub</span>
        </a>
      </div>
    </div>
  `);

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
    } else if (act === 'toggleColorblind') {
      const nextCb = !st.colorblindMode;
      document.documentElement.dataset.colorblind = nextCb ? '1' : '0';
      setState({ colorblindMode: nextCb });
    } else if (act === 'panicStop') {
      setState({ headerMenuOpen: false });
      try { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); } catch {}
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

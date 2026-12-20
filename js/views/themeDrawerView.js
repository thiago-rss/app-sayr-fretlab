/**
 * Abstract Visual Design Studio Gallery Drawer (#themeDrawer) v9.1
 * 16 Abstract WCAG AA/AAA Themes (8 Dark + 8 Light) × 16 Artistic Motifs + 4 Architectures (data-shape)
 */
import { ARCHITECTURES, THEMES, applyThemeToDocument, getThemeById } from '../core/themes.js';
import {
  getThemeBackdropWatermarkSvg,
  getThemeBrandMedallionSvg,
  getThemeCornerFiligreeSvg,
  getThemeFooterOrnamentSvg,
  getThemeHeaderBannerSvg,
  getThemeMotifBadgeSvg,
  getThemePanelCrownSvg
} from '../core/themeGraphics.js';
import { t } from '../core/i18n.js';
import { getState, setState } from '../state/store.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
export function updateThemeHeaderButton(state) {
  const th = applyThemeToDocument(state.theme, state.architectureShape);
  const btn = document.getElementById('btnThemeToggle');
  if (btn) {
    const shortName = (state.lang === 'en' ? th.nameEn : th.namePt).split('·')[0].trim();
    setSafeHtml(btn, `<span class="theme-btn-dot" style="background:${th.swatches[2]};border-color:${th.swatches[3]}"></span><span>${shortName}</span>`);
    btn.classList.toggle('is-open', Boolean(state.themeDrawerOpen));
  }

  // Inject all 6 bespoke abstract inline SVG ornamental layers (zero-thrash cache check per theme)
  const ornBar = document.getElementById('themeOrnamentBar');
  if (ornBar && ornBar.dataset.renderedTheme !== th.id) {
    setSafeHtml(ornBar, getThemeHeaderBannerSvg(th.id));
    ornBar.dataset.renderedTheme = th.id;
  }

  const brandMed = document.getElementById('brandMedallion');
  if (brandMed && brandMed.dataset.renderedTheme !== th.id) {
    setSafeHtml(brandMed, getThemeBrandMedallionSvg(th.id));
    brandMed.dataset.renderedTheme = th.id;
  }

  const footerOrn = document.getElementById('themeFooterOrnament');
  if (footerOrn && footerOrn.dataset.renderedTheme !== th.id) {
    setSafeHtml(footerOrn, getThemeFooterOrnamentSvg(th.id));
    footerOrn.dataset.renderedTheme = th.id;
  }

  const fbCrown = document.getElementById('fretboardCrown');
  if (fbCrown && fbCrown.dataset.renderedTheme !== th.id) {
    setSafeHtml(fbCrown, getThemePanelCrownSvg(th.id));
    fbCrown.dataset.renderedTheme = th.id;
  }

  const cornerSvg = getThemeCornerFiligreeSvg(th.id);
  document.querySelectorAll('.panel-corners[data-corner-mount]').forEach((mount) => {
    if (mount.dataset.renderedTheme === th.id) return;
    setSafeHtml(mount, `
      <span class="corner-finial c-tl">${cornerSvg}</span>
      <span class="corner-finial c-tr">${cornerSvg}</span>
      <span class="corner-finial c-bl">${cornerSvg}</span>
      <span class="corner-finial c-br">${cornerSvg}</span>
    `);
    mount.dataset.renderedTheme = th.id;
  });

  const backdrop = document.getElementById('themeStageBackdrop');
  if (backdrop && backdrop.dataset.renderedTheme !== th.id) {
    setSafeHtml(backdrop, getThemeBackdropWatermarkSvg(th.id));
    backdrop.dataset.renderedTheme = th.id;
  }
}

export function renderThemeDrawer(state) {
  updateThemeHeaderButton(state);

  const drawer = document.getElementById('themeDrawer');
  if (!drawer) return;

  if (!state.themeDrawerOpen) {
    drawer.hidden = true;
    return;
  }
  drawer.hidden = false;

  const isEn = state.lang === 'en';
  const activeTheme = getThemeById(state.theme);
  const activeShape = state.architectureShape || activeTheme.shape || 'fluid';

  const shapeRowHtml = `
    <div class="sayr-shape-row" role="group" aria-label="${isEn ? 'Interface Architecture' : 'Arquitetura de Forma'}">
      ${ARCHITECTURES.map((a) => `
        <button type="button" class="sayr-shape-btn ${a.id === activeShape ? 'is-active' : ''}" data-th-action="shape" data-shape="${a.id}">
          ${isEn ? a.labelEn : a.labelPt}
        </button>
      `).join('')}
    </div>
  `;

  const renderGroup = (items) => items.map((th) => {
    const isActive = activeTheme.id === th.id;
    const title = isEn ? th.nameEn : th.namePt;
    const ornTag = isEn ? th.ornamentTagEn : th.ornamentTagPt;
    const swatchesHtml = th.swatches
      .slice(0, 4)
      .map((hex) => `<span class="theme-swatch" style="background:${hex}"></span>`)
      .join('');

    return `
      <button type="button" class="sayr-theme-card ${isActive ? 'is-active' : ''}" data-th-action="pick" data-id="${th.id}"
        style="--tc-bg:${th.bgPrimary};--tc-panel:${th.bgElevated};--tc-ink:${th.textPrimary};--tc-muted:${th.textMuted};--tc-accent:${th.accentGold};--tc-amb1:${th.ambientA}">
        <span class="sayr-theme-card-emblem">${getThemeMotifBadgeSvg(th.motifId)}</span>
        <span class="sayr-theme-card-meta">
          <strong style="font-family:${th.fontPreview}">${title}</strong>
          <small>${ornTag}</small>
          <span class="theme-swatches-row" style="margin-top:4px">${swatchesHtml}</span>
        </span>
      </button>
    `;
  }).join('');

  const darkThemes = THEMES.filter((x) => x.scheme === 'dark');
  const lightThemes = THEMES.filter((x) => x.scheme === 'light');

  setSafeHtml(drawer, `
    <div class="panel theme-gallery-panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>${t(state.lang, 'themeGalleryTitle')} · 16 Sayr</span>
        <div class="pill-row">
          <span class="mono-tag">WCAG AA/AAA</span>
          <button type="button" class="btn-mini" data-th-action="cycle">${t(state.lang, 'themeCycleBtn')}</button>
          <button type="button" class="btn-mini" data-th-action="close">${t(state.lang, 'atlasClose')}</button>
        </div>
      </div>

      ${shapeRowHtml}

      <div class="sayr-theme-section-label">${isEn ? 'Dark Atmospheres (8)' : 'Atmosferas Escuras (8)'}</div>
      <div class="sayr-theme-grid-16">${renderGroup(darkThemes)}</div>

      <div class="sayr-theme-section-label" style="margin-top:12px">${isEn ? 'Light Atmospheres (8)' : 'Atmosferas Claras (8)'}</div>
      <div class="sayr-theme-grid-16">${renderGroup(lightThemes)}</div>
    </div>
  `);

  drawer.onclick = (e) => {
    const btn = e.target.closest('button[data-th-action]');
    if (!btn) return;
    const act = btn.dataset.thAction;

    if (act === 'close') {
      setState({ themeDrawerOpen: false });
    } else if (act === 'pick') {
      const nextTheme = getThemeById(btn.dataset.id);
      setState({ theme: nextTheme.id, architectureShape: null });
    } else if (act === 'shape') {
      setState({ architectureShape: btn.dataset.shape });
    } else if (act === 'cycle') {
      cycleNextTheme();
    }
  };
}

export function cycleNextTheme() {
  const st = getState();
  const cur = getThemeById(st.theme);
  const idx = THEMES.findIndex((th) => th.id === cur.id);
  const next = THEMES[(idx + 1) % THEMES.length];
  setState({ theme: next.id, architectureShape: null });
  showToast(st.lang === 'en' ? next.nameEn : next.namePt, 'info', 1700);
}

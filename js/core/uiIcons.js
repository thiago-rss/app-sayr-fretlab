// @ts-check
/**
 * uiIcons.js — Biblioteca de Ícones SVG Autorais do Sayr FretLab (Sayr Audio Labs)
 * Traço editorial fino (1.7px), monocromático via currentColor, 100% CSP-safe e sem emojis.
 */

export const UI_ICONS = Object.freeze({
  mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>',
  eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 12 3Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8.5" r="1"/>',
  sliders: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="11" cy="17" r="2"/>',
  more: '<circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><line x1="8.5" y1="8" x2="16" y2="8"/><line x1="8.5" y1="12" x2="15" y2="12"/>',
  grad: '<path d="M2 9.5 12 4.5l10 5-10 5-10-5Z"/><path d="M6 11.5v5c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-5"/><line x1="22" y1="9.5" x2="22" y2="15.5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.2"/><line x1="12" y1="3" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="21"/><line x1="3" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="21" y2="12"/>',
  staff: '<line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/><circle cx="10" cy="14.5" r="2.1"/><line x1="12.1" y1="14.5" x2="12.1" y2="5.5"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v5.5L5.2 18a2 2 0 0 0 1.8 2.9h10a2 2 0 0 0 1.8-2.9L14 8.5V3"/><line x1="7.5" y1="15" x2="16.5" y2="15"/>',
  wrench: '<path d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8L4 17a1.8 1.8 0 0 0 2.5 2.5l4.9-4.9a4.5 4.5 0 0 0 5.8-5.8l-2.6 2.6-2.5-2.5 2.6-2.6Z"/>',
  guitar: '<path d="M19.5 4.5 14 10"/><path d="M17.5 3.5 20.5 6.5"/><path d="M11 10.5c-2-1-4.8-.2-6.2 1.8-1.6 2.3-1 5.6 1.2 7.2 2.2 1.6 5.4 1.2 7.1-1.1 1.4-1.9 1.3-4.4.1-6.1"/><circle cx="9.2" cy="15.2" r="1.4"/>',
  cable: '<path d="M7 7h4v5a2 2 0 0 1-4 0V7Z"/><line x1="8" y1="4" x2="8" y2="7"/><line x1="10" y1="4" x2="10" y2="7"/><path d="M9 14v3a4 4 0 0 0 8 0v-6"/>',
  volume: '<polygon points="4 9.5 8.5 9.5 13 5.5 13 18.5 8.5 14.5 4 14.5"/><path d="M16.5 9a4.2 4.2 0 0 1 0 6"/><path d="M19 6.8a7.4 7.4 0 0 1 0 10.4"/>',
  search: '<circle cx="11" cy="11" r="6.8"/><line x1="16.2" y1="16.2" x2="21" y2="21"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l2.2-2.2a4.5 4.5 0 0 0-6.4-6.4L10.8 6.8"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-2.2 2.2a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3.4" y1="9" x2="20.6" y2="9"/><line x1="3.4" y1="15" x2="20.6" y2="15"/>',
  bolt: '<polygon points="13 2 4.5 13.5 11.5 13.5 11 22 19.5 10.5 12.5 10.5 13 2"/>',
  headphones: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="3.5" height="6" rx="1.5"/><rect x="17.5" y="13" width="3.5" height="6" rx="1.5"/>',
  chart: '<polyline points="4 17 9 12 13 15 20 7"/><line x1="4" y1="20" x2="20" y2="20"/>',
  balance: '<line x1="12" y1="4" x2="12" y2="20"/><line x1="5" y1="8" x2="19" y2="8"/><path d="M5 8 3 13a2.5 2.5 0 0 0 4 0L5 8Z"/><path d="M19 8l-2 5a2.5 2.5 0 0 0 4 0l-2-5Z"/>',
  menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
  note: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  tuning: '<path d="M8 4v6a4 4 0 0 0 8 0V4"/><line x1="12" y1="14" x2="12" y2="21"/><line x1="9" y1="21" x2="15" y2="21"/>',
  fretboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><line x1="8" y1="6" x2="8" y2="18"/><line x1="13" y1="6" x2="13" y2="18"/><line x1="17" y1="6" x2="17" y2="18"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="14" x2="21" y2="14"/>',
  rhythm: '<circle cx="12" cy="12" r="8.5"/><polyline points="12 7 12 12 15.5 14"/>',
  spark: '<path d="M12 3 14.2 9.8 21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/>',
  warn: '<path d="M12 4 21 19.5H3L12 4Z"/><line x1="12" y1="10" x2="12" y2="14"/><circle cx="12" cy="16.8" r="0.7" fill="currentColor" stroke="none"/>',
  keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.5 10h1.5M10.5 10h1.5M14.5 10h1.5M6.5 14h11"/>',
  download: '<path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 20h14"/>',
  zen: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>',
  oud: '<ellipse cx="9.5" cy="14.5" rx="5.5" ry="6.2"/><circle cx="9.5" cy="14" r="1.7"/><path d="M13.5 10.2 20 3.7"/><path d="M18.2 3.2 21 5.9"/>',
  melograph: '<path d="M4 19.5h16"/><path d="M4 4.5v15"/><path d="M6 15c2.2-5 4.2-6 6-2s3.8 1.5 6-5.5"/>'
});

/**
 * Returns a crisp inline SVG icon string (monochrome currentColor, aria-hidden).
 * @param {keyof typeof UI_ICONS | string} name
 * @param {number} [size=15]
 * @returns {string}
 */
export function iconSvg(name, size = 15) {
  const body = UI_ICONS[/** @type {keyof typeof UI_ICONS} */ (name)] || UI_ICONS.spark;
  const s = Number.isFinite(size) ? Number(size) : 15;
  return `<svg class="sa-ui-ico" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

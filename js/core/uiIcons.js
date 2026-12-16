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
  melograph: '<path d="M4 19.5h16"/><path d="M4 4.5v15"/><path d="M6 15c2.2-5 4.2-6 6-2s3.8 1.5 6-5.5"/>',
  // Alinhamento completo ao catálogo icons.js da suíte Sayr Audio Labs (Fase 3 · Item 10)
  books: '<path d="M4 4h4v16H4z"/><path d="M10 4h4v16h-4z"/><path d="M16 5l4 1-2.5 14-4-1z"/>',
  backspace: '<path d="M21 6H9l-6 6 6 6h12V6Z"/><path d="m12 10 4 4"/><path d="m16 10-4 4"/>',
  bell: '<path d="M6 16h12l-1.5-2.5V10a4.5 4.5 0 1 0-9 0v3.5L6 16Z"/><path d="M10 18.5a2 2 0 0 0 4 0"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3v4M16 3v4M3.5 9.5h17"/>',
  camera: '<path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10H4v-10Z"/><circle cx="12" cy="13.5" r="3"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 3h6v3H9z"/><path d="M8.5 11h7M8.5 15h5"/>',
  command: '<path d="M7 7a2 2 0 1 1 2 2H7V7Zm10 0a2 2 0 1 0-2 2h2V7ZM7 17a2 2 0 1 0 2-2H7v2Zm10 0a2 2 0 1 1-2-2h2v2ZM9 9h6v6H9V9Z"/>',
  crown: '<path d="M3.5 17.5 5 8l4.5 4L12 6.5 14.5 12 19 8l1.5 9.5h-17Z"/>',
  diagnostics: '<path d="M3.5 12h4l2.2-5.5 3.6 11L15.8 12h4.7"/>',
  file: '<path d="M6 3.5h8l4 4v13H6v-17Z"/><path d="M14 3.5v4h4"/>',
  flame: '<path d="M12.2 3c2.8 3.1 5.3 6 5.3 9.7a5.5 5.5 0 1 1-11 0c0-2.5 1.3-4.6 2.8-6.4.2 1.8 1.2 2.9 2.4 2.9 1.1 0 1.4-1.2.5-6.2Z"/>',
  folder: '<path d="M3.5 6.5h6l2 2h9v10.5h-17v-12.5Z"/>',
  hand: '<path d="M7.5 12V6.5a1.2 1.2 0 0 1 2.4 0V11m0-5.5a1.2 1.2 0 0 1 2.4 0V11m0-4.5a1.2 1.2 0 0 1 2.4 0V12m0-3.5a1.2 1.2 0 0 1 2.4 0V15a5 5 0 0 1-5 5h-1.2a5 5 0 0 1-4.8-3.6L5 12.5a1.3 1.3 0 0 1 2.5-.5Z"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.4"/><path d="m4.5 17 4.5-4.5 3.5 3.5 2.5-2.5 4.5 3.5"/>',
  lightbulb: '<path d="M9 18h6M10 21h4M8.5 14.5c-1.5-1.2-2.3-2.9-2.3-4.7a5.8 5.8 0 1 1 11.6 0c0 1.8-.8 3.5-2.3 4.7-.6.5-1 1.2-1 2h-5c0-.8-.4-1.5-1-2Z"/>',
  loop: '<path d="M17 6H8a4 4 0 0 0-4 4v1"/><path d="m14.5 3.5 2.5 2.5-2.5 2.5"/><path d="M7 18h9a4 4 0 0 0 4-4v-1"/><path d="m9.5 15.5-2.5 2.5 2.5 2.5"/>',
  luthierie: '<path d="M12 3.5c4.5 3.8 6.5 7.4 6.5 10.7A6.5 6.5 0 0 1 5.5 14.2c0-3.3 2-6.9 6.5-10.7Z"/><circle cx="12" cy="14" r="2.1"/>',
  moon: '<path d="M18.5 14.5A7.2 7.2 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9Z"/>',
  orientation: '<path d="M4 9h16M16.5 5.5 20 9l-3.5 3.5"/><path d="M20 15H4M7.5 11.5 4 15l3.5 3.5"/>',
  packageBox: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  pencil: '<path d="m4 20 4.2-1 9.8-9.8-3.2-3.2L5 15.8 4 20Z"/><path d="m13.2 7.6 3.2 3.2"/>',
  printer: '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="1.5"/><path d="M7 14h10v6H7z"/>',
  record: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  refresh: '<path d="M19.5 12A7.5 7.5 0 1 1 17 6.5"/><path d="M19.5 4.5v4h-4"/>',
  regions: '<path d="M3.5 18 9 8.5l4.2 6 2.8-4 4.5 7.5h-17Z"/>',
  risha: '<path d="M5 19c2-7.5 7.5-13 14.5-14.5C18 11.5 12.5 17 5 19Z"/><path d="m8 16 7-7"/>',
  ruler: '<rect x="3" y="8.5" width="18" height="7" rx="1.2"/><path d="M7 8.5v3M10.5 8.5v2M14 8.5v3M17.5 8.5v2"/>',
  save: '<path d="M5 4h11l3 3v13H5V4Z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  scaleBalance: '<path d="M12 4v16M6 7h12M7.5 7 4.5 13h6L7.5 7ZM16.5 7l-3 6h6l-3-6ZM8 20h8"/>',
  seedling: '<path d="M12 20v-8"/><path d="M12 12c0-4.2 3-7 7.5-7 0 4.5-2.8 7-7.5 7Z"/><path d="M12 14c0-3.4-2.4-5.6-6.2-5.6 0 3.8 2.2 5.6 6.2 5.6Z"/>',
  sparkle: '<path d="M12 3.5 13.8 9.2 19.5 11l-5.7 1.8L12 18.5l-1.8-5.7L4.5 11l5.7-1.8L12 3.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  themeAndalus: '<path d="M5 20V11a7 7 0 0 1 14 0v9"/><path d="M3.5 20h17M9 20v-6a3 3 0 0 1 6 0v6"/>',
  timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.6 1.8M9.5 3.5h5"/>',
  trash: '<path d="M4.5 6.5h15M9 6.5V4.5h6v2M6.5 6.5l1 13h9l1-13M10 10.5v5.5M14 10.5v5.5"/>',
  undo: '<path d="M9 7H4.5v4.5"/><path d="M4.5 11.5A7.5 7.5 0 1 1 7.2 18"/>',
  upload: '<path d="M12 15V4"/><path d="m8 8 4-4 4 4"/><path d="M4.5 19h15"/>',
  warning: '<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 10v4.5M12 17h.01"/>',
  play: '<path d="M7.5 5.8 18.2 12 7.5 18.2V5.8Z" fill="currentColor" stroke-linejoin="round"/>',
  drone: '<path d="M4 12h2.2l2-4.8 3.1 9.6 2.8-7.4 1.9 2.6H20"/><circle cx="12" cy="12" r="9" opacity="0.28"/>',
  lineIn: '<path d="M9 3v5"/><path d="M15 3v5"/><path d="M7 8h10v3.5a5 5 0 0 1-10 0V8Z"/><path d="M12 16.5V21"/>',
  studio: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10.5" cy="17" r="2"/>',
  study: '<path d="M3 9.5 12 5l9 4.5-9 4.5-9-4.5Z"/><path d="M6.5 11.4v4.4c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.4"/><path d="M21 9.5v5"/>',
  close: '<path d="M6.5 6.5 17.5 17.5"/><path d="M17.5 6.5 6.5 17.5"/>',
  maqam: '<path d="M16.5 16.5A7.5 7.5 0 0 1 9.8 4.4a7.8 7.8 0 1 0 10.1 10.1 7.4 7.4 0 0 1-3.4 2Z"/>',
  fingerboard: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M3.5 10h17"/><path d="M3.5 14h17"/><path d="M9 6v12"/><path d="M15 6v12"/><circle cx="12" cy="10" r="1.4" fill="currentColor" stroke="none"/>',
  dulab: '<path d="M9 17.5V6.5l10-2v11"/><circle cx="6.8" cy="17.5" r="2.2"/><circle cx="16.8" cy="15.5" r="2.2"/>',
  chords: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9 5v14"/><path d="M15 5v14"/><rect x="7.4" y="5" width="3.2" height="8" rx="0.8" fill="currentColor" stroke="none"/><rect x="13.4" y="5" width="3.2" height="8" rx="0.8" fill="currentColor" stroke="none"/>',
  lab: '<path d="M9.5 3.5h5"/><path d="M10.5 3.5v5.2L5.6 17a2.4 2.4 0 0 0 2.1 3.5h8.6a2.4 2.4 0 0 0 2.1-3.5l-4.9-8.3V3.5"/><path d="M8 15h8"/>',
  ear: '<path d="M6.5 10.5a5.5 5.5 0 1 1 10.3 2.7c-.8 1.5-2.1 2.2-2.6 3.5-.4 1.1-1.3 1.8-2.4 1.8a2.3 2.3 0 0 1-2.3-2.3"/><path d="M9.5 10.5a2.5 2.5 0 0 1 4.6 1.3"/>',
  export: '<path d="M12 15V4.5"/><path d="m8 8.5 4-4 4 4"/><path d="M4.5 14.5v4a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2"/><path d="M12 18.3v2.2"/><path d="M3.5 12h2.2"/><path d="M18.3 12h2.2"/><path d="m6 6 1.6 1.6"/><path d="m16.4 16.4 1.6 1.6"/><path d="m18 6-1.6 1.6"/><path d="m7.6 16.4-1.6 1.6"/>',
  pedal: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><rect x="8" y="6.5" width="8" height="4.5" rx="1"/><circle cx="12" cy="15.5" r="2.2"/><path d="M9.5 19.5h5"/>',
  pause: '<rect x="6.5" y="4.5" width="3.8" height="15" rx="1"/><rect x="13.7" y="4.5" width="3.8" height="15" rx="1"/>'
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

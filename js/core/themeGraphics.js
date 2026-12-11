// @ts-check
/**
 * themeGraphics.js — 16 Formas Artísticas Abstratas em SVG (Sayr Audio Labs · CSP-Safe)
 */
import { getThemeById } from './themes.js';

function motifBodySvg(motifId) {
  switch (motifId) {
    case 'cairo_shamsa':
      return '<circle cx="60" cy="60" r="46"/><polygon points="60,10 71,42 104,36 81,60 104,84 71,78 60,110 49,78 16,84 39,60 16,36 49,42"/><circle cx="60" cy="60" r="14"/>';
    case 'istanbul_tulip':
      return '<ellipse cx="60" cy="60" rx="34" ry="48"/><path d="M60 18 C78 40 78 80 60 102 C42 80 42 40 60 18 Z"/><polygon points="60,38 78,60 60,82 42,60"/>';
    case 'baghdad_astrolabe':
      return '<circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="38" stroke-dasharray="4 4"/><circle cx="66" cy="54" r="24"/><line x1="16" y1="84" x2="104" y2="36"/>';
    case 'isfahan_girih':
      return '<circle cx="60" cy="60" r="48"/><rect x="28" y="28" width="64" height="64"/><rect x="28" y="28" width="64" height="64" transform="rotate(30 60 60)"/><rect x="28" y="28" width="64" height="64" transform="rotate(60 60 60)"/>';
    case 'aleppo_hexagram':
      return '<polygon points="60,12 102,84 18,84"/><polygon points="60,108 18,36 102,36"/><circle cx="60" cy="60" r="20"/>';
    case 'chiaroscuro_aperture':
      return '<circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="32" stroke-dasharray="10 8"/><circle cx="60" cy="60" r="10"/><line x1="8" y1="60" x2="22" y2="60"/><line x1="98" y1="60" x2="112" y2="60"/>';
    case 'samarqand_mosaic':
      return '<polygon points="60,8 73,47 112,60 73,73 60,112 47,73 8,60 47,47"/><circle cx="60" cy="60" r="22"/><circle cx="60" cy="60" r="9"/>';
    case 'fez_zellige':
      return '<circle cx="60" cy="60" r="48"/><rect x="30" y="30" width="60" height="60"/><rect x="30" y="30" width="60" height="60" transform="rotate(45 60 60)"/><circle cx="60" cy="60" r="14"/>';
    case 'tezhip_shamsa':
      return '<circle cx="60" cy="60" r="44"/><polygon points="60,14 70,44 100,40 78,60 100,80 70,76 60,106 50,76 20,80 42,60 20,40 50,44"/><circle cx="60" cy="60" r="18" stroke-dasharray="3 4"/>';
    case 'kufic_maze':
      return '<rect x="16" y="16" width="88" height="88"/><rect x="30" y="30" width="60" height="60"/><rect x="44" y="44" width="32" height="32"/><line x1="60" y1="16" x2="60" y2="30"/><line x1="60" y1="90" x2="60" y2="104"/>';
    case 'andalus_arch':
      return '<rect x="20" y="16" width="80" height="88" rx="4"/><path d="M36 104 V62 A24 24 0 1 1 84 62 V104"/><circle cx="60" cy="54" r="10"/>';
    case 'cordoba_ribs':
      return '<circle cx="60" cy="60" r="46"/><line x1="27" y1="27" x2="93" y2="93"/><line x1="93" y1="27" x2="27" y2="93"/><line x1="60" y1="14" x2="60" y2="106"/><line x1="14" y1="60" x2="106" y2="60"/><circle cx="60" cy="60" r="18"/>';
    case 'nile_lotus':
      return '<circle cx="60" cy="60" r="46"/><path d="M60 16 Q82 60 60 104 Q38 60 60 16 Z"/><path d="M16 60 Q60 38 104 60 Q60 82 16 60 Z"/><circle cx="60" cy="60" r="10"/>';
    case 'levant_ablaq':
      return '<circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="36" stroke-width="2.2" stroke-dasharray="12 10"/><polygon points="60,28 92,60 60,92 28,60"/>';
    case 'bosphorus_compass':
      return '<circle cx="60" cy="60" r="46"/><polygon points="60,12 71,49 108,60 71,71 60,108 49,71 12,60 49,49"/><circle cx="60" cy="60" r="12"/>';
    case 'sadaf_octagram':
    default:
      return '<circle cx="60" cy="60" r="47" stroke-dasharray="2.5 5.5"/><rect x="31" y="31" width="58" height="58"/><rect x="31" y="31" width="58" height="58" transform="rotate(45 60 60)"/><circle cx="60" cy="60" r="12"/>';
  }
}

export function getThemeBrandMedallionSvg(themeId) {
  const th = getThemeById(themeId);
  return `<svg viewBox="0 0 120 120" width="40" height="40" fill="none" stroke="var(--accent-gold, currentColor)" stroke-linecap="round" stroke-linejoin="round" data-motif="${th.motifId}">
    <circle cx="60" cy="60" r="56" fill="var(--bg-elevated, transparent)" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.58" stroke-width="2.4"/>
    <circle cx="60" cy="60" r="49" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.24" stroke-width="1.2" stroke-dasharray="2.5 5"/>
    <g transform="translate(14 14) scale(0.7667)" stroke="var(--accent-gold, currentColor)" stroke-width="2.4">${motifBodySvg(th.motifId)}</g>
  </svg>`;
}

export function getThemeBackdropWatermarkSvg(themeId) {
  const th = getThemeById(themeId);
  return `<svg viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" fill="none" data-motif="${th.motifId}">
    <g transform="translate(860 40) scale(3.4)" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.065" stroke-width="0.9">${motifBodySvg(th.motifId)}</g>
    <g transform="translate(-80 340) scale(2.8)" stroke="var(--accent-compare, currentColor)" stroke-opacity="0.055" stroke-width="0.9">${motifBodySvg(th.motifId)}</g>
  </svg>`;
}

export function getThemeHeaderBannerSvg(themeId) {
  const th = getThemeById(themeId);
  return `<svg class="ornament-art-svg" viewBox="0 0 960 20" preserveAspectRatio="none" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.32" stroke-width="1.15" data-motif="${th.motifId}"><line x1="24" y1="10" x2="454" y2="10" stroke-dasharray="4 6"/><polygon points="480,3 488,10 480,17 472,10"/><line x1="506" y1="10" x2="936" y2="10" stroke-dasharray="4 6"/></svg>`;
}

export function getThemePanelCrownSvg(themeId) {
  const th = getThemeById(themeId);
  return `<svg viewBox="0 0 160 16" width="116" height="12" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.48" stroke-width="1.2" data-motif="${th.motifId}"><line x1="12" y1="10" x2="148" y2="10"/><polygon points="80,2 88,10 80,15 72,10"/></svg>`;
}

export function getThemeCornerFiligreeSvg(themeId) {
  const th = getThemeById(themeId);
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.34" stroke-width="1.3" data-motif="${th.motifId}"><path d="M2 20 V2 H20"/><circle cx="6" cy="6" r="1.6" fill="var(--accent-gold, currentColor)"/></svg>`;
}

export function getThemeFooterOrnamentSvg(themeId) {
  const th = getThemeById(themeId);
  return `<svg viewBox="0 0 640 14" preserveAspectRatio="none" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.28" stroke-width="1.1" data-motif="${th.motifId}"><line x1="20" y1="7" x2="620" y2="7" stroke-dasharray="3 7"/><rect x="316" y="3" width="8" height="8" transform="rotate(45 320 7)"/></svg>`;
}

export function getThemeMotifBadgeSvg(motifId) {
  return `<svg viewBox="0 0 120 120" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${motifBodySvg(motifId)}</svg>`;
}

#!/usr/bin/env node
// @ts-check
/**
 * v10.2.0 — Refinamento 1: Ícones SVG Próprios (Zero Emojis na UI) + Proporções Arredondadas Atelier
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** @type {Array<{ relPath: string, action: string, content: string }>} */
const plannedWrites = [];
/** @type {string[]} */
const preflightErrors = [];

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    preflightErrors.push(`Arquivo ausente: ${relPath}`);
    return '';
  }
  return fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
}

function planWrite(relPath, content, action = 'PATCH') {
  plannedWrites.push({ relPath, action, content });
}

// =========================================================================
// 1. NOVO: js/core/uiIcons.js (28 Ícones SVG Editoriais Monocromáticos CSP-Safe)
// =========================================================================
const UI_ICONS_JS = `// @ts-check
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
  warn: '<path d="M12 4 21 19.5H3L12 4Z"/><line x1="12" y1="10" x2="12" y2="14"/><circle cx="12" cy="16.8" r="0.7" fill="currentColor" stroke="none"/>'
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
  return \`<svg class="sa-ui-ico" viewBox="0 0 24 24" width="\${s}" height="\${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${body}</svg>\`;
}
`;
planWrite('js/core/uiIcons.js', UI_ICONS_JS, 'CRIAR');

// =========================================================================
// 2. PATCH: index.html (Zero Emojis — 100% Ícones SVG inline no cabeçalho)
// =========================================================================
{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    const svgInline = (d, s = 17) =>
      `<svg class="sa-ui-ico" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

    const micSvg = svgInline('<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>');
    const eyeSvg = svgInline('<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>');
    const palSvg = svgInline('<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 12 3Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8.5" r="1"/>');
    const moreSvg = svgInline('<circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none"/>');
    const slidersSvg = svgInline('<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="11" cy="17" r="2"/>', 15);

    src = src
      .replace('>🎙</button>', `>${micSvg}</button>`)
      .replace('>👁</button>', `>${eyeSvg}</button>`)
      .replace('>🎨</button>', `>${palSvg}</button>`)
      .replace('>⋯</button>', `>${moreSvg}</button>`)
      .replace('>⚙ Controles</button>', `>${slidersSvg} Controles</button>`)
      .replace('>♪ —</span>', '>—</span>')
      .replace(
        /<span class="mono-tag">v10\.1\.0[^<]*<\/span>/,
        '<span class="mono-tag">v10.2.0 · Sayr FretLab · Custom SVG Icons · Atelier Geometry · 16 Forms</span>'
      );

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 3. PATCH: js/views/atelierChromeView.js (Ícones SVG nos 4 kickers + Dock 2 níveis)
// =========================================================================
{
  const relPath = 'js/views/atelierChromeView.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("from '../core/uiIcons.js'")) {
      src = src.replace(
        "import { escapeHtml } from '../core/securityGuard.js';",
        "import { escapeHtml } from '../core/securityGuard.js';\nimport { iconSvg } from '../core/uiIcons.js';"
      );
    }
    src = src
      .replace(
        "<span class=\"atelier-cmd-kicker\">${isEn ? 'Tuning & Root' : 'Afinação & Tônica'}</span>",
        "<span class=\"atelier-cmd-kicker\">${iconSvg('tuning', 12)} ${isEn ? 'Tuning & Root' : 'Afinação & Tônica'}</span>"
      )
      .replace(
        "<span class=\"atelier-cmd-kicker\">${isEn ? 'Scale / Mode' : 'Escala / Modo'}</span>",
        "<span class=\"atelier-cmd-kicker\">${iconSvg('note', 12)} ${isEn ? 'Scale / Mode' : 'Escala / Modo'}</span>"
      )
      .replace(
        "<span class=\"atelier-cmd-kicker\">${isEn ? 'Fretboard & Guides' : 'Braço & Guias'}</span>",
        "<span class=\"atelier-cmd-kicker\">${iconSvg('fretboard', 12)} ${isEn ? 'Fretboard & Guides' : 'Braço & Guias'}</span>"
      )
      .replace(
        "<span class=\"atelier-cmd-kicker\">${isEn ? 'Sound & Rhythm' : 'Som & Ritmo'}</span>",
        "<span class=\"atelier-cmd-kicker\">${iconSvg('rhythm', 12)} ${isEn ? 'Sound & Rhythm' : 'Som & Ritmo'}</span>"
      )
      .replace('<span>📖</span>', "<span>${iconSvg('book', 14)}</span>")
      .replace('<span>◎</span>', "<span>${iconSvg('wheel', 14)}</span>")
      .replace('<span>🎓</span>', "<span>${iconSvg('grad', 14)}</span>")
      .replace("🎼 ${isEn ? 'Staff / TAB' : 'Pauta / Tab'}", "${iconSvg('staff', 13)} ${isEn ? 'Staff / TAB' : 'Pauta / Tab'}")
      .replace('⚗ Scala / EDO', "${iconSvg('flask', 13)} Scala / EDO")
      .replace("🔧 ${isEn ? 'Tension' : 'Tensão'}", "${iconSvg('wrench', 13)} ${isEn ? 'Tension' : 'Tensão'}");

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 4. PATCH: Views diretas (headerMenuView, edoLabView, stageSetlistView, studyProgressLog)
// =========================================================================
{
  const relPath = 'js/views/headerMenuView.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("from '../core/uiIcons.js'")) {
      src = src.replace("import { t }", "import { iconSvg } from '../core/uiIcons.js';\nimport { t }");
    }
    src = src
      .replace('<span aria-hidden="true">⋯</span>', "${iconSvg('more', 18)}")
      .replace('<span class="hm-tile-icon">🎨</span>', `<span class="hm-tile-icon">\${iconSvg('palette', 17)}</span>`)
      .replace('<span class="hm-tile-icon">✦</span>', `<span class="hm-tile-icon">\${iconSvg('spark', 16)}</span>`)
      .replace('<span class="hm-tile-icon">🔗</span>', `<span class="hm-tile-icon">\${iconSvg('link', 17)}</span>`)
      .replace('<span class="hm-tile-icon">⌘</span>', `<span class="hm-tile-icon">\${iconSvg('search', 16)}</span>`)
      .replace('<span class="hm-tile-icon">◎</span>', `<span class="hm-tile-icon">\${iconSvg('eye', 17)}</span>`)
      .replace('<span class="hm-tile-icon">🎸</span>', `<span class="hm-tile-icon">\${iconSvg('guitar', 17)}</span>`)
      .replace('<span class="hm-tile-icon">🌐</span>', `<span class="hm-tile-icon">\${iconSvg('globe', 17)}</span>`)
      .replace('<span class="hm-tile-icon">📖</span>', `<span class="hm-tile-icon">\${iconSvg('book', 17)}</span>`);
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/views/edoLabView.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("from '../core/uiIcons.js'")) {
      src = src.replace("import { showToast }", "import { iconSvg } from '../core/uiIcons.js';\nimport { showToast }");
    }
    src = src.replace('<span>⚗ ${isEn', "<span>${iconSvg('flask', 15)} ${isEn");
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/views/stageSetlistView.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("from '../core/uiIcons.js'")) {
      src = src.replace("import { showToast }", "import { iconSvg } from '../core/uiIcons.js';\nimport { showToast }");
    }
    src = src.replace('<span>🎸 ${escapeHtml', "<span>${iconSvg('guitar', 15)} ${escapeHtml");
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/core/studyProgressLog.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("from './uiIcons.js'")) {
      src = src.replace("import { t } from './i18n.js';", "import { t } from './i18n.js';\nimport { iconSvg } from './uiIcons.js';");
    }
    src = src.replace('<span>📈 ${escapeHtml', "<span>${iconSvg('chart', 15)} ${escapeHtml");
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 5. LIMPEZA SEGURA DE EMOJIS PICTOGRÁFICOS NAS DEMAIS VIEWS & js/main.js
//    (Substitui por iconSvg() em HTML e remove com segurança em strings simples)
// =========================================================================
const EMOJI_TO_ICON = [
  ['🎙', 'mic'],
  ['👁', 'eye'],
  ['🎨', 'palette'],
  ['🎛', 'sliders'],
  ['⚙', 'sliders'],
  ['📖', 'book'],
  ['🎓', 'grad'],
  ['🧭', 'compass'],
  ['🎼', 'staff'],
  ['⚗', 'flask'],
  ['🔧', 'wrench'],
  ['🎸', 'guitar'],
  ['🔌', 'cable'],
  ['🔊', 'volume'],
  ['🔍', 'search'],
  ['🔗', 'link'],
  ['🌐', 'globe'],
  ['⚡', 'bolt'],
  ['🎧', 'headphones'],
  ['📈', 'chart'],
  ['⚖', 'balance'],
  ['☰', 'menu']
];

const VIEW_FILES_TO_CLEAN = [
  'js/views/deckPanelsView.js',
  'js/views/mobileNavView.js',
  'js/views/commandPaletteView.js',
  'js/views/lineModeView.js',
  'js/views/tensionView.js',
  'js/views/studyGuideView.js',
  'js/views/fretboardView.js',
  'js/main.js'
];

for (const relPath of VIEW_FILES_TO_CLEAN) {
  let src = readText(relPath);
  if (!src) continue;
  let changed = false;

  // Em arquivos de views, substitui emojis pictográficos dentro de marcação HTML ou remove em strings simples
  const isMain = relPath === 'js/main.js';
  const importPath = isMain ? './core/uiIcons.js' : '../core/uiIcons.js';

  // Substitui emojis em linhas que NÃO sejam textContent, aria-label, title=, showToast, nem comentários
  const lines = src.split('\n');
  let usedIconSvg = false;
  const nextLines = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return line;
    let out = line;
    const isPlainTextContext =
      /textContent\s*=|showToast\(|aria-label=|title=|<text\b|shortPt|shortEn|labelPt|labelEn|icon:\s*'/.test(out);

    for (const [emoji, iconName] of EMOJI_TO_ICON) {
      if (!out.includes(emoji)) continue;
      changed = true;
      if (isPlainTextContext) {
        if (/icon:\s*'/.test(out)) {
          // Em WORKSPACE_ZONES de js/main.js, guarda o nome do ícone para ser renderizado ou limpo
          out = out.replaceAll(emoji, '');
        } else {
          out = out.replaceAll(emoji + ' ', '').replaceAll(emoji, '');
        }
      } else {
        usedIconSvg = true;
        out = out.replaceAll(emoji, `\${iconSvg('${iconName}', 14)}`);
      }
    }
    return out;
  });

  if (changed) {
    let finalSrc = nextLines.join('\n');
    if (usedIconSvg && !finalSrc.includes(`from '${importPath}'`)) {
      // Insere import após a primeira linha de import
      const firstImportIdx = finalSrc.indexOf('import ');
      if (firstImportIdx !== -1) {
        finalSrc =
          finalSrc.slice(0, firstImportIdx) +
          `import { iconSvg } from '${importPath}';\n` +
          finalSrc.slice(firstImportIdx);
      }
    }
    planWrite(relPath, finalSrc, 'PATCH');
  }
}

// =========================================================================
// 6. PROPORÇÕES ARREDONDADAS ATELIER (Fiel ao Print 1 do Oud Visualizer): styles/atelier.css
// =========================================================================
{
  const relPath = 'styles/atelier.css';
  let src = readText(relPath);
  if (src) {
    const MARKER = '/* === SAYR_ATELIER_ICONS_RADII_V102 === */';
    const base = src.includes(MARKER) ? src.slice(0, src.indexOf(MARKER)).trimEnd() : src.trimEnd();

    const radiiAndIconsCss = `

${MARKER}
/* Ícones SVG editoriais monocromáticos (zero emojis coloridos) */
.sa-ui-ico {
  display: inline-block;
  vertical-align: -0.16em;
  flex-shrink: 0;
  stroke: currentColor;
  fill: none;
  pointer-events: none;
}

.atelier-cmd-kicker {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

button:has(.sa-ui-ico),
.btn-mini:has(.sa-ui-ico),
.btn-pill:has(.sa-ui-ico),
.btn-primary:has(.sa-ui-ico),
.btn-ghost:has(.sa-ui-ico) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

/* =========================================================================
 * PROPORÇÕES ARREDONDADAS ATELIER (Padrão Oud Visualizer — Print 1)
 * ========================================================================= */

/* 1. Selects & Inputs em Pílula Cheia (999px) com chevron CSS puro (CSP-safe) */
body select,
.deck-panel select,
.tab-section select {
  appearance: none !important;
  -webkit-appearance: none !important;
  -moz-appearance: none !important;
  border-radius: 999px !important;
  padding: 9px 36px 9px 16px !important;
  min-height: 40px;
  font-size: 0.86rem;
  font-weight: 500;
  background-color: color-mix(in srgb, var(--bg-elevated) 92%, #ffffff 8%) !important;
  background-image:
    linear-gradient(45deg, transparent 50%, var(--text-muted) 50%),
    linear-gradient(135deg, var(--text-muted) 50%, transparent 50%) !important;
  background-position:
    calc(100% - 17px) 52%,
    calc(100% - 12px) 52% !important;
  background-size: 5px 5px, 5px 5px !important;
  background-repeat: no-repeat !important;
  border: 1px solid var(--border-subtle) !important;
  color: var(--text-primary) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 3px 10px rgba(0, 0, 0, 0.06);
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

:root[dir="rtl"] body select {
  padding: 9px 16px 9px 36px !important;
  background-position:
    12px 52%,
    17px 52% !important;
}

body select:hover,
body select:focus-visible {
  border-color: var(--accent-gold) !important;
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-gold) 24%, transparent);
}

body input[type="search"],
body input[type="text"],
.search-input {
  border-radius: 999px !important;
  padding: 9px 16px !important;
  min-height: 38px;
  background: color-mix(in srgb, var(--bg-elevated) 90%, transparent) !important;
  border: 1px solid var(--border-subtle) !important;
  color: var(--text-primary) !important;
}

/* 2. Botões, Chips de Camadas e Tags em Pílula Cheia (999px) */
.btn-pill,
.btn-mini,
.btn-primary,
.btn-ghost,
.degree-chip,
.soft-tag,
.pill-badge,
.stage-tuning-pill,
.atelier-pos-pill,
.atelier-dock-tab,
.atelier-dock-expand,
.atelier-clarity-chip {
  border-radius: 999px !important;
}

.btn-pill,
.btn-mini {
  padding: 6px 13px;
  border: 1px solid var(--border-subtle);
}

.btn-pill.active,
.btn-mini.active-mini,
.btn-pill.active-teal {
  background: color-mix(in srgb, var(--accent-gold) 18%, var(--bg-control)) !important;
  border-color: color-mix(in srgb, var(--accent-gold) 62%, var(--border-strong)) !important;
  color: var(--text-primary) !important;
  font-weight: 700;
}

/* 3. Popovers, Gavetas & Modais com Raio Editorial Generoso (26px) */
.deck-panel,
.header-menu-panel,
.theme-gallery-panel,
.snapshots-drawer > .panel,
#setlistDrawer > .panel,
.modal-card,
.palette-card {
  border-radius: 26px !important;
  padding: 20px 24px !important;
  border: 1px solid var(--border-strong) !important;
  box-shadow: 0 24px 56px -14px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;
  backdrop-filter: blur(24px) saturate(135%);
  -webkit-backdrop-filter: blur(24px) saturate(135%);
}

/* 4. Cartões internos & folhas de abas arredondados (18px–24px) */
.tab-section > .panel,
.tab-section.panel,
.notation-panel {
  border-radius: 24px !important;
  padding: 20px 24px !important;
}

.hm-tile,
.atlas-card,
.snap-card,
.sayr-theme-card,
.sayr-setlist-row,
.sg-next-banner,
.sg-lesson-card,
.dossier-block,
.scala-deg-card {
  border-radius: 16px !important;
}

.hm-tile {
  padding: 11px 14px;
  border: 1px solid var(--border-subtle);
  background: color-mix(in srgb, var(--bg-elevated) 78%, transparent);
}

.hm-tile:hover {
  border-color: var(--accent-gold);
  background: color-mix(in srgb, var(--accent-gold) 10%, var(--bg-elevated));
}

.hm-tile-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--accent-gold) 12%, var(--bg-control));
  color: var(--accent-gold);
  flex-shrink: 0;
}

/* 5. Faixa de abas do workspace (quando expandida) com cápsula limpa */
.workspace-compartments {
  border-radius: 999px !important;
  padding: 6px 10px !important;
}

.workspace-compartments button {
  border-radius: 999px !important;
}

/* Preserva diferenciação explícita quando o usuário escolhe arquitetura Monolito ou Facetado */
:root[data-shape="monolith"] .deck-panel,
:root[data-shape="monolith"] .header-menu-panel,
:root[data-shape="monolith"] .theme-gallery-panel,
:root[data-shape="monolith"] .tab-section > .panel {
  border-radius: 6px !important;
}
`;
    planWrite(relPath, base + radiiAndIconsCss, 'PATCH');
  }
}

// =========================================================================
// 7. ATUALIZAR: package.json, sw.js, scripts/check.mjs & scripts/smoke-browser.mjs
// =========================================================================
{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.version = '10.2.0';
    pkg.description =
      'Sayr FretLab — Atelier Edition (v10.2.0: Custom Monochrome SVG Icon Library, Zero UI Emojis, Oud-Visualizer Pill Selectors & 26px Rounded Popovers)';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v10.2.0';");
    if (!src.includes('./js/core/uiIcons.js')) {
      src = src.replace("  './js/core/i18nLocales.js',", "  './js/core/i18nLocales.js',\n  './js/core/uiIcons.js',");
    }
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("from '../js/core/uiIcons.js'")) {
      src = src.replace(
        "import { GUITAR_ARTISTIC_FORMS } from '../js/views/guitarFormRenderer.js';",
        "import { GUITAR_ARTISTIC_FORMS } from '../js/views/guitarFormRenderer.js';\n" +
        "import { UI_ICONS, iconSvg } from '../js/core/uiIcons.js';"
      );
    }
    if (!src.includes("'js/core/uiIcons.js'")) {
      src = src.replace("  'js/core/i18nLocales.js',", "  'js/core/i18nLocales.js',\n  'js/core/uiIcons.js',");
    }
    if (!src.includes('5q. Unit-test v10.2')) {
      src = src.replace(
        '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk',
        "// 5q. Unit-test v10.2 Custom SVG Icon Library & Zero Pictorial Emojis in Main UI Chrome\n" +
        "const iconKeys = Object.keys(UI_ICONS);\n" +
        "if (iconKeys.length < 25) fail(`Expected >= 25 custom SVG icons, got ${iconKeys.length}`);\n" +
        "for (const ik of iconKeys) {\n" +
        "  const markup = iconSvg(ik, 15);\n" +
        "  if (!markup.includes('<svg') || !markup.includes('aria-hidden=\"true\"')) fail(`Invalid SVG icon: ${ik}`);\n" +
        "}\n" +
        "const pictorialEmojiRe = /[\\u{1F300}-\\u{1FAFF}]/u;\n" +
        "for (const uiFile of ['index.html', 'js/views/atelierChromeView.js', 'js/views/headerMenuView.js', 'js/views/edoLabView.js', 'js/views/stageSetlistView.js']) {\n" +
        "  const txt = fs.readFileSync(path.join(ROOT, uiFile), 'utf8');\n" +
        "  if (pictorialEmojiRe.test(txt)) fail(`Pictorial emoji left in ${uiFile}`);\n" +
        "}\n" +
        "ok(`Unit-tested v10.2 Custom SVG Icon Library (${iconKeys.length} icons) & Zero UI Emojis in Atelier Chrome`);\n\n" +
        '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk'
      );
    }
    src = src.replace(
      "console.log('\\nAll Sayr FretLab v10.1 Sculptural Atelier integrity checks passed.');",
      "console.log('\\nAll Sayr FretLab v10.2 Icons & Atelier Geometry checks passed.');"
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/smoke-browser.mjs';
  let src = readText(relPath);
  if (src && !src.includes('iconCheck.svgIcons')) {
    const anchor = '    // 3. Command Palette (Cmd+K) & Esc';
    if (src.includes(anchor)) {
      const step2G = `    // 2G. Validação v10.2: Ícones SVG Autorais, Zero Emojis Visíveis & Selects Arredondados (999px)
    const iconCheck = await cdp.evalJs(\`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const svgIcons = document.querySelectorAll('.sa-ui-ico').length;
      const visibleText = document.body.innerText || '';
      const hasPictorialEmoji = /[\\u{1F300}-\\u{1FAFF}]/u.test(visibleText);
      document.getElementById('cmdSegTuning')?.click();
      await wait(140);
      const sel = document.getElementById('selScale');
      const selRadius = sel ? parseFloat(getComputedStyle(sel).borderRadius) : 0;
      document.querySelector('#deckPanel button[data-action="closeCompartment"]')?.click();
      await wait(100);
      return { svgIcons, hasPictorialEmoji, selRadius };
    })()\`);
    assert.ok(iconCheck.svgIcons >= 10, 'Esperados >= 10 ícones SVG .sa-ui-ico no palco: ' + JSON.stringify(iconCheck));
    assert.equal(iconCheck.hasPictorialEmoji, false, 'Não deve haver emojis pictográficos na UI visível: ' + JSON.stringify(iconCheck));
    assert.ok(iconCheck.selRadius >= 20, 'Selects devem ter arredondamento em pílula: ' + JSON.stringify(iconCheck));
    console.log(\`[OK] v10.2 Atelier: \${iconCheck.svgIcons} ícones SVG autorais, zero emojis visíveis e selects em pílula (\${iconCheck.selRadius}px)\`);

`;
      src = src.replace(anchor, step2G + anchor);
      planWrite(relPath, src, 'PATCH');
    }
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da v10.2.0 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando v10.2.0 — Ícones SVG Autorais (Zero Emojis) + Proporções Arredondadas Atelier...\n');
for (const item of plannedWrites) {
  const full = path.join(ROOT, item.relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, item.content, 'utf8');
  console.log(`  [${item.action}] ${item.relPath}`);
}

console.log('\nExecutando bateria completa (npm run test:all)...\n');
try {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/check.mjs')], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/smoke-browser.mjs')], { stdio: 'inherit' });
} catch {
  process.exit(1);
}

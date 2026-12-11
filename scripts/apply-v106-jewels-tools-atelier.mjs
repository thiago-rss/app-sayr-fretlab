#!/usr/bin/env node
// @ts-check
/**
 * v10.6.0 — Etapa 1:
 * - Medalhões Lapidados no Braço SVG (Octógono Tônica, Medalhão Característica, Octagrama Microtom, Disco Escuro Graus)
 * - Modo Daltonismo (Paleta Okabe-Ito + Geometrias Exclusivas)
 * - Seletor Independente de Forma Artística (Auto ou 16 Formas Escultóricas) no Popover "Braço & Guias"
 * - Uniformização Atelier das 9 Ferramentas Internas (Scala/EDO, Tensão, Harmonia, Etudes, Vamp, Ritmo, Ouvido, Line, Glossário)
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

function findMatchingBraceEnd(src, openBraceIdx) {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  for (let i = openBraceIdx; i < src.length; i += 1) {
    const ch = src[i];
    const next = src[i + 1];
    if (inLineComment) { if (ch === '\n') inLineComment = false; continue; }
    if (inBlockComment) { if (ch === '*' && next === '/') { inBlockComment = false; i += 1; } continue; }
    if (inSingle) { if (ch === '\\') { i += 1; continue; } if (ch === "'") inSingle = false; continue; }
    if (inDouble) { if (ch === '\\') { i += 1; continue; } if (ch === '"') inDouble = false; continue; }
    if (inTemplate) { if (ch === '\\') { i += 1; continue; } if (ch === '`') inTemplate = false; continue; }
    if (ch === '/' && next === '/') { inLineComment = true; i += 1; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; i += 1; continue; }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '"') { inDouble = true; continue; }
    if (ch === '`') { inTemplate = true; continue; }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

// =========================================================================
// 1. PATCH: js/state/store.js (artisticFormPref + colorblindMode persistidos)
// =========================================================================
{
  const relPath = 'js/state/store.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('artisticFormPref:')) {
      const saveTarget = '        architectureShape: state.architectureShape\n      })';
      if (!src.includes(saveTarget)) {
        preflightErrors.push('[js/state/store.js] savePrefs architectureShape não localizado');
      } else {
        src = src.replace(
          saveTarget,
          '        architectureShape: state.architectureShape,\n' +
          '        artisticFormPref: state.artisticFormPref,\n' +
          '        colorblindMode: state.colorblindMode\n      })'
        );
      }

      const stateTarget = '  architectureShape: VALID_ARCHITECTURE_IDS.has(saved.architectureShape) ? saved.architectureShape : null,';
      if (!src.includes(stateTarget)) {
        preflightErrors.push('[js/state/store.js] state.architectureShape não localizado');
      } else {
        src = src.replace(
          stateTarget,
          stateTarget + '\n' +
          "  artisticFormPref: typeof saved.artisticFormPref === 'string' && saved.artisticFormPref ? saved.artisticFormPref : 'auto',\n" +
          '  colorblindMode: Boolean(saved.colorblindMode),'
        );
      }

      planWrite(relPath, src, 'PATCH');
    }
  }
}

// =========================================================================
// 2. PATCH: js/views/fretboardView.js
//    - Forma Artística respeita state.artisticFormPref ('auto' ou 16 formas)
//    - data-colorblind no SVG
//    - Medalhões Lapidados Atelier + Modo Daltonismo Okabe-Ito em renderThemedNoteMarker
// =========================================================================
{
  const relPath = 'js/views/fretboardView.js';
  let src = readText(relPath);
  if (src) {
    // 2A. Resolve effective artisticForm no topo de renderFretboard e no atributo do SVG
    src = src.replace(
      "data-artistic-form=\"${activeTheme.artisticForm || 'orbital'}\"",
      "data-artistic-form=\"${(state.artisticFormPref && state.artisticFormPref !== 'auto') ? state.artisticFormPref : (activeTheme.artisticForm || 'orbital')}\" data-colorblind=\"${state.colorblindMode ? '1' : '0'}\""
    );
    src = src.replace(
      "const artFormId = activeTheme.artisticForm || 'orbital';",
      "const artFormId = (state.artisticFormPref && state.artisticFormPref !== 'auto') ? state.artisticFormPref : (activeTheme.artisticForm || 'orbital');"
    );

    // 2B. Passa colorblindMode para renderThemedNoteMarker
    if (!src.includes('colorblindMode: Boolean(state.colorblindMode)')) {
      const markerCallAnchor = '          scale: geom.scale,\n          lightWood\n        }));';
      if (!src.includes(markerCallAnchor)) {
        preflightErrors.push('[js/views/fretboardView.js] Chamada renderThemedNoteMarker não localizada');
      } else {
        src = src.replace(
          markerCallAnchor,
          '          scale: geom.scale,\n          lightWood,\n          colorblindMode: Boolean(state.colorblindMode)\n        }));'
        );
      }
    }

    // 2C. Substitui renderThemedNoteMarker pela joalheria escultórica Atelier (Oud Visualizer + Okabe-Ito)
    const fnAnchor = 'function renderThemedNoteMarker(';
    const fnStart = src.indexOf(fnAnchor);
    if (fnStart === -1) {
      preflightErrors.push('[js/views/fretboardView.js] Definição de renderThemedNoteMarker não localizada');
    } else {
      const openBrace = src.indexOf('{', fnStart);
      const fnEnd = findMatchingBraceEnd(src, openBrace);
      if (fnEnd === -1) {
        preflightErrors.push('[js/views/fretboardView.js] Fechamento de renderThemedNoteMarker não localizado');
      } else {
        const newMarkerFn = `function renderThemedNoteMarker({
  cx, y, fill, ink, label, fontSize, isRoot, isChar, isMicroStep, microMode, nodeShape, tier, radius, scale, lightWood, colorblindMode = false
}) {
  const r = Number.isFinite(radius) ? radius : (isRoot ? 13 : (isChar || isMicroStep ? 10.9 : 9.2));
  const xS = cx.toFixed(1);
  const yS = y.toFixed(1);
  const ty = (y + fontSize * 0.35).toFixed(1);
  const microBadge = isMicroStep
    ? \`<text x="\${(cx + r * 0.84).toFixed(1)}" y="\${(y - r * 0.68).toFixed(1)}" text-anchor="middle" fill="#e9d5ff" font-size="7.4" font-weight="800" pointer-events="none">\${microMode === 'bend' ? '↑¼' : '¼'}</text>\`
    : '';

  const octPoints = (rad) => {
    const pts = [];
    for (let k = 0; k < 8; k += 1) {
      const ang = (k * Math.PI) / 4 + Math.PI / 8;
      pts.push(\`\${(cx + rad * Math.cos(ang)).toFixed(1)},\${(y + rad * Math.sin(ang)).toFixed(1)}\`);
    }
    return pts.join(' ');
  };

  const star8Points = (outerR, innerR) => {
    const pts = [];
    for (let k = 0; k < 16; k += 1) {
      const rr = k % 2 === 0 ? outerR : innerR;
      const ang = (k * Math.PI) / 8 - Math.PI / 2;
      pts.push(\`\${(cx + rr * Math.cos(ang)).toFixed(1)},\${(y + rr * Math.sin(ang)).toFixed(1)}\`);
    }
    return pts.join(' ');
  };

  // --- 1. MODO DALTONISMO (Paleta Okabe-Ito + Diferenciação Geométrica Rigorosa) ---
  if (colorblindMode) {
    if (isRoot) {
      const side = (r * 1.92).toFixed(1);
      return \`
        <rect class="sa-jewel-cb-root" x="\${(cx - r * 0.96).toFixed(1)}" y="\${(y - r * 0.96).toFixed(1)}" width="\${side}" height="\${side}" rx="3.8" fill="#d55e00" stroke="#ffffff" stroke-width="2.1"/>
        <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="#ffffff" font-size="\${fontSize}" font-weight="800" pointer-events="none">\${label}</text>
      \`;
    }
    if (isMicroStep) {
      return \`
        <polygon class="sa-jewel-cb-micro" points="\${star8Points(r * 1.18, r * 0.80)}" fill="#cc79a7" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
        <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="#ffffff" font-size="\${fontSize}" font-weight="800" pointer-events="none">\${label}</text>
        \${microBadge}
      \`;
    }
    if (isChar) {
      const dR = r * 1.24;
      return \`
        <polygon class="sa-jewel-cb-char" points="\${xS},\${(y - dR).toFixed(1)} \${(cx + dR).toFixed(1)},\${yS} \${xS},\${(y + dR).toFixed(1)} \${(cx - dR).toFixed(1)},\${yS}" fill="#e69f00" stroke="#ffffff" stroke-width="1.9" stroke-linejoin="round"/>
        <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="#16100a" font-size="\${fontSize}" font-weight="800" pointer-events="none">\${label}</text>
      \`;
    }
    return \`
      <circle class="sa-jewel-cb-scale" cx="\${xS}" cy="\${yS}" r="\${r.toFixed(1)}" fill="#0072b2" stroke="#ffffff" stroke-width="1.6"/>
      <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="#ffffff" font-size="\${fontSize}" font-weight="700" pointer-events="none">\${label}</text>
    \`;
  }

  // --- 2. JOALHERIA ESCULTÓRICA ATELIER (Padrão Oud Visualizer — Alto Contraste no Ébano) ---
  if (isRoot) {
    // Nível 1 (Tônica): Soquete + 4 pontos cardeais de madrepérola + Octógono lapidado com aro metálico
    const prongR = r + 2.5;
    const studs = [0, 90, 180, 270].map((deg) => {
      const a = (deg * Math.PI) / 180;
      const px = cx + prongR * Math.cos(a);
      const py = y + prongR * Math.sin(a);
      return \`<polygon points="\${px.toFixed(1)},\${(py - 1.6).toFixed(1)} \${(px + 1.6).toFixed(1)},\${py.toFixed(1)} \${px.toFixed(1)},\${(py + 1.6).toFixed(1)} \${(px - 1.6).toFixed(1)},\${py.toFixed(1)}" fill="#f8eed7" stroke="#78531b" stroke-width="0.45" pointer-events="none"/>\`;
    }).join('');
    return \`
      <circle cx="\${xS}" cy="\${(y + 0.7).toFixed(1)}" r="\${(r + 1.4).toFixed(1)}" fill="rgba(5, 3, 2, 0.80)" pointer-events="none"/>
      \${studs}
      <polygon class="sa-jewel-oct" points="\${octPoints(r * 1.05)}" fill="\${fill}" stroke="url(#saGoldBezel)" stroke-width="1.85" stroke-linejoin="round"/>
      <polygon points="\${octPoints(r * 0.78)}" fill="rgba(255, 240, 210, 0.07)" stroke="rgba(248, 224, 168, 0.44)" stroke-width="0.7" pointer-events="none"/>
      <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="\${ink}" font-size="\${fontSize}" font-weight="800" pointer-events="none">\${label}</text>
    \`;
  }

  if (isMicroStep) {
    // Microtom (¼ tom): Estrela Octagrama 8 pontas + filigrana octogonal interna
    return \`
      <polygon points="\${star8Points(r * 1.20, r * 0.82)}" transform="translate(0, 0.7)" fill="rgba(5, 3, 2, 0.78)" pointer-events="none"/>
      <polygon class="sa-jewel-star" points="\${star8Points(r * 1.16, r * 0.78)}" fill="\${fill}" stroke="#eadcf8" stroke-width="1.25" stroke-linejoin="round"/>
      <polygon points="\${octPoints(r * 0.70)}" fill="rgba(255, 248, 255, 0.08)" stroke="rgba(245, 232, 255, 0.38)" stroke-width="0.65" pointer-events="none"/>
      <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="\${ink}" font-size="\${fontSize}" font-weight="800" pointer-events="none">\${label}</text>
      \${microBadge}
    \`;
  }

  if (isChar) {
    // Nível 2 (Nota Característica / Dominante): Medalhão gravado com filete duplo
    return \`
      <circle cx="\${xS}" cy="\${(y + 0.6).toFixed(1)}" r="\${(r + 1.2).toFixed(1)}" fill="rgba(5, 3, 2, 0.78)" pointer-events="none"/>
      <circle class="sa-jewel-char" cx="\${xS}" cy="\${yS}" r="\${r.toFixed(1)}" fill="\${fill}" stroke="url(#saGoldBezel)" stroke-width="1.55"/>
      <circle cx="\${xS}" cy="\${yS}" r="\${Math.max(3, r - 2.3).toFixed(1)}" fill="none" stroke="rgba(255, 242, 206, 0.42)" stroke-width="0.65" pointer-events="none"/>
      <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="\${ink}" font-size="\${fontSize}" font-weight="800" pointer-events="none">\${label}</text>
    \`;
  }

  // Nível 3 (Demais graus da escala): Disco escuro polido com aro claro + sulco de latão/madrepérola
  return \`
    <circle cx="\${xS}" cy="\${(y + 0.5).toFixed(1)}" r="\${(r + 1.0).toFixed(1)}" fill="rgba(6, 4, 3, 0.74)" pointer-events="none"/>
    <circle class="sa-jewel-scale" cx="\${xS}" cy="\${yS}" r="\${r.toFixed(1)}" fill="rgba(18, 15, 14, 0.90)" stroke="#d6e0ec" stroke-width="1.35" stroke-opacity="0.88"/>
    <circle cx="\${xS}" cy="\${yS}" r="\${Math.max(2.5, r - 2.1).toFixed(1)}" fill="none" stroke="rgba(226, 204, 158, 0.36)" stroke-width="0.6" pointer-events="none"/>
    <text x="\${xS}" y="\${ty}" text-anchor="middle" fill="#f2f6fc" font-size="\${fontSize}" font-weight="700" pointer-events="none">\${label}</text>
  \`;
}`;
        src = src.slice(0, fnStart) + newMarkerFn + src.slice(fnEnd);
      }
    }

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 3. PATCH: js/views/deckPanelsView.js
//    - Adiciona seletor "Forma Artística do Instrumento" (Auto + 16 formas) em Braço & Guias
//    - Adiciona toggle "Formas & Daltonismo" em Camadas & Ergonomia
// =========================================================================
{
  const relPath = 'js/views/deckPanelsView.js';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('./guitarFormRenderer.js')) {
      src = src.replace(
        "import { startLineMode } from './lineModeView.js';",
        "import { GUITAR_ARTISTIC_FORMS } from './guitarFormRenderer.js';\nimport { startLineMode } from './lineModeView.js';"
      );
    }

    const neckFormAnchor =
      '          <div class="at-field">\n' +
      '            <label for="selMicroMode">${isEn ? \'Quarter-Tone Display\' : \'Exibição de Microtons\'}</label>';

    if (!src.includes('id="selArtisticForm"')) {
      if (!src.includes(neckFormAnchor)) {
        preflightErrors.push('[js/views/deckPanelsView.js] Âncora selMicroMode não encontrada');
      } else {
        const formFieldHtml =
          '        <div class="at-field">\n' +
          '          <label for="selArtisticForm">${isEn ? \'Instrument Artistic Form\' : \'Forma Artística do Instrumento\'}</label>\n' +
          '          <select id="selArtisticForm">\n' +
          '            <option value="auto" ${(!state.artisticFormPref || state.artisticFormPref === \'auto\') ? \'selected\' : \'\'}>${isEn ? \'Automatic (follow active theme)\' : \'Automática (acompanhar tema ativo)\'}</option>\n' +
          '            ${GUITAR_ARTISTIC_FORMS.map((f) => `<option value="${f.id}" ${state.artisticFormPref === f.id ? \'selected\' : \'\'}>${escapeHtml(isEn ? f.nameEn : f.namePt)}</option>`).join(\'\')}\n' +
          '          </select>\n' +
          '        </div>\n\n';

        // Insere logo após o fechamento da grid 2x2 de #compNeck
        const gridCloseTarget =
          '              <option value="slide" ${state.microMode === \'slide\' ? \'selected\' : \'\'}>${isEn ? \'Fretless / Slide\' : \'Slide / Fretless\'}</option>\n' +
          '            </select>\n' +
          '          </div>\n' +
          '        </div>\n';
        if (!src.includes(gridCloseTarget)) {
          preflightErrors.push('[js/views/deckPanelsView.js] Fechamento do grid de #compNeck não encontrado');
        } else {
          src = src.replace(gridCloseTarget, gridCloseTarget + '\n' + formFieldHtml);
        }
      }
    }

    // Adiciona chip Formas & Daltonismo em Camadas & Ergonomia
    const leftHandChip =
      '<button type="button" class="btn-mini ${state.leftHanded ? \'active-mini\' : \'\'}" data-action="toggleLeftHand">${state.leftHanded ? (isEn ? \'Left-Handed\' : \'Canhoto\') : (isEn ? \'Right-Handed\' : \'Destro\')}</button>';
    if (!src.includes('data-action="toggleColorblind"')) {
      if (!src.includes(leftHandChip)) {
        preflightErrors.push('[js/views/deckPanelsView.js] Chip toggleLeftHand não encontrado');
      } else {
        src = src.replace(
          leftHandChip,
          leftHandChip + '\n            ' +
          '<button type="button" class="btn-mini ${state.colorblindMode ? \'active-mini\' : \'\'}" id="btnToggleColorblind" data-action="toggleColorblind">${iconSvg(\'eye\', 13)} ${isEn ? \'Colorblind Shapes\' : \'Formas & Daltonismo\'}</button>'
        );
      }
    }

    // Liga onchange do selArtisticForm e onclick do toggleColorblind
    if (!src.includes("id === 'selArtisticForm'")) {
      src = src.replace(
        "} else if (id === 'selMicroMode') {\n      setState({ microMode: val });",
        "} else if (id === 'selMicroMode') {\n      setState({ microMode: val });\n    } else if (id === 'selArtisticForm') {\n      setState({ artisticFormPref: val || 'auto' });"
      );
    }
    if (!src.includes("action === 'toggleColorblind'")) {
      src = src.replace(
        "} else if (action === 'toggleLeftHand') {\n      setState({ leftHanded: !st.leftHanded });",
        "} else if (action === 'toggleLeftHand') {\n      setState({ leftHanded: !st.leftHanded });\n    } else if (action === 'toggleColorblind') {\n      setState({ colorblindMode: !st.colorblindMode });"
      );
    }

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 4. UNIFORMIZAÇÃO ATELIER DAS 9 FERRAMENTAS INTERNAS: styles/atelier.css
// =========================================================================
{
  const relPath = 'styles/atelier.css';
  let src = readText(relPath);
  if (src) {
    const MARKER = '/* === SAYR_INTERNAL_TOOLS_ATELIER_V106 === */';
    const base = src.includes(MARKER) ? src.slice(0, src.indexOf(MARKER)).trimEnd() : src.trimEnd();

    const toolsAtelierCss = `

${MARKER}
/* =========================================================================
 * UNIFORMIZAÇÃO ATELIER DAS 9 FERRAMENTAS INTERNAS (v10.6.0)
 * Scala/EDO · Tensão · Harmonia · Etudes · Vamp · Ritmo · Ouvido · Line · Glossário · Pauta
 * ========================================================================= */

/* Cabeçalhos de seção editoriais com serifa Cormorant Garamond */
.tab-section .section-heading > span:first-child,
.notation-panel .section-heading > span:first-child,
.edo-lab-section .section-heading > span:first-child {
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 1.32rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: var(--text-primary);
}

.tab-section .section-heading,
.notation-panel .section-heading {
  padding-bottom: 12px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--border-subtle);
}

/* Superfícies internas limpas e uniformemente arredondadas (18px, sem caixas duras) */
.tab-section .voicing-card,
.tab-section .radar-card,
.tab-section .ear-stage,
.tab-section .ear-option-btn,
.tab-section .vamp-step-card,
.tab-section .rhythm-step,
.tab-section .tension-string-card,
.tab-section .tension-summary-card,
.tab-section .tension-compare-box,
.tab-section .scala-deg-card,
.tab-section .edo-lab-section,
.tab-section .glossary-card,
.tab-section .etude-step-chip,
.tab-section .line-hud-card,
.tab-section .polar-astrolabe-card {
  border-radius: 18px !important;
  border: 1px solid var(--border-subtle) !important;
  background: color-mix(in srgb, var(--bg-control) 52%, transparent) !important;
  box-shadow: none !important;
}

.tab-section .voicing-card:hover,
.tab-section .radar-card:hover,
.tab-section .ear-option-btn:hover,
.tab-section .glossary-card:hover {
  border-color: color-mix(in srgb, var(--accent-gold) 58%, var(--border-strong)) !important;
  background: color-mix(in srgb, var(--accent-gold) 9%, var(--bg-control)) !important;
}

.tab-section .voicing-card.is-selected,
.tab-section .voicing-card.active,
.tab-section .vamp-step-card.is-active,
.tab-section .rhythm-step.is-active,
.tab-section .ear-option-btn.is-correct {
  border-color: var(--accent-gold) !important;
  background: color-mix(in srgb, var(--accent-gold) 15%, var(--bg-elevated)) !important;
}

/* Textareas (Scala .scl custom) arredondadas suavemente */
.tab-section textarea,
.scala-textarea {
  border-radius: 16px !important;
  padding: 12px 14px !important;
  background: color-mix(in srgb, var(--bg-elevated) 86%, transparent) !important;
  border: 1px solid var(--border-subtle) !important;
  color: var(--text-primary) !important;
  font-family: var(--font-mono);
  font-size: 0.82rem;
}

.tab-section input[type="range"] {
  accent-color: var(--accent-gold);
}

/* Algarismos tabulares em telemetria de tensão, afinação e cents */
.tab-section .mono-tag,
.tab-section .tension-lbs,
.tab-section .line-cents,
.tab-section .line-hz {
  font-variant-numeric: tabular-nums;
}

/* Partitura / Tablatura como cartão editorial limpo abaixo do palco */
#notationPanel.notation-panel:not([hidden]) {
  max-width: 1120px;
  width: 100%;
  margin: 10px auto 6px !important;
  border-radius: 24px !important;
  padding: 18px 22px !important;
  background: color-mix(in srgb, var(--bg-panel) 88%, transparent) !important;
  border: 1px solid var(--border-subtle) !important;
  backdrop-filter: blur(20px);
}

/* Micro-interação suave nos medalhões lapidados do braço */
.note-node {
  transition: filter 160ms ease;
}

.note-node:hover {
  filter: drop-shadow(0 0 8px color-mix(in srgb, var(--accent-gold) 56%, transparent));
}
`;
    planWrite(relPath, base + toolsAtelierCss, 'PATCH');
  }
}

// =========================================================================
// 5. ATUALIZAR: index.html, package.json, sw.js, scripts/check.mjs & smoke-browser.mjs
// =========================================================================
{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    src = src.replace(
      /<span class="mono-tag">v10\.5\.0[^<]*<\/span>/,
      '<span class="mono-tag">v10.6.0 · Sayr FretLab · Faceted Note Jewels · 16 Independent Forms · Atelier Tools</span>'
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.version = '10.6.0';
    pkg.description =
      'Sayr FretLab — Atelier Edition (v10.6.0: Faceted Note Jewels, Colorblind Okabe-Ito Shapes, Independent Artistic Form Selector & Atelier Internal Tools)';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v10.6.0';");
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    src = src.replace(
      "console.log('\\nAll Sayr FretLab v10.5 Compartmental Popovers checks passed.');",
      "console.log('\\nAll Sayr FretLab v10.6 Faceted Jewels, Independent Forms & Atelier Tools checks passed.');"
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/smoke-browser.mjs';
  let src = readText(relPath);
  if (src && !src.includes('jewelCheck.formOverrideOk')) {
    const anchor = '    // 3. Command Palette (Cmd+K) & Esc';
    if (src.includes(anchor)) {
      const step2J = `    // 2J. Validação v10.6: Medalhões Lapidados (Octógono Tônica), Seletor Independente de Forma & Modo Daltonismo
    const jewelCheck = await cdp.evalJs(\`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));

      // Garante exibição da escala em Posição para inspecionar medalhões lapidados
      document.querySelector('#atelierBottomDock button[data-clarity="position"]')?.click();
      await wait(120);
      const octRootCount = document.querySelectorAll('#fretboardContainer .sa-jewel-oct').length;

      // Abre popover Braço & Guias -> troca Forma Artística independentemente do tema para artdeco
      document.getElementById('cmdSegNeck')?.click();
      await wait(140);
      const selForm = document.getElementById('selArtisticForm');
      const formOptionCount = selForm ? selForm.options.length : 0;
      if (selForm) {
        selForm.value = 'artdeco';
        selForm.dispatchEvent(new Event('change', { bubbles: true }));
      }
      await wait(140);
      const formAfterOverride = document.querySelector('#fretboardContainer svg')?.getAttribute('data-artistic-form') || '';

      // Ativa Formas & Daltonismo (Okabe-Ito)
      document.getElementById('btnToggleColorblind')?.click();
      await wait(140);
      const cbAttr = document.querySelector('#fretboardContainer svg')?.getAttribute('data-colorblind') || '';
      const cbRootCount = document.querySelectorAll('#fretboardContainer .sa-jewel-cb-root').length;

      // Restaura padrão (auto + colorblind OFF) e fecha popover
      const selForm2 = document.getElementById('selArtisticForm');
      if (selForm2) {
        selForm2.value = 'auto';
        selForm2.dispatchEvent(new Event('change', { bubbles: true }));
      }
      await wait(100);
      document.getElementById('btnToggleColorblind')?.click();
      await wait(100);
      document.querySelector('#deckPanel button[data-action="closeCompartment"]')?.click();
      await wait(100);

      return {
        octRootCount,
        formOptionCount,
        formOverrideOk: formAfterOverride === 'artdeco',
        cbEnabledOk: cbAttr === '1' && cbRootCount > 0
      };
    })()\`);
    const dump2J = JSON.stringify(jewelCheck);
    assert.ok(jewelCheck.octRootCount > 0, 'Esperados medalhões octogonais lapidados na Tônica: ' + dump2J);
    assert.equal(jewelCheck.formOptionCount, 17, 'Seletor de Forma deve ter Auto + 16 formas (17 opções): ' + dump2J);
    assert.equal(jewelCheck.formOverrideOk, true, 'Forma artística independente não aplicou artdeco: ' + dump2J);
    assert.equal(jewelCheck.cbEnabledOk, true, 'Modo Daltonismo (Okabe-Ito) não ativou corretamente: ' + dump2J);
    console.log(\`[OK] v10.6 Joalheria & Formas: \${jewelCheck.octRootCount} octógonos Tônica, 17 opções no Seletor de Forma e Modo Daltonismo validados\`);

`;
      src = src.replace(anchor, step2J + anchor);
      planWrite(relPath, src, 'PATCH');
    }
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da v10.6.0 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando v10.6.0 — Medalhões Lapidados, Modo Daltonismo, Seletor Independente de Forma & Ferramentas Atelier...\n');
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

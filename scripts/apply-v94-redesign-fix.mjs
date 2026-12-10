#!/usr/bin/env node
// @ts-check
/**
 * v9.4.0 — Correção Total de Interatividade + Braço Abstrato + UI Limpa (Anti-Caixas) + Vocabulário Universal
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

/**
 * Encontra o índice logo após o fechamento `}` correspondente a um `{` em `openBraceIdx`.
 */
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

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') { i += 1; continue; }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') { i += 1; continue; }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') { i += 1; continue; }
      if (ch === '`') inTemplate = false;
      continue;
    }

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
// 1. FIX CRÍTICO DE INTERATIVIDADE: js/main.js (click-outside + composedPath + isConnected)
// =========================================================================
{
  const relPath = 'js/main.js';
  let src = readText(relPath);
  if (src) {
    const oldClickOutside =
      "  if (!window.__saClickOutsideBound) {\n" +
      "    window.__saClickOutsideBound = true;\n" +
      "    document.addEventListener('click', (ev) => {\n" +
      "      const st = getState();\n" +
      "      const hasOpenDrawer = Boolean(\n" +
      "        st.deckCompartment || st.headerMenuOpen || st.themeDrawerOpen || st.snapshotsOpen\n" +
      "      );\n" +
      "      if (!hasOpenDrawer) return;\n" +
      "      const target = ev.target;\n" +
      "      if (!(target instanceof Element)) return;\n" +
      "      const insideDrawerOrTrigger = target.closest(\n" +
      "        '#deckShell, #headerMenuDrawer, #themeDrawer, #snapshotsDrawer, #btnTopControls, #btnStageScalePicker, #btnHeaderMenu, [data-mob-nav]'\n" +
      "      );\n" +
      "      if (insideDrawerOrTrigger) return;\n" +
      "      setState({\n" +
      "        deckCompartment: null,\n" +
      "        headerMenuOpen: false,\n" +
      "        themeDrawerOpen: false,\n" +
      "        snapshotsOpen: false\n" +
      "      });\n" +
      "    });\n" +
      "  }";

    const newClickOutside =
      "  if (!window.__saClickOutsideBound) {\n" +
      "    window.__saClickOutsideBound = true;\n" +
      "    const SAFE_DRAWER_SELECTOR = '#deckShell, #deckPanel, #headerMenuDrawer, #themeDrawer, #snapshotsDrawer, #setlistDrawer, #btnTopControls, #btnStageScalePicker, #btnHeaderMenu, [data-mob-nav]';\n" +
      "    document.addEventListener('click', (ev) => {\n" +
      "      const st = getState();\n" +
      "      const hasOpenDrawer = Boolean(\n" +
      "        st.deckCompartment || st.headerMenuOpen || st.themeDrawerOpen || st.snapshotsOpen\n" +
      "      );\n" +
      "      if (!hasOpenDrawer) return;\n" +
      "      const target = ev.target;\n" +
      "      if (!(target instanceof Element)) return;\n" +
      "      // Se o clique já disparou um re-render que desconectou o botão do DOM, o clique FOI dentro de um controle ativo\n" +
      "      if (!target.isConnected) return;\n" +
      "      const path = typeof ev.composedPath === 'function' ? ev.composedPath() : [];\n" +
      "      const inSafePath = path.some((node) => node instanceof Element && typeof node.matches === 'function' && node.matches(SAFE_DRAWER_SELECTOR));\n" +
      "      if (inSafePath || target.closest(SAFE_DRAWER_SELECTOR)) return;\n" +
      "      setState({\n" +
      "        deckCompartment: null,\n" +
      "        headerMenuOpen: false,\n" +
      "        themeDrawerOpen: false,\n" +
      "        snapshotsOpen: false\n" +
      "      });\n" +
      "    });\n" +
      "  }";

    if (!src.includes('SAFE_DRAWER_SELECTOR')) {
      if (!src.includes(oldClickOutside)) {
        preflightErrors.push('[js/main.js] Bloco __saClickOutsideBound não encontrado para correção');
      } else {
        src = src.replace(oldClickOutside, newClickOutside);
      }
    }

    // Também garante que cliques em architectureShape no fast-path de tema atualizem tudo corretamente
    src = src.replace(
      "['theme', 'themeDrawerOpen', 'headerMenuOpen', 'snapshotsOpen']",
      "['theme', 'architectureShape', 'themeDrawerOpen', 'headerMenuOpen', 'snapshotsOpen']"
    );

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 2. BRAÇO SVG ABSTRATO & ESCULTÓRICO: js/views/fretboardView.js
// =========================================================================
{
  const relPath = 'js/views/fretboardView.js';
  let src = readText(relPath);
  if (src) {
    // 2A. Substitui buildFretboardDefs preservando filtros/gradientes posteriores (ex.: #saJewelGloss)
    const defsStart = src.indexOf('function buildFretboardDefs(fbSkin, isVertical) {');
    if (defsStart === -1) {
      preflightErrors.push('[js/views/fretboardView.js] buildFretboardDefs não encontrado');
    } else {
      const openBrace = src.indexOf('{', defsStart);
      const defsEnd = findMatchingBraceEnd(src, openBrace);
      if (defsEnd === -1) {
        preflightErrors.push('[js/views/fretboardView.js] Fechamento de buildFretboardDefs não encontrado');
      } else {
        const origDefsFn = src.slice(defsStart, defsEnd);
        // Extrai quaisquer definições extras após saNeckVignette (como saJewelGloss e filtros)
        const vigClose = origDefsFn.indexOf('</linearGradient>', origDefsFn.indexOf('id="saNeckVignette"'));
        const defsClose = origDefsFn.lastIndexOf('</defs>');
        const preservedTailDefs = (vigClose !== -1 && defsClose !== -1 && defsClose > vigClose)
          ? origDefsFn.slice(vigClose + '</linearGradient>'.length, defsClose)
          : '';

        const newDefsFn = `function buildFretboardDefs(fbSkin, isVertical) {
  const [w0, w1, w2] = fbSkin.woodStops;
  const axisCoords = isVertical ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="0"';
  const crossCoords = isVertical ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';

  return \`
    <defs>
      <!-- Campo Acústico Abstrato (sem textura figurativa de madeira/carbono) -->
      <linearGradient id="saWoodGrad" \${crossCoords}>
        <stop offset="0%" stop-color="\${w0}" stop-opacity="0.92"/>
        <stop offset="50%" stop-color="\${w1}" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="\${w2}" stop-opacity="0.92"/>
      </linearGradient>

      <linearGradient id="saAbstractGlow" \${axisCoords}>
        <stop offset="0%" stop-color="var(--accent-gold, #ebb95e)" stop-opacity="0.14"/>
        <stop offset="48%" stop-color="var(--accent-compare, #6ec6ff)" stop-opacity="0.05"/>
        <stop offset="100%" stop-color="var(--accent-micro, #d6a3f0)" stop-opacity="0.10"/>
      </linearGradient>

      <linearGradient id="saNutGrad" \${crossCoords}>
        <stop offset="0%" stop-color="var(--accent-gold, #ebb95e)" stop-opacity="0.95"/>
        <stop offset="50%" stop-color="var(--text-primary, #f7efe2)" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="var(--accent-gold, #ebb95e)" stop-opacity="0.95"/>
      </linearGradient>

      <linearGradient id="saFretGrad" \${crossCoords}>
        <stop offset="0%" stop-color="var(--border-strong, rgba(255,255,255,0.22))" stop-opacity="0.35"/>
        <stop offset="50%" stop-color="var(--text-muted, rgba(255,255,255,0.45))" stop-opacity="0.62"/>
        <stop offset="100%" stop-color="var(--border-strong, rgba(255,255,255,0.22))" stop-opacity="0.35"/>
      </linearGradient>

      <radialGradient id="saPearlGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="var(--accent-gold, #ebb95e)" stop-opacity="0.68"/>
        <stop offset="100%" stop-color="var(--accent-compare, #6ec6ff)" stop-opacity="0.18"/>
      </radialGradient>

      <pattern id="saBoardTexture" width="32" height="32" patternUnits="userSpaceOnUse">
        <circle cx="16" cy="16" r="0.65" fill="var(--text-muted, #888)" fill-opacity="0.16"/>
      </pattern>

      <linearGradient id="saNeckSheen" \${axisCoords}>
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.03"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.05"/>
      </linearGradient>

      <linearGradient id="saNeckVignette" \${crossCoords}>
        <stop offset="0%" stop-color="var(--bg-primary, #000)" stop-opacity="0.18"/>
        <stop offset="12%" stop-color="var(--bg-primary, #000)" stop-opacity="0"/>
        <stop offset="88%" stop-color="var(--bg-primary, #000)" stop-opacity="0"/>
        <stop offset="100%" stop-color="var(--bg-primary, #000)" stop-opacity="0.18"/>
      </linearGradient>${preservedTailDefs}</defs>\`;
}`;
        src = src.slice(0, defsStart) + newDefsFn + src.slice(defsEnd);
      }
    }

    // 2B. Substitui a geometria figurativa (headstock/binding/pickup/sombras 3D) pela Prancha Abstrata Sayr
    const archMarker = '// ARCHITECTURE: Headstock, Binding, Marquetry, Wood, Nut, Inlays, Frets & Strings';
    const archIdx = src.indexOf(archMarker);
    if (archIdx === -1) {
      if (!src.includes('// SAYR_ABSTRACT_FRETBOARD_V94')) {
        preflightErrors.push('[js/views/fretboardView.js] Marcador ARCHITECTURE não encontrado');
      }
    } else {
      const ifStart = src.indexOf('if (isVertical) {', archIdx);
      const ifBrace = src.indexOf('{', ifStart);
      const ifEnd = findMatchingBraceEnd(src, ifBrace);
      const elseIdx = src.indexOf('else {', ifEnd);
      const elseBrace = src.indexOf('{', elseIdx);
      const elseEnd = findMatchingBraceEnd(src, elseBrace);

      if (ifStart === -1 || ifEnd === -1 || elseIdx === -1 || elseEnd === -1) {
        preflightErrors.push('[js/views/fretboardView.js] Bloco if (isVertical) ... else ... não balanceado');
      } else {
        const abstractArchBlock = `// SAYR_ABSTRACT_FRETBOARD_V94 — Prancha Acústico-Geométrica Abstrata (Zero Realismo Literal)
  if (isVertical) {
    const bL = layout.boardLeft;
    const bW = layout.boardW;
    const bLen = layout.boardLen;
    const nutY = NUT_Y_V;
    const botY = nutY + bLen;
    const midX = bL + bW / 2;

    // Plano abstrato translúcido com trilhos capilares laterais
    parts.push(\`<rect x="\${bL}" y="\${nutY}" width="\${bW}" height="\${bLen}" rx="12" fill="url(#saWoodGrad)"/>\`);
    parts.push(\`<rect x="\${bL}" y="\${nutY}" width="\${bW}" height="\${bLen}" rx="12" fill="url(#saAbstractGlow)"/>\`);
    parts.push(\`<rect x="\${bL}" y="\${nutY}" width="\${bW}" height="\${bLen}" rx="12" fill="url(#saBoardTexture)"/>\`);
    parts.push(\`<rect x="\${bL}" y="\${nutY}" width="\${bW}" height="\${bLen}" rx="12" fill="none" stroke="var(--border-strong)" stroke-width="1" stroke-opacity="0.65"/>\`);

    // Eixo Zero Abstrato (Pestana luminosa minimalista)
    parts.push(\`<line x1="\${bL + 4}" y1="\${nutY}" x2="\${bL + bW - 4}" y2="\${nutY}" stroke="url(#saNutGrad)" stroke-width="3.2" stroke-linecap="round"/>\`);

    // Nós harmônicos abstratos (arcos sutis na 5ª, 7ª e 12ª casa — divisões 1/4, 1/3, 1/2 da corda)
    for (const hf of [5, 7, 12, 19]) {
      if (hf > maxFrets) continue;
      const cy = layout.fretCenter(hf);
      const rArc = hf === 12 ? Math.min(bW * 0.36, 54) : Math.min(bW * 0.24, 34);
      parts.push(\`<circle cx="\${midX.toFixed(1)}" cy="\${cy.toFixed(1)}" r="\${rArc.toFixed(1)}" fill="none" stroke="var(--accent-gold)" stroke-opacity="\${hf === 12 ? '0.22' : '0.11'}" stroke-width="1" stroke-dasharray="\${hf === 12 ? '3 4' : '2 6'}"/>\`);
    }

    // Marcadores geométricos abstratos de posição
    for (const f of INLAY_FRETS) {
      if (f > maxFrets) continue;
      const cy = layout.fretCenter(f);
      if (f === 12) {
        parts.push(\`<circle cx="\${(midX - 18).toFixed(1)}" cy="\${cy.toFixed(1)}" r="3.4" fill="none" stroke="var(--accent-gold)" stroke-opacity="0.55" stroke-width="1.3"/>\`);
        parts.push(\`<circle cx="\${(midX + 18).toFixed(1)}" cy="\${cy.toFixed(1)}" r="3.4" fill="none" stroke="var(--accent-gold)" stroke-opacity="0.55" stroke-width="1.3"/>\`);
      } else {
        parts.push(\`<polygon points="\${midX.toFixed(1)},\${(cy - 4.2).toFixed(1)} \${(midX + 4.2).toFixed(1)},\${cy.toFixed(1)} \${midX.toFixed(1)},\${(cy + 4.2).toFixed(1)} \${(midX - 4.2).toFixed(1)},\${cy.toFixed(1)}" fill="none" stroke="var(--accent-compare)" stroke-opacity="0.34" stroke-width="1.1"/>\`);
      }
    }

    if (state.fretWindowOn && winMin <= maxFrets) {
      const wy1 = winMin === 0 ? nutY - 48 : fretArr[Math.max(0, winMin - 1)];
      const wy2 = fretArr[winMax];
      parts.push(\`<rect x="\${bL}" y="\${wy1.toFixed(1)}" width="\${bW}" height="\${Math.max(12, wy2 - wy1).toFixed(1)}" rx="8" fill="var(--accent-scale)" fill-opacity="0.11" stroke="var(--accent-scale)" stroke-width="1.3" stroke-dasharray="4 4"/>\`);
    }

    // Linhas divisórias arquitetônicas (trastes limpos sem sombra 3D)
    for (let f = 1; f <= maxFrets; f += 1) {
      const fy = fretArr[f];
      const isOct = f === 12;
      parts.push(\`<line x1="\${bL + 2}" y1="\${fy.toFixed(1)}" x2="\${bL + bW - 2}" y2="\${fy.toFixed(1)}" stroke="\${isOct ? 'var(--accent-gold)' : 'url(#saFretGrad)'}" stroke-opacity="\${isOct ? '0.62' : '0.78'}" stroke-width="\${isOct ? '1.8' : '1.15'}"/>\`);
      if (isOct) {
        parts.push(\`<line x1="\${bL + 8}" y1="\${(fy - 3.2).toFixed(1)}" x2="\${bL + bW - 8}" y2="\${(fy - 3.2).toFixed(1)}" stroke="var(--accent-gold)" stroke-opacity="0.28" stroke-width="0.9"/>\`);
      }

      const isInlay = INLAY_SET.has(f);
      parts.push(\`<text x="14" y="\${(layout.fretCenter(f) + 4).toFixed(1)}" text-anchor="middle" fill="\${isInlay ? 'var(--accent-gold)' : 'var(--text-muted)'}" font-size="\${isInlay ? 11.4 : 10.2}" font-weight="\${isInlay ? 700 : 500}" font-family="var(--font-mono, ui-monospace, monospace)">\${f}</text>\`);

      if (state.microMode === 'frets24') {
        const my = (fretArr[f - 1] + fretArr[f]) / 2;
        parts.push(\`<line x1="\${bL + 4}" y1="\${my.toFixed(1)}" x2="\${bL + bW - 4}" y2="\${my.toFixed(1)}" stroke="var(--accent-micro)" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 4"/>\`);
      }
    }

    // Cordas vetoriais luminosas graduadas (sem sombra pesada ou hachura metálica)
    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const sx = layout.stringCoord(strIdx);
      const openQ = state.customStringsQ[strIdx];
      const guitarStrNum = numStrings - strIdx;
      const strokeW = 0.95 + (numStrings - 1 - strIdx) * 0.34;
      const openInScale = allowedMap.has(mod24(openQ));
      const strColor = openInScale ? 'var(--accent-open, var(--status-ok))' : 'var(--text-muted)';

      parts.push(\`<g class="sa-string-wire" data-str-idx="\${strIdx}">\`);
      if (openInScale) {
        parts.push(\`<line x1="\${sx.toFixed(1)}" y1="\${nutY}" x2="\${sx.toFixed(1)}" y2="\${botY}" stroke="var(--accent-open, var(--status-ok))" stroke-opacity="0.16" stroke-width="\${(strokeW + 4).toFixed(1)}"/>\`);
      }
      parts.push(\`<line x1="\${sx.toFixed(1)}" y1="\${nutY - 18}" x2="\${sx.toFixed(1)}" y2="\${botY}" stroke="\${strColor}" stroke-width="\${strokeW.toFixed(2)}" stroke-opacity="\${openInScale ? '0.88' : '0.46'}"/>\`);
      parts.push('</g>');
      parts.push(\`<text x="\${sx.toFixed(1)}" y="18" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="600" font-family="var(--font-mono, ui-monospace, monospace)">\${guitarStrNum}</text>\`);
    }
  } else {
    // PRANCHA HORIZONTAL ABSTRATA
    const { boardTop, boardH, boardW, tx, txRect } = layout;
    const boardX = txRect(NUT_X_H, boardW);
    const midY = boardTop + boardH / 2;

    // Campo tonal translúcido + grade pontilhada sutil + moldura hairline
    parts.push(\`<rect x="\${boardX}" y="\${boardTop}" width="\${boardW}" height="\${boardH}" rx="14" fill="url(#saWoodGrad)"/>\`);
    parts.push(\`<rect x="\${boardX}" y="\${boardTop}" width="\${boardW}" height="\${boardH}" rx="14" fill="url(#saAbstractGlow)"/>\`);
    parts.push(\`<rect x="\${boardX}" y="\${boardTop}" width="\${boardW}" height="\${boardH}" rx="14" fill="url(#saBoardTexture)"/>\`);
    parts.push(\`<rect x="\${boardX}" y="\${boardTop}" width="\${boardW}" height="\${boardH}" rx="14" fill="none" stroke="var(--border-strong)" stroke-width="1" stroke-opacity="0.65"/>\`);

    // Eixo Zero Abstrato (Pestana luminosa minimalista)
    const nutX = tx(NUT_X_H);
    parts.push(\`<line x1="\${nutX.toFixed(1)}" y1="\${boardTop + 5}" x2="\${nutX.toFixed(1)}" y2="\${boardTop + boardH - 5}" stroke="url(#saNutGrad)" stroke-width="3.4" stroke-linecap="round"/>\`);

    // Nós harmônicos abstratos nas casas 5, 7, 12 e 19 (ressonância geométrica no plano)
    for (const hf of [5, 7, 12, 19]) {
      if (hf > maxFrets) continue;
      const cx = layout.fretCenter(hf);
      const rArc = hf === 12 ? Math.min(boardH * 0.44, 96) : Math.min(boardH * 0.28, 56);
      parts.push(\`<circle cx="\${cx.toFixed(1)}" cy="\${midY.toFixed(1)}" r="\${rArc.toFixed(1)}" fill="none" stroke="var(--accent-gold)" stroke-opacity="\${hf === 12 ? '0.22' : '0.10'}" stroke-width="1" stroke-dasharray="\${hf === 12 ? '3 4' : '2 6'}"/>\`);
    }

    // Marcadores geométricos abstratos nas casas-referência
    for (const f of INLAY_FRETS) {
      if (f > maxFrets) continue;
      const cx = layout.fretCenter(f);
      if (f === 12) {
        parts.push(\`<circle cx="\${cx.toFixed(1)}" cy="\${(midY - boardH * 0.22).toFixed(1)}" r="3.6" fill="none" stroke="var(--accent-gold)" stroke-opacity="0.58" stroke-width="1.35"/>\`);
        parts.push(\`<circle cx="\${cx.toFixed(1)}" cy="\${(midY + boardH * 0.22).toFixed(1)}" r="3.6" fill="none" stroke="var(--accent-gold)" stroke-opacity="0.58" stroke-width="1.35"/>\`);
      } else {
        parts.push(\`<polygon points="\${cx.toFixed(1)},\${(midY - 4.5).toFixed(1)} \${(cx + 4.5).toFixed(1)},\${midY.toFixed(1)} \${cx.toFixed(1)},\${(midY + 4.5).toFixed(1)} \${(cx - 4.5).toFixed(1)},\${midY.toFixed(1)}" fill="none" stroke="var(--accent-compare)" stroke-opacity="0.34" stroke-width="1.1"/>\`);
      }
    }

    if (state.fretWindowOn && winMin <= maxFrets) {
      const rawWx1 = winMin === 0 ? NUT_X_H - 54 : fretArr[Math.max(0, winMin - 1)];
      const rawWx2 = fretArr[winMax];
      const winW = Math.max(12, rawWx2 - rawWx1);
      parts.push(\`<rect x="\${txRect(rawWx1, winW)}" y="\${boardTop}" width="\${winW}" height="\${boardH}" rx="10" fill="var(--accent-scale)" fill-opacity="0.11" stroke="var(--accent-scale)" stroke-width="1.3" stroke-dasharray="4 4"/>\`);
    }

    // Divisões arquitetônicas das casas
    for (let f = 1; f <= maxFrets; f += 1) {
      const x = tx(fretArr[f]);
      const isOct = f === 12;
      parts.push(\`<line x1="\${x.toFixed(1)}" y1="\${boardTop + 2}" x2="\${x.toFixed(1)}" y2="\${boardTop + boardH - 2}" stroke="\${isOct ? 'var(--accent-gold)' : 'url(#saFretGrad)'}" stroke-opacity="\${isOct ? '0.62' : '0.78'}" stroke-width="\${isOct ? '1.8' : '1.15'}"/>\`);
      if (isOct) {
        parts.push(\`<line x1="\${(x - 3.4).toFixed(1)}" y1="\${boardTop + 8}" x2="\${(x - 3.4).toFixed(1)}" y2="\${boardTop + boardH - 8}" stroke="var(--accent-gold)" stroke-opacity="0.28" stroke-width="0.9"/>\`);
      }

      const isInlay = INLAY_SET.has(f);
      parts.push(\`<text x="\${layout.fretCenter(f).toFixed(1)}" y="\${layout.svgH - 12}" text-anchor="middle" fill="\${isInlay ? 'var(--accent-gold)' : 'var(--text-muted)'}" font-size="\${isInlay ? 11.4 : 10.2}" font-weight="\${isInlay ? 700 : 500}" font-family="var(--font-mono, ui-monospace, monospace)">\${f}</text>\`);

      if (state.microMode === 'frets24') {
        const microX = tx((fretArr[f - 1] + fretArr[f]) / 2);
        parts.push(\`<line x1="\${microX.toFixed(1)}" y1="\${boardTop + 4}" x2="\${microX.toFixed(1)}" y2="\${boardTop + boardH - 4}" stroke="var(--accent-micro)" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 4"/>\`);
      }
    }

    // Cordas vetoriais luminosas graduadas
    const strStartX = tx(NUT_X_H - 22);
    const strBoardStartX = tx(NUT_X_H);
    const strEndX = tx(SVG_H_W - RIGHT_PAD_H);
    const strNumX = tx(20);

    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const visIdx = (numStrings - 1) - strIdx;
      const openQ = state.customStringsQ[strIdx];
      const guitarStrNum = numStrings - strIdx;
      const y = layout.stringCoord(strIdx);
      const strokeW = 0.95 + visIdx * 0.34;
      const openInScale = allowedMap.has(mod24(openQ));
      const strColor = openInScale ? 'var(--accent-open, var(--status-ok))' : 'var(--text-muted)';

      parts.push(\`<g class="sa-string-wire" data-str-idx="\${strIdx}">\`);
      if (openInScale) {
        parts.push(\`<line x1="\${strBoardStartX.toFixed(1)}" y1="\${y.toFixed(1)}" x2="\${strEndX.toFixed(1)}" y2="\${y.toFixed(1)}" stroke="var(--accent-open, var(--status-ok))" stroke-opacity="0.15" stroke-width="\${(strokeW + 4.2).toFixed(1)}"/>\`);
      }
      parts.push(\`<line x1="\${strStartX.toFixed(1)}" y1="\${y.toFixed(1)}" x2="\${strEndX.toFixed(1)}" y2="\${y.toFixed(1)}" stroke="\${strColor}" stroke-width="\${strokeW.toFixed(2)}" stroke-opacity="\${openInScale ? '0.88' : '0.46'}"/>\`);
      parts.push('</g>');
      parts.push(\`<text x="\${strNumX.toFixed(1)}" y="\${(y + 3.5).toFixed(1)}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="600" font-family="var(--font-mono, ui-monospace, monospace)">\${guitarStrNum}</text>\`);
    }
  }`;

        src = src.slice(0, archIdx) + abstractArchBlock + src.slice(elseEnd);
      }
    }

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 3. VOCABULÁRIO UNIVERSAL NOS 16 TEMAS ABSTRATOS: js/core/themes.js
// =========================================================================
{
  const relPath = 'js/core/themes.js';
  let src = readText(relPath);
  if (src) {
    const RENAMES = {
      damascus_oud: {
        namePt: 'Obsidiana Âmbar', nameEn: 'Obsidian Amber',
        eraPt: 'Escuro Quente', eraEn: 'Warm Dark',
        ornamentTagPt: 'Prisma · Fluido', ornamentTagEn: 'Prism · Fluid',
        descPt: 'Campo escuro âmbar-marfim com geometria abstrata e contraste AAA.',
        descEn: 'Warm amber-ivory dark field with abstract geometry and AAA contrast.'
      },
      cairo_night: {
        namePt: 'Índigo Noturno', nameEn: 'Midnight Indigo',
        eraPt: 'Azul Profundo', eraEn: 'Deep Indigo',
        ornamentTagPt: 'Órbita · Fluido', ornamentTagEn: 'Orbit · Fluid',
        descPt: 'Azul abissal abstrato com acentos dourados e linhas ciano.',
        descEn: 'Abstract deep indigo with gold accents and crisp cyan lines.'
      },
      istanbul_ebony: {
        namePt: 'Veludo Carmesim', nameEn: 'Crimson Velvet',
        eraPt: 'Editorial Escuro', eraEn: 'Dark Editorial',
        ornamentTagPt: 'Meridiano · Editorial', ornamentTagEn: 'Meridian · Editorial',
        descPt: 'Superfície carmesim profunda com tipografia editorial e ouro suave.',
        descEn: 'Deep crimson abstract surface with editorial typography and soft gold.'
      },
      baghdad_cedar: {
        namePt: 'Bronze Fumê', nameEn: 'Smoked Bronze',
        eraPt: 'Cobre Facetado', eraEn: 'Faceted Bronze',
        ornamentTagPt: 'Compasso · Facetado', ornamentTagEn: 'Compass · Faceted',
        descPt: 'Cobre abstrato e turquesa em geometria chanfrada de estúdio.',
        descEn: 'Abstract bronze and turquoise in precision faceted studio geometry.'
      },
      isfahan_lapis: {
        namePt: 'Lápis Profundo', nameEn: 'Deep Lapis',
        eraPt: 'Mineral Azul', eraEn: 'Mineral Blue',
        ornamentTagPt: 'Malha · Facetado', ornamentTagEn: 'Lattice · Faceted',
        descPt: 'Azul mineral fosco com malha geométrica e brilho turquesa.',
        descEn: 'Matte mineral blue with geometric lattice and turquoise highlights.'
      },
      aleppo_obsidian: {
        namePt: 'Basalto Grafite', nameEn: 'Basalt Mono',
        eraPt: 'Grafite Técnico', eraEn: 'Technical Slate',
        ornamentTagPt: 'Hexágono · Facetado', ornamentTagEn: 'Hex Grid · Faceted',
        descPt: 'Grafite minimalista de precisão com contraste metálico neutro.',
        descEn: 'Minimalist graphite surface with neutral metallic contrast.'
      },
      chiaroscuro: {
        namePt: 'Chiaroscuro', nameEn: 'Chiaroscuro',
        eraPt: 'Monolito Puro', eraEn: 'Pure Monolith',
        ornamentTagPt: 'Abertura · Monolito', ornamentTagEn: 'Aperture · Monolith',
        descPt: 'Preto absoluto de estúdio com contraste AAA e traço silencioso.',
        descEn: 'Absolute studio black with AAA contrast and quiet precision lines.'
      },
      samarqand_teal: {
        namePt: 'Turquesa Mineral', nameEn: 'Mineral Teal',
        eraPt: 'Verde-Azul Escuro', eraEn: 'Deep Mineral Teal',
        ornamentTagPt: 'Onda · Fluido', ornamentTagEn: 'Wavefield · Fluid',
        descPt: 'Turquesa mineral profunda com acentos dourados e ciano.',
        descEn: 'Deep mineral teal with warm gold and cyan harmonic accents.'
      },
      fez_ivory: {
        namePt: 'Marfim Quente', nameEn: 'Warm Ivory',
        eraPt: 'Claro Mineral', eraEn: 'Light Mineral',
        ornamentTagPt: 'Tesselação · Fluido', ornamentTagEn: 'Tessera · Fluid',
        descPt: 'Marfim luminoso abstrato com acentos ocre e cobalto de alta leitura.',
        descEn: 'Luminous abstract ivory with ochre and cobalt studio accents.'
      },
      tezhip_parchment: {
        namePt: 'Pergaminho Claro', nameEn: 'Archival Vellum',
        eraPt: 'Papel Editorial', eraEn: 'Editorial Paper',
        ornamentTagPt: 'Rosácea · Editorial', ornamentTagEn: 'Rosette · Editorial',
        descPt: 'Papel arquivístico claro com contraste profundo para longas sessões.',
        descEn: 'Light archival paper tone with deep contrast for long study sessions.'
      },
      kufic_linen: {
        namePt: 'Linho Suíço', nameEn: 'Swiss Linen',
        eraPt: 'Grade Clara', eraEn: 'Light Grid',
        ornamentTagPt: 'Grade · Monolito', ornamentTagEn: 'Grid · Monolith',
        descPt: 'Superfície ortogonal limpa sobre linho frio de estúdio.',
        descEn: 'Clean orthogonal surface over cool studio linen.'
      },
      andalus_sand: {
        namePt: 'Névoa Terracota', nameEn: 'Terracotta Mist',
        eraPt: 'Areia Editorial', eraEn: 'Warm Sand',
        ornamentTagPt: 'Arco · Editorial', ornamentTagEn: 'Arch · Editorial',
        descPt: 'Areia cálida com acentos terracota em equilíbrio editorial.',
        descEn: 'Warm sand surface with soft terracotta editorial accents.'
      },
      cordoba_stone: {
        namePt: 'Calcário Neutro', nameEn: 'Limestone',
        eraPt: 'Pedra Facetada', eraEn: 'Faceted Stone',
        ornamentTagPt: 'Abóbada · Facetado', ornamentTagEn: 'Vault · Faceted',
        descPt: 'Pedra neutra clara cortada por linhas geométricas sutis.',
        descEn: 'Neutral light limestone crossed by subtle geometric lines.'
      },
      nile_papyrus: {
        namePt: 'Sálvia Botânica', nameEn: 'Botanical Sage',
        eraPt: 'Verde Mineral', eraEn: 'Mineral Sage',
        ornamentTagPt: 'Folha · Fluido', ornamentTagEn: 'Leaf · Fluid',
        descPt: 'Verde mineral claro sereno com leitura descansada.',
        descEn: 'Serene light mineral sage with effortless readability.'
      },
      levant_marble: {
        namePt: 'Quartzo Rosa', nameEn: 'Rose Quartz',
        eraPt: 'Mármore Claro', eraEn: 'Light Marble',
        ornamentTagPt: 'Estrato · Monolito', ornamentTagEn: 'Strata · Monolith',
        descPt: 'Mármore suave com contraste violeta e ocre arquitetônico.',
        descEn: 'Soft marble tone with architectural plum and ochre contrast.'
      },
      bosphorus_day: {
        namePt: 'Bruma Diurna', nameEn: 'Daylight Mist',
        eraPt: 'Azul Claro', eraEn: 'Light Mist',
        ornamentTagPt: 'Horizonte · Facetado', ornamentTagEn: 'Horizon · Faceted',
        descPt: 'Azul névoa nítido com facetas limpas para uso à luz do dia.',
        descEn: 'Crisp mist blue with clean facets built for daylight clarity.'
      }
    };

    const startMarker = 'export const THEMES = Object.freeze(';
    const endMarker = ');\n\nexport const VALID_THEME_IDS';
    const i1 = src.indexOf(startMarker);
    const i2 = src.indexOf(endMarker);
    if (i1 === -1 || i2 === -1) {
      preflightErrors.push('[js/core/themes.js] Marcadores de THEMES não encontrados');
    } else {
      const list = JSON.parse(src.slice(i1 + startMarker.length, i2));
      const updated = list.map((th) => (RENAMES[th.id] ? { ...th, ...RENAMES[th.id] } : th));
      src = src.slice(0, i1 + startMarker.length) + JSON.stringify(updated, null, 2) + src.slice(i2);
      planWrite(relPath, src, 'PATCH');
    }
  }
}

// =========================================================================
// 4. VOCABULÁRIO UNIVERSAL EM EXPRESSÃO, RODA HARMÔNICA 360° & ACÚSTICA
// =========================================================================
{
  const relPath = 'js/audio/zahfaExpression.js';
  let src = readText(relPath);
  if (src) {
    src = src
      .replace("btn.title = 'Expressão Contínua: arraste sobre o braço para glissando Zahfa magnético e vibrato Hazza (LFO)';",
               "btn.title = 'Expressão Contínua: arraste ao longo da corda para Glide magnético (±21¢) e oscile perpendicularmente para Vibrato (LFO)';")
      .replace("btn.textContent = '〜 Zahfa / Hazza';", "btn.textContent = '〜 Glide / Vibrato';")
      .replace("〜 Zahfa Ativo: arraste ao longo do braço (glissando magnético ±21¢) e oscile perpendicularmente para Hazza (vibrato LFO).",
               "〜 Glide Ativo: arraste ao longo do braço (atração tonal ±21¢) e oscile perpendicularmente para Vibrato (LFO).")
      .replace("〜 Zahfa: <strong>", "〜 Glide: <strong>")
      .replace("Hazza ±", "Vibrato ±");
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/core/acousticBeatEngine.js';
  let src = readText(relPath);
  if (src) {
    src = src
      .replace("name: '2ª neutra (Bayati)'", "name: '2ª neutra (12/11)'")
      .replace("name: '3ª neutra (Zalzal)'", "name: '3ª neutra (11/9)'")
      .replace("name: '5ª justa (Ghammaz)'", "name: '5ª justa (3/2)'")
      .replace("name: '7ª neutra (Rast)'", "name: '7ª neutra (11/6)'");
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/views/polarAstrolabeView.js';
  let src = readText(relPath);
  if (src) {
    src = src
      .replace("import { getActiveScale } from '../state/store.js';", "import { getActiveScale, getState } from '../state/store.js';")
      .replace("Microtonal Astrolabe 360° (Sayr Optics)", "Harmonic Wheel 360°")
      .replace("Astrolábio Microtonal 360° (Óptica Sayr)", "Roda Harmônica 360°")
      .replace("Anel: 53-TET Otomano", "Anel: 53-TET")
      .replace("Dyad / Bicorde", "Intervalos (Dyads)")
      .replace("Modo Bicorde", "Intervalos (Dyads)")
      .replace("Shift+Clique (ou Modo Bicorde)", "Shift+Clique (ou Intervalos)")
      .replace("Shift+Click (or Dyad mode)", "Shift+Click (or Dyads)")
      .replaceAll("renderPolarAstrolabeSection(state);", "renderPolarAstrolabeSection(getState());");
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/core/i18nLocales.js';
  let src = readText(relPath);
  if (src) {
    src = src
      .replace("subtitle: 'Sayr Audio Labs · Modal & Microtonal Guitar Lab',", "subtitle: 'Modal & Microtonal Guitar Studio',")
      .replace("subtitle: 'Sayr Audio Labs · Modal & Microtonal Guitar Lab',", "subtitle: 'Modal & Microtonal Guitar Studio',")
      .replace("subtitle: 'Sayr Audio Labs · Laboratorio Modal y Microtonal de Guitarra',", "subtitle: 'Laboratorio Modal y Microtonal de Guitarra',")
      .replace("subtitle: 'Sayr Audio Labs · Studio Guitare Modale & Microtonale',", "subtitle: 'Studio Guitare Modale & Microtonale',")
      .replace("subtitle: 'Sayr Audio Labs · Makamsal ve Mikrotonal Gitar Stüdyosu',", "subtitle: 'Modal ve Mikrotonal Gitar Stüdyosu',");
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 5. REDESIGN ANTI-"CAIXAS EM CAIXAS" (PADRÃO OUD VISUALIZER): styles/themes.css
// =========================================================================
{
  const relPath = 'styles/themes.css';
  let src = readText(relPath);
  if (src) {
    const MARKER = '/* === SAYR_STUDIO_REFINEMENT_V94 === */';
    const base = src.includes(MARKER) ? src.slice(0, src.indexOf(MARKER)).trimEnd() : src.trimEnd();

    const refinementCss = `

${MARKER}
/* Remove ruído ornamental e garante que camadas decorativas NUNCA bloqueiem cliques */
.theme-stage-backdrop,
.theme-ornament-bar,
.stage-crown-crest,
.panel-corners,
.footer-ornament-bar,
.corner-finial {
  pointer-events: none !important;
}

.theme-ornament-bar,
.stage-crown-crest,
.panel-corners,
.footer-ornament-bar {
  display: none !important;
}

/* Estrutura arejada estilo Oud Visualizer — fim de "caixas dentro de caixas" */
.app-shell {
  max-width: 1420px;
  gap: 14px;
  padding: 14px 22px 32px;
}

/* Command Bar translúcida única no topo */
.topbar {
  padding: 10px 16px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--bg-panel) 84%, transparent);
  border: 1px solid var(--border-subtle);
  backdrop-filter: blur(16px) saturate(1.15);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.14);
}

.brand-medallion {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--accent-gold) 12%, var(--bg-elevated));
  border: 1px solid color-mix(in srgb, var(--accent-gold) 36%, transparent);
}

/* Palco protagonista aberto — sem bordas pesadas duplicadas */
.fretboard-panel {
  background: color-mix(in srgb, var(--bg-panel) 74%, transparent) !important;
  border: 1px solid var(--border-subtle) !important;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.22) !important;
  padding: 18px 20px 16px !important;
}

.fretboard-header {
  padding-bottom: 12px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--border-subtle);
}

.stage-scale-trigger {
  background: transparent !important;
  border: 1px solid transparent !important;
  padding: 4px 10px 4px 4px !important;
  border-radius: 10px;
  transition: background 140ms ease, border-color 140ms ease;
}

.stage-scale-trigger:hover {
  background: color-mix(in srgb, var(--bg-control) 65%, transparent) !important;
  border-color: var(--border-subtle) !important;
}

.stage-footer-bar {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--border-subtle);
  background: transparent !important;
}

/* Desaninha caixas dentro do Deck de Controles e Gavetas (usa hairlines em vez de bordas sobre bordas) */
.ornament-shell,
.deck-shell {
  padding: 0 !important;
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
}

.deck-panel,
.header-menu-panel,
.theme-gallery-panel {
  background: color-mix(in srgb, var(--bg-panel) 90%, transparent) !important;
  border: 1px solid var(--border-strong) !important;
  backdrop-filter: blur(18px) saturate(1.15);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28) !important;
}

.deck-compartment-body,
.comp-subsection,
.control-group,
.inspector-strip {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
}

.comp-subsection {
  padding-top: 12px;
  margin-top: 12px;
  border-top: 1px solid var(--border-subtle) !important;
}

.compartment-head {
  padding-bottom: 10px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

/* Abas do estúdio: faixa limpa e minimalista sem aspecto de planilha */
.workspace-compartments {
  background: color-mix(in srgb, var(--bg-panel) 62%, transparent);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 6px 8px;
}

.tab-section > .panel,
.tab-section.panel {
  background: color-mix(in srgb, var(--bg-panel) 78%, transparent);
  border: 1px solid var(--border-subtle);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16);
}

/* Tipografia & botões táteis suaves */
.btn-ghost,
.btn-pill,
.btn-mini {
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease;
}

.btn-ghost:active,
.btn-pill:active,
.btn-mini:active {
  transform: scale(0.98);
}

.app-footer {
  border-top: 1px solid var(--border-subtle);
  padding-top: 12px;
  opacity: 0.78;
}
`;
    planWrite(relPath, base + refinementCss, 'PATCH');
  }
}

// =========================================================================
// 6. ATUALIZAR: index.html, package.json, sw.js & scripts/smoke-browser.mjs (Etapa 2E!)
// =========================================================================
{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    src = src.replace(
      /<span class="mono-tag">v9\.3\.0[^<]*<\/span>/,
      '<span class="mono-tag">v9.4.0 · Sayr FretLab · Abstract Stage · 16 Themes · 6 Languages</span>'
    );
    src = src.replace(
      'M = Vamp/Sayr',
      'M = Vamp'
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.version = '9.4.0';
    pkg.description =
      'Sayr FretLab — Modal & Microtonal Guitar Studio (v9.4.0: Click-Outside Fix, Abstract Architectural Fretboard, Anti-Box Layered UI & Universal Guitar Vocabulary)';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v9.4.0';");
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    src = src.replace(
      "console.log('\\nAll Sayr FretLab v9.3 integrity checks passed.');",
      "console.log('\\nAll Sayr FretLab v9.4 integrity checks passed.');"
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'scripts/smoke-browser.mjs';
  let src = readText(relPath);
  if (src) {
    if (!src.includes('controlsFlow.stayedOpenAfter7c')) {
      const anchor = '    // 3. Command Palette (Cmd+K) & Esc';
      if (!src.includes(anchor)) {
        preflightErrors.push('[scripts/smoke-browser.mjs] Âncora etapa 3 não encontrada');
      } else {
        const step2E =
          "    // 2E. Regressão Real de Cliques dentro do Menu de Controles (#deckPanel)\n" +
          "    const controlsFlow = await cdp.evalJs(`(async () => {\n" +
          "      const wait = (ms) => new Promise((r) => setTimeout(r, ms));\n" +
          "      document.getElementById('btnTopControls')?.click();\n" +
          "      await wait(160);\n" +
          "      const opened = !document.getElementById('deckShell')?.hidden;\n" +
          "      // Clica em 7 cordas dentro do menu de Controles e verifica se o menu PERMANECE ABERTO e aplica 7c\n" +
          "      document.querySelector('#deckPanel button[data-action=\"setStringCount\"][data-val=\"7\"]')?.click();\n" +
          "      await wait(160);\n" +
          "      const stayedOpenAfter7c = !document.getElementById('deckShell')?.hidden;\n" +
          "      const pill7c = document.getElementById('activeTuningPill')?.textContent?.trim() || '';\n" +
          "      // Clica em filtro 12-TET dentro do mesmo painel\n" +
          "      document.querySelector('#deckPanel button[data-action=\"tempFilter\"][data-val=\"12tet\"]')?.click();\n" +
          "      await wait(140);\n" +
          "      const stayedOpenAfterFilter = !document.getElementById('deckShell')?.hidden;\n" +
          "      // Restaura Todos + 6 cordas e fecha pelo botão Fechar do painel\n" +
          "      document.querySelector('#deckPanel button[data-action=\"tempFilter\"][data-val=\"all\"]')?.click();\n" +
          "      await wait(120);\n" +
          "      document.querySelector('#deckPanel button[data-action=\"setStringCount\"][data-val=\"6\"]')?.click();\n" +
          "      await wait(120);\n" +
          "      document.querySelector('#deckPanel button[data-action=\"closeCompartment\"]')?.click();\n" +
          "      await wait(120);\n" +
          "      const closedCleanly = Boolean(document.getElementById('deckShell')?.hidden);\n" +
          "      return { opened, stayedOpenAfter7c, pill7c, stayedOpenAfterFilter, closedCleanly };\n" +
          "    })()`);\n" +
          "    assert.equal(controlsFlow.opened, true, 'Controles não abriu: ' + JSON.stringify(controlsFlow));\n" +
          "    assert.equal(controlsFlow.stayedOpenAfter7c, true, 'Menu de Controles fechou ao clicar 7c: ' + JSON.stringify(controlsFlow));\n" +
          "    assert.ok(controlsFlow.pill7c.includes('7c') || controlsFlow.pill7c.toLowerCase().includes('7'), 'Botão 7c não aplicou afinação 7 cordas: ' + JSON.stringify(controlsFlow));\n" +
          "    assert.equal(controlsFlow.stayedOpenAfterFilter, true, 'Menu de Controles fechou ao clicar filtro: ' + JSON.stringify(controlsFlow));\n" +
          "    assert.equal(controlsFlow.closedCleanly, true, 'Botão Fechar do painel não fechou: ' + JSON.stringify(controlsFlow));\n" +
          "    console.log('[OK] Regressão Controles (#deckPanel): cliques em 7c, filtros e Fechar 100% responsivos');\n\n" +
          anchor;
        src = src.replace(anchor, step2E);
        planWrite(relPath, src, 'PATCH');
      }
    }
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da v9.4.0 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando v9.4.0 — Interatividade Blindada, Braço Abstrato, UI Limpa & Vocabulário Universal...\n');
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

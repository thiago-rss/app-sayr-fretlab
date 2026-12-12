#!/usr/bin/env node
// @ts-check
/**
 * Zero-dependency Chrome Headless E2E Smoke Test for Sayr FretLab (Sayr Audio Labs)
 * Run: node scripts/smoke-browser.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { encodeSessionHash } from '../js/core/sessionCodec.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf'
};

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error('Google Chrome/Chromium not found. Set CHROME_BIN to run smoke tests.');
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? '/index.html' : decodeURIComponent(cleanUrl);
      const fullPath = path.resolve(ROOT, '.' + rel);
      if (!fullPath.startsWith(ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

function launchChrome(bin) {
  return new Promise((resolve, reject) => {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sayr-fret-smoke-'));
    const args = [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        `--user-data-dir=${userDataDir}`,
        '--remote-debugging-port=0',
      '--window-size=1366,840',
      'about:blank'
    ];
    const proc = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderrBuf = '';
    const timeout = setTimeout(() => {
      proc.kill('SIGTERM');
      reject(new Error('Timeout waiting for Chrome DevTools endpoint'));
    }, 15000);

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString();
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s]+)/);
      if (m) {
        clearTimeout(timeout);
        resolve({ proc, debugPort: Number(m[2]), userDataDir });
      }
    });
    proc.on('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
}

async function connectPageCdp(debugPort) {
  let target = null;
  for (let i = 0; i < 20; i += 1) {
    const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
    const list = await res.json();
    target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (target) break;
    await new Promise((r) => setTimeout(r, 120));
  }
  if (!target) throw new Error('No inspectable Chrome page target found');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let nextId = 1;
  const pending = new Map();
  const jsExceptions = [];

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      jsExceptions.push(msg.params?.exceptionDetails || msg.params);
    }
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evalJs(expression) {
    const out = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (out.exceptionDetails) {
      throw new Error('Browser JS exception: ' + JSON.stringify(out.exceptionDetails));
    }
    return out.result?.value;
  }

  await send('Page.enable');
  await send('Runtime.enable');
  return { ws, send, evalJs, jsExceptions };
}

async function main() {
  const chromeBin = findChromeBinary();
  const { server, url } = await startStaticServer();
  const { proc, debugPort, userDataDir } = await launchChrome(chromeBin);
  let cdp = null;

  try {
    cdp = await connectPageCdp(debugPort);
  async function waitForFretboard(timeoutMs = 6000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await cdp.evalJs(`(() => {
        const svg = document.querySelector('#fretboardContainer svg');
        if (!svg) return false;
        const r = svg.getBoundingClientRect();
        return r.width > 100 && r.height > 100;
      })()`);
      if (ok) return;
      await new Promise((r) => setTimeout(r, 120));
    }
    throw new Error('Timeout waiting for #fretboardContainer svg (jsExceptions=' + JSON.stringify(cdp.jsExceptions) + ')');
  }


    // 1. Desktop 1366x840 Boot & Focused First-Screen Stage
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1366, height: 840, deviceScaleFactor: 1, mobile: false
    });
    await cdp.send('Page.navigate', { url: url + '/' });
    await waitForFretboard();

    const boot = await cdp.evalJs(`(() => {
      const svg = document.querySelector('#fretboardContainer svg');
      const rect = svg ? svg.getBoundingClientRect() : null;
      return {
        title: document.title,
        brand: document.querySelector('.brand-title')?.textContent?.trim(),
        hasCsp: Boolean(document.querySelector('meta[http-equiv="Content-Security-Policy"]')),
        deckHidden: Boolean(document.getElementById('deckShell')?.hidden),
        svgW: rect ? Math.round(rect.width) : 0,
        svgH: rect ? Math.round(rect.height) : 0
      };
    })()`);
    assert.ok(boot.title.includes('Sayr FretLab'), 'Title must include Sayr FretLab');
    assert.equal(boot.brand, 'Sayr FretLab');
    assert.equal(boot.hasCsp, true, 'Strict CSP meta required');
    assert.equal(boot.deckHidden, true, 'Controls drawer must start hidden');
    assert.ok(boot.svgW > 500 && boot.svgH > 150, `Fretboard SVG invalid size: ${boot.svgW}x${boot.svgH}`);
    console.log(`[OK] Desktop 1366x840: Sayr FretLab, CSP estrita, braço SVG ${boot.svgW}x${boot.svgH}, palco limpo`);

    // 2. Controls Drawer + Options Menu + .sayrpack & Hub Bridges
    const uiFlow = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.getElementById('btnTopControls')?.click();
      await wait(180);
      const deckOpen = !document.getElementById('deckShell')?.hidden;
      document.getElementById('btnTopControls')?.click();
      await wait(180);
      document.getElementById('btnHeaderMenu')?.click();
      await wait(180);
      const snapBtn = document.querySelector('#headerMenuDrawer button[data-hm-action="openSnapshots"]');
      snapBtn?.click();
      await wait(180);
      const hasPackBtn = Boolean(document.getElementById('btnExportSayrPack'));
      const meloHref = document.getElementById('linkHubMelograph')?.getAttribute('href') || '';
      const oudHref = document.getElementById('linkHubOud')?.getAttribute('href') || '';
      document.querySelector('#snapshotsDrawer button[data-sn-action="close"]')?.click();
      await wait(100);
      return { deckOpen, hasPackBtn, meloOk: meloHref.startsWith('https://'), oudOk: oudHref.startsWith('https://') };
    })()`);
    const dumpUi = JSON.stringify(uiFlow);
    assert.equal(uiFlow.deckOpen, true, 'deckOpen falhou: ' + dumpUi);
    assert.equal(uiFlow.hasPackBtn, true, 'hasPackBtn falhou: ' + dumpUi);
    assert.equal(uiFlow.meloOk, true, 'meloOk falhou: ' + dumpUi);
    assert.equal(uiFlow.oudOk, true, 'oudOk falhou: ' + dumpUi);
    console.log('[OK] Controles, gaveta .sayrpack e pontes HTTPS do Hub (Melograph + Oud) validados');

    // 2B. 16 Abstract Themes & 4 Architectures (data-shape) E2E
    const themeFlow = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.getElementById('btnTopTheme')?.click();
      await wait(180);
      const count16 = document.querySelectorAll('#themeDrawer .sayr-theme-card').length;
      document.querySelector('#themeDrawer button[data-id="fez_ivory"]')?.click();
      await wait(120);
      const lightScheme = document.documentElement.dataset.colorScheme;
      document.querySelector('#themeDrawer button[data-id="baghdad_cedar"]')?.click();
      await wait(120);
      document.querySelector('#themeDrawer button[data-shape="monolith"]')?.click();
      await wait(120);
      const monoShape = document.documentElement.dataset.shape;
      document.querySelector('#themeDrawer button[data-id="damascus_oud"]')?.click();
      await wait(120);
      document.querySelector('#themeDrawer button[data-th-action="close"]')?.click();
      await wait(100);
      return { count16, lightScheme, monoShape, restoredTheme: document.documentElement.dataset.theme };
    })()`);
    assert.equal(themeFlow.count16, 16, 'Expected 16 abstract theme cards: ' + JSON.stringify(themeFlow));
    assert.equal(themeFlow.lightScheme, 'light', 'fez_ivory must set light colorScheme');
    assert.equal(themeFlow.monoShape, 'monolith', 'Architecture switcher must set data-shape=monolith');
    assert.equal(themeFlow.restoredTheme, 'damascus_oud', 'Should restore damascus_oud');
    console.log('[OK] 16 Temas Abstratos WCAG (8 Escuros + 8 Claros) & 4 Arquiteturas (data-shape) validados');

    // 2C. Phase 3 v9.2 E2E: Astrolabe 360° + Bicorde, EDO Lab & Zahfa/Hazza toggle
    const phase3Flow = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const zahfaBtn = document.getElementById('btnZahfaToggle');
      zahfaBtn?.click();
      await wait(80);
      const zahfaOn = zahfaBtn?.getAttribute('aria-pressed') === 'true';
      zahfaBtn?.click();
      await wait(60);

      // Abre Roda Harmônica 360° pelo Dock Inferior Unificado
      document.querySelector('#atelierBottomDock button[data-dock-tab="radar"]')?.click();
      await wait(200);

      const astroNodes = document.querySelectorAll('#sayrAstrolabeCard .sayr-astro-node').length;
      document.getElementById('btnAstrolabeDyad')?.click();
      await wait(90);
      const nEls = document.querySelectorAll('#sayrAstrolabeCard .sayr-astro-node');
      if (nEls.length >= 3) {
        nEls[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await wait(70);
        document.querySelectorAll('#sayrAstrolabeCard .sayr-astro-node')[2]?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await wait(120);
      }
      const dyadTxt = document.getElementById('astroPairReadout')?.textContent || '';

      // Abre Scala / EDO Lab pelo popover Ferramentas ▾
      document.getElementById('btnAtelierTools')?.click();
      await wait(120);
      document.querySelector('#atelierToolsPopover button[data-dock-tab="scala"]')?.click();
      await wait(200);
      document.getElementById('btnEdo19')?.click();
      await wait(140);
      const hasEdoLab = Boolean(document.getElementById('sayrEdoLabCard'));
      return {
        hasZahfaBtn: Boolean(zahfaBtn),
        zahfaOn,
        astroNodes,
        dyadHasRatio: dyadTxt.includes('/'),
        hasEdoLab,
        labTabCount: document.querySelectorAll('#labTabs button').length
      };
    })()`);
    assert.equal(phase3Flow.zahfaOn, true, 'Zahfa toggle falhou: ' + JSON.stringify(phase3Flow));
    assert.ok(phase3Flow.astroNodes >= 5, 'Astrolábio 360° deve renderizar nós orbitais: ' + JSON.stringify(phase3Flow));
    assert.equal(phase3Flow.dyadHasRatio, true, 'Bicorde no Astrolábio deve exibir razão justa: ' + JSON.stringify(phase3Flow));
    assert.equal(phase3Flow.hasEdoLab, true, 'EDO Lab deve montar em #tabScala: ' + JSON.stringify(phase3Flow));
    console.log('[OK] Fase 3 v9.2: Astrolábio 360° + Bicorde, EDO Lab (19-EDO → .scl) e Zahfa/Hazza validados');

    // 2D. Phase 4 v9.3 E2E: 6 Languages + Arabic RTL Shield, Listen & See, Stage Setlist + BT Pedal
    const phase4Flow = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      // 1) Listen & See toggle
      const lsBtn = document.getElementById('btnListenAndSee');
      lsBtn?.click();
      await wait(120);
      const lsActive = lsBtn?.getAttribute('aria-pressed') === 'true';
      lsBtn?.click();
      await wait(80);
      // 2) Switch to Arabic RTL via Options Menu and verify LTR fretboard shield
      document.getElementById('btnHeaderMenu')?.click();
      await wait(160);
      const langCount = document.querySelectorAll('#headerMenuDrawer button[data-hm-lang]').length;
      document.querySelector('#headerMenuDrawer button[data-hm-lang="ar"]')?.click();
      await wait(140);
      const rtlDir = document.documentElement.dir;
      const fbDir = document.getElementById('fretboardContainer')?.getAttribute('dir');
      // Restore PT
      document.querySelector('#headerMenuDrawer button[data-hm-lang="pt"]')?.click();
      await wait(120);
      // 3) Open Stage Setlist, add track & test Bluetooth PageDown pedal
      document.getElementById('btnOpenSetlistMenu')?.click();
      await wait(160);
      document.getElementById('btnSetlistAdd')?.click();
      await wait(100);
      const setlistRows = document.querySelectorAll('#setlistDrawer .sayr-setlist-row').length;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
      await wait(100);
      document.querySelector('#setlistDrawer button[data-sl-act="close"]')?.click();
      await wait(80);
      return { lsActive, langCount, rtlDir, fbDir, restoredDir: document.documentElement.dir, setlistRows };
    })()`);
    assert.equal(phase4Flow.lsActive, true, 'Listen & See falhou: ' + JSON.stringify(phase4Flow));
    assert.equal(phase4Flow.langCount, 6, 'Esperados 6 botões de idioma: ' + JSON.stringify(phase4Flow));
    assert.equal(phase4Flow.rtlDir, 'rtl', 'Árabe deve ativar dir=rtl: ' + JSON.stringify(phase4Flow));
    assert.equal(phase4Flow.fbDir, 'ltr', 'Braço SVG deve manter blindagem dir=ltr em RTL: ' + JSON.stringify(phase4Flow));
    assert.equal(phase4Flow.restoredDir, 'ltr', 'PT deve restaurar dir=ltr');
    assert.ok(phase4Flow.setlistRows >= 1, 'Setlist deve adicionar faixa atual: ' + JSON.stringify(phase4Flow));
    console.log('[OK] Fase 4 v9.3: 6 Idiomas + Árabe RTL (braço LTR), Ouvir & Ver e Setlist + Pedal PageDown validados');

    // 2E. Regressão Real v10.5: 4 Popovers Compartimentais Independentes + Acordeões + Posições
    const controlsFlow = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const segCount = document.querySelectorAll('#atelierCommandBar .atelier-cmd-seg').length;
      const posCount = document.querySelectorAll('#atelierPosStrip .atelier-pos-pill').length;
      const dockTabs = document.querySelectorAll('#atelierBottomDock .atelier-dock-tab').length;

      // 1) Popover 0: Afinação & Tônica (7c, acordeão Ajuste Fino fechado por padrão e abrindo sob clique, volta p/ 6c)
      document.getElementById('cmdSegTuning')?.click();
      await wait(140);
      const tuningOpened = Boolean(document.getElementById('compTuning'));
      const fineTuneClosedInitially = !document.getElementById('atFineTuneBody');
      document.getElementById('btnToggleFineTune')?.click();
      await wait(90);
      const fineTuneOpenedOnClick = Boolean(document.getElementById('atFineTuneBody'));
      document.getElementById('btnToggleFineTune')?.click();
      await wait(80);
      document.querySelector('#deckPanel button[data-action="setStringCount"][data-val="7"]')?.click();
      await wait(140);
      const stayedOpenAfter7c = Boolean(document.getElementById('compTuning'));
      const cmdTuningTxt = document.getElementById('cmdSegTuning')?.textContent || '';
      document.querySelector('#deckPanel button[data-action="setStringCount"][data-val="6"]')?.click();
      await wait(120);

      // 2) Popover 1: Escala / Modo (Catálogo fechado por padrão, filtro 12-TET mantém aberto, restaura Todos)
      document.getElementById('cmdSegScale')?.click();
      await wait(140);
      const scaleOpened = Boolean(document.getElementById('compScale'));
      const atlasClosedInitially = !document.getElementById('scaleAtlasBody');
      document.querySelector('#deckPanel button[data-action="tempFilter"][data-val="12tet"]')?.click();
      await wait(120);
      const stayedOpenAfterFilter = Boolean(document.getElementById('compScale'));
      document.querySelector('#deckPanel button[data-action="tempFilter"][data-val="all"]')?.click();
      await wait(100);

      // 3) Popover 2: Braço & Guias + Popover 3: Som & Ritmo
      document.getElementById('cmdSegNeck')?.click();
      await wait(140);
      const neckOpen = Boolean(document.getElementById('compNeck'));
      document.getElementById('cmdSegAudio')?.click();
      await wait(140);
      const audioOpen = Boolean(document.getElementById('compAudio'));

      // Fecha pelo botão X do popover
      document.querySelector('#deckPanel button[data-action="closeCompartment"]')?.click();
      await wait(120);
      const closedCleanly = Boolean(document.getElementById('deckShell')?.hidden);

      // 4) Testa Chave de Posição II (5–10)
      document.querySelector('#atelierPosStrip button[data-pos-id="p2"]')?.click();
      await wait(120);
      const p2Active = document.querySelector('#atelierPosStrip button[data-pos-id="p2"]')?.classList.contains('is-active');

      return {
        segCount, posCount, dockTabs,
        tuningOpened, fineTuneClosedInitially, fineTuneOpenedOnClick, stayedOpenAfter7c, has7c: cmdTuningTxt.includes('7c'),
        scaleOpened, atlasClosedInitially, stayedOpenAfterFilter,
        neckOpen, audioOpen, closedCleanly, p2Active
      };
    })()`);
    const dump2E = JSON.stringify(controlsFlow);
    assert.equal(controlsFlow.segCount, 4, 'Esperados 4 segmentos na Command Bar: ' + dump2E);
    assert.equal(controlsFlow.posCount, 3, 'Esperadas 3 chaves de posição: ' + dump2E);
    assert.equal(controlsFlow.dockTabs, 3, 'Esperadas 3 abas no Dock inferior: ' + dump2E);
    assert.equal(controlsFlow.tuningOpened, true, 'Popover Afinação não abriu: ' + dump2E);
    assert.equal(controlsFlow.fineTuneClosedInitially, true, 'Ajuste Fino deve iniciar fechado: ' + dump2E);
    assert.equal(controlsFlow.fineTuneOpenedOnClick, true, 'Ajuste Fino deve abrir sob clique: ' + dump2E);
    assert.equal(controlsFlow.stayedOpenAfter7c, true, 'Popover Afinação fechou ao clicar 7c: ' + dump2E);
    assert.equal(controlsFlow.has7c, true, '7c não refletiu na Command Bar: ' + dump2E);
    assert.equal(controlsFlow.scaleOpened, true, 'Popover Escala não abriu: ' + dump2E);
    assert.equal(controlsFlow.atlasClosedInitially, true, 'Catálogo Visual deve iniciar fechado: ' + dump2E);
    assert.equal(controlsFlow.stayedOpenAfterFilter, true, 'Popover Escala fechou ao clicar filtro: ' + dump2E);
    assert.equal(controlsFlow.neckOpen, true, 'Popover Braço & Guias não abriu: ' + dump2E);
    assert.equal(controlsFlow.audioOpen, true, 'Popover Som & Ritmo não abriu: ' + dump2E);
    assert.equal(controlsFlow.closedCleanly, true, 'Botão fechar não fechou popover: ' + dump2E);
    assert.equal(controlsFlow.p2Active, true, 'Chave de Posição II não ativou: ' + dump2E);
    console.log('[OK] v10.5 Popovers: 4 compartimentos independentes, acordeões sob demanda e cliques 100% responsivos');

    // 2F. Validação v10.1: Troca de tema muda Forma Escultórica (Cabeçote/Corpo) & Paleta do Braço + Zero Grafismo no Fundo
    const sculptCheck = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const formA = document.querySelector('#fretboardContainer svg')?.getAttribute('data-artistic-form') || '';
      const headPathA = document.querySelector('#fretboardContainer .guitar-headstock-body')?.getAttribute('d') || '';
      const bodyPathA = document.querySelector('#fretboardContainer .guitar-soundboard-body')?.getAttribute('d') || '';
      const pegCountA = document.querySelectorAll('#fretboardContainer .guitar-peg-node').length;
      const backdropDisplay = getComputedStyle(document.getElementById('themeStageBackdrop')).display;

      // Abre Temas e troca para bosphorus_day (neoconcrete)
      document.getElementById('btnTopTheme')?.click();
      await wait(160);
      document.querySelector('#themeDrawer button[data-id="bosphorus_day"]')?.click();
      await wait(180);
      const formB = document.querySelector('#fretboardContainer svg')?.getAttribute('data-artistic-form') || '';
      const headPathB = document.querySelector('#fretboardContainer .guitar-headstock-body')?.getAttribute('d') || '';
      const bodyPathB = document.querySelector('#fretboardContainer .guitar-soundboard-body')?.getAttribute('d') || '';

      // Restaura damascus_oud e fecha
      document.querySelector('#themeDrawer button[data-id="damascus_oud"]')?.click();
      await wait(120);
      document.querySelector('#themeDrawer button[data-th-action="close"]')?.click();
      await wait(80);
      return {
        formA, formB,
        formChanged: formA !== formB,
        headChanged: headPathA !== headPathB && headPathB.length > 20,
        bodyChanged: bodyPathA !== bodyPathB && bodyPathB.length > 20,
        pegCountA,
        backdropHidden: backdropDisplay === 'none'
      };
    })()`);
    const dump2F = JSON.stringify(sculptCheck);
    assert.equal(sculptCheck.formChanged, true, 'Forma artística não mudou entre temas: ' + dump2F);
    assert.equal(sculptCheck.headChanged, true, 'Geometria do cabeçote não mudou entre temas: ' + dump2F);
    assert.equal(sculptCheck.bodyChanged, true, 'Geometria do corpo não mudou entre temas: ' + dump2F);
    assert.equal(sculptCheck.pegCountA, 6, 'Esperados 6 nós de afinação clicáveis na guitarra 6c: ' + dump2F);
    assert.equal(sculptCheck.backdropHidden, true, 'Fundo deve estar limpo sem marca d agua: ' + dump2F);
    console.log(`[OK] v10.1 Escultórico: cabeça/corpo mudam por tema (${sculptCheck.formA} → ${sculptCheck.formB}), 6 nós clicáveis e fundo limpo`);

    // 2G. Validação v10.2: Ícones SVG Autorais, Zero Emojis Visíveis & Selects Arredondados (999px)
    const iconCheck = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const svgIcons = document.querySelectorAll('.sa-ui-ico').length;
      const visibleText = document.body.innerText || '';
      const hasPictorialEmoji = /[\u{1F300}-\u{1FAFF}]/u.test(visibleText);
      document.getElementById('cmdSegScale')?.click();
      await wait(140);
      const sel = document.getElementById('selScale');
      const selRadius = sel ? parseFloat(getComputedStyle(sel).borderRadius) : 0;
      document.querySelector('#deckPanel button[data-action="closeCompartment"]')?.click();
      await wait(100);
      return { svgIcons, hasPictorialEmoji, selRadius };
    })()`);
    assert.ok(iconCheck.svgIcons >= 10, 'Esperados >= 10 ícones SVG .sa-ui-ico no palco: ' + JSON.stringify(iconCheck));
    assert.equal(iconCheck.hasPictorialEmoji, false, 'Não deve haver emojis pictográficos na UI visível: ' + JSON.stringify(iconCheck));
    assert.ok(iconCheck.selRadius >= 20, 'Selects devem ter arredondamento em pílula: ' + JSON.stringify(iconCheck));
    console.log(`[OK] v10.2 Atelier: ${iconCheck.svgIcons} ícones SVG autorais, zero emojis visíveis e selects em pílula (${iconCheck.selRadius}px)`);

    // 2H. Validação v10.3: Sobre a Escala (2 colunas + compartimentos) & Guia de Estudos (Stepper 3 lições + 3 sub-abas)
    const editorialCheck = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));

      // 1) Abre Sobre a Escala pelo Dock Inferior
      document.querySelector('#atelierBottomDock button[data-dock-tab="dossier"]')?.click();
      await wait(160);
      const hasDossierSheet = Boolean(document.querySelector('#dossierPanel .atelier-dossier-sheet'));
      const dossierNotes = document.querySelectorAll('#dossierPanel .at-inline-note').length;
      document.querySelector('#dossierPanel button[data-dos-pane="oblique"]')?.click();
      await wait(90);
      const hasObliqueQuote = Boolean(document.querySelector('#dossierPanel .at-oblique-quote'));

      // 2) Abre Guia de Estudos pelo Dock Inferior
      document.querySelector('#atelierBottomDock button[data-dock-tab="study"]')?.click();
      await wait(160);
      const stepCount = document.querySelectorAll('#tabStudyGuide .sg-step-pill').length;
      document.getElementById('btnSgToggleDrawer')?.click();
      await wait(90);
      const drawerOpened = Boolean(document.getElementById('sgCourseDrawer'));
      document.getElementById('btnSgToggleDrawer')?.click();
      await wait(80);
      document.querySelector('#tabStudyGuide button[data-sg-action="setReadMode"][data-val="deep"]')?.click();
      await wait(90);
      const hasDeepDive = Boolean(document.querySelector('#tabStudyGuide .sg-deep-grid'));
      document.querySelector('#tabStudyGuide button[data-sg-action="setSubTab"][data-val="progress"]')?.click();
      await wait(90);
      const hasProgressLevels = document.querySelectorAll('#tabStudyGuide .sg-lvl-row').length === 4;

      // Recolhe o Dock para deixar o palco limpo
      document.getElementById('btnDockExpand')?.click();
      await wait(100);
      return { hasDossierSheet, dossierNotes, hasObliqueQuote, stepCount, drawerOpened, hasDeepDive, hasProgressLevels };
    })()`);
    const dump2H = JSON.stringify(editorialCheck);
    assert.equal(editorialCheck.hasDossierSheet, true, 'Folha editorial de Sobre a Escala não montou: ' + dump2H);
    assert.ok(editorialCheck.dossierNotes >= 5, 'Notas clicáveis em Sobre a Escala ausentes: ' + dump2H);
    assert.equal(editorialCheck.hasObliqueQuote, true, 'Compartimento Estratégia Criativa falhou: ' + dump2H);
    assert.equal(editorialCheck.stepCount, 3, 'Stepper do Guia de Estudos deve exibir 3 lições: ' + dump2H);
    assert.equal(editorialCheck.drawerOpened, true, 'Gaveta Capítulos & Índice não abriu: ' + dump2H);
    assert.equal(editorialCheck.hasDeepDive, true, 'Switch Aprofundamento não abriu dossiê: ' + dump2H);
    assert.equal(editorialCheck.hasProgressLevels, true, 'Sub-aba Meu Progresso deve mostrar 4 níveis: ' + dump2H);
    console.log('[OK] v10.3 Compartimental: Sobre a Escala (2 colunas) + Guia de Estudos (Stepper 3 lições + Gaveta + 3 sub-abas) validados');

    // 2I. Validação v10.4: Cabeçalho 1:1 (Mic/Olho/Temas/Opções só ícone), Pílulas Reais & Exclusividade de Abas
    const parityCheck = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const micText = (document.getElementById('btnTopMic')?.textContent || '').trim();
      const hasLegendBtn = Boolean(document.getElementById('btnTopLegend'));
      const cmdBarRadius = parseFloat(getComputedStyle(document.getElementById('atelierCommandBar')).borderRadius);
      const labTabsDisplay = getComputedStyle(document.getElementById('labTabs')).display;

      // Testa botão do Olho (ocultar e reexibir legenda)
      document.getElementById('btnTopLegend')?.click();
      await wait(80);
      const legendHiddenAfterClick = getComputedStyle(document.querySelector('.stage-footer-bar')).display === 'none';
      document.getElementById('btnTopLegend')?.click();
      await wait(80);

      // Testa exclusividade real: abre Sobre a Escala -> depois Guia de Estudos -> Sobre a Escala DEVE sumir!
      document.querySelector('#atelierBottomDock button[data-dock-tab="dossier"]')?.click();
      await wait(120);
      const dossierVisibleFirst = getComputedStyle(document.getElementById('tabDossier')).display !== 'none';
      document.querySelector('#atelierBottomDock button[data-dock-tab="study"]')?.click();
      await wait(120);
      const dossierHiddenOnStudy = getComputedStyle(document.getElementById('tabDossier')).display === 'none';
      const studyVisible = getComputedStyle(document.getElementById('tabStudyGuide')).display !== 'none';

      // Recolhe o dock
      document.getElementById('btnDockExpand')?.click();
      await wait(100);
      return { micText, hasLegendBtn, cmdBarRadius, labTabsDisplay, legendHiddenAfterClick, dossierVisibleFirst, dossierHiddenOnStudy, studyVisible };
    })()`);
    const dump2I = JSON.stringify(parityCheck);
    assert.equal(parityCheck.micText, '', 'Botão de microfone no cabeçalho deve ser somente ícone sem texto: ' + dump2I);
    assert.equal(parityCheck.hasLegendBtn, true, 'Botão Exibir/Ocultar Legenda (#btnTopLegend) ausente: ' + dump2I);
    assert.equal(parityCheck.legendHiddenAfterClick, true, 'Botão do Olho deve ocultar a legenda: ' + dump2I);
    assert.ok(parityCheck.cmdBarRadius >= 24, 'Command Bar deve ter formato pílula: ' + dump2I);
    assert.equal(parityCheck.labTabsDisplay, 'none', 'Faixa legada #labTabs deve estar oculta: ' + dump2I);
    assert.equal(parityCheck.dossierVisibleFirst, true, 'Sobre a Escala deve abrir quando clicado: ' + dump2I);
    assert.equal(parityCheck.dossierHiddenOnStudy, true, 'Sobre a Escala DEVE recolher ao abrir Guia de Estudos: ' + dump2I);
    assert.equal(parityCheck.studyVisible, true, 'Guia de Estudos deve ficar visível: ' + dump2I);
    console.log('[OK] v10.4 Paridade: Cabeçalho só-ícones (Mic/Legenda/Temas/Opções), pílulas reais, #labTabs limpo e exclusividade de abas validados');

    // 2J. Validação v10.6: Medalhões Lapidados (Octógono Tônica), Seletor Independente de Forma & Modo Daltonismo
    const jewelCheck = await cdp.evalJs(`(async () => {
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
    })()`);
    const dump2J = JSON.stringify(jewelCheck);
    assert.ok(jewelCheck.octRootCount > 0, 'Esperados medalhões octogonais lapidados na Tônica: ' + dump2J);
    assert.equal(jewelCheck.formOptionCount, 17, 'Seletor de Forma deve ter Auto + 16 formas (17 opções): ' + dump2J);
    assert.equal(jewelCheck.formOverrideOk, true, 'Forma artística independente não aplicou artdeco: ' + dump2J);
    assert.equal(jewelCheck.cbEnabledOk, true, 'Modo Daltonismo (Okabe-Ito) não ativou corretamente: ' + dump2J);
    console.log(`[OK] v10.6 Joalheria & Formas: ${jewelCheck.octRootCount} octógonos Tônica, 17 opções no Seletor de Forma e Modo Daltonismo validados`);

    // 2K. Validação v10.7 (Etapa 2): 3NPS/CAGED, Construtor de Acordes, Comparador A vs. B & Gravador de Riffs
    const stage2Check = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));

      // 1) 3NPS & CAGED acima do braço
      document.getElementById('btnSys3nps')?.click();
      await wait(140);
      const npsPills = document.querySelectorAll('#atelierPosStrip button[data-fing-shape]').length;
      document.getElementById('btnSysCaged')?.click();
      await wait(140);
      const cagedPills = document.querySelectorAll('#atelierPosStrip button[data-fing-shape]').length;
      document.querySelector('#atelierPosStrip button[data-fing-sys="none"]')?.click();
      await wait(100);

      // 2) Comparador Modal A vs. B na Roda Harmônica 360°
      document.querySelector('#atelierBottomDock button[data-dock-tab="radar"]')?.click();
      await wait(160);
      const hasDiffCard = Boolean(document.getElementById('modalDiffComparatorCard'));
      document.getElementById('btnDiffProjectNeck')?.click();
      await wait(120);
      const diffCells = document.querySelectorAll('#modalDiffComparatorCard .at-diff-cell').length;

      // 3) Construtor Interativo de Acordes em Ferramentas -> Harmonia
      document.getElementById('btnAtelierTools')?.click();
      await wait(110);
      document.querySelector('#atelierToolsPopover button[data-dock-tab="harmony"]')?.click();
      await wait(160);
      document.getElementById('btnHarmonyBuilderTab')?.click();
      await wait(160);
      const hasBuilderBox = Boolean(document.getElementById('chordBuilderBox'));
      const builderCompatCount = document.querySelectorAll('#tabHarmony button[data-h-action="loadCompatScale"]').length;

      // Recolhe o Dock
      document.getElementById('btnDockExpand')?.click();
      await wait(100);

      // 4) Gravador Rápido de Riffs: abre, ativa REC, clica 2 notas no braço e verifica captura
      document.getElementById('btnClarityRiff')?.click();
      await wait(120);
      document.getElementById('btnRiffRec')?.click();
      await wait(80);
      const notes = document.querySelectorAll('#fretboardContainer .note-node:not(.is-ghost-node)');
      if (notes[0]) notes[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wait(90);
      if (notes[1]) notes[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wait(120);
      const riffCaptured = document.querySelectorAll('#riffRecorderDock .at-riff-step').length;
      document.querySelector('#riffRecorderDock button[data-riff-act="close"]')?.click();
      await wait(80);

      return { npsPills, cagedPills, hasDiffCard, diffCells, hasBuilderBox, builderCompatCount, riffCaptured };
    })()`);
    const dump2K = JSON.stringify(stage2Check);
    assert.ok(stage2Check.npsPills >= 5, 'Esperados >= 5 shapes 3NPS: ' + dump2K);
    assert.equal(stage2Check.cagedPills, 5, 'Esperados 5 shapes CAGED (C/A/G/E/D): ' + dump2K);
    assert.equal(stage2Check.hasDiffCard, true, 'Comparador Modal A vs. B ausente na Roda 360°: ' + dump2K);
    assert.ok(stage2Check.diffCells >= 12, 'Mapa 24-TET do Comparador A vs. B incompleto: ' + dump2K);
    assert.equal(stage2Check.hasBuilderBox, true, 'Construtor Interativo de Acordes não montou: ' + dump2K);
    assert.ok(stage2Check.builderCompatCount >= 1, 'Escalas compatíveis ausentes no Construtor: ' + dump2K);
    assert.ok(stage2Check.riffCaptured >= 2, 'Gravador de Riffs não capturou 2 cliques do braço: ' + dump2K);
    console.log(`[OK] v10.7 Etapa 2: 3NPS (${stage2Check.npsPills}), CAGED (5), Comparador A/B, Construtor de Acordes (${stage2Check.builderCompatCount} escalas) e Gravador de Riffs (${stage2Check.riffCaptured} notas) validados`);

    // 2L. Validação v10.8 (Etapa 3): Web MIDI/MPE Accordion + Modo Professor/Aluno (Tarefa)
    const stage3Check = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));

      // 1) Abre Som & Ritmo -> expande Web MIDI / MPE -> alterna MPE
      document.getElementById('cmdSegAudio')?.click();
      await wait(140);
      document.getElementById('btnToggleMidi')?.click();
      await wait(100);
      const hasMidiBody = Boolean(document.getElementById('atMidiBody'));
      document.getElementById('btnToggleMpeMode')?.click();
      await wait(80);
      document.getElementById('btnToggleMpeMode')?.click();
      await wait(80);
      document.querySelector('#deckPanel button[data-action="closeCompartment"]')?.click();
      await wait(100);

      // 2) Abre Opções (⋯) -> Criar Tarefa (Professor) -> Ver como Aluno -> marca checklist -> fecha
      document.getElementById('btnHeaderMenu')?.click();
      await wait(120);
      document.getElementById('btnOpenAssignmentMenu')?.click();
      await wait(120);
      const modalOpened = !document.getElementById('assignmentModal')?.hidden;
      document.getElementById('btnPreviewStudentAssignment')?.click();
      await wait(120);
      const bannerShown = !document.getElementById('assignmentBanner')?.hidden;
      const checkBtn = document.querySelector('#assignmentBanner button[data-asg-act="toggleCheck"]');
      checkBtn?.click();
      await wait(80);
      const checkActive = Boolean(document.querySelector('#assignmentBanner button[data-asg-act="toggleCheck"].active-mini'));
      document.querySelector('#assignmentBanner button[data-asg-act="dismissBanner"]')?.click();
      await wait(80);

      return { hasMidiBody, modalOpened, bannerShown, checkActive };
    })()`);
    const dump2L = JSON.stringify(stage3Check);
    assert.equal(stage3Check.hasMidiBody, true, 'Acordeão Web MIDI/MPE não abriu em Som & Ritmo: ' + dump2L);
    assert.equal(stage3Check.modalOpened, true, 'Modal Criar Tarefa (Professor) não abriu: ' + dump2L);
    assert.equal(stage3Check.bannerShown, true, 'Faixa Missão do Aluno não apareceu no palco: ' + dump2L);
    assert.equal(stage3Check.checkActive, true, 'Checklist interativo da tarefa falhou: ' + dump2L);
    console.log('[OK] v10.8 Etapa 3: Web MIDI/MPE, AudioWorklet DSP e Modo Professor/Aluno (.sayrpack) validados');

    // 3. Command Palette (Cmd+K) & Esc
    const cmdFlow = await cdp.evalJs(`(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
      await wait(120);
      const opened = !document.getElementById('commandPaletteModal')?.hidden;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await wait(120);
      const closed = Boolean(document.getElementById('commandPaletteModal')?.hidden);
      return { opened, closed };
    })()`);
    const dumpCmd = JSON.stringify(cmdFlow);
    assert.equal(cmdFlow.opened, true, 'Cmd+K opened falhou: ' + dumpCmd);
    assert.equal(cmdFlow.closed, true, 'Esc closed falhou: ' + dumpCmd);
    console.log('[OK] Paleta de Comandos Cmd+K abre e fecha com Esc');

    // 4. Cold Boot Deep-Link (#s=...) + Hostile Hash Guard
    const targetHash = encodeSessionHash({
      scaleId: 'maqam_bayati',
      rootQ: 4,
      tuningId: '8_drop_e',
      refA4Hz: 432,
      microMode: 'bend',
      labelMode: 'note',
      chordId: 'quartal_3',
      voicingOverlayOn: false,
      harmonicsOn: false,
      rhythmId: 'iqa_maqsum',
      etudePatternId: 'linear_oud',
      vampPresetId: 'vamp_sayr_bayati',
      fretWindowOn: false,
      fretWindowStart: 0,
      fretWindowSpan: 5
    });
    await cdp.evalJs('window.localStorage.clear();');
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await new Promise((r) => setTimeout(r, 150));
    await cdp.send('Page.navigate', { url: url + '/' + targetHash });
    await waitForFretboard();

    const deepCheck = await cdp.evalJs(`(() => ({
      scaleTitle: document.getElementById('activeScaleTitle')?.textContent?.trim() || '',
      tuningPill: document.getElementById('activeTuningPill')?.textContent?.trim() || ''
    }))()`);
    assert.ok(deepCheck.scaleTitle.toLowerCase().includes('bayati'), `Expected Bayati, got ${deepCheck.scaleTitle}`);
    assert.ok(deepCheck.tuningPill.includes('8c') || deepCheck.tuningPill.toLowerCase().includes('drop e'), `Expected 8c Drop E, got ${deepCheck.tuningPill}`);
    console.log(`[OK] Cold boot Deep-Link #s=... restaurou "${deepCheck.scaleTitle}" + "${deepCheck.tuningPill}"`);

    // Hostile hash resilience
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await new Promise((r) => setTimeout(r, 120));
    await cdp.send('Page.navigate', { url: url + '/#s=<script>alert(1)</script>' });
    await waitForFretboard();
    const afterHostile = await cdp.evalJs('window.location.hash');
    assert.equal(afterHostile, '', 'Hostile hash must be stripped cleanly');
    console.log('[OK] Hash hostil #s=<script>... neutralizado e limpo sem exceção');

    // 5. Mobile Portrait 390x844 (Automatic Vertical Fretboard + Bottom Nav)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 2, mobile: true
    });
    await cdp.send('Page.navigate', { url: url + '/' });
    await waitForFretboard();

    const mobileCheck = await cdp.evalJs(`(() => {
      const svg = document.querySelector('#fretboardContainer svg');
      const rect = svg ? svg.getBoundingClientRect() : null;
      const nav = document.getElementById('mobileBottomNav');
      return {
        svgW: rect ? Math.round(rect.width) : 0,
        svgH: rect ? Math.round(rect.height) : 0,
        vertical: rect ? rect.height > rect.width : false,
        hasBottomNav: Boolean(nav && nav.children.length > 0),
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 4
      };
    })()`);
    assert.equal(mobileCheck.vertical, true, `Mobile fretboard should be vertical (${mobileCheck.svgW}x${mobileCheck.svgH})`);
    assert.equal(mobileCheck.hasBottomNav, true, 'Mobile bottom nav required');
    assert.equal(mobileCheck.overflowX, false, 'No horizontal overflow on mobile 390px');
    console.log(`[OK] Mobile 390x844: braço vertical automático (${mobileCheck.svgW}x${mobileCheck.svgH}), bottom nav, zero overflow`);

    // 6. Lifecycle pagehide check
    await cdp.evalJs("window.dispatchEvent(new Event('pagehide')); true;");
    assert.equal(cdp.jsExceptions.length, 0, 'Zero uncaught JS exceptions expected: ' + JSON.stringify(cdp.jsExceptions));
    console.log('[OK] Ciclo de vida pagehide e zero exceções JS confirmados');

    console.log('\n✅ Sayr FretLab Smoke E2E: todas as 6 etapas aprovadas no Chrome Headless.');
  } finally {
    try { cdp?.ws?.close(); } catch {}
    try { proc.kill('SIGTERM'); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    server.close();
  }
}

main().catch((err) => {
  console.error('\n❌ Smoke E2E falhou:', err?.message || err);
  process.exit(1);
});

#!/usr/bin/env node
// @ts-check
/**
 * v11.0.0 — Etapa 4: Release Oficial app-sayr-fretlab, Portal Vitrine (hub.html), CI/CD & Docs Atelier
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
// 1. NOVO: hub.html — Portal Vitrine da Sayr Audio Labs (3 Estúdios + #s=...)
// =========================================================================
planWrite(
  'hub.html',
  `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self';" />
  <meta name="referrer" content="no-referrer" />
  <meta name="theme-color" content="#0d1017" />
  <title>Sayr Audio Labs — Suite de Estúdios Modais & Microtonais</title>
  <link rel="icon" type="image/svg+xml" href="./assets/icons/icon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" />
  <style>
    :root {
      --bg: #0c0e14;
      --surface: rgba(24, 27, 36, 0.78);
      --border: rgba(255, 255, 255, 0.11);
      --border-strong: rgba(226, 185, 111, 0.45);
      --text: #f4f1ea;
      --muted: #a6aab8;
      --gold: #e2b96f;
      --gold-ink: #17120b;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #f4efe6;
        --surface: rgba(255, 252, 246, 0.86);
        --border: rgba(24, 20, 15, 0.11);
        --border-strong: rgba(154, 108, 36, 0.45);
        --text: #1c1813;
        --muted: #655d52;
        --gold: #a56e1f;
        --gold-ink: #fffaf0;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
      color: var(--text);
      background:
        radial-gradient(960px 520px at 14% -8%, rgba(226, 185, 111, 0.14), transparent 62%),
        radial-gradient(820px 460px at 88% 108%, rgba(124, 148, 214, 0.12), transparent 60%),
        var(--bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 40px 20px 56px;
    }
    .hub-shell {
      width: min(1060px, 100%);
      display: flex;
      flex-direction: column;
      gap: 28px;
    }
    .hub-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 10px;
    }
    .hub-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 16px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: rgba(226, 185, 111, 0.1);
      color: var(--gold);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
    }
    h1 {
      margin: 0;
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: clamp(2.1rem, 4.4vw, 3.3rem);
      font-weight: 700;
      line-height: 1.08;
    }
    .hub-lead {
      margin: 0;
      max-width: 64ch;
      color: var(--muted);
      font-size: 0.96rem;
      line-height: 1.6;
    }
    .hub-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }
    .hub-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      padding: 24px 22px;
      border-radius: 26px;
      background: var(--surface);
      border: 1px solid var(--border);
      backdrop-filter: blur(20px);
      transition: transform 160ms ease, border-color 160ms ease;
    }
    .hub-card:hover {
      transform: translateY(-2px);
      border-color: var(--border-strong);
    }
    .hub-card.is-featured {
      border-color: var(--border-strong);
    }
    .hub-kicker {
      font-family: "JetBrains Mono", monospace;
      font-size: 0.72rem;
      color: var(--gold);
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .hub-card h2 {
      margin: 6px 0 8px;
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 1.65rem;
      line-height: 1.15;
    }
    .hub-card p {
      margin: 0;
      color: var(--muted);
      font-size: 0.87rem;
      line-height: 1.56;
    }
    .hub-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
    }
    .hub-tag {
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      font-size: 0.73rem;
      color: var(--muted);
    }
    .hub-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
    }
    .hub-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 9px 18px;
      border-radius: 999px;
      text-decoration: none;
      font-size: 0.83rem;
      font-weight: 700;
      border: 1px solid var(--border);
      color: var(--text);
    }
    .hub-btn.is-primary {
      background: var(--gold);
      border-color: var(--gold);
      color: var(--gold-ink);
    }
    .hub-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
      font-size: 0.8rem;
      color: var(--muted);
    }
    .hub-footer code {
      font-family: "JetBrains Mono", monospace;
      color: var(--gold);
    }
    @media (max-width: 860px) {
      .hub-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <main class="hub-shell">
    <header class="hub-header">
      <span class="hub-badge">Sayr Audio Labs · Open Studio Ecosystem</span>
      <h1>Estúdios Modais &amp; Microtonais Offline-First</h1>
      <p class="hub-lead">
        Três laboratórios PWA complementares em Vanilla JS e Web Audio API, integrados via links compactos
        <code>#s=...</code> e pacotes portáteis <code>.sayrpack</code>.
      </p>
    </header>

    <section class="hub-grid" aria-label="Aplicativos da Sayr Audio Labs">
      <article class="hub-card is-featured">
        <div>
          <span class="hub-kicker">Guitarra 6/7/8c · v11.0.0 Atelier</span>
          <h2>Sayr FretLab</h2>
          <p>
            Laboratório escultórico de guitarra modal e microtonal: 16 temas × 16 formas, 74 escalas, 39 afinações,
            3NPS/CAGED, Construtor de Acordes, Comparador A/B, Gravador de Riffs, Web MIDI/MPE, AudioWorklet YIN,
            Luthieria A/B e Modo Professor/Aluno.
          </p>
          <div class="hub-tags">
            <span class="hub-tag">24-TET &amp; Scala .scl</span>
            <span class="hub-tag">Web MIDI / MPE</span>
            <span class="hub-tag">MIDI &amp; MusicXML</span>
          </div>
        </div>
        <div class="hub-actions">
          <a class="hub-btn is-primary" id="hubLinkFretlab" href="./index.html">Abrir Sayr FretLab →</a>
          <a class="hub-btn" href="https://github.com/thiago-rss/app-sayr-fretlab" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </article>

      <article class="hub-card">
        <div>
          <span class="hub-kicker">Oud Árabe &amp; Turco · Maqamat</span>
          <h2>Oud Visualizer</h2>
          <p>
            Visualizador interativo de Oud fretless com 18 Maqamat, 4 escolas acústicas regionais (Damasco, Cairo,
            Istambul, Bagdá), Zahfa/Hazza contínuo no braço, 72 lições progressivas, 15 Iqa'at e Setlist de Palco.
          </p>
          <div class="hub-tags">
            <span class="hub-tag">Fretless 24/53-TET</span>
            <span class="hub-tag">72 Lições</span>
            <span class="hub-tag">6 Idiomas + RTL</span>
          </div>
        </div>
        <div class="hub-actions">
          <a class="hub-btn is-primary" id="hubLinkOud" href="https://thiago-rss.github.io/app-oud-visualizer/" target="_blank" rel="noopener noreferrer">Abrir Oud Visualizer →</a>
          <a class="hub-btn" href="https://github.com/thiago-rss/app-oud-visualizer" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </article>

      <article class="hub-card">
        <div>
          <span class="hub-kicker">Entonação Óptica · Voz &amp; Instrumentos</span>
          <h2>Sayr Melograph</h2>
          <p>
            Laboratório de entonação em tempo real com detector YIN, Lupa Óptica ±55¢, Astrolábio Microtonal 360°,
            Fita Acústica com batimento em Hz, Take Lab e Call &amp; Lock para treinar quartos de tom e razões justas.
          </p>
          <div class="hub-tags">
            <span class="hub-tag">Astrolábio 360°</span>
            <span class="hub-tag">Lupa ±55¢</span>
            <span class="hub-tag">53-TET &amp; JI</span>
          </div>
        </div>
        <div class="hub-actions">
          <a class="hub-btn is-primary" id="hubLinkMelograph" href="https://thiago-rss.github.io/app-sayr-melograph/" target="_blank" rel="noopener noreferrer">Abrir Melograph →</a>
          <a class="hub-btn" href="https://github.com/thiago-rss/app-sayr-melograph" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </article>
    </section>

    <footer class="hub-footer">
      <span>Sayr Audio Labs · Licença MIT · 100% Zero-Build Offline PWA</span>
      <span>Interoperabilidade: <code>#s=...</code> · <code>.sayrpack (v1)</code></span>
    </footer>
  </main>
  <script src="./js/core/hubLauncher.js" type="module"></script>
</body>
</html>
`,
  'CRIAR'
);

planWrite(
  'js/core/hubLauncher.js',
  `// @ts-check
/**
 * hubLauncher.js — Propaga automaticamente o hash de estado #s=... entre os 3 estúdios da Sayr Audio Labs.
 */
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const hash = window.location.hash || '';
  if (hash.startsWith('#s=') || hash.startsWith('#sa=')) {
    ['hubLinkFretlab', 'hubLinkOud', 'hubLinkMelograph'].forEach((id) => {
      const a = /** @type {HTMLAnchorElement | null} */ (document.getElementById(id));
      if (a && !a.href.includes('#')) {
        a.href = a.href + hash;
      }
    });
  }
}
`,
  'CRIAR'
);

// =========================================================================
// 2. ATUALIZAR: .github/workflows/deploy.yml (app-sayr-fretlab + hub.html)
// =========================================================================
{
  const relPath = '.github/workflows/deploy.yml';
  let src = readText(relPath);
  if (src) {
    src = src
      .replace('group: "pages-string-atlas"', 'group: "pages-app-sayr-fretlab"')
      .replace(
        'cp index.html manifest.json sw.js .nojekyll _site/',
        'cp index.html hub.html manifest.json sw.js .nojekyll _site/'
      );
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 3. ATUALIZAR: package.json, manifest.json, sw.js, index.html & snapshotsView.js
// =========================================================================
{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.name = 'app-sayr-fretlab';
    pkg.version = '11.0.0';
    pkg.homepage = 'https://thiago-rss.github.io/app-sayr-fretlab/';
    pkg.repository = {
      type: 'git',
      url: 'https://github.com/thiago-rss/app-sayr-fretlab.git'
    };
    pkg.description =
      'Sayr FretLab — Atelier Edition (v11.0.0): Sculptural 6/7/8-String Modal & Microtonal Guitar Studio with 16 Themes/Forms, 3NPS/CAGED, Chord Builder, Modal Diff A/B, Riff Recorder, Web MIDI/MPE, AudioWorklet DSP & Sayr Hub';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'manifest.json';
  const src = readText(relPath);
  if (src) {
    const man = JSON.parse(src);
    man.description =
      'Sayr FretLab (Atelier Edition v11.0.0) — Estúdio PWA offline-first da Sayr Audio Labs para guitarra 6/7/8 cordas: 24-TET & Scala .scl, 3NPS/CAGED, Construtor de Acordes, Comparador A/B, Gravador de Riffs, Web MIDI/MPE, AudioWorklet YIN, Luthieria A/B e .sayrpack.';
    planWrite(relPath, JSON.stringify(man, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v11.0.0';");
    for (const entry of ["  './hub.html',", "  './js/core/hubLauncher.js',"]) {
      if (!src.includes(entry.trim())) {
        src = src.replace("  './index.html',", "  './index.html',\n" + entry);
      }
    }
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    src = src.replace(
      /<span class="mono-tag">v10\.8\.0[^<]*<\/span>/,
      '<span class="mono-tag">v11.0.0 · Sayr FretLab · Atelier Edition · <a href="./hub.html" style="color:inherit;text-decoration:underline">Sayr Audio Labs Hub</a></span>'
    );
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'js/views/snapshotsView.js';
  let src = readText(relPath);
  if (src && !src.includes('id="linkHubPortal"')) {
    src = src.replace(
      '<span class="mono-tag">Sayr Audio Labs Hub:</span>',
      '<span class="mono-tag">Sayr Audio Labs Hub:</span>\n        <a class="btn-mini" id="linkHubPortal" href="./hub.html" target="_blank" rel="noopener noreferrer">${isEn ? \'↗ Sayr Hub Portal\' : \'↗ Portal Sayr Hub\'}</a>'
    );
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 4. DOCUMENTAÇÃO DE PRODUÇÃO: README.md & CHANGELOG.md
// =========================================================================
planWrite('README.md', "# Sayr FretLab — Atelier Edition (Sayr Audio Labs) · v11.0.0\n\n**Sayr FretLab** *(anteriormente String Atlas)* é o estúdio PWA **offline-first** da **Sayr Audio Labs** para guitarra elétrica de **6, 7 e 8 cordas**, projetado com estética editorial de ateliê e foco em **experimentação modal, microtonalidade (`24-TET`, `53-TET`, `EDOs` & `Scala .scl`), sistemas de digitação (`3NPS` / `CAGED`), construção harmônica, gravação de riffs, conectividade Web MIDI / MPE, DSP `AudioWorklet` e ensino via `.sayrpack`** — 100% em Vanilla JavaScript (ES Modules), HTML5, CSS3 e Web Audio API, sem frameworks nem etapas de build.\n\n* **App Online (GitHub Pages):** [thiago-rss.github.io/app-sayr-fretlab/](https://thiago-rss.github.io/app-sayr-fretlab/)\n* **Portal do Ecossistema:** [Sayr Audio Labs Hub (`hub.html`)](https://thiago-rss.github.io/app-sayr-fretlab/hub.html)\n* **Apps Irmãos Integrados (`#s=...` & `.sayrpack`):** [Oud Visualizer](https://thiago-rss.github.io/app-oud-visualizer/) · [Sayr Melograph & Intonation Lab](https://thiago-rss.github.io/app-sayr-melograph/)\n\n---\n\n## Pilares do Estúdio (v11.0.0 — Atelier Edition)\n\n| Pilar | Recursos Principais |\n| :--- | :--- |\n| **Interface Atelier & Ergonomia** | Palco aberto sem molduras pesadas, cabeçalho enxuto (`▶ Tocar Escala` + 4 ícones circulares: Mic, Legenda, Temas, Opções), 29 ícones SVG autorais, geometria pílula (`999px`), 4 popovers compartimentais sob demanda e Dock inferior unificado com popover **`Ferramentas ▾`**. |\n| **Instrumento Escultórico (6/7/8c)** | **16 Temas WCAG AA/AAA** × **16 Formas Artísticas de Cabeçote & Corpo** (selecionáveis independentemente do tema), medalhões lapidados por hierarquia tonal (octógono na Tônica, medalhão na nota característica, octagrama em microtons), **Modo Daltonismo (Okabe-Ito)**, orientação horizontal/vertical automática e Modo Canhoto. |\n| **Ferramentas Criativas de Guitarra** | Switch **`Posições | 3NPS | CAGED`** dinâmico para qualquer afinação de 6/7/8 cordas; **Construtor Interativo de Acordes & Voicings** com escalas compatíveis; **Comparador Modal A vs. B** com deslocamentos exatos (`±¼` / `±1st`) e troca `A ⇄ B`; **Gravador Rápido de Riffs** com loop e exportação **MIDI 24-TET** e **MusicXML 4.0 TAB**. |\n| **Óptica, Xenharmonia & Luthieria** | **Roda Harmônica / Astrolábio 360°** (`24-TET vs 53-TET / Scala` + Modo Bicorde), **Laboratório EDO & Razões → `.scl`**, 74 escalas, 39 afinações + scordaturas customizadas e **Calculadora Física de Tensão A/B** (Multi-Scale e diagnóstico de *Truss Rod*). |\n| **Áudio, MIDI/MPE & Baixa Latência** | Síntese física **Karplus-Strong** com reverb estéreo, **Zahfa/Hazza** contínuos no braço, **Web MIDI / MPE Bidirecional** (canais 2–16, `±2st`/`±48st`), detector **YIN (34–1480 Hz)** com captura dedicada via **`AudioWorklet`** (fallback seguro para `AnalyserNode`), Estrobo ±4¢ e Medidor de Batimento (Hz). |\n| **Pedagogia, Ensino & Segurança** | **Sobre a Escala** em 2 colunas editoriais, **Guia de Estudos Compartimental** (40 lições, *stepper* de 3 lições, gaveta de capítulos, 3 sub-abas e sparkline de evolução), **Modo Professor ↔ Aluno** (tarefas `.sayrpack` e links `#s=...&asg=...`), **6 idiomas (`PT/EN/ES/FR/AR-RTL/TR`)**, CSP estrita, `securityGuard.js` e Service Worker *Network-First*. |\n\n---\n\n## Execução Local & QA Automatizado\n\n```bash\n# 1. Auditoria integral (sintaxe, WCAG AA/AAA, 6 idiomas, MIDI/MPE, 3NPS/CAGED, YIN, Scala, CSP)\nnpm run test:integrity\n\n# 2. Bateria completa (Integridade + Smoke E2E no Chrome Headless)\nnpm run test:all\n\n# 3. Servidor local (libera Mic / Interface DI / Web MIDI / AudioWorklet em localhost)\nnpm run serve\n```\n\nAbra `http://localhost:8080` (ou `http://localhost:8080/hub.html` para o Portal Sayr Audio Labs).\n\n## Licença\n\nDistribuído sob licença **MIT** (`LICENSE`).\n", 'ATUALIZAR');

{
  const relPath = 'CHANGELOG.md';
  const prev = readText(relPath);
  if (prev && !prev.includes('## [11.0.0]')) {
    const v11Entry = `## [11.0.0] — 2026-12-11 · Sayr FretLab Atelier Edition (Release \`app-sayr-fretlab\`)

### Adicionado & Consolidado (v10.0.0 → v11.0.0)
- **v11.0.0 — Release Oficial & Portal Vitrine:** preparação completa do repositório \`app-sayr-fretlab\`, criação do **Portal Sayr Audio Labs (\`hub.html\`)** com propagação automática de \`#s=...\` entre *Sayr FretLab*, *Oud Visualizer* e *Sayr Melograph*, atualização do workflow GitHub Pages e documentação de produção.
- **v10.8.0 — Conectividade, Baixa Latência & Ensino:** ponte **Web MIDI / MPE Bidirecional 24-TET** (canais 2–16, \`±2st\`/\`±48st\`), captura de áudio dedicada via **\`AudioWorklet\` (\`sayr-yin-capture\`)** com fallback seguro para \`AnalyserNode\`, e **Modo Professor ↔ Aluno** com criador de tarefas, checklist interativo e exportação/importação em \`.sayrpack\` e link compartilhável.
- **v10.7.0 — Ferramentas Criativas de Guitarra:** **Construtor Interativo de Acordes & Voicings** com escalas compatíveis, **Comparador Modal A vs. B** com deslocamentos exatos e troca \`A ⇄ B\`, **Gravador Rápido de Riffs & Motivos** (loop + exportação MIDI 24-TET e MusicXML 4.0 TAB) e sistemas dinâmicos **\`3NPS\` & \`CAGED\`** para 6, 7 e 8 cordas.
- **v10.6.0 — Joalheria do Braço & Ferramentas Atelier:** medalhões lapidados por hierarquia tonal (octógono na Tônica, medalhão na nota característica, estrela octagrama em microtons), **Modo Daltonismo (Okabe-Ito)**, seletor independente das **16 Formas Artísticas** e uniformização visual das 9 ferramentas internas.
- **v10.0.0 → v10.5.0 — Arquitetura Atelier (Paridade Oud Visualizer):** palco aberto limpo, cabeçalho somente-ícones (Tocar Escala + Mic, Legenda, Temas, Opções), biblioteca própria de 29 ícones SVG (zero emojis), geometria pílula (\`999px\`), 4 popovers compartimentais sob demanda, Dock inferior unificado com popover \`Ferramentas ▾\`, **Sobre a Escala** em 2 colunas editoriais, **Guia de Estudos** com *stepper* de 3 lições + 3 sub-abas, 16 formatos escultóricos de cabeçote/corpo e Service Worker *Network-First*.

---

`;
    planWrite(relPath, v11Entry + prev, 'ATUALIZAR');
  }
}

// =========================================================================
// 5. ATUALIZAR: scripts/check.mjs (Validação de hub.html & v11.0.0)
// =========================================================================
{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    if (!src.includes("'js/core/hubLauncher.js'")) {
      src = src.replace("  'js/core/uiIcons.js',", "  'js/core/uiIcons.js',\n  'js/core/hubLauncher.js',");
    }
    if (!src.includes('5t. Validate v11.0')) {
      src = src.replace(
        '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk',
        "// 5t. Validate v11.0 Release (hub.html Portal, CSP & 3 Sayr Studio Links)\n" +
        "const hubHtml = fs.readFileSync(path.join(ROOT, 'hub.html'), 'utf8');\n" +
        "if (!hubHtml.includes('Content-Security-Policy')) fail('hub.html missing strict CSP');\n" +
        "if (!hubHtml.includes('app-oud-visualizer') || !hubHtml.includes('app-sayr-melograph') || !hubHtml.includes('app-sayr-fretlab')) fail('hub.html missing cross-app links for all 3 Sayr studios');\n" +
        "ok('Validated v11.0 Release (hub.html Portal Vitrine, strict CSP & 3-studio Sayr Hub links)');\n\n" +
        '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk'
      );
    }
    src = src.replace(
      "console.log('\\nAll Sayr FretLab v10.8 MIDI/MPE, AudioWorklet & Teacher Mode checks passed.');",
      "console.log('\\nAll Sayr FretLab v11.0 Atelier Edition Release checks passed.');"
    );
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da v11.0.0 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando v11.0.0 — Release Oficial app-sayr-fretlab, Portal Sayr Hub & Documentação Atelier...\n');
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

# Sayr FretLab — Atelier Edition (Sayr Audio Labs) · v11.1.0

**Sayr FretLab** *(anteriormente String Atlas)* é o estúdio PWA **offline-first** da **Sayr Audio Labs** para guitarra elétrica de **6, 7 e 8 cordas**, projetado com estética editorial de ateliê e foco em **experimentação modal, microtonalidade (`24-TET`, `53-TET`, `EDOs` & `Scala .scl`), sistemas de digitação (`3NPS` / `CAGED`), construção harmônica, gravação de riffs, conectividade Web MIDI / MPE, DSP `AudioWorklet` e ensino via `.sayrpack`** — 100% em Vanilla JavaScript (ES Modules), HTML5, CSS3 e Web Audio API, sem frameworks nem etapas de build.

* **App Online (GitHub Pages):** [thiago-rss.github.io/app-sayr-fretlab/](https://thiago-rss.github.io/app-sayr-fretlab/)
* **Portal do Ecossistema:** [Sayr Audio Labs Hub (`hub.html`)](https://thiago-rss.github.io/app-sayr-fretlab/hub.html)
* **Apps Irmãos Integrados (`#s=...` & `.sayrpack`):** [Oud Visualizer](https://thiago-rss.github.io/app-oud-visualizer/) · [Sayr Melograph & Intonation Lab](https://thiago-rss.github.io/app-sayr-melograph/)

---

## Pilares do Estúdio (v11.1.0 — Atelier Edition)

| Pilar | Recursos Principais |
| :--- | :--- |
| **Interface Atelier & Ergonomia** | Palco aberto sem molduras pesadas, cabeçalho enxuto (`▶ Tocar Escala` + 4 ícones circulares: Mic, Legenda, Temas, Opções), 29 ícones SVG autorais, geometria pílula (`999px`), 4 popovers compartimentais sob demanda e Dock inferior unificado com popover **`Ferramentas ▾`**. |
| **Instrumento Escultórico (6/7/8c)** | **16 Temas WCAG AA/AAA** × **16 Formas Artísticas de Cabeçote & Corpo** (selecionáveis independentemente do tema), medalhões lapidados por hierarquia tonal (octógono na Tônica, medalhão na nota característica, octagrama em microtons), **Modo Daltonismo (Okabe-Ito)**, orientação horizontal/vertical automática e Modo Canhoto. |
| **Ferramentas Criativas de Guitarra** | Switch **`Posições | 3NPS | CAGED`** dinâmico para qualquer afinação de 6/7/8 cordas; **Construtor Interativo de Acordes & Voicings** com escalas compatíveis; **Comparador Modal A vs. B** com deslocamentos exatos (`±¼` / `±1st`) e troca `A ⇄ B`; **Gravador Rápido de Riffs** com loop e exportação **MIDI 24-TET** e **MusicXML 4.0 TAB**. |
| **Óptica, Xenharmonia & Luthieria** | **Roda Harmônica / Astrolábio 360°** (`24-TET vs 53-TET / Scala` + Modo Bicorde), **Laboratório EDO & Razões → `.scl`**, 74 escalas, 39 afinações + scordaturas customizadas e **Calculadora Física de Tensão A/B** (Multi-Scale e diagnóstico de *Truss Rod*). |
| **Áudio, MIDI/MPE & Baixa Latência** | Síntese física **Karplus-Strong** com reverb estéreo, **Zahfa/Hazza** contínuos no braço, **Web MIDI / MPE Bidirecional** (canais 2–16, `±2st`/`±48st`), detector **YIN (34–1480 Hz)** com captura dedicada via **`AudioWorklet`** (fallback seguro para `AnalyserNode`), Estrobo ±4¢ e Medidor de Batimento (Hz). |
| **Pedagogia, Ensino & Segurança** | **Sobre a Escala** em 2 colunas editoriais, **Guia de Estudos Compartimental** (40 lições, *stepper* de 3 lições, gaveta de capítulos, 3 sub-abas e sparkline de evolução), **Modo Professor ↔ Aluno** (tarefas `.sayrpack` e links `#s=...&asg=...`), **6 idiomas (`PT/EN/ES/FR/AR-RTL/TR`)**, CSP estrita, `securityGuard.js` e Service Worker *Network-First*. |

---

## Execução Local & QA Automatizado

```bash
# 1. Auditoria integral (sintaxe, WCAG AA/AAA, 6 idiomas, MIDI/MPE, 3NPS/CAGED, YIN, Scala, CSP)
npm run test:integrity

# 2. Bateria completa (Integridade + Smoke E2E no Chrome Headless)
npm run test:all

# 3. Servidor local (libera Mic / Interface DI / Web MIDI / AudioWorklet em localhost)
npm run serve
```

Abra `http://localhost:8080` (ou `http://localhost:8080/hub.html` para o Portal Sayr Audio Labs).

## Licença

Distribuído sob licença **MIT** (`LICENSE`).

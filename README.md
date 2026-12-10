# Sayr FretLab — Modal & Microtonal Guitar Lab (Sayr Audio Labs) · v9.3.0

**Sayr FretLab** *(anteriormente String Atlas)* é o laboratório PWA **offline-first** da **Sayr Audio Labs** para guitarra elétrica de **6, 7 e 8 cordas**, focado em experimentação **modal, microtonal (24-TET, 53-TET, EDOs & Scala `.scl`), óptica polar 360°, expressão contínua (*Zahfa/Hazza*), harmonia não-tercial, escuta ao vivo YIN e luthieria física** — 100% em Vanilla JavaScript (ES Modules), HTML5, CSS3 e Web Audio API, sem frameworks nem etapas de build.

> **Ecossistema Sayr Audio Labs:** interoperável via links compactos `#s=...` (retrocompatível com `#sa=...`) e pacotes portáteis **`.sayrpack` (`sayrpack/v1`)** com o [Oud Visualizer](https://thiago-rss.github.io/app-oud-visualizer/) e o [Sayr Melograph & Intonation Lab](https://thiago-rss.github.io/app-sayr-melograph/).

## Pilares do Estúdio (v9.3.0)

| Pilar | Recursos |
| :--- | :--- |
| **Estética Abstrata Sayr** | **16 Temas Estéticos WCAG AA/AAA** (8 Escuros + 8 Claros) × **16 Formas Artísticas SVG** × **4 Arquiteturas de Forma** (`Fluido`, `Facetado`, `Editorial`, `Monolito`) com braço arquitetônico abstrato. |
| **6 Idiomas & Blindagem RTL** | **Português, English, Español, Français, العربية (RTL) e Türkçe** com proteção `dir="ltr"` em braço SVG, pauta, tablatura, estrobo e fórmulas. |
| **Óptica & Xenharmonia** | **Astrolábio Microtonal 360°** (anel comparativo `24-TET vs 53-TET / Scala` + **Modo Bicorde** com razão justa e batimento em Hz), **Laboratório EDO & Razões** (`12/17/19/22/24/31/41/53-EDO` + frações livres → `.scl`), 74 escalas e 39 afinações. |
| **Expressão & Áudio Físico** | Motor **Karplus-Strong** com *3-band cabinet tone stack* e reverb estéreo, **Zahfa Magnético** (±21¢ *smoothstep*) + **Hazza (LFO)** no braço SVG, **YIN (34–1480 Hz)** com Estrobo ±4¢, Micro-Bend +50¢ e **Medidor de Batimento (Hz)**. |
| **Palco, Pedagogia & Luthieria** | Simulador **Ouvir & Ver**, **Histórico de Evolução**, **Setlist de Palco** com alerta de troca física de afinação e pedal Bluetooth (`PageDown`/`PageUp`), **40 lições/dossiês**, 39 termos no Glossário e **Calculadora Física de Tensão A/B** (Multi-Scale e Truss Rod). |
| **Exportação & Segurança** | PNG 2×/SVG, MIDI 24-TET (`.mid`), MusicXML 4.0 (tablatura 6/7/8c), `.scl`, Tab ASCII, **`.sayrpack`**, CSP estrita e `securityGuard.js`. |

## Execução Local & QA Automatizado

```bash
# 1. Auditoria integral (sintaxe, WCAG AA/AAA, 6 idiomas, DSP YIN, Scala, EDO, Astrolábio, Setlist, CSP)
npm run test:integrity

# 2. Bateria completa (Integridade + Smoke E2E no Chrome Headless)
npm run test:all

# 3. Servidor local (libera Mic / Interface DI em localhost)
npm run serve
```

Abra `http://localhost:8080` no navegador.

## Licença

Distribuído sob licença **MIT** (`LICENSE`).

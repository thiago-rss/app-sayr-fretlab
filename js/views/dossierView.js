// @ts-check
/**
 * Sobre a Escala — Inspetor Teórico Compacto de Estúdio (v11.3.0)
 * - Cabeçalho enxuto em faixa única: Título + Família Modal + Notas clicáveis + Graus/Fórmula.
 * - 4 abas focadas sem duplicação de texto: Estrutura | Intervalos (¢) | Técnica & Repertório | Estratégia.
 */
import { DB } from '../core/database.js';
import {
  computeIntervalVector,
  formatStepFormula,
  intervalQToCents,
  intervalQToLabel,
  mod24,
  qToNoteName
} from '../core/theory24.js';
import { t } from '../core/i18n.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveScale, getState, setState } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';

/** @type {'structure' | 'intervals' | 'articulation' | 'oblique'} */
let activeDossierPane = 'structure';
let obliqueCardIdx = 0;

export function renderDossierAndOblique(state) {
  renderDossier(state);
  const obliqueAside = document.getElementById('obliquePanel');
  if (obliqueAside) {
    obliqueAside.hidden = true;
    obliqueAside.innerHTML = '';
  }
}

function getObliqueList() {
  const raw = /** @type {any} */ (DB).obliqueStrategies || /** @type {any} */ (DB).oblique || [];
  if (Array.isArray(raw) && raw.length) return raw;
  return [
    {
      pt: 'Toque apenas 3 notas da escala em uma única corda e construa toda a tensão com silêncio e dinâmica.',
      en: 'Play only 3 notes of the scale on a single string and build tension through silence and dynamics.'
    },
    {
      pt: 'Resolva cada frase na 5ª justa ou na nota característica antes de retornar à tônica.',
      en: 'Resolve each phrase on the fifth or characteristic degree before returning to the root.'
    },
    {
      pt: 'Substitua o salto mais óbvio por um glissando lento até o grau vizinho.',
      en: 'Replace the most obvious leap with a slow slide into the neighboring degree.'
    }
  ];
}

function renderDossier(state) {
  const el = document.getElementById('dossierPanel');
  if (!el) return;

  const scale = getActiveScale();
  const isEn = state.lang !== 'pt';
  const scaleName = isEn ? scale.nameEn : scale.namePt;
  const rootName = qToNoteName(state.rootQ, false);
  const tags = isEn ? (scale.tagsEn || []) : (scale.tagsPt || []);
  const subfamily = isEn ? (scale.subfamilyEn || '') : (scale.subfamilyPt || '');
  const ivVec = computeIntervalVector(scale.intervalsQ);
  const stepFormula = formatStepFormula(scale.intervalsQ);
  const isMicroScale = scale.intervalsQ.some((iv) => iv % 2 !== 0);

  const noteButtonsHtml = scale.intervalsQ.map((iv) => {
    const absQ = 96 + mod24(state.rootQ + iv);
    const note = qToNoteName(absQ, false);
    const isRoot = iv === 0;
    const isMicro = iv % 2 !== 0;
    return `<button type="button" class="at-theo-note-chip ${isRoot ? 'is-root' : ''} ${isMicro ? 'is-micro' : ''}" data-play-q="${absQ}" title="${intervalQToLabel(iv)} (${intervalQToCents(iv)}¢)"><span>${escapeHtml(note)}</span><small>${escapeHtml(intervalQToLabel(iv))}</small></button>`;
  }).join('');

  const obliqueList = getObliqueList();
  const curOblique = obliqueList[obliqueCardIdx % obliqueList.length];
  const obliqueText = typeof curOblique === 'string'
    ? curOblique
    : (isEn ? (curOblique.en || curOblique.textEn || curOblique.pt) : (curOblique.pt || curOblique.textPt || curOblique.en));

  let subPaneHtml = '';
  if (activeDossierPane === 'structure') {
    subPaneHtml = `
      <div class="at-theo-grid-2">
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('book', 13)} ${escapeHtml(t(state.lang, 'structureTitle'))}</div>
          <p>${escapeHtml(isEn ? scale.dossier.structureEn : scale.dossier.structurePt)}</p>
        </div>
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('tuning', 13)} ${escapeHtml(t(state.lang, 'temperamentTitle'))}</div>
          <p>${escapeHtml(isEn ? scale.dossier.temperamentEn : scale.dossier.temperamentPt)}</p>
        </div>
      </div>
    `;
  } else if (activeDossierPane === 'intervals') {
    const ivCells = scale.intervalsQ.map((iv, idx) => {
      const absQ = 96 + mod24(state.rootQ + iv);
      const note = qToNoteName(absQ, false);
      const cents = intervalQToCents(iv);
      const isRoot = iv === 0;
      const isMicro = iv % 2 !== 0;
      return `
        <button type="button" class="at-theo-iv-cell ${isRoot ? 'is-root' : ''} ${isMicro ? 'is-micro' : ''}" data-play-q="${absQ}">
          <span class="at-theo-iv-deg">${idx + 1}º</span>
          <strong>${escapeHtml(note)}</strong>
          <span class="at-theo-iv-lbl">${escapeHtml(intervalQToLabel(iv))}</span>
          <small dir="ltr">${cents}¢</small>
        </button>
      `;
    }).join('');
    subPaneHtml = `
      <div class="at-theo-iv-grid" dir="ltr">${ivCells}</div>
      <div class="at-theo-meta-bar">
        <span><strong>${isEn ? 'Step Formula' : 'Fórmula de Passos'}:</strong> <code dir="ltr">${escapeHtml(stepFormula)}</code></span>
        ${ivVec ? `<span dir="ltr"><strong>IV:</strong> &lt;${ivVec.join('')}&gt;</span>` : `<span><strong>${isEn ? 'Grid' : 'Grade'}:</strong> 24-TET (¼ ${isEn ? 'tone' : 'tom'})</span>`}
      </div>
    `;
  } else if (activeDossierPane === 'articulation') {
    subPaneHtml = `
      <div class="at-theo-grid-2">
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('guitar', 13)} ${escapeHtml(t(state.lang, 'articulationTitle'))}</div>
          <p>${escapeHtml(isEn ? scale.dossier.articulationEn : scale.dossier.articulationPt)}</p>
        </div>
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('note', 13)} ${escapeHtml(t(state.lang, 'repertoireTitle'))}</div>
          <p class="at-repertoire-line">${escapeHtml(scale.dossier.repertoire || '—')}</p>
          <div class="at-tag-row">
            ${tags.map((tg) => `<span class="soft-tag">${escapeHtml(tg)}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
  } else {
    subPaneHtml = `
      <div class="at-theo-oblique">
        <div class="at-oblique-head">
          <span class="at-card-kicker">${iconSvg('spark', 13)} ${isEn ? 'Creative Prompt' : 'Estratégia Criativa'}</span>
          <button type="button" class="btn-mini" data-dos-act="nextOblique">${iconSvg('bolt', 13)} ${isEn ? 'New Prompt' : 'Nova Carta'}</button>
        </div>
        <blockquote class="at-oblique-quote">“${escapeHtml(obliqueText)}”</blockquote>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="at-theo-sheet">
      <div class="at-theo-head">
        <div class="at-theo-identity">
          <h2 class="at-theo-title">${escapeHtml(scaleName)} <span class="at-theo-root" dir="ltr">${escapeHtml(rootName)}</span></h2>
          <div class="at-theo-badges">
            <span class="soft-tag">${escapeHtml(subfamily || (isMicroScale ? '24-TET' : '12-TET'))}</span>
            <span class="soft-tag" dir="ltr">${scale.intervalsQ.length} ${escapeHtml(t(state.lang, 'notesUnit'))}</span>
            <span class="mono-tag" dir="ltr">${escapeHtml(stepFormula)}</span>
          </div>
        </div>
        <div class="at-theo-actions">
          <button type="button" class="btn-mini" data-dos-act="openRadar">${iconSvg('wheel', 13)} ${isEn ? 'Wheel 360°' : 'Roda 360°'}</button>
          <button type="button" class="btn-mini" data-dos-act="openStudy">${iconSvg('grad', 13)} ${isEn ? 'Study' : 'Estudos'}</button>
        </div>
      </div>

      <div class="at-theo-notes-row" dir="ltr" aria-label="${isEn ? 'Scale notes (click to audition)' : 'Notas da escala (clique para ouvir)'}">
        ${noteButtonsHtml}
      </div>

      <div class="at-sub-switch-bar at-theo-tabs" role="tablist" aria-label="${isEn ? 'Scale Theory Panes' : 'Compartimentos Teóricos da Escala'}">
        <button type="button" class="at-sub-pill ${activeDossierPane === 'structure' ? 'is-active' : ''}" data-dos-pane="structure" role="tab" aria-selected="${activeDossierPane === 'structure'}">
          ${iconSvg('book', 13)} ${isEn ? 'Structure' : 'Estrutura'}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'intervals' ? 'is-active' : ''}" data-dos-pane="intervals" role="tab" aria-selected="${activeDossierPane === 'intervals'}">
          ${iconSvg('tuning', 13)} ${isEn ? 'Intervals (¢)' : 'Intervalos (¢)'}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'articulation' ? 'is-active' : ''}" data-dos-pane="articulation" role="tab" aria-selected="${activeDossierPane === 'articulation'}">
          ${iconSvg('guitar', 13)} ${isEn ? 'Technique & Repertoire' : 'Técnica & Repertório'}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'oblique' ? 'is-active' : ''}" data-dos-pane="oblique" role="tab" aria-selected="${activeDossierPane === 'oblique'}">
          ${iconSvg('spark', 13)} ${isEn ? 'Creative' : 'Criativo'}
        </button>
      </div>

      <div class="at-theo-pane-body">
        ${subPaneHtml}
      </div>
    </div>
  `;

  el.onclick = (ev) => {
    const target = ev.target instanceof Element ? ev.target : null;
    if (!target) return;

    const playBtn = target.closest('button[data-play-q]');
    if (playBtn) {
      synthEngine.pluckQ(Number(playBtn.getAttribute('data-play-q')), { duration: 1.4, velocity: 0.35 });
      return;
    }

    const paneBtn = target.closest('button[data-dos-pane]');
    if (paneBtn) {
      const nextPane = /** @type {'structure' | 'intervals' | 'articulation' | 'oblique'} */ (paneBtn.getAttribute('data-dos-pane'));
      if (nextPane) {
        activeDossierPane = nextPane;
        renderDossier(getState());
      }
      return;
    }

    const actBtn = target.closest('button[data-dos-act]');
    if (!actBtn) return;
    const act = actBtn.getAttribute('data-dos-act');
    if (act === 'nextOblique') {
      obliqueCardIdx = (obliqueCardIdx + 1) % getObliqueList().length;
      renderDossier(getState());
    } else if (act === 'openRadar') {
      setState({ activeTab: 'radar', workspaceOpen: true });
    } else if (act === 'openStudy') {
      setState({ activeTab: 'study', workspaceOpen: true });
    }
  };
}

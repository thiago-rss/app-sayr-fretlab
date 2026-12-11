// @ts-check
/**
 * Sobre a Escala — Caderno Editorial Compartimental (v10.3.0 · Padrão Oud Visualizer)
 * - Cabeçalho em 2 colunas: Título serifado + resumo + ponte modal à esquerda;
 *   Notas clicáveis + Graus & Fórmula à direita.
 * - 3 compartimentos limpos sob demanda: Estrutura & Temperamento | Articulação & Repertório | Estratégia Criativa.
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

/** @type {'structure' | 'articulation' | 'oblique'} */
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

  const noteButtonsHtml = scale.intervalsQ.map((iv, idx) => {
    const absQ = 96 + mod24(state.rootQ + iv);
    const note = qToNoteName(absQ, false);
    const isRoot = iv === 0;
    const isMicro = iv % 2 !== 0;
    const sep = idx < scale.intervalsQ.length - 1 ? '<span class="at-sep" aria-hidden="true">–</span>' : '';
    return `<button type="button" class="at-inline-note ${isRoot ? 'is-root' : ''} ${isMicro ? 'is-micro' : ''}" data-play-q="${absQ}" title="${intervalQToLabel(iv)} (${intervalQToCents(iv)}¢)">${escapeHtml(note)}</button>${sep}`;
  }).join('');

  const degreesText = scale.intervalsQ.map((iv) => intervalQToLabel(iv)).join(' · ');

  const obliqueList = getObliqueList();
  const curOblique = obliqueList[obliqueCardIdx % obliqueList.length];
  const obliqueText = typeof curOblique === 'string'
    ? curOblique
    : (isEn ? (curOblique.en || curOblique.textEn || curOblique.pt) : (curOblique.pt || curOblique.textPt || curOblique.en));

  let subPaneHtml = '';
  if (activeDossierPane === 'structure') {
    subPaneHtml = `
      <div class="at-dossier-cols">
        <div class="at-dossier-card">
          <div class="at-card-kicker">${iconSvg('book', 13)} ${escapeHtml(t(state.lang, 'structureTitle'))}</div>
          <p>${escapeHtml(isEn ? scale.dossier.structureEn : scale.dossier.structurePt)}</p>
        </div>
        <div class="at-dossier-card">
          <div class="at-card-kicker">${iconSvg('tuning', 13)} ${escapeHtml(t(state.lang, 'temperamentTitle'))}</div>
          <p>${escapeHtml(isEn ? scale.dossier.temperamentEn : scale.dossier.temperamentPt)}</p>
        </div>
      </div>
    `;
  } else if (activeDossierPane === 'articulation') {
    subPaneHtml = `
      <div class="at-dossier-cols">
        <div class="at-dossier-card">
          <div class="at-card-kicker">${iconSvg('guitar', 13)} ${escapeHtml(t(state.lang, 'articulationTitle'))}</div>
          <p>${escapeHtml(isEn ? scale.dossier.articulationEn : scale.dossier.articulationPt)}</p>
        </div>
        <div class="at-dossier-card">
          <div class="at-card-kicker">${iconSvg('note', 13)} ${escapeHtml(t(state.lang, 'repertoireTitle'))}</div>
          <p class="at-repertoire-line">${escapeHtml(scale.dossier.repertoire || '—')}</p>
          <div class="at-tag-row">
            ${tags.map((tg) => `<span class="soft-tag">${escapeHtml(tg)}</span>`).join('')}
            ${ivVec ? `<span class="soft-tag" dir="ltr">IV &lt;${ivVec.join('')}&gt;</span>` : `<span class="soft-tag">24-TET</span>`}
          </div>
        </div>
      </div>
    `;
  } else {
    subPaneHtml = `
      <div class="at-oblique-card">
        <div class="at-oblique-head">
          <span class="at-card-kicker">${iconSvg('spark', 13)} ${isEn ? 'Creative Prompt' : 'Estratégia Criativa'}</span>
          <button type="button" class="btn-mini" data-dos-act="nextOblique">${iconSvg('bolt', 13)} ${isEn ? 'New Prompt' : 'Nova Carta'}</button>
        </div>
        <blockquote class="at-oblique-quote">“${escapeHtml(obliqueText)}”</blockquote>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="atelier-dossier-sheet">
      <div class="at-dossier-hero">
        <div class="at-dossier-lead">
          <h2 class="at-dossier-title">${escapeHtml(scaleName)} — ${isEn ? 'Root in' : 'Fundamental em'} ${escapeHtml(rootName)}</h2>
          <p class="at-dossier-lead-desc">${escapeHtml(isEn ? scale.dossier.structureEn : scale.dossier.structurePt)}</p>

          <div class="at-dossier-bridge">
            <span>
              <strong>${isEn ? 'Modal Family' : 'Família Modal'}:</strong>
              ${escapeHtml(subfamily || (isMicroScale ? '24-TET Microtonal' : '12-TET'))} · ${scale.intervalsQ.length} ${escapeHtml(t(state.lang, 'notesUnit'))}
            </span>
            <div class="at-bridge-actions">
              <button type="button" class="btn-mini" data-dos-act="openRadar">${iconSvg('wheel', 13)} ${isEn ? 'Harmonic Wheel' : 'Ver na Roda 360°'}</button>
              <button type="button" class="btn-mini" data-dos-act="openStudy">${iconSvg('grad', 13)} ${isEn ? 'Study Guide' : 'Guia de Estudos'}</button>
            </div>
          </div>
        </div>

        <div class="at-dossier-specs" dir="ltr">
          <div class="at-spec-row">
            <span class="at-spec-label">${isEn ? 'Notes:' : 'Notas:'}</span>
            <div class="at-spec-notes">${noteButtonsHtml}</div>
          </div>
          <div class="at-spec-row">
            <span class="at-spec-label">${isEn ? 'Degrees:' : 'Graus:'}</span>
            <span class="at-spec-val">${escapeHtml(degreesText)}</span>
          </div>
          <div class="at-spec-row">
            <span class="at-spec-label">${isEn ? 'Steps:' : 'Fórmula:'}</span>
            <span class="at-spec-val mono-tag">${escapeHtml(stepFormula)}</span>
          </div>
        </div>
      </div>

      <div class="at-sub-switch-bar" role="tablist" aria-label="Compartimentos da Escala">
        <button type="button" class="at-sub-pill ${activeDossierPane === 'structure' ? 'is-active' : ''}" data-dos-pane="structure" role="tab" aria-selected="${activeDossierPane === 'structure'}">
          ${iconSvg('book', 13)} ${isEn ? 'Structure & Intonation' : 'Estrutura & Temperamento'}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'articulation' ? 'is-active' : ''}" data-dos-pane="articulation" role="tab" aria-selected="${activeDossierPane === 'articulation'}">
          ${iconSvg('guitar', 13)} ${isEn ? 'Technique & Repertoire' : 'Técnica & Repertório'}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'oblique' ? 'is-active' : ''}" data-dos-pane="oblique" role="tab" aria-selected="${activeDossierPane === 'oblique'}">
          ${iconSvg('spark', 13)} ${isEn ? 'Creative Prompt' : 'Estratégia Criativa'}
        </button>
      </div>

      <div class="at-dossier-pane-body">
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
      const nextPane = /** @type {'structure' | 'articulation' | 'oblique'} */ (paneBtn.getAttribute('data-dos-pane'));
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

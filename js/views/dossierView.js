// @ts-check
/**
 * Sobre a Escala — Inspetor Teórico Compacto de Estúdio (v11.4.0 · 6 idiomas)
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

import { setSafeHtml } from '../core/safeDom.js';
/** @type {'structure' | 'intervals' | 'articulation' | 'oblique'} */
let activeDossierPane = 'structure';
let obliqueCardIdx = 0;

const DOSSIER_I18N = {
  pt: {
    stepFormula: 'Fórmula de Passos',
    grid: 'Grade',
    tone: 'tom',
    creativePrompt: 'Estratégia Criativa',
    newPrompt: 'Nova Carta',
    wheel360: 'Roda 360°',
    study: 'Estudos',
    notesAria: 'Notas da escala (clique para ouvir)',
    tabsAria: 'Compartimentos Teóricos da Escala',
    tabStructure: 'Estrutura',
    tabIntervals: 'Intervalos (¢)',
    tabArticulation: 'Técnica & Repertório',
    tabCreative: 'Criativo'
  },
  en: {
    stepFormula: 'Step Formula',
    grid: 'Grid',
    tone: 'tone',
    creativePrompt: 'Creative Prompt',
    newPrompt: 'New Prompt',
    wheel360: 'Wheel 360°',
    study: 'Study',
    notesAria: 'Scale notes (click to audition)',
    tabsAria: 'Scale Theory Panes',
    tabStructure: 'Structure',
    tabIntervals: 'Intervals (¢)',
    tabArticulation: 'Technique & Repertoire',
    tabCreative: 'Creative'
  },
  es: {
    stepFormula: 'Fórmula de Pasos',
    grid: 'Rejilla',
    tone: 'tono',
    creativePrompt: 'Estrategia Creativa',
    newPrompt: 'Nueva Carta',
    wheel360: 'Rueda 360°',
    study: 'Estudio',
    notesAria: 'Notas de la escala (clic para escuchar)',
    tabsAria: 'Secciones Teóricas de la Escala',
    tabStructure: 'Estructura',
    tabIntervals: 'Intervalos (¢)',
    tabArticulation: 'Técnica y Repertorio',
    tabCreative: 'Creativo'
  },
  fr: {
    stepFormula: 'Formule d’Intervalles',
    grid: 'Grille',
    tone: 'ton',
    creativePrompt: 'Stratégie Créative',
    newPrompt: 'Nouvelle Carte',
    wheel360: 'Roue 360°',
    study: 'Études',
    notesAria: 'Notes de la gamme (cliquer pour écouter)',
    tabsAria: 'Volets Théoriques de la Gamme',
    tabStructure: 'Structure',
    tabIntervals: 'Intervalles (¢)',
    tabArticulation: 'Technique & Répertoire',
    tabCreative: 'Créatif'
  },
  ar: {
    stepFormula: 'صيغة الأبعاد',
    grid: 'الشبكة',
    tone: 'بعد',
    creativePrompt: 'توجيه إبداعي',
    newPrompt: 'بطاقة جديدة',
    wheel360: 'دائرة 360°',
    study: 'دراسة',
    notesAria: 'نغمات المقام (انقر للاستماع)',
    tabsAria: 'أقسام النظرية الموسيقية',
    tabStructure: 'البنية',
    tabIntervals: 'الأبعاد (¢)',
    tabArticulation: 'التقنية والريبرتوار',
    tabCreative: 'إبداعي'
  },
  tr: {
    stepFormula: 'Adım Formülü',
    grid: 'Izgara',
    tone: 'ses',
    creativePrompt: 'Yaratıcı Strateji',
    newPrompt: 'Yeni Kart',
    wheel360: 'Çark 360°',
    study: 'Çalışma',
    notesAria: 'Dizi notaları (dinlemek için tıklayın)',
    tabsAria: 'Dizi Teorisi Sekmeleri',
    tabStructure: 'Yapı',
    tabIntervals: 'Aralıklar (¢)',
    tabArticulation: 'Teknik ve Repertuvar',
    tabCreative: 'Yaratıcı'
  }
};

function getDossierCopy(lang) {
  return DOSSIER_I18N[lang] || DOSSIER_I18N.en;
}

export function renderDossierAndOblique(state) {
  renderDossier(state);
  const obliqueAside = document.getElementById('obliquePanel');
  if (obliqueAside) {
    obliqueAside.hidden = true;
    obliqueAside.replaceChildren();
  }
}

function getObliqueList() {
  const raw = /** @type {any} */ (DB).obliqueStrategies || /** @type {any} */ (DB).oblique || [];
  if (Array.isArray(raw) && raw.length) return raw;
  return [
    {
      pt: 'Toque apenas 3 notas da escala em uma única corda e construa toda a tensão com silêncio e dinâmica.',
      en: 'Play only 3 notes of the scale on a single string and build tension through silence and dynamics.',
      es: 'Toca solo 3 notas de la escala en una sola cuerda y construye tensión con silencio y dinámica.',
      fr: 'Ne jouez que 3 notes de la gamme sur une seule corde et créez la tension par le silence et la dynamique.',
      ar: 'اعزف 3 نغمات فقط من المقام على وتر واحد وابنِ التوتر بالصمت والديناميكية.',
      tr: 'Diziden yalnızca 3 notayı tek telde çalın ve gerilimi sessizlik ile dinamiklerle kurun.'
    },
    {
      pt: 'Resolva cada frase na 5ª justa ou na nota característica antes de retornar à tônica.',
      en: 'Resolve each phrase on the fifth or characteristic degree before returning to the root.',
      es: 'Resuelve cada frase en la quinta o grado característico antes de volver a la tónica.',
      fr: 'Résolvez chaque phrase sur la quinte ou le degré caractéristique avant de revenir à la tonique.',
      ar: 'اختم كل جملة على الدرجة الخامسة أو الغماز قبل العودة إلى القرار.',
      tr: 'Karar sesine dönmeden önce her cümleyi beşli veya güçlü derecede çözün.'
    },
    {
      pt: 'Substitua o salto mais óbvio por um glissando lento até o grau vizinho.',
      en: 'Replace the most obvious leap with a slow slide into the neighboring degree.',
      es: 'Sustituye el salto más obvio por un glissando lento hacia el grado vecino.',
      fr: 'Remplacez le saut le plus évident par un glissando lent vers le degré voisin.',
      ar: 'استبدل القفزة المتوقعة بانزلاق بطيء نحو الدرجة المجاورة.',
      tr: 'En belirgin atlamayı komşu dereceye yavaş bir glissando ile değiştirin.'
    }
  ];
}

function renderDossier(state) {
  const el = document.getElementById('dossierPanel');
  if (!el) return;

  const scale = getActiveScale();
  const lang = state.lang || 'pt';
  const copy = getDossierCopy(lang);
  const isPt = lang === 'pt';
  const scaleName = isPt ? scale.namePt : scale.nameEn;
  const rootName = qToNoteName(state.rootQ, false);
  const tags = isPt ? (scale.tagsPt || []) : (scale.tagsEn || []);
  const subfamily = isPt ? (scale.subfamilyPt || '') : (scale.subfamilyEn || '');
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
    : (curOblique[lang] || (isPt ? (curOblique.pt || curOblique.textPt || curOblique.en) : (curOblique.en || curOblique.textEn || curOblique.pt)));

  let subPaneHtml = '';
  if (activeDossierPane === 'structure') {
    subPaneHtml = `
      <div class="at-theo-grid-2">
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('book', 13)} ${escapeHtml(t(lang, 'structureTitle'))}</div>
          <p>${escapeHtml(isPt ? scale.dossier.structurePt : scale.dossier.structureEn)}</p>
        </div>
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('tuning', 13)} ${escapeHtml(t(lang, 'temperamentTitle'))}</div>
          <p>${escapeHtml(isPt ? scale.dossier.temperamentPt : scale.dossier.temperamentEn)}</p>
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
        <span><strong>${escapeHtml(copy.stepFormula)}:</strong> <code dir="ltr">${escapeHtml(stepFormula)}</code></span>
        ${ivVec ? `<span dir="ltr"><strong>IV:</strong> &lt;${ivVec.join('')}&gt;</span>` : `<span><strong>${escapeHtml(copy.grid)}:</strong> 24-TET (¼ ${escapeHtml(copy.tone)})</span>`}
      </div>
    `;
  } else if (activeDossierPane === 'articulation') {
    subPaneHtml = `
      <div class="at-theo-grid-2">
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('guitar', 13)} ${escapeHtml(t(lang, 'articulationTitle'))}</div>
          <p>${escapeHtml(isPt ? scale.dossier.articulationPt : scale.dossier.articulationEn)}</p>
        </div>
        <div class="at-theo-block">
          <div class="at-card-kicker">${iconSvg('note', 13)} ${escapeHtml(t(lang, 'repertoireTitle'))}</div>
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
          <span class="at-card-kicker">${iconSvg('spark', 13)} ${escapeHtml(copy.creativePrompt)}</span>
          <button type="button" class="btn-mini" data-dos-act="nextOblique">${iconSvg('bolt', 13)} ${escapeHtml(copy.newPrompt)}</button>
        </div>
        <blockquote class="at-oblique-quote">“${escapeHtml(obliqueText)}”</blockquote>
      </div>
    `;
  }

  setSafeHtml(el, `
    <div class="at-theo-sheet">
      <div class="at-theo-head">
        <div class="at-theo-identity">
          <h2 class="at-theo-title">${escapeHtml(scaleName)} <span class="at-theo-root" dir="ltr">${escapeHtml(rootName)}</span></h2>
          <div class="at-theo-badges">
            <span class="soft-tag">${escapeHtml(subfamily || (isMicroScale ? '24-TET' : '12-TET'))}</span>
            <span class="soft-tag" dir="ltr">${scale.intervalsQ.length} ${escapeHtml(t(lang, 'notesUnit'))}</span>
            <span class="mono-tag" dir="ltr">${escapeHtml(stepFormula)}</span>
          </div>
        </div>
        <div class="at-theo-actions">
          <button type="button" class="btn-mini" data-dos-act="openRadar">${iconSvg('wheel', 13)} ${escapeHtml(copy.wheel360)}</button>
          <button type="button" class="btn-mini" data-dos-act="openStudy">${iconSvg('grad', 13)} ${escapeHtml(copy.study)}</button>
        </div>
      </div>

      <div class="at-theo-notes-row" dir="ltr" aria-label="${escapeHtml(copy.notesAria)}">
        ${noteButtonsHtml}
      </div>

      <div class="at-sub-switch-bar at-theo-tabs" role="tablist" aria-label="${escapeHtml(copy.tabsAria)}">
        <button type="button" class="at-sub-pill ${activeDossierPane === 'structure' ? 'is-active' : ''}" data-dos-pane="structure" role="tab" aria-selected="${activeDossierPane === 'structure'}">
          ${iconSvg('book', 13)} ${escapeHtml(copy.tabStructure)}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'intervals' ? 'is-active' : ''}" data-dos-pane="intervals" role="tab" aria-selected="${activeDossierPane === 'intervals'}">
          ${iconSvg('tuning', 13)} ${escapeHtml(copy.tabIntervals)}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'articulation' ? 'is-active' : ''}" data-dos-pane="articulation" role="tab" aria-selected="${activeDossierPane === 'articulation'}">
          ${iconSvg('guitar', 13)} ${escapeHtml(copy.tabArticulation)}
        </button>
        <button type="button" class="at-sub-pill ${activeDossierPane === 'oblique' ? 'is-active' : ''}" data-dos-pane="oblique" role="tab" aria-selected="${activeDossierPane === 'oblique'}">
          ${iconSvg('spark', 13)} ${escapeHtml(copy.tabCreative)}
        </button>
      </div>

      <div class="at-theo-pane-body">
        ${subPaneHtml}
      </div>
    </div>
  `);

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

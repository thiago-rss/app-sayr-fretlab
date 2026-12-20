// @ts-check
/**
 * Guia de Estudos Compartimental — v10.3.0 (Padrão Editorial do Oud Visualizer)
 * - Faixa superior: Capítulos & Índice ▾ (gaveta sob demanda) + Progresso X/40 + Stepper 3 lições (◀ #N · #N+1 · #N+2 ▶)
 * - Cartão da Lição Ativa: ações em pílula (▶ Aplicar no Braço · Exemplo · Concluir · Ferramenta · →)
 * - 3 Sub-abas limpas: Guia da Lição (Missão Prática | Aprofundamento + Ver no Glossário) · Praticar · Meu Progresso
 */
import { DB } from '../core/database.js';
import { resolveBibliographyForLesson, getBibliographyHeading, formatCitationText } from '../core/bibliographyRegistry.js';
import { getGlossaryTermById } from '../core/glossary.js';
import { STUDY_LESSONS, STUDY_LEVELS, STUDY_MODULES } from '../core/studyGuide.js';
import { STUDY_DOSSIERS } from '../core/studyDossiers.js';
import { VAMP_PRESETS } from '../core/vampEngine.js';
import { t } from '../core/i18n.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import { buildEvolutionSparklineSvg, loadStudyHistory, recordStudyEvent } from '../core/studyProgressLog.js';
import { getSrsReviewQueue, recordLessonReview } from '../core/spacedReview.js';
import { getState, setState } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';
import { toggleEtudePlayback, stopEtudePlayback } from './etudeView.js';
import { toggleRhythmPlayback } from './rhythmView.js';
import { toggleVampPlayback, stopVampPlayback } from './vampView.js';
import { startLineMode } from './lineModeView.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
const LEVEL_META = {
  foundation:   { pt: 'Nível 1 · Fundamentos', en: 'Level 1 · Foundation' },
  intermediate: { pt: 'Nível 2 · Intermediário', en: 'Level 2 · Intermediate' },
  advanced:     { pt: 'Nível 3 · Avançado', en: 'Level 3 · Advanced' },
  master:       { pt: 'Nível 4 · Mestre', en: 'Level 4 · Master' }
};

/** Estado local leve da navegação compartimental */
const sgUi = {
  selectedLessonId: '',
  drawerOpen: false,
  /** @type {'guide' | 'practice' | 'progress'} */
  subTab: 'guide',
  /** @type {'mission' | 'deep'} */
  readMode: 'mission'
};

function resolveSelectedLesson(state, doneSet) {
  const wantedId = sgUi.selectedLessonId || state.activeLessonId;
  if (wantedId) {
    const exact = STUDY_LESSONS.find((l) => l.id === wantedId);
    if (exact) return exact;
  }
  const nextPending = STUDY_LESSONS.find((l) => !doneSet.has(l.id));
  return nextPending || STUDY_LESSONS[0];
}

function getStepperWindow(lessons, currentIdx) {
  if (lessons.length <= 3) return lessons;
  let start = Math.max(0, currentIdx - 1);
  if (start + 3 > lessons.length) start = lessons.length - 3;
  return lessons.slice(start, start + 3);
}

export function renderStudyGuideView(state) {
  const container = document.getElementById('tabStudyGuide');
  if (!container) return;

  const isEn = state.lang !== 'pt';
  const doneSet = new Set(state.completedLessons || []);
  const totalCount = STUDY_LESSONS.length;
  const doneCount = STUDY_LESSONS.filter((l) => doneSet.has(l.id)).length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  const currentLesson = resolveSelectedLesson(state, doneSet);
  sgUi.selectedLessonId = currentLesson.id;

  const curIdx = Math.max(0, STUDY_LESSONS.findIndex((l) => l.id === currentLesson.id));
  const windowLessons = getStepperWindow(STUDY_LESSONS, curIdx);
  const modObj = STUDY_MODULES.find((m) => m.id === currentLesson.moduleId);
  const modIndex = Math.max(1, STUDY_MODULES.findIndex((m) => m.id === currentLesson.moduleId) + 1);
  const modTitle = modObj ? (isEn ? modObj.titleEn : modObj.titlePt) : '';
  const dossier = STUDY_DOSSIERS[currentLesson.id] || null;
  const isDone = doneSet.has(currentLesson.id);
  const tunObj = DB.tunings.find((x) => x.id === currentLesson.preset.tuningId);
  const tunBadge = tunObj ? tunObj.short : currentLesson.preset.tuningId;
  const lessonTitle = isEn ? currentLesson.titleEn : currentLesson.titlePt;
  const lessonSummary = isEn ? currentLesson.summaryEn : currentLesson.summaryPt;

  // --- Gaveta Sob Demanda: Capítulos & Índice ---
  const levelFilter = state.studyLevelFilter || 'all';
  const visibleModules = levelFilter === 'all'
    ? STUDY_MODULES
    : STUDY_MODULES.filter((m) => m.level === levelFilter);
  const validModIds = new Set(visibleModules.map((m) => m.id));
  const activeModFilter = state.studyModuleFilter !== 'all' && validModIds.has(state.studyModuleFilter)
    ? state.studyModuleFilter
    : 'all';

  let filteredLessons = STUDY_LESSONS.filter((l) => {
    if (levelFilter !== 'all' && l.level !== levelFilter) return false;
    if (activeModFilter !== 'all' && l.moduleId !== activeModFilter) return false;
    if (state.studyStatusFilter === 'pending' && doneSet.has(l.id)) return false;
    if (state.studyStatusFilter === 'done' && !doneSet.has(l.id)) return false;
    return true;
  });

  const drawerHtml = sgUi.drawerOpen ? `
    <div class="sg-course-drawer" id="sgCourseDrawer">
      <div class="sg-drawer-row">
        <div class="pill-row" style="flex-wrap:wrap">
          ${STUDY_LEVELS.map((lv) => `
            <button type="button" class="btn-mini ${levelFilter === lv.id ? 'active-mini' : ''}" data-sg-action="filterLevel" data-val="${lv.id}">
              ${escapeHtml(isEn ? lv.labelEn : lv.labelPt)}
            </button>
          `).join('')}
        </div>
        <div class="pill-row">
          <button type="button" class="btn-mini ${state.studyStatusFilter === 'all' ? 'active-mini' : ''}" data-sg-action="filterStatus" data-val="all">${escapeHtml(t(state.lang, 'sgFilterAll'))}</button>
          <button type="button" class="btn-mini ${state.studyStatusFilter === 'pending' ? 'active-mini' : ''}" data-sg-action="filterStatus" data-val="pending">${escapeHtml(t(state.lang, 'sgFilterPending'))}</button>
          <button type="button" class="btn-mini ${state.studyStatusFilter === 'done' ? 'active-mini' : ''}" data-sg-action="filterStatus" data-val="done">${escapeHtml(t(state.lang, 'sgFilterDone'))}</button>
        </div>
      </div>

      <div class="sg-drawer-chapters">
        <select id="selStudyChapter" aria-label="Capítulo">
          <option value="all" ${activeModFilter === 'all' ? 'selected' : ''}>${escapeHtml(t(state.lang, 'sgAllChapters'))} (${filteredLessons.length})</option>
          ${visibleModules.map((m, idx) => {
            const mLessons = STUDY_LESSONS.filter((l) => l.moduleId === m.id);
            const mDone = mLessons.filter((l) => doneSet.has(l.id)).length;
            return `<option value="${m.id}" ${activeModFilter === m.id ? 'selected' : ''}>Cap. ${idx + 1} · ${escapeHtml(isEn ? m.titleEn : m.titlePt)} (${mDone}/${mLessons.length})</option>`;
          }).join('')}
        </select>
      </div>

      <div class="sg-drawer-list">
        ${filteredLessons.length === 0
          ? `<p class="empty-hint">${escapeHtml(t(state.lang, 'sgNoFilteredLessons'))}</p>`
          : filteredLessons.map((ls) => `
            <button type="button" class="sg-drawer-item ${ls.id === currentLesson.id ? 'is-selected' : ''} ${doneSet.has(ls.id) ? 'is-done' : ''}" data-sg-action="selectLesson" data-id="${ls.id}">
              <span class="mono-tag">#${String(ls.number).padStart(2, '0')}</span>
              <span class="sg-drawer-item-title">${escapeHtml(isEn ? ls.titleEn : ls.titlePt)}</span>
              <span class="mono-tag">${escapeHtml(ls.duration)}</span>
            </button>
          `).join('')}
      </div>
    </div>
  ` : '';

  // --- Stepper 3 Lições (Espelhando o Print 3 do Oud Visualizer) ---
  const stepperHtml = windowLessons.map((ls) => {
    const selected = ls.id === currentLesson.id;
    const lsDone = doneSet.has(ls.id);
    return `
      <button type="button" class="sg-step-pill ${selected ? 'is-selected' : ''} ${lsDone ? 'is-done' : ''}" data-sg-action="selectLesson" data-id="${ls.id}">
        <span class="sg-step-num" dir="ltr">#${ls.number}</span>
        <span class="sg-step-text">
          <strong>${escapeHtml(isEn ? ls.titleEn : ls.titlePt)}</strong>
          <small>${escapeHtml(ls.duration)}${lsDone ? ' · ✓' : ''}</small>
        </span>
      </button>
    `;
  }).join('');

  // --- Glossário da Lição ---
  const glTerms = (currentLesson.glossaryIds || [])
    .map((gid) => getGlossaryTermById(gid))
    .filter(Boolean);

  // --- Ferramentas Sugeridas da Lição ---
  const suggestedTools = [];
  if (currentLesson.suggestLivePitch) suggestedTools.push({ id: 'line', ico: 'mic', label: t(state.lang, 'sgOpenLineMode') });
  if (currentLesson.suggestScala) suggestedTools.push({ id: 'scala', ico: 'flask', label: t(state.lang, 'sgOpenScalaLab') });
  if (currentLesson.suggestRadar) suggestedTools.push({ id: 'radar', ico: 'wheel', label: isEn ? 'Harmonic Wheel' : 'Roda 360°' });
  if (currentLesson.suggestTension) suggestedTools.push({ id: 'tension', ico: 'wrench', label: isEn ? 'Tension' : 'Tensão' });
  if (currentLesson.suggestEar) suggestedTools.push({ id: 'ear', ico: 'headphones', label: isEn ? 'Ear Trainer' : 'Treino Auditivo' });

  // --- Conteúdo das 3 Sub-abas (Guia da Lição | Praticar | Meu Progresso) ---
  const srsQueue = getSrsReviewQueue(STUDY_LESSONS);
  let subPaneHtml = '';
  if (sgUi.subTab === 'guide') {
    const guideBody = sgUi.readMode === 'mission'
      ? `
        <div class="sg-mission-grid">
          <div class="sg-mission-box">
            <div class="at-card-kicker">${iconSvg('guitar', 13)} ${isEn ? 'WHAT TO PRACTICE ON THE FRETBOARD' : 'O QUE PRATICAR NO BRAÇO'}</div>
            <p>${escapeHtml(isEn ? currentLesson.taskEn : currentLesson.taskPt)}</p>
          </div>
          <div class="sg-mission-box">
            <div class="at-card-kicker">${iconSvg('headphones', 13)} ${isEn ? 'EAR & TECHNIQUE TIP' : 'DICA DE OUVIDO E TÉCNICA'}</div>
            <p>${escapeHtml(isEn ? currentLesson.earTipEn : currentLesson.earTipPt)}</p>
          </div>
        </div>
        ${glTerms.length ? `
          <div class="sg-glossary-row">
            ${glTerms.map((term) => `
              <button type="button" class="btn-mini" data-sg-action="openGlossary" data-gid="${term.id}">
                ${iconSvg('book', 13)} ${escapeHtml((isEn ? term.termEn : term.termPt).split('(')[0].trim())}
              </button>
            `).join('')}
          </div>
        ` : ''}
      `
      : (dossier ? `
        <div class="sg-deep-grid">
          <div class="sg-mission-box">
            <div class="at-card-kicker">${iconSvg('book', 13)} ${escapeHtml(t(state.lang, 'structureTitle'))}</div>
            <p>${escapeHtml(isEn ? dossier.structureEn : dossier.structurePt)}</p>
          </div>
          <div class="sg-mission-box">
            <div class="at-card-kicker">${iconSvg('tuning', 13)} ${escapeHtml(t(state.lang, 'temperamentTitle'))}</div>
            <p>${escapeHtml(isEn ? dossier.temperamentEn : dossier.temperamentPt)}</p>
          </div>
          <div class="sg-mission-box">
            <div class="at-card-kicker">${iconSvg('warn', 13)} ${escapeHtml(t(state.lang, 'sgPitfallTitle'))}</div>
            <p>${escapeHtml(isEn ? dossier.pitfallEn : dossier.pitfallPt)}</p>
          </div>
          <div class="sg-mission-box">
            <div class="at-card-kicker">${iconSvg('flask', 13)} ${escapeHtml(t(state.lang, 'sgExperimentTitle'))}</div>
            <p>${escapeHtml(isEn ? dossier.experimentEn : dossier.experimentPt)}</p>
          </div>
        </div>
        <div class="sg-rep-strip">
          <strong>${escapeHtml(t(state.lang, 'repertoireTitle'))}:</strong>
          <span>${escapeHtml(dossier.repertoire || '—')}</span>
        </div>
        <div class="sg-biblio-strip">
          <div class="at-card-kicker">${iconSvg('book', 13)} ${escapeHtml(getBibliographyHeading(state.lang))}</div>
          <ul class="sg-biblio-list">
            ${resolveBibliographyForLesson({
              studioId: 'fretlab',
              lessonId: typeof activeLesson !== 'undefined' ? (activeLesson?.id || '') : (state?.studyLessonId || ''),
              moduleId: typeof activeLesson !== 'undefined' ? (activeLesson?.moduleId || '') : '',
              textHint: [dossier.structurePt, dossier.temperamentPt, dossier.repertoire].join(' '),
              maxItems: 3
            }).map((ref) => `<li class="sg-biblio-item"><strong>${escapeHtml(formatCitationText(ref))}</strong> <span>${escapeHtml(isEn ? ref.noteEn : ref.notePt)}</span></li>`).join('')}
          </ul>
        </div>
      ` : `<p class="empty-hint">—</p>`);

    subPaneHtml = `
      <div class="sg-read-toolbar">
        <div class="sg-read-switch" role="tablist">
          <button type="button" class="sg-read-pill ${sgUi.readMode === 'mission' ? 'is-active' : ''}" data-sg-action="setReadMode" data-val="mission">
            ${iconSvg('guitar', 13)} ${isEn ? 'Practical Mission' : 'Missão Prática'}
          </button>
          <button type="button" class="sg-read-pill ${sgUi.readMode === 'deep' ? 'is-active' : ''}" data-sg-action="setReadMode" data-val="deep">
            ${iconSvg('book', 13)} ${isEn ? 'Deep Dive' : 'Aprofundamento'}
          </button>
        </div>
        <button type="button" class="btn-mini" data-sg-action="openGlossary" data-gid="${glTerms[0]?.id || ''}">
          ${iconSvg('book', 13)} ${isEn ? 'Open Glossary' : 'Ver no Glossário'}
        </button>
      </div>
      ${guideBody}
    `;
  } else if (sgUi.subTab === 'practice') {
    subPaneHtml = `
      <div class="sg-practice-bench">
        <div class="sg-mission-box">
          <div class="at-card-kicker">${iconSvg('bolt', 13)} ${isEn ? 'GUIDED STUDIO ACTIONS' : 'BANCADA PRÁTICA DA LIÇÃO'}</div>
          <p>${isEn
            ? 'Load this lesson directly into any studio module with the right scale, root, and tuning pre-configured.'
            : 'Carregue esta lição diretamente em qualquer módulo do estúdio com a escala, tônica e afinação já configuradas.'}</p>
          <div class="pill-row" style="flex-wrap:wrap;margin-top:10px">
            <button type="button" class="btn-primary" data-sg-action="applyLesson" data-id="${currentLesson.id}">
              ▶ ${isEn ? 'Apply on Fretboard' : 'Aplicar no Braço'}
            </button>
            <button type="button" class="btn-mini" data-sg-action="openTool" data-tool="line" data-id="${currentLesson.id}">
              ${iconSvg('mic', 13)} ${isEn ? 'Live Tuner / Line' : 'Afinador / Line Mode'}
            </button>
            <button type="button" class="btn-mini" data-sg-action="openTool" data-tool="etude" data-id="${currentLesson.id}">
              ${iconSvg('staff', 13)} ${isEn ? 'Etude Generator' : 'Estudos (Etudes)'}
            </button>
            <button type="button" class="btn-mini" data-sg-action="openTool" data-tool="vamp" data-id="${currentLesson.id}">
              ${iconSvg('rhythm', 13)} Vamp / Groove
            </button>
            <button type="button" class="btn-mini" data-sg-action="openTool" data-tool="ear" data-id="${currentLesson.id}">
              ${iconSvg('headphones', 13)} ${isEn ? 'Ear Trainer' : 'Treino Auditivo'}
            </button>
            ${suggestedTools.map((tl) => `
              <button type="button" class="btn-mini active-mini" data-sg-action="openTool" data-tool="${tl.id}" data-id="${currentLesson.id}">
                ${iconSvg(tl.ico, 13)} ${escapeHtml(tl.label)}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="sg-mission-box" id="sgSrsReviewBox">
          <div class="at-card-kicker">${iconSvg('rhythm', 13)} ${isEn ? 'SPACED REPETITION (SRS)' : 'REVISÃO ESPAÇADA (SRS)'} · ${srsQueue.due.length} ${isEn ? 'due' : 'pendentes'}</div>
          ${srsQueue.due.length
            ? `<div class="pill-row" style="flex-wrap:wrap;margin-top:8px">
                ${srsQueue.due.slice(0, 4).map((it) => `<button type="button" class="btn-mini active-mini" data-sg-action="reviewLesson" data-id="${it.lessonId}">${escapeHtml(isEn ? it.titleEn : it.titlePt)}</button>`).join('')}
              </div>`
            : `<p class="empty-hint" style="margin-top:8px">${srsQueue.trackedCount
                ? (isEn ? `All caught up! Next review in ${srsQueue.upcoming[0]?.daysUntilDue || 1}d.` : `Em dia! Próxima revisão em ${srsQueue.upcoming[0]?.daysUntilDue || 1} dia(s).`)
                : (isEn ? 'Complete a lesson to activate spaced repetition.' : 'Conclua uma lição para ativar a fila de revisão espaçada.')}</p>`}
        </div>
      </div>
    `;
  } else {
    // Sub-aba 3: Meu Progresso (barras por nível + histórico sparkline)
    const history = loadStudyHistory();
    const earTotal = Number(state.earStats?.total || 0);
    const earAcc = earTotal > 0 ? Math.round((Number(state.earStats.correct || 0) / earTotal) * 100) : 0;

    const levelRows = ['foundation', 'intermediate', 'advanced', 'master'].map((lvKey) => {
      const lvList = STUDY_LESSONS.filter((l) => l.level === lvKey);
      const lvDone = lvList.filter((l) => doneSet.has(l.id)).length;
      const lvPct = lvList.length ? Math.round((lvDone / lvList.length) * 100) : 0;
      const lbl = isEn ? LEVEL_META[lvKey].en : LEVEL_META[lvKey].pt;
      return `
        <div class="sg-lvl-row">
          <div class="sg-lvl-head">
            <span>${escapeHtml(lbl)}</span>
            <span class="mono-tag" dir="ltr">${lvDone}/${lvList.length} (${lvPct}%)</span>
          </div>
          <div class="sg-progress-track"><div class="sg-progress-fill" style="width:${lvPct}%"></div></div>
        </div>
      `;
    }).join('');

    subPaneHtml = `
      <div class="sg-progress-grid">
        <div class="sg-mission-box">
          <div class="at-card-kicker">${iconSvg('grad', 13)} ${isEn ? 'PROGRESS BY LEVEL' : 'EVOLUÇÃO POR NÍVEL'}</div>
          <div class="sg-lvl-list">${levelRows}</div>
        </div>
        <div class="sg-mission-box" id="sgProgressHistoryMount">
          <div class="at-card-kicker">${iconSvg('chart', 13)} ${escapeHtml(t(state.lang, 'historyTitle'))} · Ear ${earAcc}%</div>
          ${history.length === 0
            ? `<p class="empty-hint" style="margin-top:8px">${escapeHtml(t(state.lang, 'historyEmpty'))}</p>`
            : `
              ${buildEvolutionSparklineSvg(history)}
              <div class="sayr-history-chips" dir="ltr" style="margin-top:8px">
                ${history.slice(-4).reverse().map((ev) => `<span class="mono-tag">${escapeHtml(ev.scaleName)} · ${escapeHtml(ev.tuningShort)} (${ev.scorePct}%)</span>`).join('')}
              </div>
            `}
        </div>
      </div>
    `;
  }

  setSafeHtml(container, `
    <div class="sg-atelier-shell">
      <!-- Nível 1: Topbar de 2 andares (Capítulos & Índice + Progresso | Stepper 3 lições) -->
      <div class="sg-atelier-topbar">
        <button type="button" class="btn-mini sg-index-btn ${sgUi.drawerOpen ? 'active-mini' : ''}" id="btnSgToggleDrawer" data-sg-action="toggleDrawer">
          ${iconSvg('book', 14)} ${isEn ? 'Chapters & Index' : 'Capítulos & Índice'} ${sgUi.drawerOpen ? '▴' : '▾'}
        </button>

        <div class="sg-progress-meter">
          <div class="sg-progress-meta" dir="ltr">
            <span>${doneCount}/${totalCount}</span>
            <strong>${pct}%</strong>
          </div>
          <div class="sg-progress-track">
            <div class="sg-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="sg-quick-stepper">
          <button type="button" class="sg-nav-arrow" data-sg-action="prevLesson" aria-label="${isEn ? 'Previous lesson' : 'Lição anterior'}" ${curIdx <= 0 ? 'disabled' : ''}>◀</button>
          <div class="sg-step-pills">${stepperHtml}</div>
          <button type="button" class="sg-nav-arrow" data-sg-action="nextLesson" aria-label="${isEn ? 'Next lesson' : 'Próxima lição'}" ${curIdx >= totalCount - 1 ? 'disabled' : ''}>▶</button>
        </div>
      </div>

      ${drawerHtml}

      <!-- Nível 2: Cartão Focado da Lição Ativa -->
      <article class="sg-workspace-card">
        <div class="sg-workspace-head">
          <div class="sg-workspace-title-block">
            <div class="sg-workspace-kicker">
              ${iconSvg('book', 12)}
              <span>CAP. ${modIndex} · ${escapeHtml(modTitle.toUpperCase())} · ${isEn ? 'LESSON' : 'LIÇÃO'} ${currentLesson.number}/${totalCount}</span>
              <span class="soft-tag" dir="ltr">${escapeHtml(tunBadge)}</span>
            </div>
            <h3 class="sg-workspace-h3">${escapeHtml(lessonTitle)}</h3>
            <p class="sg-workspace-summary">${escapeHtml(lessonSummary)}</p>
          </div>

          <div class="sg-workspace-actions">
            <button type="button" class="btn-primary" id="btnSgApplyActive" data-sg-action="applyLesson" data-id="${currentLesson.id}">
              ▶ ${isEn ? 'Apply on Fretboard' : 'Aplicar no Braço'}
            </button>
            <button type="button" class="btn-mini sg-example-btn" data-sg-action="playExample" data-id="${currentLesson.id}">
              ${iconSvg('volume', 13)} ${isEn ? 'Example' : 'Exemplo'}
            </button>
            <button type="button" class="btn-mini ${isDone ? 'active-mini' : ''}" data-sg-action="toggleDone" data-id="${currentLesson.id}">
              ${isDone ? '✓ ' + (isEn ? 'Done' : 'Concluída') : '○ ' + (isEn ? 'Complete' : 'Concluir')}
            </button>
            <button type="button" class="sg-circle-btn" data-sg-action="nextLesson" title="${isEn ? 'Next Lesson' : 'Próxima Lição'}" aria-label="Next" ${curIdx >= totalCount - 1 ? 'disabled' : ''}>→</button>
          </div>
        </div>

        <!-- Nível 3: 3 Sub-abas Limpas -->
        <div class="sg-subtabs" role="tablist">
          <button type="button" class="sg-subtab-btn ${sgUi.subTab === 'guide' ? 'is-active' : ''}" data-sg-action="setSubTab" data-val="guide" role="tab" aria-selected="${sgUi.subTab === 'guide'}">
            ${iconSvg('book', 14)} ${isEn ? 'Lesson Guide' : 'Guia da Lição'}
          </button>
          <button type="button" class="sg-subtab-btn ${sgUi.subTab === 'practice' ? 'is-active' : ''}" data-sg-action="setSubTab" data-val="practice" role="tab" aria-selected="${sgUi.subTab === 'practice'}">
            ${iconSvg('wheel', 14)} ${isEn ? 'Practice' : 'Praticar'}
          </button>
          <button type="button" class="sg-subtab-btn ${sgUi.subTab === 'progress' ? 'is-active' : ''}" data-sg-action="setSubTab" data-val="progress" role="tab" aria-selected="${sgUi.subTab === 'progress'}">
            ${iconSvg('chart', 14)} ${isEn ? 'My Progress' : 'Meu Progresso'}
          </button>
        </div>

        <div class="sg-subpane">
          ${subPaneHtml}
        </div>
      </article>
    </div>
  `);

  const chapSel = container.querySelector('#selStudyChapter');
  if (chapSel) {
    chapSel.addEventListener('change', (ev) => {
      const val = /** @type {HTMLSelectElement} */ (ev.target).value;
      setState({ studyModuleFilter: val });
    });
  }

  container.onclick = (e) => {
    const btn = e.target instanceof Element ? e.target.closest('button[data-sg-action]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-sg-action');
    const st = getState();

    if (act === 'toggleDrawer') {
      sgUi.drawerOpen = !sgUi.drawerOpen;
      renderStudyGuideView(st);
    } else if (act === 'selectLesson') {
      sgUi.selectedLessonId = btn.getAttribute('data-id') || currentLesson.id;
      sgUi.drawerOpen = false;
      renderStudyGuideView(st);
    } else if (act === 'prevLesson') {
      const prev = STUDY_LESSONS[Math.max(0, curIdx - 1)];
      if (prev) {
        sgUi.selectedLessonId = prev.id;
        renderStudyGuideView(st);
      }
    } else if (act === 'nextLesson') {
      const next = STUDY_LESSONS[Math.min(STUDY_LESSONS.length - 1, curIdx + 1)];
      if (next) {
        sgUi.selectedLessonId = next.id;
        renderStudyGuideView(st);
      }
    } else if (act === 'setSubTab') {
      sgUi.subTab = /** @type {'guide' | 'practice' | 'progress'} */ (btn.getAttribute('data-val') || 'guide');
      renderStudyGuideView(st);
    } else if (act === 'setReadMode') {
      sgUi.readMode = /** @type {'mission' | 'deep'} */ (btn.getAttribute('data-val') || 'mission');
      renderStudyGuideView(st);
    } else if (act === 'filterLevel') {
      setState({ studyLevelFilter: btn.getAttribute('data-val'), studyModuleFilter: 'all' });
    } else if (act === 'filterStatus') {
      setState({ studyStatusFilter: btn.getAttribute('data-val') });
    } else if (act === 'toggleDone') {
      const id = btn.getAttribute('data-id');
      const cur = new Set(st.completedLessons || []);
      const markedNow = !cur.has(id);
      if (markedNow) cur.add(id);
      else cur.delete(id);
      if (markedNow) {
        recordLessonReview(id, 4);
        recordStudyEvent({
          kind: 'lesson_done',
          scaleName: lessonTitle.slice(0, 32),
          tuningShort: tunBadge,
          scorePct: 100
        });
      }
      setState({ completedLessons: [...cur] });
    } else if (act === 'openGlossary') {
      setState({
        glossaryCategory: 'all',
        glossarySearch: '',
        glossaryFocusId: btn.getAttribute('data-gid') || '',
        activeTab: 'glossary',
        workspaceOpen: true
      });
    } else if (act === 'applyLesson') {
      applyLessonPreset(btn.getAttribute('data-id'), null);
      showToast(isEn ? `Applied: ${lessonTitle}` : `Aplicado no braço: ${lessonTitle}`, 'success');
    } else if (act === 'playExample') {
      playLessonExample(btn.getAttribute('data-id'));
    } else if (act === 'reviewLesson') {
      const rid = btn.getAttribute('data-id');
      if (rid) {
        recordLessonReview(rid, 4);
        sgUi.selectedLessonId = rid;
        sgUi.subTab = 'guide';
        applyLessonPreset(rid, null);
        renderStudyGuideView(getState());
      }
        } else if (act === 'openTool') {
      applyLessonPreset(btn.getAttribute('data-id'), btn.getAttribute('data-tool'));
    }
  };
}

function playLessonExample(lessonId) {
  const lesson = STUDY_LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return;
  const sc = DB.scales.find((s) => s.id === lesson.preset.scaleId) || DB.scales[0];
  synthEngine.stopScaleSequence();
  synthEngine.playScaleSequence({
    rootQ: lesson.preset.rootQ,
    intervalsQ: sc.intervalsQ,
    bpm: 108
  });
}

function applyLessonPreset(lessonId, jumpTab = null) {
  const lesson = STUDY_LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return;
  sgUi.selectedLessonId = lesson.id;
  const p = lesson.preset;
  const st = getState();

  const tun = DB.tunings.find((item) => item.id === p.tuningId) || DB.tunings[0];
  const rhy = DB.rhythms.find((item) => item.id === p.rhythmId) || DB.rhythms[0];
  const vp = p.vampPresetId ? VAMP_PRESETS.find((v) => v.id === p.vampPresetId) : null;

  stopEtudePlayback();
  stopVampPlayback();
  synthEngine.stopScaleSequence();

  const droneFifth = (p.scaleId === 'raga_marwa' || p.scalaPresetId === 'bohlen_pierce_13') ? false : st.droneFifth;
  synthEngine.updateDrone(Boolean(p.droneOn), p.rootQ, droneFifth);

  const nextNotMode = p.voicingOverlayOn ? 'voicing' : (p.etudePatternId ? 'etude' : 'scale');

  setState({
    activeLessonId: lesson.id,
    category: 'all',
    temperamentFilter: 'all',
    scaleSearch: '',
    customScaleIntervalsQ: null,
    scaleId: p.scaleId,
    rootQ: p.rootQ,
    stringCount: tun.stringsQ.length,
    tuningId: tun.id,
    customStringsQ: [...tun.stringsQ],
    microMode: p.microMode || 'bend',
    chordId: p.chordId || st.chordId,
    harmonyMode: 'catalog',
    selectedVoicingIdx: 0,
    voicingOverlayOn: Boolean(p.voicingOverlayOn),
    rhythmId: rhy.id,
    rhythmSteps: [...rhy.steps],
    etudePatternId: p.etudePatternId || st.etudePatternId,
    etudeActiveIdx: -1,
    ...(vp ? { vampPresetId: vp.id, vampSteps: vp.steps.map((s) => ({ ...s })), vampBpm: vp.bpm, vampBeatsPerBar: vp.beatsPerBar, vampActiveStepIdx: 0 } : {}),
    scalaPresetId: p.scalaPresetId || st.scalaPresetId,
    scalaCustomText: p.scalaPresetId ? '' : st.scalaCustomText,
    scalaOverlayOn: Boolean(p.scalaOverlayOn),
    droneOn: Boolean(p.droneOn),
    droneFifth,
    harmonicsOn: Boolean(p.harmonicsOn),
    notationMode: nextNotMode,
    inspectedNote: null,
    activeTab: jumpTab || st.activeTab,
    workspaceOpen: true
  });

  if (jumpTab === 'line') {
    startLineMode();
    return;
  }

  if (!jumpTab) {
    if (lesson.audioAction === 'VOICING') {
      const v = getState().computedVoicings?.[0];
      if (v) synthEngine.strumVoicing(v);
    } else if (lesson.audioAction === 'ETUDE') {
      toggleEtudePlayback();
    } else if (lesson.audioAction === 'RHYTHM' && !getState().rhythmPlaying) {
      toggleRhythmPlayback();
    } else if (lesson.audioAction === 'VAMP') {
      toggleVampPlayback();
    }
  }
}

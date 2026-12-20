// @ts-check
/**
 * assignmentView.js — Modal Criador de Tarefas (Professor) + Faixa de Missão (Aluno) v10.8.0
 */
import { DB } from '../core/database.js';
import { qToNoteName } from '../core/theory24.js';
import {
  buildAssignmentBundle,
  buildStudentReportBundle,
  encodeAssignmentLink,
  parseAssignmentFromHash,
  sanitizeAssignment
} from '../core/assignmentCodec.js';
import { parseSayrPack } from '../core/sayrPack.js';
import { triggerFileDownload } from '../core/exportEngine.js';
import { recordStudyEvent } from '../core/studyProgressLog.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import {
  findTuningById,
  getActiveScale,
  getActiveTuning,
  getState,
  setState
} from '../state/store.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
const asgUi = {
  modalOpen: false,
  /** @type {any} */
  activeAssignment: null,
  /** @type {Set<number>} */
  checkedSteps: new Set(),
  /** @type {any} */
  studentReportPreview: null,
  studentName: '',
  studentNotes: ''
};

export function setAssignmentModalOpen(open) {
  asgUi.modalOpen = Boolean(open);
  renderAssignmentUi(getState());
}

export function loadAssignmentIntoStage(rawAssignment, applyState = true) {
  const clean = sanitizeAssignment(rawAssignment);
  if (!clean) return false;
  asgUi.activeAssignment = clean;
  asgUi.checkedSteps = new Set();

  if (applyState) {
    const st = getState();
    const tun = clean.tuningId ? findTuningById(clean.tuningId, st) : null;
    const sc = clean.scaleId ? DB.scales.find((s) => s.id === clean.scaleId) : null;
    setState({
      ...(sc ? { scaleId: sc.id, customScaleIntervalsQ: null } : {}),
      ...(Number.isInteger(clean.rootQ) ? { rootQ: clean.rootQ } : {}),
      ...(tun ? { tuningId: tun.id, stringCount: tun.stringsQ.length, customStringsQ: [...tun.stringsQ] } : {}),
      bpm: clean.targetBpm || st.bpm,
      fingeringSystem: clean.fingeringSystem || 'none',
      fingeringShapeIdx: clean.fingeringShapeIdx || 0,
      fretDisplayMode: clean.fretWindowOn ? 'position' : (st.fretDisplayMode === 'clean' ? 'octave' : st.fretDisplayMode),
      fretWindowOn: Boolean(clean.fretWindowOn),
      fretWindowStart: clean.fretWindowStart || 0
    });
  }
  renderAssignmentUi(getState());
  return true;
}

export function hydrateAssignmentFromLocation() {
  if (typeof window === 'undefined') return;
  const fromHash = parseAssignmentFromHash(window.location.hash || '');
  if (fromHash) {
    loadAssignmentIntoStage(fromHash, false);
  }
}

export function renderAssignmentUi(state) {
  renderAssignmentBanner(state);
  renderAssignmentModal(state);
}

function renderAssignmentBanner(state) {
  const banner = document.getElementById('assignmentBanner');
  if (!banner) return;
  const asg = asgUi.activeAssignment;
  if (!asg) {
    banner.hidden = true;
    banner.replaceChildren();
    return;
  }

  banner.hidden = false;
  const isEn = state.lang !== 'pt';
  const totalSteps = asg.checklist.length;
  const doneSteps = asgUi.checkedSteps.size;

  setSafeHtml(banner, `
    <div class="at-asg-head">
      <div class="at-asg-title-wrap">
        <span class="at-card-kicker">${iconSvg('grad', 13)} ${isEn ? 'STUDENT ASSIGNMENT' : 'MISSÃO DA TAREFA'}${asg.teacher ? ` · ${escapeHtml(asg.teacher)}` : ''}</span>
        <strong>${escapeHtml(asg.title)}</strong>
        ${asg.instructions ? `<p class="at-asg-desc">${escapeHtml(asg.instructions)}</p>` : ''}
      </div>
      <div class="pill-row">
        <span class="soft-tag" dir="ltr">${asg.targetBpm} BPM · ${asg.targetMinutes} min</span>
        <button type="button" class="btn-mini" data-asg-act="applyTarget">${iconSvg('fretboard', 13)} ${isEn ? 'Apply Setup' : 'Aplicar no Braço'}</button>
        <button type="button" class="btn-mini" data-asg-act="exportReport">${iconSvg('book', 13)} ${isEn ? 'Export Report .sayrpack' : 'Relatório .sayrpack'}</button>
        <button type="button" class="btn-primary" data-asg-act="completeAsg">✓ ${isEn ? 'Finish' : 'Concluir'} (${doneSteps}/${totalSteps})</button>
        <button type="button" class="at-popover-close" data-asg-act="dismissBanner" aria-label="Fechar">✕</button>
      </div>
    </div>
    <div class="at-asg-checklist">
      ${asg.checklist.map((step, idx) => {
        const checked = asgUi.checkedSteps.has(idx);
        return `
          <button type="button" class="btn-mini ${checked ? 'active-mini' : ''}" data-asg-act="toggleCheck" data-idx="${idx}">
            ${checked ? '✓' : '○'} ${escapeHtml(step)}
          </button>
        `;
      }).join('')}
    </div>
  `);

  banner.onclick = (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('button[data-asg-act]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-asg-act');
    if (act === 'toggleCheck') {
      const idx = Number(btn.getAttribute('data-idx'));
      if (asgUi.checkedSteps.has(idx)) asgUi.checkedSteps.delete(idx);
      else asgUi.checkedSteps.add(idx);
      renderAssignmentBanner(getState());
    } else if (act === 'applyTarget') {
      loadAssignmentIntoStage(asgUi.activeAssignment, true);
      showToast(isEn ? 'Assignment setup applied' : 'Configuração da tarefa aplicada', 'success');
    } else if (act === 'exportReport') {
      const stNow = getState();
      const bundle = buildStudentReportBundle(stNow, asg, {
        studentName: asgUi.studentName || (isEn ? 'Student' : 'Aluno'),
        checkedIndices: [...asgUi.checkedSteps],
        practicedMinutes: asg.targetMinutes || 15,
        achievedBpm: stNow.bpm || asg.targetBpm || 96,
        notes: asgUi.studentNotes || ''
      });
      const slug = (asg.title || 'sessao').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
      triggerFileDownload(JSON.stringify(bundle, null, 2), `sayr-relatorio-${slug}.sayrpack`, 'application/json');
      showToast(isEn ? 'Student report .sayrpack exported!' : 'Relatório do aluno (.sayrpack) exportado!', 'success');
    } else if (act === 'completeAsg') {
      const tun = getActiveTuning();
      recordStudyEvent({
        kind: 'assignment',
        scaleName: asg.title.slice(0, 32),
        tuningShort: tun.short,
        scorePct: Math.round((Math.max(1, asgUi.checkedSteps.size) / Math.max(1, asg.checklist.length)) * 100)
      });
      showToast(isEn ? 'Assignment logged in My Progress!' : 'Tarefa concluída e registrada em Meu Progresso!', 'success');
      asgUi.activeAssignment = null;
      renderAssignmentBanner(getState());
    } else if (act === 'dismissBanner') {
      asgUi.activeAssignment = null;
      renderAssignmentBanner(getState());
    }
  };
}

function renderAssignmentModal(state) {
  const root = document.getElementById('assignmentModal');
  if (!root) return;
  if (!asgUi.modalOpen) {
    root.hidden = true;
    root.replaceChildren();
    return;
  }

  root.hidden = false;
  const isEn = state.lang !== 'pt';
  const scale = getActiveScale();
  const tuning = getActiveTuning();
  const rootName = qToNoteName(state.rootQ, false);
  const scaleName = isEn ? scale.nameEn : scale.namePt;
  const defaultTitle = isEn
    ? `Study: ${rootName} ${scaleName} (${tuning.short})`
    : `Estudo: ${scaleName} em ${rootName} (${tuning.short})`;

  setSafeHtml(root, `
    <div class="modal-backdrop" data-asg-modal="close"></div>
    <div class="modal-card at-asg-modal-card" role="dialog" aria-modal="true" aria-label="Criar Tarefa">
      <div class="at-popover-header">
        <div class="at-popover-title">
          ${iconSvg('grad', 17)}
          <h3>${isEn ? 'Create Study Assignment (Teacher Mode)' : 'Criar Tarefa de Estudo (Modo Professor)'}</h3>
        </div>
        <button type="button" class="at-popover-close" data-asg-modal="close" aria-label="Fechar">✕</button>
      </div>

      <div class="at-asg-context-pill">
        <span>${iconSvg('guitar', 13)} ${escapeHtml(tuning.short)} (${state.customStringsQ.length}c) · ${escapeHtml(scaleName)} (${escapeHtml(rootName)}) · ${state.bpm} BPM</span>
      </div>

      <div class="at-pop-body">
        ${asgUi.studentReportPreview ? `
          <div class="at-asg-context-pill">
            <span>
              <strong>${isEn ? 'Student Report' : 'Relatório do Aluno'}: ${escapeHtml(asgUi.studentReportPreview.studentName)}</strong>
              · ${escapeHtml(asgUi.studentReportPreview.assignmentTitle)}
              · ${asgUi.studentReportPreview.scorePct}% (${asgUi.studentReportPreview.completedSteps}/${asgUi.studentReportPreview.totalSteps})
              · ${asgUi.studentReportPreview.achievedBpm || '—'} BPM
              ${asgUi.studentReportPreview.notes ? ` · "${escapeHtml(asgUi.studentReportPreview.notes)}"` : ''}
            </span>
          </div>
        ` : ''}
        <div class="at-pop-grid-2">
          <div class="at-field">
            <label for="inpAsgTitle">${isEn ? 'Assignment Title' : 'Título da Tarefa'}</label>
            <input type="text" id="inpAsgTitle" value="${escapeHtml(defaultTitle)}" maxlength="80" />
          </div>
          <div class="at-field">
            <label for="inpAsgTeacher">${isEn ? 'Teacher / Studio' : 'Professor / Escola'}</label>
            <input type="text" id="inpAsgTeacher" placeholder="${isEn ? 'Optional' : 'Opcional'}" maxlength="60" />
          </div>
        </div>

        <div class="at-pop-grid-2">
          <div class="at-field">
            <label for="inpAsgBpm">${isEn ? 'Target BPM' : 'BPM Alvo'}</label>
            <input type="text" id="inpAsgBpm" value="${state.bpm}" maxlength="4" />
          </div>
          <div class="at-field">
            <label for="inpAsgMinutes">${isEn ? 'Practice Goal (min)' : 'Meta de Prática (min)'}</label>
            <input type="text" id="inpAsgMinutes" value="15" maxlength="3" />
          </div>
        </div>

        <div class="at-field">
          <label for="inpAsgNotes">${isEn ? 'Instructions & Focus' : 'Instruções & Foco Pedagógico'}</label>
          <textarea id="inpAsgNotes" rows="2" placeholder="${isEn ? 'Focus on clean articulation and target notes...' : 'Ex.: Priorize articulação limpa, acentuação na tônica e controle de micro-bend...'}"></textarea>
        </div>

        <div class="at-field">
          <label for="inpAsgChecklist">${isEn ? 'Practice Checklist (one item per line)' : 'Checklist do Aluno (1 item por linha)'}</label>
          <textarea id="inpAsgChecklist" rows="3">${isEn
            ? 'Map root notes across all strings\nPlay ascending/descending cleanly at target BPM\nImprovise 4 bars resolving on the tonic'
            : 'Mapear as tônicas em todas as cordas\nExecutar ascendente e descendente no BPM alvo\nImprovisar 4 compassos resolvendo na tônica'}</textarea>
        </div>

        <div class="at-pop-footer-ribbon">
          <div class="pill-row">
            <label class="btn-mini" style="cursor:pointer">
              ${iconSvg('book', 13)} ${isEn ? 'Import .sayrpack' : 'Importar .sayrpack'}
              <input type="file" id="inpImportAsgFile" accept=".sayrpack,.json" hidden />
            </label>
          </div>
          <div class="pill-row">
            <button type="button" class="btn-mini" id="btnPreviewStudentAssignment" data-asg-modal="preview">${iconSvg('eye', 13)} ${isEn ? 'Student View' : 'Ver como Aluno'}</button>
            <button type="button" class="btn-mini" data-asg-modal="copyLink">${iconSvg('link', 13)} ${isEn ? 'Copy Link' : 'Copiar Link'}</button>
            <button type="button" class="btn-primary" data-asg-modal="exportPack">${iconSvg('grad', 13)} ${isEn ? 'Export .sayrpack' : 'Exportar .sayrpack'}</button>
          </div>
        </div>
      </div>
    </div>
  `);

  const readForm = () => {
    const title = (/** @type {HTMLInputElement | null} */ (root.querySelector('#inpAsgTitle'))?.value || defaultTitle).trim();
    const teacher = (/** @type {HTMLInputElement | null} */ (root.querySelector('#inpAsgTeacher'))?.value || '').trim();
    const targetBpm = Number(/** @type {HTMLInputElement | null} */ (root.querySelector('#inpAsgBpm'))?.value) || state.bpm;
    const targetMinutes = Number(/** @type {HTMLInputElement | null} */ (root.querySelector('#inpAsgMinutes'))?.value) || 15;
    const instructions = (/** @type {HTMLTextAreaElement | null} */ (root.querySelector('#inpAsgNotes'))?.value || '').trim();
    const rawCheck = (/** @type {HTMLTextAreaElement | null} */ (root.querySelector('#inpAsgChecklist'))?.value || '').trim();
    const checklist = rawCheck.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 6);
    return { title, teacher, targetBpm, targetMinutes, instructions, checklist };
  };

  const fileInp = root.querySelector('#inpImportAsgFile');
  if (fileInp) {
    fileInp.addEventListener('change', async (ev) => {
      const f = /** @type {HTMLInputElement} */ (ev.target).files?.[0];
      if (!f) return;
      const txt = await f.text();
      const parsed = parseSayrPack(txt);
      if (!parsed.ok) {
        showToast(isEn ? 'Invalid .sayrpack file' : 'Arquivo .sayrpack inválido', 'warn');
        return;
      }
      if (parsed.patch?.studentReport) {
        asgUi.studentReportPreview = parsed.patch.studentReport;
        renderAssignmentModal(getState());
        showToast(isEn ? 'Student report loaded for review!' : 'Relatório do aluno carregado para revisão!', 'success');
        return;
      }
      if (!parsed.patch?.activeAssignment) {
        showToast(isEn ? 'No teacher assignment found in file' : 'Nenhuma tarefa encontrada neste .sayrpack', 'warn');
        return;
      }
      asgUi.studentReportPreview = null;
      asgUi.modalOpen = false;
      loadAssignmentIntoStage(parsed.patch.activeAssignment, true);
      showToast(isEn ? 'Assignment loaded!' : 'Tarefa carregada no palco!', 'success');
    });
  }

  root.onclick = (ev) => {
    const target = ev.target instanceof Element ? ev.target.closest('[data-asg-modal]') : null;
    if (!target) return;
    const act = target.getAttribute('data-asg-modal');
    const st = getState();

    if (act === 'close') {
      setAssignmentModalOpen(false);
    } else if (act === 'preview') {
      const bundle = buildAssignmentBundle(st, readForm());
      asgUi.modalOpen = false;
      loadAssignmentIntoStage(bundle.assignment, false);
    } else if (act === 'copyLink') {
      const url = encodeAssignmentLink(st, readForm());
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      showToast(isEn ? 'Assignment link copied!' : 'Link da tarefa copiado!', 'success');
    } else if (act === 'exportPack') {
      const bundle = buildAssignmentBundle(st, readForm());
      const slug = (bundle.assignment?.title || 'tarefa').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36);
      triggerFileDownload(JSON.stringify(bundle, null, 2), `sayr-tarefa-${slug}.sayrpack`, 'application/json');
      showToast(isEn ? 'Assignment .sayrpack exported!' : 'Tarefa .sayrpack exportada!', 'success');
    }
  };
}

if (typeof document !== 'undefined' && !window.__sayrAsgClickBound) {
  window.__sayrAsgClickBound = true;
  document.addEventListener('click', (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('button[data-hm-action="openAssignment"]') : null;
    if (!btn) return;
    setState({ headerMenuOpen: false });
    setAssignmentModalOpen(true);
  });
}

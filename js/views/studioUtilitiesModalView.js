// @ts-check
/**
 * studioUtilitiesModalView.js — Modal Unificado de Utilitários (Onda 4B: Oud -> FretLab)
 * Modos: 'manual' (8 cap.) | 'onboarding' | 'diagnostics' | 'pedal' | 'improv'
 */
import { MANUAL_CHAPTERS, ONBOARDING_STEPS, searchManualChapters } from '../core/manualContent.js';
import { PEDAL_ACTIONS, loadPedalConfig, savePedalConfig, parseMidiPedalToken, resolvePedalAction } from '../core/handsFreePedal.js';
import { IMPROV_ACTS, createImprovArcSession } from '../core/improvArcEngine.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveScale, getActiveTuning, getState, setState } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';
import { pitchDetector } from '../audio/pitchDetector.js';
import { midiMpeBridge } from '../audio/midiMpeBridge.js';
import { toggleVampPlayback } from './vampView.js';
import { toggleRhythmPlayback } from './rhythmView.js';
import { toggleScalePlayback } from './deckPanelsView.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
const MODAL_ID = 'sayrUtilitiesModal';

let activeMode = 'manual';
let manualQuery = '';
let onboardingStepIdx = 0;
let learningActionId = null;
let pedalCfg = loadPedalConfig();
let improvSession = null;
let globalPedalBound = false;

function dispatchPedalAction(actionId) {
  const st = getState();
  if (actionId === 'toggleVamp') {
    toggleVampPlayback();
  } else if (actionId === 'toggleRhythm') {
    toggleRhythmPlayback();
  } else if (actionId === 'toggleScale') {
    toggleScalePlayback();
  } else if (actionId === 'toggleZen') {
    setState({ zenMode: !st.zenMode });
  } else if (actionId === 'nextSetlist' || actionId === 'prevSetlist') {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: actionId === 'nextSetlist' ? 'PageDown' : 'PageUp' }));
  }
}

export function initHandsFreePedalBridge() {
  if (globalPedalBound || typeof window === 'undefined') return;
  globalPedalBound = true;

  window.addEventListener('keydown', (ev) => {
    const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (learningActionId) {
      ev.preventDefault();
      pedalCfg.keyBindings[ev.key] = learningActionId;
      savePedalConfig(pedalCfg);
      showToast(`Pedal tecla "${ev.key}" -> ${learningActionId}`, 'success');
      learningActionId = null;
      if (document.getElementById(MODAL_ID)) renderModal();
      return;
    }
    const act = resolvePedalAction(ev.key, 'key', pedalCfg);
    if (act && ev.key !== 'PageDown' && ev.key !== 'PageUp') {
      ev.preventDefault();
      dispatchPedalAction(act);
    }
  });

  if (typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function') {
    navigator.requestMIDIAccess().then((access) => {
      const bindInput = (input) => {
        const prev = input.onmidimessage;
        input.onmidimessage = (msg) => {
          if (typeof prev === 'function') prev(msg);
          const tok = parseMidiPedalToken(msg?.data);
          if (!tok) return;
          if (learningActionId) {
            pedalCfg.midiBindings[tok] = learningActionId;
            savePedalConfig(pedalCfg);
            showToast(`Pedal MIDI ${tok} -> ${learningActionId}`, 'success');
            learningActionId = null;
            if (document.getElementById(MODAL_ID)) renderModal();
            return;
          }
          const act = resolvePedalAction(tok, 'midi', pedalCfg);
          if (act) dispatchPedalAction(act);
        };
      };
      for (const inp of access.inputs.values()) bindInput(inp);
    }).catch(() => {});
  }
}

export function closeStudioUtilityModal() {
  learningActionId = null;
  const el = document.getElementById(MODAL_ID);
  if (el) el.remove();
}

/**
 * @param {'manual'|'onboarding'|'diagnostics'|'pedal'|'improv'} [mode='manual']
 */
export function openStudioUtilityModal(mode = 'manual') {
  if (typeof document === 'undefined') return;
  activeMode = mode;
  if (mode === 'improv' && !improvSession) {
    const st = getState();
    const sc = getActiveScale();
    improvSession = createImprovArcSession({ scaleIntervalsQ: sc?.intervalsQ, rootQ: st.rootQ });
  }
  renderModal();
}

function renderModal() {
  const st = getState();
  const isEn = st.lang === 'en';
  let wrap = document.getElementById(MODAL_ID);
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.className = 'fl-util-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    document.body.appendChild(wrap);
  }

  const tabs = [
    { id: 'manual', ico: 'book', label: isEn ? 'Manual (8)' : 'Manual (8)' },
    { id: 'onboarding', ico: 'compass', label: isEn ? 'Tutorial' : 'Tutorial' },
    { id: 'improv', ico: 'spark', label: isEn ? 'Improv Coach' : 'Coach Improviso' },
    { id: 'pedal', ico: 'bolt', label: isEn ? 'Pedal MIDI/BT' : 'Pedal MIDI/BT' },
    { id: 'diagnostics', ico: 'chart', label: isEn ? 'Diagnostics' : 'Diagnóstico' }
  ];

  let bodyHtml = '';

  if (activeMode === 'manual') {
    const list = searchManualChapters(manualQuery, st.lang);
    bodyHtml = `
      <div class="fl-util-section">
        <input type="search" id="flManualSearch" class="fl-util-input" placeholder="${isEn ? 'Search manual chapters...' : 'Buscar no manual (ex.: MusicXML, 3NPS, pedal, Scala)...'}" value="${escapeHtml(manualQuery)}" />
        <div class="fl-manual-list">
          ${list.map((ch) => `
            <article class="fl-manual-card">
              <strong>${ch.num}. ${escapeHtml(isEn ? ch.titleEn : ch.titlePt)}</strong>
              <p>${escapeHtml(isEn ? ch.bodyEn : ch.bodyPt)}</p>
            </article>
          `).join('') || `<p class="empty-hint">${isEn ? 'No matching chapters.' : 'Nenhum capítulo encontrado.'}</p>`}
        </div>
      </div>
    `;
  } else if (activeMode === 'onboarding') {
    const step = ONBOARDING_STEPS[onboardingStepIdx] || ONBOARDING_STEPS[0];
    bodyHtml = `
      <div class="fl-util-section">
        <div class="fl-manual-card">
          <span class="mono-tag">${onboardingStepIdx + 1} / ${ONBOARDING_STEPS.length}</span>
          <h4 style="margin:6px 0">${escapeHtml(isEn ? step.titleEn : step.titlePt)}</h4>
          <p>${escapeHtml(isEn ? step.bodyEn : step.bodyPt)}</p>
        </div>
        <div class="pill-row" style="justify-content:space-between">
          <button type="button" class="btn-mini" data-util-act="prevStep" ${onboardingStepIdx <= 0 ? 'disabled' : ''}>${isEn ? 'Previous' : 'Anterior'}</button>
          <button type="button" class="btn-primary" data-util-act="nextStep">${onboardingStepIdx >= ONBOARDING_STEPS.length - 1 ? (isEn ? 'Done' : 'Concluir') : (isEn ? 'Next' : 'Próximo')}</button>
        </div>
      </div>
    `;
  } else if (activeMode === 'improv') {
    const sc = getActiveScale();
    if (!improvSession) {
      improvSession = createImprovArcSession({ scaleIntervalsQ: sc?.intervalsQ, rootQ: st.rootQ });
    }
    const sum = improvSession.getSummary();
    bodyHtml = `
      <div class="fl-util-section">
        <div class="fl-util-row" style="justify-content:space-between">
          <strong>${escapeHtml(isEn ? sc.nameEn : sc.namePt)}</strong>
          <div class="pill-row">
            <span class="mono-tag">${isEn ? 'Scale fit' : 'Na escala'}: ${sum.accuracyPct}%</span>
            <span class="mono-tag">${isEn ? 'Coverage' : 'Cobertura'}: ${sum.coveragePct}%</span>
            <button type="button" class="btn-mini" data-util-act="resetImprov">${isEn ? 'Reset' : 'Reiniciar'}</button>
          </div>
        </div>
        <div class="fl-improv-grid">
          ${IMPROV_ACTS.map((act, idx) => `
            <button type="button" class="fl-improv-act ${sum.actIndex === idx ? 'is-active' : ''}" data-util-act="setAct" data-val="${idx}">
              <strong>${escapeHtml(isEn ? act.nameEn : act.namePt)}</strong>
              <small>${escapeHtml(isEn ? act.tipEn : act.tipPt)}</small>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  } else if (activeMode === 'pedal') {
    const findBindingLabel = (actionId) => {
      const keys = Object.entries(pedalCfg.keyBindings || {}).filter(([, a]) => a === actionId).map(([k]) => `Key:${k}`);
      const mids = Object.entries(pedalCfg.midiBindings || {}).filter(([, a]) => a === actionId).map(([k]) => k);
      return [...keys, ...mids].join(' · ') || '—';
    };
    bodyHtml = `
      <div class="fl-util-section">
        <div class="fl-util-row" style="justify-content:space-between">
          <button type="button" class="btn-mini ${pedalCfg.enabled ? 'active-mini' : ''}" data-util-act="togglePedalEnabled">
            ${pedalCfg.enabled ? (isEn ? 'Pedal Active: ON' : 'Pedal Ativo: ON') : (isEn ? 'Pedal Active: OFF' : 'Pedal Ativo: OFF')}
          </button>
          <span class="mono-tag">${learningActionId ? (isEn ? 'Press any pedal/key now...' : 'Pise no pedal ou pressione tecla...') : (isEn ? 'Web MIDI CC/PC + Bluetooth HID' : 'Web MIDI CC/PC + Bluetooth HID')}</span>
        </div>
        <div class="fl-pedal-list">
          ${PEDAL_ACTIONS.map((a) => `
            <div class="fl-pedal-row">
              <div>
                <strong>${escapeHtml(isEn ? a.labelEn : a.labelPt)}</strong>
                <div class="mono-tag">${escapeHtml(findBindingLabel(a.id))}</div>
              </div>
              <button type="button" class="btn-mini ${learningActionId === a.id ? 'active-mini' : ''}" data-util-act="learnPedal" data-val="${a.id}">
                ${learningActionId === a.id ? (isEn ? 'Listening...' : 'Aguardando...') : (isEn ? 'Learn' : 'Mapear')}
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    const tun = getActiveTuning();
    const audioState = synthEngine.ctx ? `${synthEngine.ctx.state} · ${synthEngine.ctx.sampleRate} Hz` : (isEn ? 'Idle (tap to unlock)' : 'Inativo (toque para iniciar)');
    const dspMode = pitchDetector.workletActive ? 'AudioWorklet (off-thread)' : 'Analyser / Script fallback';
    const midiOut = midiMpeBridge.selectedOutputName || (isEn ? 'None connected' : 'Nenhum conectado');
    const swStatus = (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) ? 'Active (Offline PWA)' : 'Standby';
    bodyHtml = `
      <div class="fl-util-section">
        <div class="fl-diag-grid">
          <div class="fl-manual-card"><strong>AudioContext</strong><p>${escapeHtml(audioState)}</p></div>
          <div class="fl-manual-card"><strong>Pitch DSP</strong><p>${escapeHtml(dspMode)}</p></div>
          <div class="fl-manual-card"><strong>Web MIDI / MPE</strong><p>${escapeHtml(midiOut)}</p></div>
          <div class="fl-manual-card"><strong>${isEn ? 'Active Strings' : 'Cordas Ativas'}</strong><p>${escapeHtml(tun.name)} (${st.customStringsQ.length}c · A4=${st.refA4Hz} Hz)</p></div>
          <div class="fl-manual-card"><strong>Service Worker</strong><p>${escapeHtml(swStatus)}</p></div>
          <div class="fl-manual-card"><strong>${isEn ? 'Study Progress' : 'Progresso'}</strong><p>${(st.completedLessons || []).length} ${isEn ? 'lessons completed' : 'lições concluídas'}</p></div>
        </div>
      </div>
    `;
  }

  setSafeHtml(wrap, `
    <div class="panel fl-util-card">
      <div class="compartment-head">
        <span class="control-label">${iconSvg('chart', 14)} ${isEn ? 'Sayr FretLab Utilities' : 'Utilitários do Sayr FretLab'}</span>
        <button type="button" class="btn-mini" data-util-act="close" aria-label="Close">✕</button>
      </div>
      <div class="pill-row" style="flex-wrap:wrap;margin-bottom:10px">
        ${tabs.map((tb) => `
          <button type="button" class="btn-mini ${activeMode === tb.id ? 'active-mini' : ''}" data-util-tab="${tb.id}">
            ${iconSvg(tb.ico, 13)} ${escapeHtml(tb.label)}
          </button>
        `).join('')}
      </div>
      ${bodyHtml}
    </div>
  `);

  const searchInp = wrap.querySelector('#flManualSearch');
  if (searchInp) {
    searchInp.addEventListener('input', (ev) => {
      manualQuery = /** @type {HTMLInputElement} */ (ev.target).value;
      renderModal();
      const nextInp = /** @type {HTMLInputElement | null} */ (document.getElementById('flManualSearch'));
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(manualQuery.length, manualQuery.length);
      }
    });
  }

  wrap.onclick = (ev) => {
    if (ev.target === wrap) {
      closeStudioUtilityModal();
      return;
    }
    const tabBtn = ev.target instanceof Element ? ev.target.closest('button[data-util-tab]') : null;
    if (tabBtn) {
      activeMode = tabBtn.getAttribute('data-util-tab') || 'manual';
      learningActionId = null;
      renderModal();
      return;
    }
    const actBtn = ev.target instanceof Element ? ev.target.closest('button[data-util-act]') : null;
    if (!actBtn) return;
    const act = actBtn.getAttribute('data-util-act');
    if (act === 'close') {
      closeStudioUtilityModal();
    } else if (act === 'prevStep') {
      onboardingStepIdx = Math.max(0, onboardingStepIdx - 1);
      renderModal();
    } else if (act === 'nextStep') {
      if (onboardingStepIdx >= ONBOARDING_STEPS.length - 1) closeStudioUtilityModal();
      else {
        onboardingStepIdx += 1;
        renderModal();
      }
    } else if (act === 'setAct') {
      improvSession?.setActIndex(Number(actBtn.getAttribute('data-val') || 0));
      renderModal();
    } else if (act === 'resetImprov') {
      const cur = getState();
      const sc = getActiveScale();
      improvSession = createImprovArcSession({ scaleIntervalsQ: sc?.intervalsQ, rootQ: cur.rootQ });
      renderModal();
    } else if (act === 'togglePedalEnabled') {
      pedalCfg.enabled = !pedalCfg.enabled;
      savePedalConfig(pedalCfg);
      renderModal();
    } else if (act === 'learnPedal') {
      const id = actBtn.getAttribute('data-val');
      learningActionId = learningActionId === id ? null : id;
      renderModal();
    }
  };
}

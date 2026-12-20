// @ts-check
/**
 * listenAndSee.js — Simulador "Ouvir & Ver" (Sayr Melograph v2.6 -> Sayr FretLab v9.3)
 * Toca a frase/escala ativa com leitura ao vivo no inspetor (grau, cents e razão justa mais próxima)
 * e registra atividade no Histórico de Evolução.
 */
import { findNearestJustRatio } from './acousticBeatEngine.js';
import { mod24, qToFreq, qToNoteName } from './theory24.js';
import { t } from './i18n.js';
import { recordStudyEvent } from './studyProgressLog.js';
import { getActiveScale, getActiveTuning, getState } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';

import { setSafeHtml } from './safeDom.js';
let playing = false;
let stepTimers = [];

export function isListenAndSeePlaying() {
  return playing;
}

export function stopListenAndSee() {
  playing = false;
  stepTimers.forEach((id) => {
    try { clearTimeout(id); } catch {}
  });
  stepTimers = [];
  try { synthEngine.stopScaleSequence(); } catch {}
  syncListenSeeBtn();
}

function syncListenSeeBtn() {
  const btn = document.getElementById('btnListenAndSee');
  if (!btn) return;
  const st = getState();
  btn.classList.toggle('active-mini', playing);
  btn.setAttribute('aria-pressed', String(playing));
  btn.textContent = playing ? t(st.lang, 'listenSeeStop') : t(st.lang, 'listenSeeBtn');
}

export function toggleListenAndSee() {
  if (playing) {
    stopListenAndSee();
    return false;
  }

  const st = getState();
  const scale = getActiveScale();
  const tun = getActiveTuning();
  const intervalsQ = Array.isArray(st.customScaleIntervalsQ) && st.customScaleIntervalsQ.length
    ? st.customScaleIntervalsQ
    : scale.intervalsQ;
  const seq = [...intervalsQ, 24];

  playing = true;
  syncListenSeeBtn();

  const stepMs = 340;
  const rootMidiQ = 96 + mod24(st.rootQ);

  seq.forEach((ivQ, idx) => {
    const id = setTimeout(() => {
      if (!playing) return;
      const pcQ = mod24(st.rootQ + ivQ);
      const noteName = qToNoteName(pcQ, false);
      const cents = ivQ * 50;
      const hz = qToFreq(rootMidiQ + ivQ);
      const near = findNearestJustRatio(cents);

      try {
        synthEngine.pluckFreq(hz, { duration: 0.9, velocity: 0.32 });
      } catch {}

      const insp = document.getElementById('inspectorStrip');
      if (insp) {
        setSafeHtml(insp, `<span class="mono-tag" dir="ltr">▶ Ouvir &amp; Ver (${idx + 1}/${seq.length}): <strong>${noteName}</strong> · ${cents}¢ · ${hz.toFixed(1)} Hz · ${near.ratio.label} (${near.ratio.name})</span>`);
      }
    }, idx * stepMs);
    stepTimers.push(id);
  });

  const endId = setTimeout(() => {
    playing = false;
    stepTimers = [];
    syncListenSeeBtn();
    recordStudyEvent({
      kind: 'listen_see',
      scaleName: st.lang === 'pt' ? scale.namePt : scale.nameEn,
      tuningShort: tun.short,
      scorePct: 92
    });
  }, seq.length * stepMs + 220);
  stepTimers.push(endId);

  return true;
}

export function refreshListenAndSeeUi() {
  if (typeof document === 'undefined') return;
  const strip = document.getElementById('fretboardLegend');
  if (!strip) return;
  let btn = document.getElementById('btnListenAndSee');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnListenAndSee';
    btn.className = 'btn-mini';
    btn.addEventListener('click', () => { toggleListenAndSee(); });
    strip.prepend(btn);
  }
  syncListenSeeBtn();
}

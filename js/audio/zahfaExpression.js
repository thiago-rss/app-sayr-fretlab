// @ts-check
/**
 * zahfaExpression.js — Continuous Fretboard Expression: Zahfa (Magnetic Glissando) + Hazza (LFO Vibrato)
 * Adapted from Oud Visualizer v5.10 for Sayr FretLab 6/7/8-string SVG stage.
 */
import { applyZahfaMagneticSnap } from '../core/acousticBeatEngine.js';
import { mod24, qToFreq, qToNoteName } from '../core/theory24.js';
import { getActiveScale, getActiveTuning, getEffectiveOrientation, getState } from '../state/store.js';

import { setSafeHtml } from '../core/safeDom.js';
let zahfaEnabled = false;
let initialized = false;

/** @type {AudioContext | null} */
let ctx = null;
/** @type {OscillatorNode | null} */
let osc = null;
/** @type {OscillatorNode | null} */
let lfo = null;
/** @type {GainNode | null} */
let lfoGain = null;
/** @type {GainNode | null} */
let envGain = null;

let dragState = null;

export function isZahfaEnabled() {
  return zahfaEnabled;
}

export function setZahfaEnabled(on) {
  zahfaEnabled = Boolean(on);
  if (!zahfaEnabled) stopZahfaExpression();
  syncZahfaButtonUi();
}

function syncZahfaButtonUi() {
  const btn = document.getElementById('btnZahfaToggle');
  if (!btn) return;
  btn.classList.toggle('active-mini', zahfaEnabled);
  btn.setAttribute('aria-pressed', String(zahfaEnabled));
  const stage = document.getElementById('fretboardContainer') || document.querySelector('#fretboardSvg, .fretboard-svg');
  if (stage instanceof HTMLElement || stage instanceof SVGElement) {
    stage.setAttribute('data-zahfa-touch', zahfaEnabled ? '1' : '0');
    stage.style.touchAction = zahfaEnabled ? 'none' : '';
  }
}

export function stopZahfaExpression() {
  dragState = null;
  if (!ctx) return;
  const now = ctx.currentTime;
  try {
    if (envGain) {
      envGain.gain.cancelScheduledValues(now);
      envGain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    if (osc) osc.stop(now + 0.09);
    if (lfo) lfo.stop(now + 0.09);
  } catch {}
  osc = null;
  lfo = null;
  lfoGain = null;
  envGain = null;
}

function startContinuousTone(freqHz) {
  const AudioCtx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
  if (!AudioCtx) return;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  stopZahfaExpression();

  const now = ctx.currentTime;
  osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freqHz, now);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1450, now);

  lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(5.6, now);
  lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(0, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.detune);

  envGain = ctx.createGain();
  envGain.gain.setValueAtTime(0.0001, now);
  envGain.gain.linearRampToValueAtTime(0.11, now + 0.03);

  osc.connect(filter);
  filter.connect(envGain);
  envGain.connect(ctx.destination);

  osc.start(now);
  lfo.start(now);
}

function ensureZahfaTogglePill() {
  const strip = document.getElementById('fretboardLegend');
  if (!strip || document.getElementById('btnZahfaToggle')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btnZahfaToggle';
  btn.className = 'btn-mini';
  btn.setAttribute('aria-pressed', String(zahfaEnabled));
  btn.title = 'Expressão Contínua: arraste ao longo da corda para Glide magnético (±21¢) e oscile perpendicularmente para Vibrato (LFO)';
  btn.textContent = '〜 Glide / Vibrato';
  btn.addEventListener('click', () => {
    setZahfaEnabled(!zahfaEnabled);
    const insp = document.getElementById('inspectorStrip');
    if (insp) {
      setSafeHtml(insp, zahfaEnabled
        ? '<span class="mono-tag">〜 Glide Ativo: arraste ao longo do braço (atração tonal ±21¢) e oscile perpendicularmente para Vibrato (LFO).</span>'
        : '<span class="inspector-hint">Toque em qualquer nota no braço para ouvir e inspecionar.</span>');
    }
  });
  strip.prepend(btn);
  syncZahfaButtonUi();
}

export function initZahfaExpression() {
  if (typeof document === 'undefined') return;
  ensureZahfaTogglePill();
  if (initialized) return;
  initialized = true;

  const container = document.getElementById('fretboardContainer');
  if (!container) return;

  container.addEventListener('pointerdown', (ev) => {
    if (!zahfaEnabled && !ev.altKey) return;
    const svg = container.querySelector('svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;

    const st = getState();
    const tun = getActiveTuning();
    const isVert = getEffectiveOrientation(st) === 'vertical';
    const strCount = tun.stringsQ.length;
    const relCross = isVert
      ? (ev.clientX - rect.left) / rect.width
      : 1 - (ev.clientY - rect.top) / rect.height;
    const strIdx = Math.max(0, Math.min(strCount - 1, Math.floor(relCross * strCount)));
    const baseQ = tun.stringsQ[strIdx];
    const baseHz = qToFreq(baseQ);

    dragState = {
      pointerId: ev.pointerId,
      rect,
      isVert,
      startX: ev.clientX,
      startY: ev.clientY,
      baseQ,
      baseHz
    };
    startContinuousTone(baseHz);
  });

  window.addEventListener('pointermove', (ev) => {
    if (!dragState || !osc || !ctx) return;
    const st = getState();
    const scale = getActiveScale();
    const scaleCents = scale.intervalsQ.map((iv) => mod24(st.rootQ + iv) * 50);

    const alongRatio = dragState.isVert
      ? Math.max(0, Math.min(1, (ev.clientY - dragState.rect.top) / dragState.rect.height))
      : Math.max(0, Math.min(1, (ev.clientX - dragState.rect.left) / dragState.rect.width));
    const rawSpanCents = alongRatio * 1200;
    const baseAbsCents = (dragState.baseQ % 24) * 50 + rawSpanCents;
    const snapped = applyZahfaMagneticSnap(baseAbsCents, scaleCents, 21, 0.72);
    const effectiveSpan = rawSpanCents + snapped.deltaCents;
    const targetHz = dragState.baseHz * Math.pow(2, effectiveSpan / 1200);

    // Perpendicular displacement drives Hazza LFO depth (0..28 cents)
    const perpPx = Math.abs(dragState.isVert ? (ev.clientX - dragState.startX) : (ev.clientY - dragState.startY));
    const hazzaCents = Math.min(28, Math.round(Math.max(0, perpPx - 8) * 0.55));

    const now = ctx.currentTime;
    osc.frequency.setTargetAtTime(targetHz, now, 0.015);
    if (lfoGain) lfoGain.gain.setTargetAtTime(hazzaCents, now, 0.025);

    const insp = document.getElementById('inspectorStrip');
    if (insp) {
      const approxQ = Math.round(dragState.baseQ + effectiveSpan / 50);
      setSafeHtml(insp, `<span class="mono-tag" dir="ltr">〜 Glide: <strong>${qToNoteName(approxQ, true)}</strong> · ${targetHz.toFixed(1)} Hz · Snap ${snapped.deltaCents >= 0 ? '+' : ''}${snapped.deltaCents.toFixed(1)}¢ · Vibrato ±${hazzaCents}¢</span>`);
    }
  });

  // === ONDA M3: MOBILE TOUCH-ACTION & SCROLL GUARD ===
  container.addEventListener('touchmove', (ev) => {
    if (zahfaEnabled || activeGlide) {
      if (ev.cancelable) ev.preventDefault();
    }
  }, { passive: false });

  window.addEventListener('pointerup', stopZahfaExpression);
  window.addEventListener('pointercancel', stopZahfaExpression);
}

export function refreshZahfaUi() {
  ensureZahfaTogglePill();
  syncZahfaButtonUi();
}

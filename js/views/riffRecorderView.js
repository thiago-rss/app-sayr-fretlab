// @ts-check
/**
 * riffRecorderView.js — Gravador Rápido de Riffs & Motivos no Braço (v10.7.0)
 * Captura cliques no braço SVG em tempo real, toca em loop destacando as notas e exporta MIDI 24-TET & MusicXML 4.0 TAB.
 */
import { intervalQToLabel, mod24, qToNoteName } from '../core/theory24.js';
import { exportEventsToMidi, exportEventsToMusicXML, triggerFileDownload } from '../core/exportEngine.js';
import { iconSvg } from '../core/uiIcons.js';
import { escapeHtml } from '../core/securityGuard.js';
import { getActiveTuning, getState, setState } from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
const riffState = {
  open: false,
  recording: false,
  playing: false,
  loop: true,
  bpm: 108,
  activeStepIdx: -1,
  /** @type {Array<{ q: number, guitarStr: number, fret: number | string, isMicro: boolean, intervalQ: number }>} */
  steps: [],
  /** @type {ReturnType<typeof setInterval> | null} */
  timer: null,
  lastPhraseRef: null
};

export function isRiffRecorderOpen() {
  return riffState.open;
}

export function setRiffRecorderOpen(nextOpen) {
  riffState.open = Boolean(nextOpen);
  if (!riffState.open) {
    stopRiffPlayback();
    riffState.recording = false;
  }
  renderRiffRecorderDock(getState());
}

export function stopRiffPlayback() {
  if (riffState.timer) {
    clearInterval(riffState.timer);
    riffState.timer = null;
  }
  if (riffState.playing) {
    riffState.playing = false;
    riffState.activeStepIdx = -1;
    setState({ playingPcQ: null });
  }
}

function startRiffPlayback() {
  if (!riffState.steps.length) return;
  stopRiffPlayback();
  riffState.playing = true;
  let idx = 0;

  const fireStep = () => {
    if (!riffState.playing || !riffState.steps.length) {
      stopRiffPlayback();
      return;
    }
    const step = riffState.steps[idx];
    riffState.activeStepIdx = idx;
    synthEngine.pluckQ(step.q, { duration: 0.9, velocity: 0.36 });
    setState({ playingPcQ: mod24(step.q) });
    renderRiffRecorderDock(getState());

    idx += 1;
    if (idx >= riffState.steps.length) {
      if (riffState.loop) {
        idx = 0;
      } else {
        setTimeout(() => {
          stopRiffPlayback();
          renderRiffRecorderDock(getState());
        }, Math.round(30000 / riffState.bpm));
      }
    }
  };

  fireStep();
  const stepMs = Math.max(110, Math.round(30000 / riffState.bpm));
  riffState.timer = setInterval(fireStep, stepMs);
}

/**
 * Chamado pelo renderAll/patch quando phraseEvents muda: captura automaticamente a nota clicada no braço se REC estiver ligado.
 */
export function onPhraseEventsUpdated(state) {
  const arr = state.phraseEvents;
  if (!Array.isArray(arr) || arr === riffState.lastPhraseRef) return;
  riffState.lastPhraseRef = arr;
  if (!riffState.recording || arr.length === 0) return;

  const latest = arr[arr.length - 1];
  if (!latest || !Number.isFinite(latest.q)) return;
  riffState.steps = [...riffState.steps, { ...latest }].slice(-32);
  renderRiffRecorderDock(state);
}

function buildExportEvents(state) {
  const numStrings = state.customStringsQ.length;
  return riffState.steps.map((ev, idx) => {
    const strIdx = Math.max(0, Math.min(numStrings - 1, numStrings - ev.guitarStr));
    const fretNum = parseInt(String(ev.fret), 10) || 0;
    const stepQ = fretNum * 2 + (ev.isMicro ? 1 : 0);
    return {
      idx,
      absQ: ev.q,
      q: ev.q,
      strIdx,
      guitarStr: ev.guitarStr,
      fret: fretNum,
      stepQ,
      isMicro: Boolean(ev.isMicro),
      intervalQ: ev.intervalQ || 0,
      noteName: qToNoteName(ev.q, false),
      degree: intervalQToLabel(ev.intervalQ || 0)
    };
  });
}

export function renderRiffRecorderDock(state) {
  const dock = document.getElementById('riffRecorderDock');
  if (!dock) return;

  if (!riffState.open) {
    dock.hidden = true;
    dock.replaceChildren();
    return;
  }

  dock.hidden = false;
  const isEn = state.lang !== 'pt';

  const stepsHtml = riffState.steps.length === 0
    ? `<span class="empty-hint">${riffState.recording
        ? (isEn ? 'Recording active — click notes directly on the fretboard!' : 'Gravação ativa — clique nas notas diretamente no braço!')
        : (isEn ? 'Press Record and click notes on the fretboard to capture a riff.' : 'Clique em Gravar e toque notas no braço para capturar seu riff.')}</span>`
    : riffState.steps.map((st, idx) => {
        const note = qToNoteName(st.q, false);
        const active = idx === riffState.activeStepIdx;
        return `
          <button type="button" class="at-riff-step ${active ? 'is-playing' : ''} ${st.isMicro ? 'is-micro' : ''}" data-riff-act="auditionStep" data-idx="${idx}" title="${isEn ? 'Click to hear' : 'Clique para ouvir'}">
            <strong>${escapeHtml(note)}</strong>
            <small dir="ltr">${st.guitarStr}ª:${escapeHtml(String(st.fret))}</small>
          </button>
        `;
      }).join('');

  setSafeHtml(dock, `
    <div class="at-riff-head">
      <div class="at-riff-title">
        ${iconSvg('note', 15)}
        <strong>${isEn ? 'Riff & Motif Recorder' : 'Gravador de Riffs & Motivos'}</strong>
        <span class="soft-tag" dir="ltr">${riffState.steps.length}/32</span>
      </div>
      <div class="at-riff-controls">
        <button type="button" class="btn-mini ${riffState.recording ? 'is-recording' : ''}" id="btnRiffRec" data-riff-act="toggleRec">
          ● ${riffState.recording ? (isEn ? 'Recording...' : 'Gravando...') : (isEn ? 'Record' : 'Gravar')}
        </button>
        <button type="button" class="btn-mini ${riffState.playing ? 'active-mini' : ''}" id="btnRiffPlay" data-riff-act="togglePlay" ${riffState.steps.length ? '' : 'disabled'}>
          ${riffState.playing ? '■ ' + (isEn ? 'Stop' : 'Parar') : '▶ Loop'}
        </button>
        <label class="at-riff-bpm" dir="ltr">
          <span>BPM</span>
          <input type="range" id="rngRiffBpm" min="52" max="180" step="2" value="${riffState.bpm}" />
          <strong id="lblRiffBpm">${riffState.bpm}</strong>
        </label>
        <button type="button" class="btn-mini" data-riff-act="importRecent" title="${isEn ? 'Import recent fretboard clicks' : 'Importar últimos cliques no braço'}">${isEn ? 'Import' : 'Importar'}</button>
        <button type="button" class="btn-mini" data-riff-act="undo" ${riffState.steps.length ? '' : 'disabled'}>↶</button>
        <button type="button" class="btn-mini" data-riff-act="clear" ${riffState.steps.length ? '' : 'disabled'}>${isEn ? 'Clear' : 'Limpar'}</button>
        <button type="button" class="btn-mini" data-riff-act="exportMidi" ${riffState.steps.length ? '' : 'disabled'}>MIDI</button>
        <button type="button" class="btn-mini" data-riff-act="exportXml" ${riffState.steps.length ? '' : 'disabled'}>XML</button>
        <button type="button" class="at-popover-close" data-riff-act="close" aria-label="Fechar">✕</button>
      </div>
    </div>
    <div class="at-riff-strip">${stepsHtml}</div>
  `);

  const bpmInp = dock.querySelector('#rngRiffBpm');
  if (bpmInp) {
    bpmInp.addEventListener('input', (ev) => {
      riffState.bpm = Number(/** @type {HTMLInputElement} */ (ev.target).value);
      const lbl = dock.querySelector('#lblRiffBpm');
      if (lbl) lbl.textContent = String(riffState.bpm);
      if (riffState.playing) startRiffPlayback();
    });
  }

  dock.onclick = (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('button[data-riff-act]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-riff-act');
    const st = getState();

    if (act === 'toggleRec') {
      riffState.recording = !riffState.recording;
      if (riffState.recording) riffState.lastPhraseRef = st.phraseEvents;
      renderRiffRecorderDock(st);
    } else if (act === 'togglePlay') {
      if (riffState.playing) {
        stopRiffPlayback();
        renderRiffRecorderDock(st);
      } else {
        startRiffPlayback();
      }
    } else if (act === 'importRecent') {
      if (Array.isArray(st.phraseEvents) && st.phraseEvents.length) {
        riffState.steps = st.phraseEvents.map((x) => ({ ...x })).slice(-32);
        renderRiffRecorderDock(st);
      }
    } else if (act === 'undo') {
      riffState.steps = riffState.steps.slice(0, -1);
      renderRiffRecorderDock(st);
    } else if (act === 'clear') {
      stopRiffPlayback();
      riffState.steps = [];
      renderRiffRecorderDock(st);
    } else if (act === 'auditionStep') {
      const idx = Number(btn.getAttribute('data-idx'));
      const item = riffState.steps[idx];
      if (item) {
        synthEngine.pluckQ(item.q, { duration: 1.1, velocity: 0.35 });
        setState({ playingPcQ: mod24(item.q) });
      }
    } else if (act === 'exportMidi') {
      const events = buildExportEvents(st);
      const bytes = exportEventsToMidi({ events, bpm: riffState.bpm, title: 'Sayr FretLab Riff' });
      triggerFileDownload(bytes, 'sayr-fretlab-riff.mid', 'audio/midi');
      showToast('MIDI 24-TET (.mid) exportado', 'success');
    } else if (act === 'exportXml') {
      const events = buildExportEvents(st);
      const tun = getActiveTuning();
      const xml = exportEventsToMusicXML({
        events,
        stringsQ: st.customStringsQ,
        bpm: riffState.bpm,
        title: `Sayr FretLab Riff (${tun.short})`
      });
      triggerFileDownload(xml, 'sayr-fretlab-riff.musicxml', 'application/vnd.recordare.musicxml+xml');
      showToast('MusicXML 4.0 TAB exportado', 'success');
    } else if (act === 'close') {
      setRiffRecorderOpen(false);
    }
  };
}

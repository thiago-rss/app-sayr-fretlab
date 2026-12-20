/**
 * Session Snapshots, Shareable URL Hash (#s=...), .sayrpack & Hub Bridges + Zen Practice Bar
 */
import { DB } from '../core/database.js';
import { VALID_THEME_IDS } from '../core/themes.js';
import { qToNoteName, setReferenceA4 } from '../core/theory24.js';
import {
  buildMelographHubUrl,
  buildOudHubUrl,
  encodeSessionHash,
  extractShareablePayload
} from '../core/sessionCodec.js';
import { buildSayrPack, parseSayrPack } from '../core/sayrPack.js';
import { escapeHtml, sanitizeTextField, validateImportedFile } from '../core/securityGuard.js';
import { VAMP_PRESETS } from '../core/vampEngine.js';
import { t } from '../core/i18n.js';
import { resolveFretDisplayPatch } from '../core/fretClarity.js';
import {
  findTuningById,
  getActiveScale,
  getActiveTuning,
  getEffectiveFretZoom,
  getEffectiveOrientation,
  getState,
  setState
} from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';
import { showToast } from './toastView.js';
import { toggleVampPlayback, stopVampPlayback } from './vampView.js';

import { setSafeHtml } from '../core/safeDom.js';
export function renderSnapshotsDrawer(state) {
  const drawer = document.getElementById('snapshotsDrawer');
  if (!drawer) return;

  if (!state.snapshotsOpen) {
    drawer.hidden = true;
    return;
  }
  drawer.hidden = false;

  const isEn = state.lang === 'en';
  const meloUrl = buildMelographHubUrl(state);
  const oudUrl = buildOudHubUrl(state);

  const list = state.snapshots || [];
  const cardsHtml = list.length === 0
    ? `<p class="empty-hint">${t(state.lang, 'snapEmpty')}</p>`
    : `
      <div class="snap-grid">
        ${list.map((snap, idx) => `
          <div class="snap-card">
            <div class="snap-card-head">
              <strong>${escapeHtml(snap.name)}</strong>
              <button type="button" class="btn-mini" data-sn-action="delete" data-idx="${idx}" aria-label="Delete">✕</button>
            </div>
            <span class="mono-tag">${escapeHtml(snap.meta)}</span>
            <button type="button" class="btn-mini active-mini" data-sn-action="load" data-idx="${idx}">${t(state.lang, 'snapLoad')}</button>
          </div>
        `).join('')}
      </div>
    `;

  setSafeHtml(drawer, `
    <div class="panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>${t(state.lang, 'snapTitle')}</span>
        <div class="pill-row">
          <button type="button" class="btn-pill active-teal" id="btnCopyShareUrl" data-sn-action="copyUrl">${t(state.lang, 'snapCopyUrl')}</button>
          <button type="button" class="btn-mini" id="btnExportSayrPack" data-sn-action="exportSayrPack">${isEn ? 'Export .sayrpack' : 'Exportar .sayrpack'}</button>
          <button type="button" class="btn-mini" id="btnImportSayrPack" data-sn-action="importBackup">${isEn ? 'Import .sayrpack / JSON' : 'Importar .sayrpack / JSON'}</button>
          <input type="file" id="inpImportBackup" accept=".sayrpack,application/json,.json" hidden />
          <button type="button" class="btn-mini" data-sn-action="close">${t(state.lang, 'atlasClose')}</button>
        </div>
      </div>

      <div class="pill-row" style="margin-bottom:10px;flex-wrap:wrap">
        <span class="mono-tag">Sayr Audio Labs Hub:</span>
        <a class="btn-mini" id="linkHubPortal" href="./hub.html" target="_blank" rel="noopener noreferrer">${isEn ? '↗ Sayr Hub Portal' : '↗ Portal Sayr Hub'}</a>
        ${meloUrl ? `<a class="btn-mini" id="linkHubMelograph" href="${escapeHtml(meloUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? '↗ Open in Sayr Melograph' : '↗ Abrir no Sayr Melograph'}</a>` : ''}
        ${oudUrl ? `<a class="btn-mini" id="linkHubOud" href="${escapeHtml(oudUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? '↗ Open in Oud Visualizer' : '↗ Abrir no Oud Visualizer'}</a>` : ''}
      </div>

      <div class="snap-save-row">
        <input type="text" id="inpSnapName" class="search-input" placeholder="${t(state.lang, 'snapPlaceholder')}" maxlength="48" />
        <button type="button" class="btn-primary" data-sn-action="save">${t(state.lang, 'snapSaveBtn')}</button>
      </div>

      ${cardsHtml}
    </div>
  `);

  drawer.onclick = (e) => {
    const btn = e.target.closest('button[data-sn-action]');
    if (!btn) return;
    const act = btn.dataset.snAction;
    const st = getState();

    if (act === 'close') {
      setState({ snapshotsOpen: false });
    } else if (act === 'copyUrl') {
      const hash = encodeSessionHash(st);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      showToast(t(st.lang, 'snapCopiedUrl'), 'success');
    } else if (act === 'save') {
      const inp = drawer.querySelector('#inpSnapName');
      const sc = getActiveScale();
      const tun = getActiveTuning();
      const rootName = qToNoteName(st.rootQ, false);
      const defaultName = `${rootName} ${st.lang === 'en' ? sc.nameEn : sc.namePt} · ${tun.short}`;
      const name = sanitizeTextField((inp?.value || '').trim() || defaultName, 48);
      const newSnap = {
        id: `sn_${Date.now()}`,
        name,
        meta: `${tun.short} · ${st.microMode}`,
        payload: extractShareablePayload(st)
      };
      setState({ snapshots: [newSnap, ...st.snapshots] });
      showToast(`${t(st.lang, 'toastSnapSaved')}: ${name}`, 'success');
    } else if (act === 'delete') {
      const idx = Number(btn.dataset.idx);
      setState({ snapshots: st.snapshots.filter((_, i) => i !== idx) });
    } else if (act === 'exportSayrPack') {
      const bundle = buildSayrPack(st);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sayr-fretlab-studio.sayrpack';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(t(st.lang, 'toastBackupExported'), 'success');
    } else if (act === 'importBackup') {
      const fileInp = drawer.querySelector('#inpImportBackup');
      if (fileInp) fileInp.click();
    } else if (act === 'load') {
      const idx = Number(btn.dataset.idx);
      const snap = st.snapshots[idx];
      if (!snap?.payload) return;
      applySnapshotPayload(snap.payload);
    }
  };

  const importInp = drawer.querySelector('#inpImportBackup');
  if (importInp) {
    importInp.onchange = (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const check = validateImportedFile(file, {
        allowedExts: ['.sayrpack', '.json', '.oudpack'],
        maxBytes: 128 * 1024
      });
      if (!check.ok) {
        showToast(check.error || 'Invalid file', 'warn');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const res = parseSayrPack(String(reader.result || ''));
        if (!res.ok) {
          showToast(res.error || 'Invalid .sayrpack', 'warn');
          return;
        }
        if (Object.keys(res.patch).length) setState(res.patch);
        if (res.session) applySnapshotPayload(res.session);
        showToast(t(getState().lang, 'toastBackupImported'), 'success');
      };
      reader.readAsText(file);
    };
  }
}

export function applySnapshotPayload(p) {
  if (!p || typeof p !== 'object') return;
  stopVampPlayback();
  synthEngine.stopScaleSequence();
  synthEngine.stopEtudeSequencer();

  const cur = getState();
  const tun = (p.t && findTuningById(p.t)) || findTuningById(cur.tuningId) || DB.tunings[0];
  const rhy = (p.ry && DB.rhythms.find((x) => x.id === p.ry)) || DB.rhythms.find((x) => x.id === cur.rhythmId) || DB.rhythms[0];
  const vp = (p.vp && VAMP_PRESETS.find((x) => x.id === p.vp)) || VAMP_PRESETS.find((x) => x.id === cur.vampPresetId) || VAMP_PRESETS[0];
  const VALID_ARCH_SHAPES = new Set(['fluid', 'faceted', 'editorial', 'monolith']);
  if (typeof p.arch === 'string' && VALID_ARCH_SHAPES.has(p.arch)) {
    try { localStorage.setItem('sayr_arch_shape_v1', p.arch); } catch {}
  }
  const nextA4 = Number.isFinite(Number(p.a4)) ? setReferenceA4(Number(p.a4)) : cur.refA4Hz;

  setState({
    scaleId: DB.scales.some((x) => x.id === p.s) ? p.s : cur.scaleId,
    customScaleIntervalsQ: null,
    rootQ: Number.isInteger(p.r) ? (((p.r % 24) + 24) % 24) : cur.rootQ,
    refA4Hz: nextA4,
    stringCount: tun.stringsQ.length,
    tuningId: tun.id,
    customStringsQ: [...tun.stringsQ],
    microMode: p.m || cur.microMode,
    labelMode: p.l || cur.labelMode,
    chordId: DB.chords.some((x) => x.id === p.c) ? p.c : cur.chordId,
    voicingOverlayOn: p.vo !== undefined ? Boolean(p.vo) : cur.voicingOverlayOn,
    harmonicsOn: p.h !== undefined ? Boolean(p.h) : cur.harmonicsOn,
    rhythmId: rhy.id,
    rhythmSteps: [...rhy.steps],
    etudePatternId: p.ep || cur.etudePatternId,
    vampPresetId: vp.id,
    vampSteps: vp.steps.map((s) => ({ ...s })),
    ...(p.fw !== undefined ? {
      fretDisplayMode: p.fw ? 'position' : 'octave',
      fretWindowOn: Boolean(p.fw),
      fretWindowStart: Number.isInteger(p.fs) ? p.fs : 0,
      fretWindowSpan: Number.isInteger(p.fl) ? p.fl : 5
    } : {}),
    ...(p.th && VALID_THEME_IDS.has(p.th) ? { theme: p.th } : {}),
    ...(typeof p.arch === 'string' && /^(fluid|faceted|editorial|monolith)$/.test(p.arch) ? { architectureShape: p.arch } : {}),
    ...(typeof p.lang === 'string' && /^(pt|en|es|fr|ar|tr)$/.test(p.lang) ? { lang: p.lang } : {}),
    snapshotsOpen: false
  });
}

/**
 * Floating Zen Practice Bar (visible only when body[data-zen="true"])
 */
export function renderZenBar(state) {
  const bar = document.getElementById('zenPracticeBar');
  if (!bar) return;

  document.body.setAttribute('data-zen', state.zenMode ? 'true' : 'false');
  bar.hidden = !state.zenMode;
  if (!state.zenMode) return;

  const lineHudHtml = state.lineModeRunning ? `
    <div class="zen-live-hud" id="zenLiveHud">
      <strong class="mono-tag" id="zenLiveNote">● LIVE</strong>
      <div class="zen-mini-gauge">
        <span class="zen-mini-quarter"></span>
        <span class="zen-mini-needle" id="zenBendNeedle" style="left:16.7%"></span>
      </div>
    </div>
  ` : '';

  setSafeHtml(bar, `
    <div class="zen-bar-inner">
      <div class="pill-row">
        <button type="button" class="btn-primary" data-z-action="toggleVamp">
          ${state.vampPlaying ? t(state.lang, 'vampStop') : t(state.lang, 'vampPlay')}
        </button>
        <button type="button" class="btn-pill ${state.droneOn ? 'active-teal' : ''}" data-z-action="toggleDrone">
          ${state.droneOn ? t(state.lang, 'droneOn') : t(state.lang, 'droneOff')}
        </button>
        <button type="button" class="btn-pill ${state.fretWindowOn ? 'active' : ''}" data-z-action="toggleWindow">
          ${state.fretWindowOn ? `${t(state.lang, 'fretWinShort')} ${state.fretWindowStart}–${state.fretWindowStart + state.fretWindowSpan}` : t(state.lang, 'fretWinFull')}
        </button>
        <button type="button" class="btn-mini ${getEffectiveFretZoom(state) === 12 ? 'active-mini' : ''}" data-z-action="toggleZoom">
          ${getEffectiveFretZoom(state) === 12 ? '0–12' : '0–22'}
        </button>
        <button type="button" class="btn-mini ${getEffectiveOrientation(state) === 'vertical' ? 'active-mini' : ''}" data-z-action="toggleOrient">${getEffectiveOrientation(state) === 'vertical' ? '↕' : '↔'}</button>
        <button type="button" class="btn-mini ${state.leftHanded ? 'active-mini' : ''}" data-z-action="toggleLeft">⇄</button>
        <span class="mono-tag" id="zenVampHud"></span>
        ${lineHudHtml}
      </div>
      <button type="button" class="btn-ghost" data-z-action="exitZen">${t(state.lang, 'zenExit')}</button>
    </div>
  `);

  bar.onclick = (e) => {
    const btn = e.target.closest('button[data-z-action]');
    if (!btn) return;
    const act = btn.dataset.zAction;
    const st = getState();
    if (act === 'exitZen') {
      setState({ zenMode: false });
    } else if (act === 'toggleVamp') {
      toggleVampPlayback();
    } else if (act === 'toggleDrone') {
      const next = !st.droneOn;
      synthEngine.updateDrone(next, st.rootQ, st.droneFifth);
      setState({ droneOn: next });
    } else if (act === 'toggleWindow') {
      setState(resolveFretDisplayPatch(st.fretWindowOn ? 'octave' : 'position', st));
    } else if (act === 'toggleZoom') {
      setState(resolveFretDisplayPatch(getEffectiveFretZoom(st) === 12 ? 'full' : 'octave', st));
    } else if (act === 'toggleOrient') {
      setState({ fretOrientationMode: getEffectiveOrientation(st) === 'vertical' ? 'horizontal' : 'vertical', fretZoomOverride: null });
    } else if (act === 'toggleLeft') {
      setState({ leftHanded: !st.leftHanded });
    }
  };
}

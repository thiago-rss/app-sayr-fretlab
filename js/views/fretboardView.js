/**
 * Interactive Luthier-Grade Living SVG Fretboard Renderer v8.1
 * - Dual Orientation: Classic Horizontal (desktop/landscape) & Native Vertical Neck (portrait mobile / toggle)
 * - Dynamic 6, 7, or 8 strings + 22-Fret Full View or 12-Fret Zoom View + Left-Handed Flip
 * - Full 24-TET Microtonal Modes, Arbitrary Scala (.scl) ±¢ Overlay, Spectral Harmonics,
 *   Voicing Spine, Closed-Position Window, Radar Scale B, Living String Vibration & Hover Octave Pulse.
 */
import { DB } from '../core/database.js';
import { getThemeById } from '../core/themes.js';
import { buildGuitarSculpturalDefs, renderGuitarBodySculpture, renderGuitarHeadstockSculpture, renderGuitarNeckDress } from './guitarFormRenderer.js';
import { getScalaPresetById, mapScalaToFretboard, parseSclText } from '../core/scalaEngine.js';
import { computeNoteGeometry, getNoteVisualTier, resolveFretDisplayPatch } from '../core/fretClarity.js';
import {
  SPECTRAL_HARMONICS,
  mod24,
  qToFreq,
  qToNoteName,
  intervalQToLabel,
  intervalQToCents
} from '../core/theory24.js';
import { t } from '../core/i18n.js';
import {
  getActiveScale,
  getActiveTuning,
  getActiveVoicing,
  getEffectiveFretZoom,
  getEffectiveOrientation,
  getState,
  setState
} from '../state/store.js';
import { synthEngine } from '../audio/synthEngine.js';

const SVG_H_W = 1360;
const NUT_X_H = 168;
const RIGHT_PAD_H = 152;
const TOP_Y_H = 66;
const STRING_GAP_H = 40;

const NUT_Y_V = 148;
const BOTTOM_PAD_V = 142;
const LEFT_PAD_V = 58;
const RIGHT_PAD_V = 44;

const INLAY_FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21];
const INLAY_SET = new Set(INLAY_FRETS);

function buildFretPositions(startPos, usableSpan, maxFrets) {
  const arr = [startPos];
  const decay = maxFrets <= 12 ? 0.968 : 0.958;
  let totalWeight = 0;
  const weights = [];
  for (let f = 1; f <= maxFrets; f += 1) {
    const w = Math.pow(decay, f - 1);
    weights.push(w);
    totalWeight += w;
  }
  let acc = startPos;
  for (let f = 1; f <= maxFrets; f += 1) {
    acc += (weights[f - 1] / totalWeight) * usableSpan;
    arr.push(acc);
  }
  return arr;
}

const FRET_XS_H22 = buildFretPositions(NUT_X_H, SVG_H_W - NUT_X_H - RIGHT_PAD_H, 22);
const FRET_XS_H12 = buildFretPositions(NUT_X_H, SVG_H_W - NUT_X_H - RIGHT_PAD_H, 12);
const FRET_YS_V22 = buildFretPositions(NUT_Y_V, 980, 22);
const FRET_YS_V12 = buildFretPositions(NUT_Y_V, 592, 12);

/**
 * Unified Dual-Orientation Geometry Provider (Horizontal & Vertical)
 */
function getBoardLayout(state, numStrings) {
  const isVertical = getEffectiveOrientation(state) === 'vertical';
  const maxFrets = getEffectiveFretZoom(state);
  const leftHanded = Boolean(state.leftHanded);

  if (isVertical) {
    const strGap = numStrings <= 6 ? 48 : (numStrings === 7 ? 43 : 38);
    const svgW = LEFT_PAD_V + (numStrings - 1) * strGap + RIGHT_PAD_V;
    const fretArr = maxFrets === 12 ? FRET_YS_V12 : FRET_YS_V22;
    const boardLen = fretArr[maxFrets] - NUT_Y_V;
    const svgH = fretArr[maxFrets] + BOTTOM_PAD_V;
    const boardLeft = LEFT_PAD_V - 18;
    const boardW = (numStrings - 1) * strGap + 36;

    // Right-handed vertical: lowest bass string (strIdx=0) on LEFT -> highest treble string (strIdx=N-1) on RIGHT
    const stringX = (strIdx) => {
      const col = leftHanded ? (numStrings - 1 - strIdx) : strIdx;
      return LEFT_PAD_V + col * strGap;
    };

    const fretCenter = (f) => (f === 0 ? NUT_Y_V - 30 : (fretArr[f - 1] + fretArr[f]) / 2);
    const fretFloatPos = (pos) => {
      if (pos <= 0) return NUT_Y_V - 30;
      const fLow = Math.floor(pos);
      const frac = pos - fLow;
      if (fLow >= maxFrets) return fretArr[maxFrets];
      return fretArr[fLow] + (fretArr[fLow + 1] - fretArr[fLow]) * frac;
    };
    const stepQPos = (stepQ, microMode) => {
      if (stepQ === 0) return NUT_Y_V - 30;
      const isMicro = stepQ % 2 !== 0;
      const fNum = Math.floor(stepQ / 2);
      if (!isMicro) return fretCenter(fNum);
      if (microMode === 'bend') return fretCenter(fNum) + 4;
      if (microMode === 'slide') return fretArr[fNum];
      const lowerWire = fretArr[fNum];
      const microWire = (fretArr[fNum] + fretArr[fNum + 1]) / 2;
      return (lowerWire + microWire) / 2;
    };

    return {
      isVertical: true,
      maxFrets,
      leftHanded,
      numStrings,
      strGap,
      svgW,
      svgH,
      fretArr,
      boardLeft,
      boardW,
      boardLen,
      nutPos: NUT_Y_V,
      stringCoord: stringX,
      fretCenter,
      fretFloatPos,
      stepQPos,
      pointFromStepQ: (strIdx, stepQ, microMode) => ({
        x: stringX(strIdx),
        y: stepQPos(stepQ, microMode)
      }),
      pointFromFretFloat: (strIdx, fretPos) => ({
        x: stringX(strIdx),
        y: fretFloatPos(fretPos)
      })
    };
  }

  // Horizontal layout
  const svgW = SVG_H_W;
  const svgH = TOP_Y_H + (numStrings - 1) * STRING_GAP_H + 80;
  const fretArr = maxFrets === 12 ? FRET_XS_H12 : FRET_XS_H22;
  const boardTop = TOP_Y_H - 16;
  const boardH = STRING_GAP_H * (numStrings - 1) + 32;
  const boardW = SVG_H_W - NUT_X_H - RIGHT_PAD_H;

  const tx = (x) => (leftHanded ? SVG_H_W - x : x);
  const txRect = (x, w) => (leftHanded ? SVG_H_W - x - w : x);

  // Horizontal: highest treble string (strIdx=N-1, visIdx=0) at TOP -> lowest bass string (strIdx=0) at BOTTOM
  const stringY = (strIdx) => TOP_Y_H + ((numStrings - 1) - strIdx) * STRING_GAP_H;
  const fretCenterRaw = (f) => (f === 0 ? NUT_X_H - 38 : (fretArr[f - 1] + fretArr[f]) / 2);
  const fretFloatRaw = (pos) => {
    if (pos <= 0) return NUT_X_H - 38;
    const fLow = Math.floor(pos);
    const frac = pos - fLow;
    if (fLow >= maxFrets) return fretArr[maxFrets];
    return fretArr[fLow] + (fretArr[fLow + 1] - fretArr[fLow]) * frac;
  };
  const stepQRaw = (stepQ, microMode) => {
    if (stepQ === 0) return NUT_X_H - 38;
    const isMicro = stepQ % 2 !== 0;
    const fNum = Math.floor(stepQ / 2);
    if (!isMicro) return fretCenterRaw(fNum);
    if (microMode === 'bend') return fretCenterRaw(fNum) + 4;
    if (microMode === 'slide') return fretArr[fNum];
    const lowerWire = fretArr[fNum];
    const microWire = (fretArr[fNum] + fretArr[fNum + 1]) / 2;
    return (lowerWire + microWire) / 2;
  };

  return {
    isVertical: false,
    maxFrets,
    leftHanded,
    numStrings,
    strGap: STRING_GAP_H,
    svgW,
    svgH,
    fretArr,
    boardTop,
    boardH,
    boardW,
    nutPos: NUT_X_H,
    tx,
    txRect,
    stringCoord: stringY,
    fretCenter: (f) => tx(fretCenterRaw(f)),
    fretFloatPos: (pos) => tx(fretFloatRaw(pos)),
    stepQPos: (stepQ, microMode) => tx(stepQRaw(stepQ, microMode)),
    pointFromStepQ: (strIdx, stepQ, microMode) => ({
      x: tx(stepQRaw(stepQ, microMode)),
      y: stringY(strIdx)
    }),
    pointFromFretFloat: (strIdx, fretPos) => ({
      x: tx(fretFloatRaw(fretPos)),
      y: stringY(strIdx)
    })
  };
}

function getMarkerLabel(q, intervalQ, labelMode) {
  if (labelMode === 'degree') return intervalQToLabel(intervalQ);
  if (labelMode === 'cents') return `${intervalQToCents(intervalQ)}`;
  return qToNoteName(q, false);
}

/**
 * Fires a damped physical string vibration + luminous SVG ripple wave in either orientation.
 */
export function triggerFretboardStringPluck({ strIdx, x, y, color = 'var(--accent-root)' }) {
  const svg = document.querySelector('#fretboardContainer svg');
  if (!svg) return;

  const isVert = svg.dataset.orientation === 'vertical';
  const vibeCls = isVert ? 'is-vibrating-v' : 'is-vibrating';
  const wire = svg.querySelector(`.sa-string-wire[data-str-idx="${strIdx}"]`);
  if (wire) {
    wire.classList.remove('is-vibrating', 'is-vibrating-v');
    void wire.getBoundingClientRect();
    wire.classList.add(vibeCls);
  }

  const layer = svg.querySelector('#fxPulseLayer');
  if (!layer) return;
  const ns = 'http://www.w3.org/2000/svg';
  const ring = document.createElementNS(ns, 'circle');
  ring.setAttribute('cx', x.toFixed(1));
  ring.setAttribute('cy', y.toFixed(1));
  ring.setAttribute('r', '14');
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', color);
  ring.setAttribute('stroke-width', '2.8');
  ring.setAttribute('class', 'sa-pluck-ripple');
  layer.appendChild(ring);
  setTimeout(() => {
    ring.remove();
  }, 520);
}


function renderFreePlayedMarker({ x, y, q, isMicro = false }) {
  const layer = document.getElementById('freePlayLayer');
  if (!layer) return;
  const col = isMicro ? 'var(--accent-micro)' : 'var(--accent-root)';
  const ink = isMicro ? 'var(--accent-micro-ink)' : 'var(--accent-root-ink)';
  const lbl = qToNoteName(q, true);
  layer.innerHTML = `
    <g class="sa-free-active-marker">
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15.8" fill="none" stroke="${col}" stroke-width="1.5" stroke-opacity="0.72"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12.2" fill="${col}" stroke="#0d1017" stroke-width="1.2"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11.8" fill="url(#saJewelGloss)"/>
      <text x="${x.toFixed(1)}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${lbl.length >= 4 ? 7.8 : (lbl.length === 3 ? 8.8 : 9.8)}" font-weight="800">${lbl}</text>
    </g>
  `;
}

function buildFretboardDefs(fbSkin, isVertical, themeObj, layout) {
  const luthier = themeObj?.luthier || {
    palette: { soundboard: '#bd8d57', soundboardEdge: '#744c26', ebony: '#17120f', ebonyLight: '#29201b', ebonyDark: '#0b0807', rosetteRing: '#d4a64e', inlayStripe: '#ece2cf', sadaf: '#efe5d4', bassString: '#cf9342', trebleString: '#dde5ef' },
    pegbox: { woodLight: '#573924', woodMid: '#2e1c11', woodDark: '#140b06', chamberTop: '#080503', trim: '#d8ac54', collar: '#e1b760', eye: '#f5edde' }
  };
  const bodyEndAxis = isVertical ? (NUT_Y_V + (layout?.boardLen || 600)) : (SVG_H_W - RIGHT_PAD_H);
  return `<defs>${buildGuitarSculpturalDefs({
    luthier,
    isVertical,
    leftHanded: Boolean(layout?.leftHanded),
    svgW: layout?.svgW || SVG_H_W,
    svgH: layout?.svgH || 340,
    boardEndAxis: bodyEndAxis
  })}

      <radialGradient id="saJewelGloss" cx="32%" cy="26%" r="72%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.52"/>
        <stop offset="38%" stop-color="#ffffff" stop-opacity="0.14"/>
        <stop offset="78%" stop-color="#000000" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.34"/>
      </radialGradient>

      <filter id="saNoteShadow" x="-35%" y="-35%" width="170%" height="170%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.6" flood-color="#000000" flood-opacity="0.62"/>
      </filter>

      
    </defs>`;
}

function renderInlayGlyph(style, fbSkin, cx, cy, spanSize, isDouble = false, isVertical = false, boardBounds = {}) {
  if (style === 'offset_block') {
    if (isVertical) {
      const w = (boardBounds.boardW || 240) * (isDouble ? 0.6 : 0.48);
      const h = Math.min(20, spanSize * 0.46);
      return `
        <rect x="${(cx - w / 2).toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2.5" fill="url(#saPearlGrad)" fill-opacity="0.34" stroke="${fbSkin.inlayStroke}" stroke-width="1.1"/>
        <rect x="${(cx - w / 2 + 3).toFixed(1)}" y="${(cy - h / 2 + 3).toFixed(1)}" width="${Math.max(4, w - 6).toFixed(1)}" height="${Math.max(3, h - 6).toFixed(1)}" rx="1.2" fill="none" stroke="#93c5fd" stroke-opacity="0.45" stroke-width="0.8"/>
      `;
    }
    const h = (boardBounds.boardH || 210) * (isDouble ? 0.6 : 0.48);
    const w = Math.min(24, spanSize * 0.48);
    return `
      <rect x="${(cx - w / 2).toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2.5" fill="url(#saPearlGrad)" fill-opacity="0.34" stroke="${fbSkin.inlayStroke}" stroke-width="1.1"/>
      <rect x="${(cx - w / 2 + 3).toFixed(1)}" y="${(cy - h / 2 + 3).toFixed(1)}" width="${Math.max(3, w - 6).toFixed(1)}" height="${Math.max(4, h - 6).toFixed(1)}" rx="1.2" fill="none" stroke="#93c5fd" stroke-opacity="0.45" stroke-width="0.8"/>
    `;
  }

  if (style === 'archtop_split_block') {
    if (isVertical) {
      const w = (boardBounds.boardW || 240) * (isDouble ? 0.6 : 0.5);
      const h = Math.min(20, spanSize * 0.44);
      const x1 = cx - w / 2;
      const y1 = cy - h / 2;
      return `
        <rect x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="url(#saPearlGrad)" fill-opacity="0.32" stroke="${fbSkin.inlayStroke}" stroke-width="1"/>
        <polygon points="${(cx - w * 0.14).toFixed(1)},${y1.toFixed(1)} ${(cx + w * 0.14).toFixed(1)},${(y1 + h).toFixed(1)} ${(cx - w * 0.04).toFixed(1)},${(y1 + h).toFixed(1)} ${(cx - w * 0.24).toFixed(1)},${y1.toFixed(1)}" fill="#e8a845" fill-opacity="0.45"/>
        <line x1="${(cx - w * 0.08).toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(cx + w * 0.08).toFixed(1)}" y2="${(y1 + h).toFixed(1)}" stroke="#0c0e14" stroke-opacity="0.7" stroke-width="1.4"/>
      `;
    }
    const h = (boardBounds.boardH || 210) * (isDouble ? 0.6 : 0.5);
    const w = Math.min(22, spanSize * 0.44);
    const x1 = cx - w / 2;
    const y1 = cy - h / 2;
    return `
      <rect x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="url(#saPearlGrad)" fill-opacity="0.32" stroke="${fbSkin.inlayStroke}" stroke-width="1"/>
      <polygon points="${x1.toFixed(1)},${(cy - h * 0.14).toFixed(1)} ${(x1 + w).toFixed(1)},${(cy + h * 0.14).toFixed(1)} ${(x1 + w).toFixed(1)},${(cy - h * 0.02).toFixed(1)} ${x1.toFixed(1)},${(cy - h * 0.24).toFixed(1)}" fill="#e8a845" fill-opacity="0.45"/>
      <line x1="${x1.toFixed(1)}" y1="${(cy - h * 0.08).toFixed(1)}" x2="${(x1 + w).toFixed(1)}" y2="${(cy + h * 0.08).toFixed(1)}" stroke="#0c0e14" stroke-opacity="0.7" stroke-width="1.4"/>
    `;
  }

  if (style === 'kintsugi_vein') {
    const s = Math.min(12, spanSize * 0.3);
    return `
      <g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)})">
        <path d="M${(-s).toFixed(1)} ${(-s * 0.55).toFixed(1)} L${(-s * 0.2).toFixed(1)} ${(s * 0.1).toFixed(1)} L${(s * 0.35).toFixed(1)} ${(-s * 0.2).toFixed(1)} L${s.toFixed(1)} ${(s * 0.55).toFixed(1)}" fill="none" stroke="${fbSkin.inlayStroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M${(-s).toFixed(1)} ${(-s * 0.55).toFixed(1)} L${(-s * 0.2).toFixed(1)} ${(s * 0.1).toFixed(1)} L${(s * 0.35).toFixed(1)} ${(-s * 0.2).toFixed(1)} L${s.toFixed(1)} ${(s * 0.55).toFixed(1)}" fill="none" stroke="${fbSkin.inlayFill}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="0" cy="0" r="2.2" fill="#c23b2b" fill-opacity="0.85"/>
      </g>
    `;
  }

  if (style === 'vintage_trapezoid' || style === 'offset_block' || style === 'archtop_split_block') {
    if (isVertical) {
      const w = (boardBounds.boardW || 240) * (isDouble ? 0.56 : 0.46);
      const hTop = Math.min(18, spanSize * 0.36);
      const hBot = Math.min(24, spanSize * 0.48);
      return `<polygon points="${(cx - w / 2).toFixed(1)},${(cy - hTop / 2).toFixed(1)} ${(cx + w / 2).toFixed(1)},${(cy - hBot / 2).toFixed(1)} ${(cx + w / 2).toFixed(1)},${(cy + hBot / 2).toFixed(1)} ${(cx - w / 2).toFixed(1)},${(cy + hTop / 2).toFixed(1)}" fill="url(#saPearlGrad)" fill-opacity="0.32" stroke="${fbSkin.inlayStroke}" stroke-width="1"/>`;
    }
    const h = (boardBounds.boardH || 210) * (isDouble ? 0.56 : 0.48);
    const wTop = Math.min(22, spanSize * 0.42);
    const wBot = Math.min(28, spanSize * 0.54);
    return `<polygon points="${(cx - wTop / 2).toFixed(1)},${(cy - h / 2).toFixed(1)} ${(cx + wTop / 2).toFixed(1)},${(cy - h / 2).toFixed(1)} ${(cx + wBot / 2).toFixed(1)},${(cy + h / 2).toFixed(1)} ${(cx - wBot / 2).toFixed(1)},${(cy + h / 2).toFixed(1)}" fill="url(#saPearlGrad)" fill-opacity="0.34" stroke="${fbSkin.inlayStroke}" stroke-width="1"/>`;
  }

  if (style === 'doom_monolith') {
    const rx = isVertical ? 14 : Math.min(10, spanSize * 0.24);
    const ry = isVertical ? Math.min(11, spanSize * 0.24) : 18;
    const sc = isDouble ? 0.85 : 1;
    return `
      <polygon points="${cx.toFixed(1)},${(cy - ry * sc).toFixed(1)} ${(cx + rx * sc).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + ry * sc).toFixed(1)} ${(cx - rx * sc).toFixed(1)},${cy.toFixed(1)}"
        fill="${fbSkin.inlayFill}" fill-opacity="0.24" stroke="${fbSkin.inlayStroke}" stroke-width="1.1"/>
      <line x1="${cx.toFixed(1)}" y1="${(cy - ry * sc * 0.65).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(cy + ry * sc * 0.65).toFixed(1)}" stroke="${fbSkin.inlayStroke}" stroke-width="0.9" stroke-opacity="0.7"/>
    `;
  }

  if (style === 'avant_crosshair') {
    return `
      <g stroke="${fbSkin.inlayStroke}" stroke-width="1" fill="none">
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7.5"/>
        <line x1="${(cx - 12).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(cx + 12).toFixed(1)}" y2="${cy.toFixed(1)}"/>
        <line x1="${cx.toFixed(1)}" y1="${(cy - 12).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(cy + 12).toFixed(1)}"/>
      </g>
    `;
  }

  if (style === 'armorial_sun') {
    const rOut = Math.min(13.5, spanSize * 0.32);
    const rIn = rOut * 0.35;
    const pts = [];
    for (let k = 0; k < 8; k += 1) {
      const ang = (k * Math.PI) / 4;
      const rad = k % 2 === 0 ? rOut : rIn;
      pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="url(#saPearlGrad)" fill-opacity="0.38" stroke="${fbSkin.inlayStroke}" stroke-width="1"/>`;
  }

  // Default: Heirloom 8-Pointed Andalusian / Oud Star (Rub el Hizb)
  const r = Math.min(7.5, spanSize * 0.19);
  return `
    <g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)})">
      <rect x="${(-r).toFixed(1)}" y="${(-r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" fill="url(#saPearlGrad)" fill-opacity="0.28" stroke="${fbSkin.bindingColor}" stroke-opacity="0.58" stroke-width="0.85"/>
      <rect x="${(-r).toFixed(1)}" y="${(-r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" transform="rotate(45)" fill="url(#saPearlGrad)" fill-opacity="0.28" stroke="${fbSkin.bindingColor}" stroke-opacity="0.58" stroke-width="0.85"/>
      <circle r="${(r * 0.36).toFixed(1)}" fill="${fbSkin.bindingColor}" fill-opacity="0.55"/>
    </g>
  `;
}

function renderThematicInlays({ fbSkin, layout }) {
  const out = [];
  const { isVertical, maxFrets, numStrings, fretArr, strGap } = layout;
  const style = fbSkin.inlayStyle || 'pearl_dot';

  INLAY_FRETS.filter((f) => f <= maxFrets).forEach((f) => {
    const spanSize = fretArr[f] - fretArr[f - 1];

    if (isVertical) {
      const cy = layout.fretCenter(f);
      const midX = layout.boardLeft + layout.boardW / 2;

      if (style === 'vintage_trapezoid' || style === 'offset_block' || style === 'archtop_split_block') {
        out.push(renderInlayGlyph(style, fbSkin, midX, cy, spanSize, f === 12, true, layout));
      } else if (style === 'djent_sharktooth') {
        const y1 = fretArr[f - 1] + spanSize * 0.22;
        const y2 = fretArr[f] - spanSize * 0.2;
        const xEdge = layout.boardLeft + 10;
        const xPeak = f === 12 ? layout.boardLeft + layout.boardW - 14 : layout.boardLeft + layout.boardW * 0.56;
        out.push(`<polygon points="${xEdge.toFixed(1)},${y1.toFixed(1)} ${xEdge.toFixed(1)},${y2.toFixed(1)} ${xPeak.toFixed(1)},${y2.toFixed(1)}" fill="${fbSkin.inlayFill}" stroke="${fbSkin.inlayStroke}" stroke-width="1" stroke-opacity="0.65"/>`);
      } else if (f === 12) {
        const xA = LEFT_PAD_V + strGap * 1.25;
        const xB = LEFT_PAD_V + strGap * (numStrings - 2.25);
        out.push(renderInlayGlyph(style, fbSkin, xA, cy, spanSize, true, true, layout));
        out.push(renderInlayGlyph(style, fbSkin, xB, cy, spanSize, true, true, layout));
      } else {
        out.push(renderInlayGlyph(style, fbSkin, midX, cy, spanSize, false, true, layout));
      }

      // Side dots along left binding strip
      const sideX = layout.boardLeft - 3.5;
      if (f === 12) {
        out.push(`<circle cx="${sideX}" cy="${(cy - 4.5).toFixed(1)}" r="1.9" fill="${fbSkin.sideDotColor}"/>`);
        out.push(`<circle cx="${sideX}" cy="${(cy + 4.5).toFixed(1)}" r="1.9" fill="${fbSkin.sideDotColor}"/>`);
      } else {
        out.push(`<circle cx="${sideX}" cy="${cy.toFixed(1)}" r="1.9" fill="${fbSkin.sideDotColor}"/>`);
      }
      return;
    }

    // Horizontal inlays
    const cx = layout.fretCenter(f);
    const midY = TOP_Y_H + STRING_GAP_H * ((numStrings - 1) / 2);

    if (style === 'vintage_trapezoid' || style === 'offset_block' || style === 'archtop_split_block') {
      out.push(renderInlayGlyph(style, fbSkin, cx, midY, spanSize, f === 12, false, layout));
    } else if (style === 'djent_sharktooth') {
      const x1 = layout.tx(fretArr[f - 1] + spanSize * 0.22);
      const x2 = layout.tx(fretArr[f] - spanSize * 0.2);
      const yBot = layout.boardTop + layout.boardH - 10;
      const yPeak = f === 12 ? layout.boardTop + 14 : layout.boardTop + layout.boardH * 0.42;
      out.push(`<polygon points="${x1.toFixed(1)},${yBot.toFixed(1)} ${x2.toFixed(1)},${yBot.toFixed(1)} ${x2.toFixed(1)},${yPeak.toFixed(1)}" fill="${fbSkin.inlayFill}" stroke="${fbSkin.inlayStroke}" stroke-width="1" stroke-opacity="0.65"/>`);
    } else if (f === 12) {
      out.push(renderInlayGlyph(style, fbSkin, cx, TOP_Y_H + STRING_GAP_H * 1.5, spanSize, true, false, layout));
      out.push(renderInlayGlyph(style, fbSkin, cx, TOP_Y_H + STRING_GAP_H * (numStrings - 2.5), spanSize, true, false, layout));
    } else {
      out.push(renderInlayGlyph(style, fbSkin, cx, midY, spanSize, false, false, layout));
    }

    const bindDotY = layout.boardTop - 3.5;
    if (f === 12) {
      out.push(`<circle cx="${(cx - 4.5).toFixed(1)}" cy="${bindDotY}" r="1.9" fill="${fbSkin.sideDotColor}"/>`);
      out.push(`<circle cx="${(cx + 4.5).toFixed(1)}" cy="${bindDotY}" r="1.9" fill="${fbSkin.sideDotColor}"/>`);
    } else {
      out.push(`<circle cx="${cx.toFixed(1)}" cy="${bindDotY}" r="1.9" fill="${fbSkin.sideDotColor}"/>`);
    }
  });

  return out.join('');
}

function renderThemedNoteMarker({
  cx,
  y,
  fill,
  ink,
  label,
  fontSize,
  isRoot,
  isChar,
  isMicroStep,
  microMode,
  nodeShape,
  tier = 'scale',
  radius = 10.5,
  scale = 1,
  lightWood = false
}) {
  const xStr = cx.toFixed(1);
  const yStr = y.toFixed(1);
  const r = radius;
  const fSz = Math.max(7.4, Number((fontSize * (0.86 + 0.14 * scale)).toFixed(1)));
  const isSkeleton = tier === 'scale';

  if (isMicroStep && microMode === 'slide') {
    const dr = r * 1.12;
    return `
      <polygon points="${xStr},${(y - dr).toFixed(1)} ${(cx + dr).toFixed(1)},${yStr} ${xStr},${(y + dr).toFixed(1)} ${(cx - dr).toFixed(1)},${yStr}" fill="${fill}" stroke="#0d1017" stroke-width="1.15"/>
      <polygon points="${xStr},${(y - dr).toFixed(1)} ${(cx + dr).toFixed(1)},${yStr} ${xStr},${(y + dr).toFixed(1)} ${(cx - dr).toFixed(1)},${yStr}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
      <text x="${xStr}" y="${(y + 3.2).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="700">${label}</text>
    `;
  }

  if (isMicroStep && microMode === 'bend') {
    const hw = Math.max(10.5, r * 1.12);
    const hh = Math.max(8.8, r * 0.9);
    const rx = nodeShape === 'hex' || nodeShape === 'bauhaus' ? 2 : 6;
    const tipY = y - hh - 3.6;
    return `
      <polygon points="${xStr},${tipY.toFixed(1)} ${(cx - 3.4).toFixed(1)},${(y - hh + 0.8).toFixed(1)} ${(cx + 3.4).toFixed(1)},${(y - hh + 0.8).toFixed(1)}" fill="${fill}" stroke="#0d1017" stroke-width="0.7"/>
      <rect x="${(cx - hw).toFixed(1)}" y="${(y - hh).toFixed(1)}" width="${(hw * 2).toFixed(1)}" height="${(hh * 2).toFixed(1)}" rx="${rx}" fill="${fill}" stroke="#0d1017" stroke-width="1.15"/>
      <rect x="${(cx - hw).toFixed(1)}" y="${(y - hh).toFixed(1)}" width="${(hw * 2).toFixed(1)}" height="${(hh * 2).toFixed(1)}" rx="${rx}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
      <text x="${xStr}" y="${(y + 3.2).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
    `;
  }

  if (isSkeleton) {
    const coreFill = lightWood ? 'rgba(250, 247, 240, 0.92)' : 'rgba(10, 14, 22, 0.86)';
    const textInk = lightWood ? '#1f1b18' : '#eef3fa';
    const skelFont = Math.max(7.2, Number((fSz * 0.92).toFixed(1)));

    if (nodeShape === 'hex') {
      const pts = [];
      for (let k = 0; k < 6; k += 1) {
        const a = (k * Math.PI) / 3 - Math.PI / 6;
        pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`);
      }
      return `
        <polygon points="${pts.join(' ')}" fill="${coreFill}" stroke="${fill}" stroke-width="1.75"/>
        <text x="${xStr}" y="${(y + 3.1).toFixed(1)}" text-anchor="middle" fill="${textInk}" font-size="${skelFont}" font-weight="600">${label}</text>
      `;
    }

    if (nodeShape === 'hanko' || nodeShape === 'bauhaus') {
      const s = r * 0.94;
      const rx = nodeShape === 'hanko' ? 3 : 1;
      return `
        <rect x="${(cx - s).toFixed(1)}" y="${(y - s).toFixed(1)}" width="${(s * 2).toFixed(1)}" height="${(s * 2).toFixed(1)}" rx="${rx}" fill="${coreFill}" stroke="${fill}" stroke-width="1.75"/>
        <text x="${xStr}" y="${(y + 3.1).toFixed(1)}" text-anchor="middle" fill="${textInk}" font-size="${skelFont}" font-weight="600">${label}</text>
      `;
    }

    return `
      <circle cx="${xStr}" cy="${yStr}" r="${r.toFixed(1)}" fill="${coreFill}" stroke="${fill}" stroke-width="1.8"/>
      <text x="${xStr}" y="${(y + 3.1).toFixed(1)}" text-anchor="middle" fill="${textInk}" font-size="${skelFont}" font-weight="600">${label}</text>
    `;
  }

  if (nodeShape === 'hex') {
    const pts = [];
    for (let k = 0; k < 6; k += 1) {
      const a = (k * Math.PI) / 3 - Math.PI / 6;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`);
    }
    const pStr = pts.join(' ');
    return `
      <polygon points="${pStr}" fill="${fill}" stroke="rgba(0,0,0,0.72)" stroke-width="1.25"/>
      <polygon points="${pStr}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
    `;
  }

  if (nodeShape === 'rune') {
    const c = r * 0.44;
    const pStr = [
      `${(cx - c).toFixed(1)},${(y - r).toFixed(1)}`,
      `${(cx + c).toFixed(1)},${(y - r).toFixed(1)}`,
      `${(cx + r).toFixed(1)},${(y - c).toFixed(1)}`,
      `${(cx + r).toFixed(1)},${(y + c).toFixed(1)}`,
      `${(cx + c).toFixed(1)},${(y + r).toFixed(1)}`,
      `${(cx - c).toFixed(1)},${(y + r).toFixed(1)}`,
      `${(cx - r).toFixed(1)},${(y + c).toFixed(1)}`,
      `${(cx - r).toFixed(1)},${(y - c).toFixed(1)}`
    ].join(' ');
    return `
      <polygon points="${pStr}" fill="${fill}" stroke="rgba(219,163,66,0.55)" stroke-width="1.2"/>
      <polygon points="${pStr}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="700">${label}</text>
    `;
  }

  if (nodeShape === 'bauhaus') {
    if (isRoot) {
      return `
        <rect x="${(cx - r).toFixed(1)}" y="${(y - r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" rx="1" fill="${fill}" stroke="#ffffff" stroke-width="1.35"/>
        <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
      `;
    }
    return `
      <circle cx="${xStr}" cy="${yStr}" r="${r.toFixed(1)}" fill="${fill}" stroke="${isChar ? '#ffffff' : 'rgba(255,255,255,0.45)'}" stroke-width="${isChar ? 1.8 : 1.1}"/>
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="700">${label}</text>
    `;
  }

  if (nodeShape === 'knob') {
    return `
      <circle cx="${xStr}" cy="${yStr}" r="${(r + 0.8).toFixed(1)}" fill="#18100a" stroke="rgba(240,210,150,0.48)" stroke-width="1"/>
      <circle cx="${xStr}" cy="${yStr}" r="${(r - 0.8).toFixed(1)}" fill="${fill}"/>
      <circle cx="${xStr}" cy="${yStr}" r="${(r - 0.8).toFixed(1)}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
      ${isRoot ? `<line x1="${xStr}" y1="${(y - r - 0.4).toFixed(1)}" x2="${xStr}" y2="${(y - r + 2.8).toFixed(1)}" stroke="#fff4cc" stroke-width="1.6" stroke-linecap="round"/>` : ''}
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
    `;
  }

  if (nodeShape === 'bloom') {
    return `
      <circle cx="${xStr}" cy="${yStr}" r="${(r + 2.4).toFixed(1)}" fill="${fill}" fill-opacity="0.22" style="pointer-events:none"/>
      <circle cx="${xStr}" cy="${yStr}" r="${r.toFixed(1)}" fill="${fill}" stroke="rgba(255,255,255,0.58)" stroke-width="${isRoot ? 1.4 : 1}"/>
      <circle cx="${xStr}" cy="${yStr}" r="${(r - 0.4).toFixed(1)}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="700">${label}</text>
    `;
  }

  if (nodeShape === 'hanko') {
    const s = r * 0.96;
    return `
      <rect x="${(cx - s).toFixed(1)}" y="${(y - s).toFixed(1)}" width="${(s * 2).toFixed(1)}" height="${(s * 2).toFixed(1)}" rx="3.5" fill="${fill}" stroke="#221e1a" stroke-width="1.25"/>
      <rect x="${(cx - s + 2).toFixed(1)}" y="${(y - s + 2).toFixed(1)}" width="${(s * 2 - 4).toFixed(1)}" height="${(s * 2 - 4).toFixed(1)}" rx="2" fill="none" stroke="${isRoot ? '#f7d886' : 'rgba(255,255,255,0.48)'}" stroke-width="${isRoot ? 1.1 : 0.8}"/>
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
    `;
  }

  if (nodeShape === 'brass_ring') {
    return `
      <circle cx="${xStr}" cy="${yStr}" r="${(r + 0.5).toFixed(1)}" fill="#0a0e16" stroke="${fill}" stroke-width="${isRoot ? 2.5 : 2}"/>
      <circle cx="${xStr}" cy="${yStr}" r="${(r - 2.2).toFixed(1)}" fill="${fill}" fill-opacity="${isRoot ? 0.96 : 0.88}"/>
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
    `;
  }

  if (nodeShape === 'ceramic') {
    return `
      <circle cx="${xStr}" cy="${yStr}" r="${r.toFixed(1)}" fill="${fill}" stroke="#fff4dc" stroke-width="${isRoot ? 1.8 : 1.1}" stroke-opacity="${isRoot ? 0.9 : 0.65}"/>
      <circle cx="${xStr}" cy="${yStr}" r="${(r - 0.5).toFixed(1)}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
      <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
    `;
  }

  return `
    <circle cx="${xStr}" cy="${yStr}" r="${r.toFixed(1)}" fill="${fill}" stroke="rgba(0,0,0,0.62)" stroke-width="1.2"/>
    <circle cx="${xStr}" cy="${yStr}" r="${(r - 0.4).toFixed(1)}" fill="url(#saJewelGloss)" style="pointer-events:none"/>
    <circle cx="${xStr}" cy="${yStr}" r="${Math.max(4, r - 1.5).toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.26)" stroke-width="0.7"/>
    <text x="${xStr}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="${fSz}" font-weight="800">${label}</text>
  `;
}

export function highlightFretboardEtudeEvent(ev, microMode) {
  const layer = document.getElementById('etudePlayheadLayer');
  if (!layer) return;
  if (!ev) {
    layer.innerHTML = '';
    return;
  }

  const st = getState();
  const layout = getBoardLayout(st, st.customStringsQ.length);
  if (ev.fret > layout.maxFrets) {
    layer.innerHTML = '';
    return;
  }

  const pt = ev.kind === 'harmonic'
    ? layout.pointFromFretFloat(ev.strIdx, ev.fret)
    : layout.pointFromStepQ(ev.strIdx, ev.stepQ, microMode);

  const badgeText = ev.articulation || '';
  layer.innerHTML = `
    <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="20" fill="none" stroke="var(--accent-etude)" stroke-width="3" stroke-opacity="0.95" class="etude-cursor-ring"/>
    <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="15" fill="var(--accent-etude)" fill-opacity="0.22"/>
    <rect x="${(pt.x - 14).toFixed(1)}" y="${(pt.y - 31).toFixed(1)}" width="28" height="14" rx="4" fill="var(--accent-etude)"/>
    <text x="${pt.x.toFixed(1)}" y="${(pt.y - 21).toFixed(1)}" text-anchor="middle" fill="#0d1017" font-size="9" font-weight="800" font-family="ui-monospace, monospace">${badgeText}</text>
  `;

  triggerFretboardStringPluck({ strIdx: ev.strIdx, x: pt.x, y: pt.y, color: 'var(--accent-etude)' });
}

const LIVE_TRAIL_MAX = 5;
const LIVE_TRAIL_TTL_MS = 3800;
let liveNoteTrail = [];
let lastLiveQ = null;

export function clearFretboardLiveTrail() {
  liveNoteTrail = [];
  lastLiveQ = null;
}

export function highlightFretboardLivePitch(pitch, state) {
  const layer = document.getElementById('livePitchLayer');
  if (!layer) return;
  if (!state.lineShowOnNeck) {
    layer.innerHTML = '';
    return;
  }

  const now = performance.now();
  const numStrings = state.customStringsQ.length;
  const layout = getBoardLayout(state, numStrings);
  const winMin = Math.min(state.fretWindowStart, layout.maxFrets);
  const winMax = Math.min(layout.maxFrets, state.fretWindowStart + state.fretWindowSpan);

  // Prune expired trail notes
  liveNoteTrail = liveNoteTrail.filter((item) => now - item.ts <= LIVE_TRAIL_TTL_MS);

  const findHitsForQ = (qVal) => {
    const allHits = [];
    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const openQ = state.customStringsQ[strIdx];
      const stepQ = qVal - openQ;
      if (stepQ < 0 || stepQ > layout.maxFrets * 2) continue;
      if (stepQ === 1 && state.microMode === 'bend') continue;
      const fretNum = Math.floor(stepQ / 2);
      const pt = layout.pointFromStepQ(strIdx, stepQ, state.microMode);
      allHits.push({ ...pt, strIdx, fretNum });
    }
    if (state.fretWindowOn && state.lineClampToWindow && allHits.length > 1) {
      const inWin = allHits.filter((h) => h.fretNum >= winMin && h.fretNum <= winMax);
      if (inWin.length) return inWin;
    }
    return allHits;
  };

  const parts = [];

  // 1. Render fading melodic trail of recent notes played on the real instrument
  if (state.lineTrailOn && liveNoteTrail.length) {
    liveNoteTrail.forEach((entry) => {
      if (pitch && entry.q === pitch.nearestQ) return;
      const ageRatio = Math.max(0, 1 - (now - entry.ts) / LIVE_TRAIL_TTL_MS);
      const opacity = (0.14 + ageRatio * 0.42).toFixed(2);
      const trailHits = findHitsForQ(entry.q);
      trailHits.forEach(({ x, y }) => {
        parts.push(
          `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15.5" fill="${entry.stroke}" fill-opacity="${(Number(opacity) * 0.25).toFixed(2)}" stroke="${entry.stroke}" stroke-opacity="${opacity}" stroke-width="2" stroke-dasharray="3 3"/>`
        );
      });
    });
  }

  if (!pitch) {
    layer.innerHTML = parts.join('');
    lastLiveQ = null;
    return;
  }

  const hits = findHitsForQ(pitch.nearestQ);
  if (!hits.length) {
    layer.innerHTML = parts.join('');
    return;
  }

  // Determine musical role color relative to active Scale / Maqam
  const scale = getActiveScale();
  const relIv = mod24(pitch.pc24 - state.rootQ);
  const inScale = scale.intervalsQ.includes(relIv);
  const isRoot = relIv === 0;
  const inTune = Math.abs(pitch.centsFrom24) <= 14;

  let stroke = 'var(--accent-danger)';
  if (isRoot) stroke = 'var(--accent-root)';
  else if (pitch.isQuarterTone && inScale) stroke = 'var(--accent-micro)';
  else if (inScale) stroke = 'var(--accent-live)';

  // Record note into trail when pitch changes stably
  if (state.lineTrailOn && pitch.nearestQ !== lastLiveQ) {
    lastLiveQ = pitch.nearestQ;
    liveNoteTrail = [
      { q: pitch.nearestQ, stroke, ts: now },
      ...liveNoteTrail.filter((item) => item.q !== pitch.nearestQ)
    ].slice(0, LIVE_TRAIL_MAX);
  }

  const cRound = Math.round(pitch.centsFrom24);
  const cLabel = `${pitch.noteShort24} ${cRound >= 0 ? '+' : ''}${cRound}¢`;

  hits.forEach(({ x, y }, idx) => {
    parts.push(`
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20.5" fill="${stroke}" fill-opacity="0.18" stroke="${stroke}" stroke-width="${inTune ? 3.2 : 2.5}" stroke-dasharray="${inTune ? 'none' : '5 3'}" class="live-pitch-ring"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14.5" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.2"/>
    `);
    // Attach crisp floating pitch tag to the primary hit (or up to 2 hits) without visual clutter
    if (idx === 0) {
      const tagY = Math.max(18, y - 24);
      const tagW = Math.max(48, cLabel.length * 6.4);
      parts.push(`
        <rect x="${(x - tagW / 2).toFixed(1)}" y="${(tagY - 10).toFixed(1)}" width="${tagW.toFixed(1)}" height="15" rx="4" fill="#0d1017" stroke="${stroke}" stroke-width="1.1"/>
        <text x="${x.toFixed(1)}" y="${(tagY + 1).toFixed(1)}" text-anchor="middle" fill="${stroke}" font-size="8.8" font-weight="800" font-family="ui-monospace, monospace">${cLabel}</text>
      `);
    }
  });

  layer.innerHTML = parts.join('');
}

export function renderFretboard(state) {
  const container = document.getElementById('fretboardContainer');
  const titleEl = document.getElementById('activeScaleTitle');
  const formulaEl = document.getElementById('activeFormulaTag');
  const legendEl = document.getElementById('fretboardLegend');
  if (!container) return;

  const activeTheme = getThemeById(state.theme);
  const fbSkin = activeTheme.fretboard;
  const numStrings = state.customStringsQ.length;
  const layout = getBoardLayout(state, numStrings);
  const { isVertical, maxFrets, fretArr } = layout;

  // Mark container orientation for CSS responsive sizing
  container.classList.toggle('is-vertical', isVertical);
  const swipeHint = document.getElementById('mobileSwipeHintText');
  if (swipeHint) {
    swipeHint.textContent = isVertical ? t(state.lang, 'mobSwipeHintVert') : t(state.lang, 'mobSwipeHint');
  }

  const scale = getActiveScale();
  const rootName = qToNoteName(state.rootQ, false);
  const scaleName = state.lang === 'en' ? scale.nameEn : scale.namePt;

  const activeScala = state.scalaOverlayOn
    ? parseSclText(state.scalaCustomText || getScalaPresetById(state.scalaPresetId).scl)
    : null;
  const scalaActive = Boolean(activeScala && activeScala.ok);

  const displayMode = state.fretDisplayMode || 'position';
  const isCleanMode = displayMode === 'clean';
  const activeTuning = getActiveTuning(state);
  const tunPillEl = document.getElementById('activeTuningPill');
  if (tunPillEl) {
    tunPillEl.textContent = `${activeTuning.custom ? '✦ ' : ''}${activeTuning.short}`;
  }

  if (scalaActive) {
    titleEl.textContent = `${rootName} · ${activeScala.description}`;
    formulaEl.textContent = `Scala .scl · ${activeScala.noteCount} ${t(state.lang, 'notesUnit')} · ${activeScala.periodCents.toFixed(1)}¢`;
    formulaEl.hidden = false;
  } else if (isCleanMode) {
    titleEl.textContent = t(state.lang, 'freeModeTitle');
    formulaEl.textContent = '';
    formulaEl.hidden = true;
  } else {
    titleEl.textContent = `${rootName} ${scaleName}`;
    formulaEl.textContent = scale.intervalsQ.map((iv) => intervalQToLabel(iv)).join(' · ');
    formulaEl.hidden = false;
  }

  const activeVoicing = state.voicingOverlayOn ? getActiveVoicing() : null;
  const hasMicrotones = scale.intervalsQ.some((iv) => iv % 2 !== 0);
  const hasCharNotes = (scale.characteristicQ || []).length > 0;

  if (isCleanMode && !scalaActive && !activeVoicing && !state.harmonicsOn) {
    legendEl.innerHTML = '';
    legendEl.hidden = true;
  } else {
    legendEl.hidden = false;
    legendEl.innerHTML = `
      ${scalaActive ? `<span class="legend-item" style="color:var(--accent-micro);font-weight:700">✦ SCALA (${activeScala.periodCents.toFixed(0)}¢)</span>` : ''}
      ${!isCleanMode ? `<span class="legend-item"><span class="legend-dot" style="background:var(--accent-root)"></span>${t(state.lang, 'legendRoot')}</span>` : ''}
      ${!isCleanMode && hasCharNotes ? `<span class="legend-item"><span class="legend-dot" style="background:var(--accent-char)"></span>${t(state.lang, 'legendChar')}</span>` : ''}
      ${!isCleanMode && hasMicrotones ? `<span class="legend-item"><span class="legend-diamond" style="background:var(--accent-micro)"></span>${t(state.lang, 'legendMicro')}</span>` : ''}
      ${!isCleanMode ? `<span class="legend-item"><span class="legend-dot is-skel" style="border-color:var(--accent-scale)"></span>${t(state.lang, 'legendScale')}</span>` : ''}
      ${activeVoicing ? `<span class="legend-item"><span class="legend-ring"></span>${t(state.lang, 'legendVoicing')}</span>` : ''}
      ${state.harmonicsOn ? `<span class="legend-item"><span class="legend-dot" style="background:var(--accent-harmonic)"></span>${t(state.lang, 'legendHarm')}</span>` : ''}
    `;
  }

  renderMinimalStageControls(state);

  const allowedMap = new Map();
  scale.intervalsQ.forEach((iv) => {
    allowedMap.set(mod24(state.rootQ + iv), iv);
  });
  const charSet = new Set(scale.characteristicQ || []);

  const voicingMap = new Map();
  if (activeVoicing) {
    activeVoicing.notes.forEach((n) => {
      voicingMap.set(`${n.strIdx}:${n.stepQ}`, n);
    });
  }

  const radarBMap = new Map();
  if (state.radarOverlayOnNeck && state.radarCompareScaleId) {
    const scB = DB.scales.find((s) => s.id === state.radarCompareScaleId);
    if (scB) {
      scB.intervalsQ.forEach((iv) => {
        radarBMap.set(mod24(state.radarCompareRootQ + iv), iv);
      });
    }
  }

  const winMin = Math.min(state.fretWindowStart, maxFrets);
  const winMax = Math.min(maxFrets, state.fretWindowStart + state.fretWindowSpan);

  const parts = [];
  parts.push(`<svg class="fretboard-svg ${isVertical ? 'is-vertical-svg' : ''}" data-orientation="${isVertical ? 'vertical' : 'horizontal'}" data-artistic-form="${activeTheme.artisticForm || 'orbital'}" viewBox="0 0 ${layout.svgW} ${layout.svgH}" role="img" aria-label="${rootName} ${scaleName}">`);
  parts.push(buildFretboardDefs(fbSkin, isVertical, activeTheme, layout));

  // -------------------------------------------------------------------------
  // SAYR_SCULPTURAL_GUITAR_V101 — 16 Formas Escultóricas (Cabeçote, Corpo & Foco) + Braço Trastejado Nítido
  const artFormId = activeTheme.artisticForm || 'orbital';
  const luthier = activeTheme.luthier || {
    palette: { soundboard: '#bd8d57', soundboardEdge: '#744c26', ebony: '#17120f', ebonyLight: '#29201b', ebonyDark: '#0b0807', rosetteRing: '#d4a64e', inlayStripe: '#ece2cf', sadaf: '#efe5d4', bassString: '#cf9342', trebleString: '#dde5ef' },
    pegbox: { woodLight: '#573924', woodMid: '#2e1c11', woodDark: '#140b06', chamberTop: '#080503', trim: '#d8ac54', collar: '#e1b760', eye: '#f5edde' }
  };
  const pal = luthier.palette;

  if (isVertical) {
    const bL = layout.boardLeft;
    const bW = layout.boardW;
    const bLen = layout.boardLen;
    const nutY = NUT_Y_V;
    const botY = nutY + bLen;
    const midX = bL + bW / 2;

    // 1. Corpo escultórico aberto na base (16 formas com fade suave)
    parts.push(renderGuitarBodySculpture({
      formId: artFormId,
      luthier,
      isVert: true,
      dir: 1,
      axisOrigin: botY,
      farAxis: layout.svgH - 4,
      centerPerp: midX,
      neckHalfPerp: bW * 0.5,
      maxHalfPerp: Math.min(bW * 0.86, layout.svgW * 0.46)
    }));

    // 2. Cabeçote escultórico aberto no topo + nós de afinação clicáveis
    const vStringsInfo = [];
    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const openQ = state.customStringsQ[strIdx];
      vStringsInfo.push({
        strIdx,
        openQ,
        openPerp: layout.stringCoord(strIdx),
        guitarStrNum: numStrings - strIdx,
        noteLabel: qToNoteName(openQ, false),
        isWound: strIdx < numStrings - 3,
        strokeW: 1.0 + (numStrings - 1 - strIdx) * 0.34
      });
    }
    vStringsInfo.sort((a, b) => a.openPerp - b.openPerp);
    parts.push(renderGuitarHeadstockSculpture({
      formId: artFormId,
      luthier,
      isVert: true,
      nutAxis: nutY,
      openAxis: nutY - 24,
      awayDir: -1,
      availAxis: Math.max(82, nutY - 46),
      centerPerp: midX,
      nutHalfW: bW * 0.5,
      stringsInfo: vStringsInfo
    }));

    // 3. Espelho trastejado na paleta do tema + filetes & dissolução suave
    parts.push(`<rect x="${bL}" y="${nutY}" width="${bW}" height="${bLen}" rx="3" fill="url(#saWoodGrad)"/>`);
    parts.push(`<rect x="${bL}" y="${nutY}" width="${bW}" height="${bLen}" rx="3" fill="url(#saBoardTexture)"/>`);
    parts.push(`<rect x="${bL}" y="${nutY}" width="${bW}" height="${bLen}" rx="3" fill="url(#saEbonySheen)"/>`);
    parts.push(`<rect x="${bL}" y="${nutY}" width="${bW}" height="${bLen}" rx="3" fill="none" stroke="url(#saGoldBezel)" stroke-opacity="0.72" stroke-width="1.35"/>`);
    parts.push(renderGuitarNeckDress({ formId: artFormId, luthier, isVert: true, dir: 1, nutAxis: nutY, endAxis: botY, perpA: bL, perpB: bL + bW }));

    // 4. Pestana em marfim 3D + sombra projetada
    parts.push(`<rect x="${bL}" y="${nutY + 3}" width="${bW}" height="6" fill="#000000" fill-opacity="0.44"/>`);
    parts.push(`<rect x="${bL - 2}" y="${nutY - 4.8}" width="${bW + 4}" height="9.4" rx="2.2" fill="url(#saNutGrad)" stroke="#6e512e" stroke-width="0.9"/>`);

    // 5. Marcações tradicionais das casas (3, 5, 7, 9, 12 dupla, 15, 17, 19, 21)
    for (const f of INLAY_FRETS) {
      if (f > maxFrets) continue;
      const cy = layout.fretCenter(f);
      if (f === 12) {
        parts.push(`<circle cx="${(midX - bW * 0.24).toFixed(1)}" cy="${cy.toFixed(1)}" r="4.0" fill="url(#saPearlGrad)" fill-opacity="0.78" stroke="${pal.rosetteRing}" stroke-width="0.8"/>`);
        parts.push(`<circle cx="${(midX + bW * 0.24).toFixed(1)}" cy="${cy.toFixed(1)}" r="4.0" fill="url(#saPearlGrad)" fill-opacity="0.78" stroke="${pal.rosetteRing}" stroke-width="0.8"/>`);
      } else {
        parts.push(`<circle cx="${midX.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.8" fill="url(#saPearlGrad)" fill-opacity="0.62" stroke="${pal.rosetteRing}" stroke-opacity="0.70" stroke-width="0.75"/>`);
      }
    }

    if (state.fretWindowOn && winMin <= maxFrets) {
      const wy1 = winMin === 0 ? nutY - 42 : fretArr[Math.max(0, winMin - 1)];
      const wy2 = fretArr[winMax];
      parts.push(`<rect x="${bL - 4}" y="${wy1.toFixed(1)}" width="${bW + 8}" height="${Math.max(12, wy2 - wy1).toFixed(1)}" rx="10" fill="${pal.rosetteRing}" fill-opacity="0.12" stroke="${pal.rosetteRing}" stroke-width="1.35" stroke-opacity="0.75" stroke-dasharray="4 4"/>`);
    }

    // 6. Trastes metálicos 3D nítidos + numeração lateral
    for (let f = 1; f <= maxFrets; f += 1) {
      const fy = fretArr[f];
      const isOct = f === 12;
      parts.push(`<line x1="${bL + 1}" y1="${(fy + 1.8).toFixed(1)}" x2="${bL + bW - 1}" y2="${(fy + 1.8).toFixed(1)}" stroke="#000000" stroke-opacity="0.54" stroke-width="2"/>`);
      parts.push(`<rect x="${bL + 1}" y="${(fy - 1.35).toFixed(1)}" width="${bW - 2}" height="${isOct ? '3.1' : '2.5'}" rx="1" fill="url(#saFretGrad)"/>`);

      const isInlay = INLAY_SET.has(f);
      parts.push(`<text x="16" y="${(layout.fretCenter(f) + 4).toFixed(1)}" text-anchor="middle" fill="${isInlay ? pal.rosetteRing : 'var(--text-muted)'}" font-size="${isInlay ? 11.4 : 10.2}" font-weight="${isInlay ? 700 : 500}" font-family="var(--font-mono, ui-monospace, monospace)">${f}</text>`);

      if (state.microMode === 'frets24') {
        const my = (fretArr[f - 1] + fretArr[f]) / 2;
        parts.push(`<line x1="${bL + 3}" y1="${my.toFixed(1)}" x2="${bL + bW - 3}" y2="${my.toFixed(1)}" stroke="#c49be0" stroke-opacity="0.55" stroke-width="1.15" stroke-dasharray="3 4"/>`);
      }
    }

    // 7. Cordas (bordões + agudas na paleta do tema com fade sobre o corpo)
    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const sx = layout.stringCoord(strIdx);
      const openQ = state.customStringsQ[strIdx];
      const isWound = strIdx < numStrings - 3;
      const strokeW = 1.05 + (numStrings - 1 - strIdx) * 0.36;
      const openInScale = allowedMap.has(mod24(openQ));
      const strColor = isWound ? pal.bassString : pal.trebleString;

      parts.push(`<line x1="${(sx + 1.8).toFixed(1)}" y1="${nutY}" x2="${(sx + 1.8).toFixed(1)}" y2="${layout.svgH - 4}" stroke="rgba(0,0,0,0.46)" stroke-width="${(strokeW + 0.4).toFixed(2)}" mask="url(#saBodyFadeMask)"/>`);
      parts.push(`<g class="sa-string-wire" data-str-idx="${strIdx}" mask="url(#saBodyFadeMask)">`);
      if (openInScale) {
        parts.push(`<line x1="${sx.toFixed(1)}" y1="${nutY}" x2="${sx.toFixed(1)}" y2="${botY}" stroke="${pal.rosetteRing}" stroke-opacity="0.18" stroke-width="${(strokeW + 3.6).toFixed(1)}"/>`);
      }
      parts.push(`<line x1="${sx.toFixed(1)}" y1="${nutY}" x2="${sx.toFixed(1)}" y2="${layout.svgH - 4}" stroke="${strColor}" stroke-width="${strokeW.toFixed(2)}" stroke-opacity="${isWound ? '0.94' : '0.84'}"/>`);
      parts.push(`<line x1="${(sx - 0.3).toFixed(1)}" y1="${nutY}" x2="${(sx - 0.3).toFixed(1)}" y2="${layout.svgH - 4}" stroke="rgba(255,255,255,0.44)" stroke-width="0.55" ${isWound ? 'stroke-dasharray="1.5 1.4"' : ''}/>`);
      parts.push('</g>');
    }
  } else {
    // HORIZONTAL — 16 FORMAS ESCULTÓRICAS DE CORPO & CABEÇOTE + BRAÇO TRASTEJADO NÍTIDO
    const { boardTop, boardH, boardW, tx, txRect, leftHanded } = layout;
    const boardX = txRect(NUT_X_H, boardW);
    const nutX = tx(NUT_X_H);
    const endX = tx(SVG_H_W - RIGHT_PAD_H);
    const midY = boardTop + boardH / 2;
    const dir = leftHanded ? -1 : 1;
    const awayDir = -dir;
    const farBodyX = leftHanded ? 4 : (SVG_H_W - 4);

    // 1. Corpo escultórico aberto à direita (16 formas únicas + foco acústico clicável)
    parts.push(renderGuitarBodySculpture({
      formId: artFormId,
      luthier,
      isVert: false,
      dir,
      axisOrigin: endX,
      farAxis: farBodyX,
      centerPerp: midY,
      neckHalfPerp: boardH * 0.5,
      maxHalfPerp: Math.min(boardH * 0.72, midY - 12)
    }));

    // 2. Cabeçote escultórico aberto à esquerda (16 formas + 4 topologias + 6/7/8 nós clicáveis)
    const hStringsInfo = [];
    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const openQ = state.customStringsQ[strIdx];
      hStringsInfo.push({
        strIdx,
        openQ,
        openPerp: layout.stringCoord(strIdx),
        guitarStrNum: numStrings - strIdx,
        noteLabel: qToNoteName(openQ, false),
        isWound: strIdx < numStrings - 3,
        strokeW: 1.0 + ((numStrings - 1) - strIdx) * 0.34
      });
    }
    hStringsInfo.sort((a, b) => a.openPerp - b.openPerp);
    parts.push(renderGuitarHeadstockSculpture({
      formId: artFormId,
      luthier,
      isVert: false,
      nutAxis: nutX,
      openAxis: nutX + awayDir * 30,
      awayDir,
      availAxis: Math.max(96, NUT_X_H - 54),
      centerPerp: midY,
      nutHalfW: boardH * 0.5,
      stringsInfo: hStringsInfo
    }));

    // 3. Espelho trastejado na paleta luthier do tema + filetes & dissolução suave no corpo
    parts.push(`<rect x="${boardX}" y="${boardTop}" width="${boardW}" height="${boardH}" rx="3" fill="url(#saWoodGrad)"/>`);
    parts.push(`<rect x="${boardX}" y="${boardTop}" width="${boardW}" height="${boardH}" rx="3" fill="url(#saBoardTexture)"/>`);
    parts.push(`<rect x="${boardX}" y="${boardTop}" width="${boardW}" height="${boardH}" rx="3" fill="url(#saEbonySheen)"/>`);
    parts.push(`<rect x="${boardX}" y="${boardTop}" width="${boardW}" height="${boardH}" rx="3" fill="none" stroke="url(#saGoldBezel)" stroke-opacity="0.72" stroke-width="1.35"/>`);
    parts.push(renderGuitarNeckDress({ formId: artFormId, luthier, isVert: false, dir, nutAxis: nutX, endAxis: endX, perpA: boardTop, perpB: boardTop + boardH }));

    // 4. Pestana esculpida em Marfim 3D + sombra projetada
    parts.push(`<rect x="${txRect(NUT_X_H + 2, 7)}" y="${boardTop}" width="7" height="${boardH}" fill="#000000" fill-opacity="0.46"/>`);
    parts.push(`<rect x="${(nutX - 4.6).toFixed(1)}" y="${(boardTop - 2.5).toFixed(1)}" width="9.2" height="${(boardH + 5).toFixed(1)}" rx="2.2" fill="url(#saNutGrad)" stroke="#6e512e" stroke-width="0.9"/>`);
    parts.push(`<line x1="${(nutX - 1.4).toFixed(1)}" y1="${boardTop}" x2="${(nutX - 1.4).toFixed(1)}" y2="${boardTop + boardH}" stroke="rgba(255,255,255,0.72)" stroke-width="1.1"/>`);

    // 5. Marcações tradicionais de guitarra (3, 5, 7, 9, 12 dupla, 15, 17, 19, 21) + estrelas-guia superiores
    for (const f of INLAY_FRETS) {
      if (f > maxFrets) continue;
      const cx = layout.fretCenter(f);
      const starY = boardTop - 12;
      const rO = f === 12 ? 5.2 : 4.0;
      const rI = f === 12 ? 2.0 : 1.5;
      parts.push(`<polygon points="${cx.toFixed(1)},${(starY - rO).toFixed(1)} ${(cx + rI).toFixed(1)},${(starY - rI).toFixed(1)} ${(cx + rO).toFixed(1)},${starY.toFixed(1)} ${(cx + rI).toFixed(1)},${(starY + rI).toFixed(1)} ${cx.toFixed(1)},${(starY + rO).toFixed(1)} ${(cx - rI).toFixed(1)},${(starY + rI).toFixed(1)} ${(cx - rO).toFixed(1)},${starY.toFixed(1)} ${(cx - rI).toFixed(1)},${(starY - rI).toFixed(1)}" fill="${f === 12 ? pal.rosetteRing : 'url(#saPearlGrad)'}" stroke="${pal.rosetteRing}" stroke-width="0.65"/>`);

      if (f === 12) {
        parts.push(`<circle cx="${cx.toFixed(1)}" cy="${(midY - boardH * 0.24).toFixed(1)}" r="4.2" fill="url(#saPearlGrad)" fill-opacity="0.74" stroke="${pal.rosetteRing}" stroke-width="0.85"/>`);
        parts.push(`<circle cx="${cx.toFixed(1)}" cy="${(midY + boardH * 0.24).toFixed(1)}" r="4.2" fill="url(#saPearlGrad)" fill-opacity="0.74" stroke="${pal.rosetteRing}" stroke-width="0.85"/>`);
      } else {
        parts.push(`<circle cx="${cx.toFixed(1)}" cy="${midY.toFixed(1)}" r="3.9" fill="url(#saPearlGrad)" fill-opacity="0.58" stroke="${pal.rosetteRing}" stroke-opacity="0.68" stroke-width="0.75"/>`);
      }
    }

    // 6. Janela de Posição Ativa
    if (state.fretWindowOn && winMin <= maxFrets) {
      const rawWx1 = winMin === 0 ? NUT_X_H - 42 : fretArr[Math.max(0, winMin - 1)];
      const rawWx2 = fretArr[winMax];
      const winW = Math.max(12, rawWx2 - rawWx1);
      parts.push(`<rect x="${txRect(rawWx1, winW)}" y="${boardTop - 6}" width="${winW}" height="${boardH + 12}" rx="12" fill="${pal.rosetteRing}" fill-opacity="0.11" stroke="${pal.rosetteRing}" stroke-width="1.35" stroke-opacity="0.72" stroke-dasharray="4 4"/>`);
    }

    // 7. Trastes Metálicos 3D Nítidos + numeração das casas abaixo
    for (let f = 1; f <= maxFrets; f += 1) {
      const x = tx(fretArr[f]);
      const isOct = f === 12;
      const shX = leftHanded ? x - 1.8 : x + 1.8;
      parts.push(`<line x1="${shX.toFixed(1)}" y1="${boardTop + 1}" x2="${shX.toFixed(1)}" y2="${boardTop + boardH - 1}" stroke="#000000" stroke-opacity="0.56" stroke-width="2.1"/>`);
      parts.push(`<rect x="${(x - 1.35).toFixed(1)}" y="${boardTop + 1}" width="${isOct ? '3.2' : '2.6'}" height="${boardH - 2}" rx="1" fill="url(#saFretGrad)"/>`);

      const isInlay = INLAY_SET.has(f);
      parts.push(`<text x="${layout.fretCenter(f).toFixed(1)}" y="${(boardTop + boardH + 26).toFixed(1)}" text-anchor="middle" fill="${isInlay ? pal.rosetteRing : 'var(--text-muted)'}" font-size="${isInlay ? 11.4 : 10.2}" font-weight="${isInlay ? 700 : 500}" font-family="var(--font-mono, ui-monospace, monospace)">${f}</text>`);

      if (state.microMode === 'frets24') {
        const microX = tx((fretArr[f - 1] + fretArr[f]) / 2);
        parts.push(`<line x1="${microX.toFixed(1)}" y1="${boardTop + 3}" x2="${microX.toFixed(1)}" y2="${boardTop + boardH - 3}" stroke="#c49be0" stroke-opacity="0.55" stroke-width="1.2" stroke-dasharray="3 4"/>`);
      }
    }

    // 8. Cordas Físicas da pestana atravessando todo o braço e dissolvendo sobre o corpo escultórico
    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const visIdx = (numStrings - 1) - strIdx;
      const openQ = state.customStringsQ[strIdx];
      const y = layout.stringCoord(strIdx);
      const isWound = strIdx < numStrings - 3;
      const strokeW = 1.05 + visIdx * 0.36;
      const openInScale = allowedMap.has(mod24(openQ));
      const strColor = isWound ? pal.bassString : pal.trebleString;

      parts.push(`<line x1="${nutX.toFixed(1)}" y1="${(y + 2.0).toFixed(1)}" x2="${farBodyX.toFixed(1)}" y2="${(y + 2.0).toFixed(1)}" stroke="rgba(0,0,0,0.46)" stroke-width="${(strokeW + 0.4).toFixed(2)}" mask="url(#saBodyFadeMask)"/>`);
      parts.push(`<g class="sa-string-wire" data-str-idx="${strIdx}" mask="url(#saBodyFadeMask)">`);
      if (openInScale) {
        parts.push(`<line x1="${nutX.toFixed(1)}" y1="${y.toFixed(1)}" x2="${endX.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${pal.rosetteRing}" stroke-opacity="0.18" stroke-width="${(strokeW + 3.8).toFixed(1)}"/>`);
      }
      parts.push(`<line x1="${nutX.toFixed(1)}" y1="${y.toFixed(1)}" x2="${farBodyX.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${strColor}" stroke-width="${strokeW.toFixed(2)}" stroke-opacity="${isWound ? '0.94' : '0.84'}"/>`);
      parts.push(`<line x1="${nutX.toFixed(1)}" y1="${(y - 0.32).toFixed(1)}" x2="${farBodyX.toFixed(1)}" y2="${(y - 0.32).toFixed(1)}" stroke="rgba(255,255,255,0.44)" stroke-width="0.55" ${isWound ? 'stroke-dasharray="1.6 1.5"' : ''}/>`);
      parts.push('</g>');
    }
  }

  // -------------------------------------------------------------------------
  // VOICING SPINE (Orientation-Agnostic!)
  // -------------------------------------------------------------------------
  if (activeVoicing && activeVoicing.notes.length >= 2) {
    const visibleNotes = activeVoicing.notes.filter((n) => n.fret <= maxFrets);
    if (visibleNotes.length >= 2) {
      const pts = visibleNotes
        .map((n) => {
          const p = layout.pointFromStepQ(n.strIdx, n.stepQ, state.microMode);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      parts.push(`<polyline points="${pts}" fill="none" stroke="var(--accent-voicing)" stroke-width="3.2" stroke-opacity="0.52" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }

  // -------------------------------------------------------------------------
  // OPEN STRINGS, HARMONICS, SCALA (.scl) OR 24-TET NODES (Orientation-Agnostic!)
  // -------------------------------------------------------------------------
  if (scalaActive) {
    const scalaMarkers = mapScalaToFretboard({
      parsed: activeScala,
      rootQ: state.rootQ,
      stringsQ: state.customStringsQ,
      maxFrets
    });

    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const openQ = state.customStringsQ[strIdx];
      const guitarStrNum = numStrings - strIdx;
      const pt = layout.pointFromStepQ(strIdx, 0, state.microMode);
      parts.push(`
        <g class="note-node" filter="url(#saNoteShadow)" data-kind="note" data-pc="${mod24(openQ)}" data-str-idx="${strIdx}" data-cx="${pt.x.toFixed(1)}" data-cy="${pt.y.toFixed(1)}" data-q="${openQ}" data-string="${guitarStrNum}" data-fret="0" data-iv="-1" data-micro="0">
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="12.5" fill="var(--bg-elevated)" stroke="var(--border-strong)" stroke-width="1"/>
          <text x="${pt.x.toFixed(1)}" y="${(pt.y + 4).toFixed(1)}" text-anchor="middle" fill="var(--text-secondary)" font-size="10" font-weight="700">${qToNoteName(openQ, false)}</text>
        </g>
      `);
    }

    scalaMarkers.forEach((m) => {
      if (m.nearestFret === 0 && m.fretFloat < 0.35 && Math.abs(m.devCents) > 30) return;
      const pt = state.microMode === 'bend'
        ? layout.pointFromStepQ(m.strIdx, m.nearestFret * 2, 'bend')
        : (m.fretFloat <= 0.12 ? layout.pointFromStepQ(m.strIdx, 0, 'slide') : layout.pointFromFretFloat(m.strIdx, m.fretFloat));

      const devRound = Math.round(m.devCents);
      const devTxt = devRound === 0 ? '0¢' : `${devRound > 0 ? '+' : ''}${devRound}¢`;
      const fill = m.isRoot ? 'var(--accent-root)' : (m.isPure12 ? 'var(--accent-scale)' : 'var(--accent-micro)');
      const ink = m.isRoot ? 'var(--accent-root-ink)' : (m.isPure12 ? 'var(--accent-scale-ink)' : 'var(--accent-micro-ink)');
      const lbl = state.labelMode === 'cents'
        ? `${Math.round(m.centsInPeriod)}`
        : (state.labelMode === 'degree' ? `${m.degreeIndex + 1}` : m.raw.slice(0, 4));
      const fSize = lbl.length >= 4 ? 7.8 : 9.2;
      const outsideWin = state.fretWindowOn && (m.nearestFret < winMin || m.nearestFret > winMax);

      const scFIdx = Math.max(1, Math.min(maxFrets, m.nearestFret || 1));
      const scSpan = Math.abs(fretArr[scFIdx] - fretArr[scFIdx - 1]);
      const scTier = m.isRoot ? 'root' : (m.isPure12 ? 'scale' : 'accent');
      const scGeom = computeNoteGeometry({ tier: scTier, fretSpanPx: scSpan, strGapPx: layout.strGap });
      const scLightWood = state.theme === 'kintsugi';

      parts.push(`
        <g class="note-node ${outsideWin ? 'is-outside-win' : ''}" filter="url(#saNoteShadow)" data-kind="scala" data-str-idx="${m.strIdx}" data-cx="${pt.x.toFixed(1)}" data-cy="${pt.y.toFixed(1)}" data-freq="${m.freq.toFixed(3)}" data-raw="${m.raw}" data-cents="${m.centsInPeriod.toFixed(1)}" data-dev="${m.devCents.toFixed(1)}" data-deg="${m.degreeIndex + 1}" data-string="${m.guitarStr}" data-fret="${m.nearestFret}">
          ${m.isRoot ? `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${(scGeom.radius + 3.0).toFixed(1)}" fill="none" stroke="var(--accent-root)" stroke-width="1.35" stroke-opacity="0.65"/>` : ''}
          ${renderThemedNoteMarker({
            cx: pt.x, y: pt.y, fill, ink, label: lbl, fontSize: fSize,
            isRoot: m.isRoot, isChar: false, isMicroStep: false,
            microMode: 'frets24', nodeShape: fbSkin.nodeShape || 'jewel',
            tier: scTier, radius: scGeom.radius, scale: scGeom.scale, lightWood: scLightWood
          })}
          ${Math.abs(devRound) >= 3 && !outsideWin ? `
            <rect x="${(pt.x + 2).toFixed(1)}" y="${(pt.y - scGeom.radius - 7).toFixed(1)}" width="23" height="10.5" rx="3" fill="#0d1017" stroke="${fill}" stroke-width="0.8"/>
            <text x="${(pt.x + 13.5).toFixed(1)}" y="${(pt.y - scGeom.radius + 0.5).toFixed(1)}" text-anchor="middle" fill="${fill}" font-size="7.0" font-weight="800" font-family="ui-monospace, monospace">${devTxt}</text>
          ` : ''}
        </g>
      `);
    });
  } else {
    for (let strIdx = 0; strIdx < numStrings; strIdx += 1) {
      const guitarStrNum = numStrings - strIdx;
      const openQ = state.customStringsQ[strIdx];
      const openPc = mod24(openQ);
      const openInScale = allowedMap.has(openPc);
      const openIv = allowedMap.get(openPc);
      const isPlayingOpen = state.playingPcQ !== null && state.playingPcQ === openPc;
      const openInVoicing = voicingMap.has(`${strIdx}:0`);

      const lightWood = state.theme === 'kintsugi';
      const showOpenHighlight = !isCleanMode && openInScale;
      const openIsRoot = showOpenHighlight && openIv === 0;
      const openFill = openIsRoot
        ? 'var(--accent-root)'
        : (openInVoicing ? 'var(--accent-voicing)' : 'var(--bg-elevated)');
      const openStroke = openIsRoot
        ? 'rgba(0,0,0,0.55)'
        : (openInVoicing ? 'var(--accent-voicing)' : (showOpenHighlight ? 'var(--accent-open)' : 'var(--border-subtle)'));
      const openInk = (openIsRoot || openInVoicing)
        ? 'var(--accent-root-ink)'
        : (showOpenHighlight ? 'var(--accent-open)' : (isCleanMode ? 'var(--text-primary)' : 'var(--text-muted)'));
      const openR = (openIsRoot || openInVoicing) ? 12.6 : (showOpenHighlight || isCleanMode ? 10.8 : 9.6);
      const openLabel = qToNoteName(openQ, false);
      const openPt = layout.pointFromStepQ(strIdx, 0, state.microMode);
      const openOutside = state.fretWindowOn && winMin > 0 && !openInVoicing && !isCleanMode;

      parts.push(`
        <g class="note-node ${isPlayingOpen ? 'is-playing' : ''} ${openOutside ? 'is-outside-win' : ''} ${!showOpenHighlight && !openInVoicing && !isCleanMode ? 'is-open-quiet' : ''}" filter="url(#saNoteShadow)" data-kind="note" data-pc="${openPc}" data-str-idx="${strIdx}" data-cx="${openPt.x.toFixed(1)}" data-cy="${openPt.y.toFixed(1)}" data-q="${openQ}" data-string="${guitarStrNum}" data-fret="0" data-iv="${openInScale ? openIv : (openInVoicing ? voicingMap.get(`${strIdx}:0`).intervalQ : -1)}" data-micro="0">
          ${openInVoicing ? `<circle cx="${openPt.x.toFixed(1)}" cy="${openPt.y.toFixed(1)}" r="16.4" fill="none" stroke="var(--accent-voicing)" stroke-width="2.4"/>` : ''}
          ${openIsRoot ? `<circle cx="${openPt.x.toFixed(1)}" cy="${openPt.y.toFixed(1)}" r="15.4" fill="none" stroke="var(--accent-root)" stroke-width="1.35" stroke-opacity="0.65"/>` : ''}
          <circle cx="${openPt.x.toFixed(1)}" cy="${openPt.y.toFixed(1)}" r="${openR.toFixed(1)}" fill="${openFill}" stroke="${openStroke}" stroke-width="${showOpenHighlight && !openIsRoot ? 1.85 : 1.1}"/>
          ${(openIsRoot || openInVoicing) ? `<circle cx="${openPt.x.toFixed(1)}" cy="${openPt.y.toFixed(1)}" r="${(openR - 0.3).toFixed(1)}" fill="url(#saJewelGloss)" style="pointer-events:none"/>` : ''}
          <text x="${openPt.x.toFixed(1)}" y="${(openPt.y + 3.4).toFixed(1)}" text-anchor="middle" fill="${openInk}" font-size="${openIsRoot ? 10 : 9.2}" font-weight="${openIsRoot ? 800 : 700}">${openLabel}</text>
        </g>
      `);

      if (state.harmonicsOn) {
        SPECTRAL_HARMONICS.filter((h) => h.fretPos <= maxFrets + 0.3).forEach((h) => {
          const hp = layout.pointFromFretFloat(strIdx, h.fretPos);
          const hx = isVertical ? hp.x + 12 : hp.x;
          const hy = isVertical ? hp.y : hp.y - 12.5;
          const hFreq = qToFreq(openQ) * h.ratio;
          parts.push(`
            <g class="note-node" filter="url(#saNoteShadow)" data-kind="harmonic" data-str-idx="${strIdx}" data-cx="${hx.toFixed(1)}" data-cy="${hy.toFixed(1)}" data-freq="${hFreq.toFixed(3)}" data-partial="${h.partial}" data-ji="${h.jiCentsOffset}" data-string="${guitarStrNum}" data-fretpos="${h.fretPos}" data-openq="${openQ}">
              <polygon points="${hx.toFixed(1)},${(hy - 7.5).toFixed(1)} ${(hx + 7.5).toFixed(1)},${hy.toFixed(1)} ${hx.toFixed(1)},${(hy + 7.5).toFixed(1)} ${(hx - 7.5).toFixed(1)},${hy.toFixed(1)}" fill="var(--accent-harmonic)" stroke="#0d1017" stroke-width="1.1"/>
              <text x="${hx.toFixed(1)}" y="${(hy + 3).toFixed(1)}" text-anchor="middle" fill="#0c1220" font-size="8.2" font-weight="800">${h.partial}</text>
            </g>
          `);
        });
      }

      // In Modo Livre ('clean'), every string × fret cell is freely playable by click/tap!
      if (isCleanMode) {
        const halfGap = layout.strGap * 0.46;
        const stepInc = state.microMode === 'frets24' ? 1 : 2;
        for (let stepQ = stepInc; stepQ <= maxFrets * 2; stepQ += stepInc) {
          const isMicroFree = stepQ % 2 !== 0;
          const fNum = isMicroFree ? Math.floor(stepQ / 2) : stepQ / 2;
          if (isMicroFree && fNum === 0) continue;
          const absQ = openQ + stepQ;
          const pc = mod24(absQ);
          const pt = layout.pointFromStepQ(strIdx, stepQ, state.microMode);
          const lbl = qToNoteName(absQ, false);
          const fIdx = Math.max(1, Math.min(maxFrets, isMicroFree ? fNum + 1 : fNum));
          const spanPx = Math.abs(fretArr[fIdx] - fretArr[fIdx - 1]);
          const cellMain = isMicroFree ? Math.max(12, spanPx * 0.44) : Math.max(18, spanPx * 0.88);
          const rx = isVertical ? (pt.x - halfGap) : (pt.x - cellMain / 2);
          const ry = isVertical ? (pt.y - cellMain / 2) : (pt.y - halfGap);
          const rw = isVertical ? (halfGap * 2) : cellMain;
          const rh = isVertical ? cellMain : (halfGap * 2);
          const fretLabel = isMicroFree ? `${fNum}+¼` : `${fNum}`;

          parts.push(`
            <g class="note-node is-free-cell" data-kind="note" data-free="1" data-pc="${pc}" data-str-idx="${strIdx}" data-cx="${pt.x.toFixed(1)}" data-cy="${pt.y.toFixed(1)}" data-q="${absQ}" data-string="${guitarStrNum}" data-fret="${fretLabel}" data-iv="-1" data-micro="${isMicroFree ? 1 : 0}">
              <rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="4" fill="transparent"/>
              <g class="free-cell-preview" style="pointer-events:none">
                <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="10.2" fill="${lightWood ? 'rgba(250, 247, 240, 0.94)' : 'rgba(12, 16, 24, 0.88)'}" stroke="${isMicroFree ? 'var(--accent-micro)' : 'var(--accent-root)'}" stroke-width="1.5"/>
                <text x="${pt.x.toFixed(1)}" y="${(pt.y + 3.2).toFixed(1)}" text-anchor="middle" fill="${lightWood ? '#1f1b18' : '#f4ecdc'}" font-size="${lbl.length >= 3 ? 8.2 : 9.2}" font-weight="700">${lbl}</text>
              </g>
            </g>
          `);
        }
      }

      const maxStepQ = maxFrets * 2;
      for (let stepQ = 1; stepQ <= maxStepQ; stepQ += 1) {
        const absQ = openQ + stepQ;
        const pc = mod24(absQ);
        const inScale = allowedMap.has(pc);
        const voicingHit = voicingMap.get(`${strIdx}:${stepQ}`);
        const inRadarB = radarBMap.has(pc);
        if (!inScale && !voicingHit && !inRadarB) continue;

        if (isCleanMode && !voicingHit && !inRadarB) continue;

        const intervalQ = inScale
          ? allowedMap.get(pc)
          : (voicingHit ? voicingHit.intervalQ : radarBMap.get(pc));
        const isMicroStep = stepQ % 2 !== 0;
        const fretNum = Math.floor(stepQ / 2);
        if (isMicroStep && fretNum === 0 && state.microMode === 'bend') continue;

        const pt = layout.pointFromStepQ(strIdx, stepQ, state.microMode);
        const isRoot = intervalQ === 0 && inScale;
        const isChar = inScale && charSet.has(intervalQ);
        const isPlaying = state.playingPcQ !== null && state.playingPcQ === pc;

        let fill = 'var(--accent-scale)';
        let ink = 'var(--accent-scale-ink)';
        if (!inScale && voicingHit) {
          fill = 'var(--accent-voicing)';
          ink = '#111318';
        } else if (!inScale && inRadarB) {
          fill = 'var(--accent-radar-b)';
          ink = '#ffffff';
        } else if (isRoot) {
          fill = 'var(--accent-root)';
          ink = 'var(--accent-root-ink)';
        } else if (isMicroStep) {
          fill = 'var(--accent-micro)';
          ink = 'var(--accent-micro-ink)';
        } else if (isChar) {
          fill = 'var(--accent-char)';
          ink = 'var(--accent-char-ink)';
        }

        const outsideWin = state.fretWindowOn && (fretNum < winMin || fretNum > winMax);

        if (outsideWin && !voicingHit && !isPlaying) {
          const ghostR = isRoot ? 4.8 : 3.4;
          parts.push(`
            <g class="note-node is-ghost-node" data-kind="note" data-pc="${pc}" data-str-idx="${strIdx}" data-cx="${pt.x.toFixed(1)}" data-cy="${pt.y.toFixed(1)}" data-q="${absQ}" data-string="${guitarStrNum}" data-fret="${isMicroStep ? `${fretNum}+¼` : fretNum}" data-iv="${intervalQ}" data-micro="${isMicroStep ? 1 : 0}">
              <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="11" fill="transparent"/>
              <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${ghostR}" fill="${fill}" fill-opacity="${isRoot ? 0.45 : 0.28}" stroke="${isRoot ? fill : 'none'}" stroke-opacity="0.55" stroke-width="0.9"/>
            </g>
          `);
          continue;
        }

        const fIdx = Math.max(1, Math.min(maxFrets, fretNum || 1));
        const fretSpanPx = Math.abs(fretArr[fIdx] - fretArr[fIdx - 1]);
        const tier = getNoteVisualTier({
          isRoot,
          isChar,
          isMicroStep,
          isVoicing: Boolean(voicingHit),
          isRadarOnly: Boolean(!inScale && inRadarB)
        });
        const geom = computeNoteGeometry({ tier, fretSpanPx, strGapPx: layout.strGap });

        const label = getMarkerLabel(absQ, intervalQ, state.labelMode);
        const fontSize = label.length >= 4 ? 8.1 : label.length === 3 ? 9.1 : (tier === 'root' ? 10.6 : 9.6);
        const dimClass = activeVoicing && !voicingHit ? 'is-dimmed' : '';

        parts.push(`<g class="note-node is-tier-${tier} ${isPlaying ? 'is-playing' : ''} ${dimClass}" filter="url(#saNoteShadow)" data-kind="note" data-pc="${pc}" data-str-idx="${strIdx}" data-cx="${pt.x.toFixed(1)}" data-cy="${pt.y.toFixed(1)}" data-q="${absQ}" data-string="${guitarStrNum}" data-fret="${isMicroStep ? `${fretNum}+¼` : fretNum}" data-iv="${intervalQ}" data-micro="${isMicroStep ? 1 : 0}">`);

        if (voicingHit) {
          parts.push(`<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${(geom.radius + 3.4).toFixed(1)}" fill="none" stroke="var(--accent-voicing)" stroke-width="2.4"/>`);
        } else if (inScale && inRadarB) {
          parts.push(`<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${(geom.radius + 3.2).toFixed(1)}" fill="none" stroke="var(--accent-radar-b)" stroke-width="2" stroke-dasharray="4 2"/>`);
        } else if (isRoot) {
          parts.push(`<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${(geom.radius + 3.0).toFixed(1)}" fill="none" stroke="var(--accent-root)" stroke-width="1.35" stroke-opacity="0.65"/>`);
        }

        parts.push(renderThemedNoteMarker({
          cx: pt.x,
          y: pt.y,
          fill,
          ink,
          label,
          fontSize,
          isRoot,
          isChar,
          isMicroStep,
          microMode: state.microMode,
          nodeShape: fbSkin.nodeShape || 'jewel',
          tier,
          radius: geom.radius,
          scale: geom.scale,
          lightWood
        }));

        parts.push('</g>');
      }
    }
  }

  parts.push('<g id="freePlayLayer" style="pointer-events:none"></g>');
  parts.push('<g id="fxPulseLayer" style="pointer-events:none"></g>');
  parts.push('<g id="etudePlayheadLayer" style="pointer-events:none"></g>');
  parts.push('<g id="livePitchLayer" style="pointer-events:none"></g>');
  parts.push('</svg>');
  container.innerHTML = parts.join('');

  if (state.etudeActiveIdx >= 0 && state.currentEtude?.events?.[state.etudeActiveIdx]) {
    highlightFretboardEtudeEvent(state.currentEtude.events[state.etudeActiveIdx], state.microMode);
  }

  const svgEl = container.querySelector('svg');

  // Delegated zero-thrash hover pitch-class octave resonance highlight
  let hoveredPc = null;
  svgEl.onmouseover = (ev) => {
    const node = ev.target.closest('.note-node[data-pc]:not(.is-free-cell)');
    const nextPc = node ? node.dataset.pc : null;
    if (nextPc === hoveredPc) return;
    hoveredPc = nextPc;
    svgEl.querySelectorAll('.note-node.is-same-pc').forEach((el) => el.classList.remove('is-same-pc'));
    if (nextPc !== null) {
      svgEl.querySelectorAll(`.note-node[data-pc="${nextPc}"]:not(.is-free-cell)`).forEach((el) => el.classList.add('is-same-pc'));
    }
  };
  svgEl.onmouseleave = () => {
    hoveredPc = null;
    svgEl.querySelectorAll('.note-node.is-same-pc').forEach((el) => el.classList.remove('is-same-pc'));
  };

  svgEl.onclick = (ev) => {
    const node = ev.target.closest('.note-node');
    if (!node) return;

    const strIdx = Number(node.dataset.strIdx);
    const nx = Number(node.dataset.cx);
    const ny = Number(node.dataset.cy);
    const kind = node.dataset.kind;

    if (kind === 'scala') {
      const freq = Number(node.dataset.freq);
      const raw = node.dataset.raw;
      const cents = Number(node.dataset.cents);
      const dev = Number(node.dataset.dev);
      const deg = Number(node.dataset.deg);
      const strNum = Number(node.dataset.string);
      const fret = node.dataset.fret;
      synthEngine.pluckFreq(freq, { duration: 1.9, velocity: 0.36 });
      triggerFretboardStringPluck({ strIdx, x: nx, y: ny, color: Math.abs(dev) <= 4 ? 'var(--accent-scale)' : 'var(--accent-micro)' });
      setState({
        inspectedNote: { kind: 'scala', freq, raw, cents, dev, deg, stringNum: strNum, fret }
      });
      return;
    }

    if (kind === 'harmonic') {
      const freq = Number(node.dataset.freq);
      const partial = Number(node.dataset.partial);
      const ji = Number(node.dataset.ji);
      const strNum = Number(node.dataset.string);
      const fretPos = node.dataset.fretpos;
      synthEngine.pluckFreq(freq, { duration: 2.2, velocity: 0.32, harmonicBell: true });
      triggerFretboardStringPluck({ strIdx, x: nx, y: ny, color: 'var(--accent-harmonic)' });
      setState({
        inspectedNote: { kind: 'harmonic', freq, partial, ji, stringNum: strNum, fretPos }
      });
      return;
    }

    const q = Number(node.dataset.q);
    const iv = Number(node.dataset.iv);
    const strNum = Number(node.dataset.string);
    const fret = node.dataset.fret;
    const isMicro = node.dataset.micro === '1';

    const isFreeClick = node.dataset.free === '1' || getState().fretDisplayMode === 'clean';
    synthEngine.pluckQ(q, { duration: 1.7, velocity: 0.36 });
    triggerFretboardStringPluck({
      strIdx,
      x: nx,
      y: ny,
      color: isMicro ? 'var(--accent-micro)' : (isFreeClick || iv === 0 ? 'var(--accent-root)' : 'var(--accent-scale)')
    });
    if (isFreeClick) {
      renderFreePlayedMarker({ x: nx, y: ny, q, isMicro });
    }

    const curState = getState();
    const nextPhrase = [
      ...curState.phraseEvents,
      { q, guitarStr: strNum, fret, isMicro, intervalQ: iv }
    ].slice(-16);

    setState({
      inspectedNote: {
        kind: 'note',
        q,
        freq: qToFreq(q),
        intervalQ: iv,
        stringNum: strNum,
        fret,
        isMicro
      },
      phraseEvents: nextPhrase
    });
  };

  renderInspector(state);
}

export function renderInspector(state) {
  const strip = document.getElementById('inspectorStrip');
  if (!strip) return;

  const info = state.inspectedNote;
  if (!info) {
    strip.innerHTML = `<span class="inspector-hint">${t(state.lang, 'inspectorHint')}</span>`;
    return;
  }

  if (info.kind === 'scala') {
    const sign = info.dev >= 0 ? `+${info.dev.toFixed(1)}` : `${info.dev.toFixed(1)}`;
    strip.innerHTML = `
      <span class="inspector-kv">Scala: <strong>#${info.deg} (${info.raw})</strong></span>
      <span class="inspector-kv">${t(state.lang, 'inspCents')}: <strong>${info.cents.toFixed(1)}¢</strong></span>
      <span class="inspector-kv">${t(state.lang, 'inspFreq')}: <strong>${info.freq.toFixed(2)} Hz</strong></span>
      <span class="inspector-kv">Δ 12-TET: <strong style="color:var(--accent-micro)">${sign}¢</strong></span>
      <span class="inspector-kv">${t(state.lang, 'inspPos')}: <strong>${t(state.lang, 'inspString')} ${info.stringNum} · ${t(state.lang, 'inspFret')} ${info.fret}</strong></span>
    `;
    return;
  }

  if (info.kind === 'harmonic') {
    const sign = info.ji > 0 ? `+${info.ji}` : `${info.ji}`;
    strip.innerHTML = `
      <span class="inspector-kv">${t(state.lang, 'inspHarmonic')}: <strong>${info.partial}º</strong></span>
      <span class="inspector-kv">${t(state.lang, 'inspFreq')}: <strong>${info.freq.toFixed(2)} Hz</strong></span>
      <span class="inspector-kv">JI vs 12-TET: <strong>${sign}¢</strong></span>
      <span class="inspector-kv">${t(state.lang, 'inspPos')}: <strong>${t(state.lang, 'inspString')} ${info.stringNum} · ${t(state.lang, 'inspFret')} ~${info.fretPos}</strong></span>
    `;
    return;
  }

  const posText = info.fret === '0'
    ? `${t(state.lang, 'inspString')} ${info.stringNum} (${t(state.lang, 'inspOpen')})`
    : `${t(state.lang, 'inspString')} ${info.stringNum} · ${t(state.lang, 'inspFret')} ${info.fret}`;

  const degreeText = info.intervalQ >= 0 ? intervalQToLabel(info.intervalQ) : '—';
  const centsText = info.intervalQ >= 0 ? `${intervalQToCents(info.intervalQ)}¢` : '—';
  let microTip = '';
  if (info.isMicro) {
    const tipKey = state.microMode === 'bend' ? 'inspBendTip' : 'inspSlideTip';
    microTip = `<span class="soft-tag" style="color:var(--accent-micro);border-color:var(--accent-micro)">${t(state.lang, tipKey)}</span>`;
  }

  const degreeMetaHtml = info.intervalQ >= 0
    ? `
      <span class="inspector-kv">${t(state.lang, 'inspDegree')}: <strong>${degreeText}</strong></span>
      <span class="inspector-kv">${t(state.lang, 'inspCents')}: <strong>${centsText}</strong></span>
    `
    : '';

  strip.innerHTML = `
    <span class="inspector-kv">${t(state.lang, 'inspNote')}: <strong>${qToNoteName(info.q, true)}</strong></span>
    <span class="inspector-kv">${t(state.lang, 'inspFreq')}: <strong>${info.freq.toFixed(2)} Hz</strong></span>
    ${degreeMetaHtml}
    <span class="inspector-kv">${t(state.lang, 'inspPos')}: <strong>${posText}</strong></span>
    ${microTip}
  `;
}

/**
 * Minimalist Stage Corner Controls:
 * Only shows 1-tap Orientation Flip (↕ / ↔) + active Closed Window stepper if window is ON.
 * All deeper fretboard controls (Zoom, Lefty, Export PNG/SVG, Micro Mode) live cleanly inside `🎸 Braço & Vista`.
 */
function renderMinimalStageControls(state) {
  const bar = document.getElementById('fretWindowControls');
  if (!bar) return;

  const isVert = getEffectiveOrientation(state) === 'vertical';
  const mode = state.fretDisplayMode || 'position';
  const maxFrets = getEffectiveFretZoom(state);
  const endFret = Math.min(maxFrets, state.fretWindowStart + state.fretWindowSpan);

  const modes = [
    { id: 'clean', key: 'clarityClean' },
    { id: 'position', key: 'clarityPosition' },
    { id: 'octave', key: 'clarityOctave' },
    { id: 'full', key: 'clarityFull' }
  ];

  bar.innerHTML = `
    <div class="fret-window-bar">
      <div class="clarity-seg-group" role="group" aria-label="${t(state.lang, 'clarityLabel')}">
        ${modes.map((m) => `
          <button type="button" class="clarity-seg-btn ${mode === m.id ? 'is-active' : ''}" data-fw-action="setClarity" data-val="${m.id}">
            ${t(state.lang, m.key)}
          </button>
        `).join('')}
      </div>
      ${state.fretWindowOn ? `
        <div class="pos-stepper-group">
          <button type="button" class="btn-mini" data-fw-action="shift" data-delta="-1" ${state.fretWindowStart <= 0 ? 'disabled' : ''} aria-label="Previous fret position">◀</button>
          <span class="mono-tag pos-range-lbl">${state.fretWindowStart}–${endFret}</span>
          <button type="button" class="btn-mini" data-fw-action="shift" data-delta="1" ${state.fretWindowStart + state.fretWindowSpan >= maxFrets ? 'disabled' : ''} aria-label="Next fret position">▶</button>
        </div>
      ` : ''}
      <button type="button" class="btn-mini ${isVert ? 'active-mini' : ''}" data-fw-action="toggleOrient" title="${t(state.lang, 'orientLabel')}">
        ${isVert ? '↕' : '↔'}
      </button>
    </div>
  `;

  bar.onclick = (e) => {
    const btn = e.target.closest('button[data-fw-action]');
    if (!btn) return;
    const act = btn.dataset.fwAction;
    const st = getState();
    const curMax = getEffectiveFretZoom(st);

    if (act === 'setClarity') {
      setState(resolveFretDisplayPatch(btn.dataset.val, st));
    } else if (act === 'toggleOrient') {
      const curOrient = getEffectiveOrientation(st);
      setState({ fretOrientationMode: curOrient === 'vertical' ? 'horizontal' : 'vertical' });
    } else if (act === 'shift') {
      const d = Number(btn.dataset.delta);
      const maxStart = Math.max(0, curMax - st.fretWindowSpan);
      const nextStart = Math.max(0, Math.min(maxStart, st.fretWindowStart + d));
      const keepClean = st.fretDisplayMode === 'clean';
      setState({
        fretWindowStart: nextStart,
        ...(keepClean ? { fretDisplayMode: 'clean', fretWindowOn: false } : {})
      });
    }
  };
}

// SAYR_SCULPTURAL_EVENTS_V101 — Delegação única para nós do cabeçote e foco acústico do corpo
if (typeof document !== 'undefined') {
  document.addEventListener('click', (ev) => {
    const target = ev.target instanceof Element ? ev.target : null;
    if (!target) return;
    const peg = target.closest('#fretboardContainer .guitar-peg-node');
    if (peg) {
      const q = Number(peg.getAttribute('data-peg-q'));
      if (Number.isFinite(q)) {
        synthEngine.pluckQ(q, { duration: 1.5, velocity: 0.36 });
      }
      return;
    }
    const focal = target.closest('#fretboardContainer .guitar-acoustic-focal');
    if (focal) {
      document.getElementById('btnTopPlay')?.click();
    }
  });
}

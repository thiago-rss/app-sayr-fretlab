// @ts-check
/**
 * Session Snapshot & Shareable URL Hash Codec (#s=... with legacy #sa=... support)
 * Interoperable across Sayr FretLab, Sayr Melograph & Oud Visualizer (Sayr Audio Labs).
 */
import {
  guardDeepLinkHash,
  safeExternalHref,
  safeParseUntrustedJson,
  sanitizeTextField
} from './securityGuard.js';

const SNAPSHOTS_KEY = 'sayr_fretlab_snapshots_v9';
const LEGACY_SNAPSHOTS_KEY = 'string_atlas_snapshots_v5';

export const SAYR_HUB_URLS = Object.freeze({
  melograph: 'https://thiago-rss.github.io/app-sayr-melograph/',
  oud: 'https://thiago-rss.github.io/app-oud-visualizer/'
});

function toBase64Url(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded) {
  let b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return safeParseUntrustedJson(json, { maxBytes: 8192, fallback: null });
}

export function extractShareablePayload(state) {
  return {
    v: 9,
    app: 'fretlab',
    s: state.scaleId,
    r: state.rootQ,
    t: state.tuningId,
    a4: state.refA4Hz || 440,
    m: state.microMode,
    l: state.labelMode,
    c: state.chordId,
    vo: state.voicingOverlayOn ? 1 : 0,
    h: state.harmonicsOn ? 1 : 0,
    ry: state.rhythmId,
    ep: state.etudePatternId,
    vp: state.vampPresetId,
    fw: state.fretWindowOn ? 1 : 0,
    fs: state.fretWindowStart,
    fl: state.fretWindowSpan,
    th: state.theme
  };
}

export function encodeSessionHash(state) {
  const payload = extractShareablePayload(state);
  return `#s=${toBase64Url(payload)}`;
}

/**
 * Decodes #s=... (Sayr FretLab or cross-app Melograph/Oud) and legacy #sa=...
 * @param {string} hashStr
 */
export function decodeSessionHash(hashStr) {
  const check = guardDeepLinkHash(hashStr);
  if (!check.ok) return null;
  try {
    const data = fromBase64Url(check.encoded);
    if (!data || typeof data !== 'object') return null;

    // Cross-app bridge payload from Sayr Melograph / Oud Visualizer ({ v: 1, e: 'maqam_*', r, a })
    if (!data.s && typeof data.e === 'string') {
      const entityId = sanitizeTextField(data.e, 48);
      const mappedScale = entityId.startsWith('maqam_') ? entityId : `maqam_${entityId}`;
      const parsedRoot = Number.isFinite(Number(data.r))
        ? (((Math.round(Number(data.r)) % 24) + 24) % 24)
        : 4;
      const parsedA4 = Number.isFinite(Number(data.a)) ? Number(data.a) : 440;
      return {
        s: mappedScale,
        r: parsedRoot,
        a4: parsedA4,
        fromHubApp: 'sayr_hub'
      };
    }

    return data;
  } catch {
    return null;
  }
}

/**
 * Builds a validated HTTPS deep-link opening the current scale/root/A4 in Sayr Melograph.
 * @param {any} state
 */
export function buildMelographHubUrl(state) {
  const scaleId = String(state?.scaleId || 'maqam_bayati');
  const meloEntity = scaleId.startsWith('maqam_') ? scaleId : 'maqam_bayati';
  const payload = {
    v: 1,
    m: 'MAQAM',
    e: meloEntity,
    r: (((Math.round(Number(state?.rootQ) || 0) % 24) + 24) % 24),
    j: 'ALL',
    t: 'arabic_24tet',
    c: '',
    a: Number(state?.refA4Hz) || 440,
    i: 'oud',
    tol: 8,
    l: state?.lang === 'en' ? 'en' : 'pt'
  };
  return safeExternalHref(`${SAYR_HUB_URLS.melograph}#s=${toBase64Url(payload)}`);
}

/**
 * Builds a validated HTTPS deep-link opening the current scale/root/A4 in Oud Visualizer.
 * @param {any} state
 */
export function buildOudHubUrl(state) {
  const scaleId = String(state?.scaleId || 'maqam_bayati');
  const oudEntity = scaleId.startsWith('maqam_') ? scaleId : 'maqam_bayati';
  const payload = {
    v: 1,
    m: 'MAQAM',
    e: oudEntity,
    r: (((Math.round(Number(state?.rootQ) || 0) % 24) + 24) % 24),
    a: Number(state?.refA4Hz) || 440,
    l: state?.lang === 'en' ? 'en' : 'pt'
  };
  return safeExternalHref(`${SAYR_HUB_URLS.oud}#s=${toBase64Url(payload)}`);
}

export function loadSnapshots() {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY) || localStorage.getItem(LEGACY_SNAPSHOTS_KEY);
    const parsed = safeParseUntrustedJson(raw, { fallback: [] });
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && item.payload && typeof item.payload === 'object')
      .slice(0, 24)
      .map((item) => ({
        id: sanitizeTextField(item.id || `sn_${Date.now()}`, 40),
        name: sanitizeTextField(item.name || 'Snapshot', 48),
        meta: sanitizeTextField(item.meta || '', 64),
        payload: item.payload
      }));
  } catch {
    return [];
  }
}

export function saveSnapshots(list) {
  try {
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify((Array.isArray(list) ? list : []).slice(0, 24)));
  } catch {
    // Ignore quota errors
  }
}

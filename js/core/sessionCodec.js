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
  oud: 'https://thiago-rss.github.io/app-oud-visualizer/',
  microlab: 'https://thiago-rss.github.io/app-sayr-microlab/',
  iqa: 'https://thiago-rss.github.io/app-sayr-iqa/',
  portal: 'https://thiago-rss.github.io/sayr-audio-labs/'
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
    th: state.theme,
    arch: state.architectureShape || 'fluid',
    lang: state.lang || 'pt'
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

    // Cross-app bridge payload from Sayr Melograph / Oud Visualizer ({ v: 1, e: 'maqam_*', r, a, th, arch, lang })
    const rawCrossEntity = !data.s && (typeof data.e === 'string' ? data.e : (typeof data.i === 'string' ? data.i : ''));
    if (rawCrossEntity) {
      const entityId = sanitizeTextField(rawCrossEntity, 48);
      const mappedScale = entityId.startsWith('maqam_') ? entityId : `maqam_${entityId}`;
      const parsedRoot = Number.isFinite(Number(data.r))
        ? (((Math.round(Number(data.r)) % 24) + 24) % 24)
        : 4;
      const parsedA4 = Number.isFinite(Number(data.a)) ? Number(data.a) : 440;
      const crossLang = sanitizeTextField(String(data.lang || data.l || ''), 4);
      return {
        s: mappedScale,
        r: parsedRoot,
        a4: parsedA4,
        th: typeof data.th === 'string' ? sanitizeTextField(data.th, 32) : undefined,
        arch: typeof data.arch === 'string' ? sanitizeTextField(data.arch, 24) : undefined,
        lang: /^(pt|en|es|fr|ar|tr)$/.test(crossLang) ? crossLang : undefined,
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
    i: 'guitar',
    src: 'fretlab',
    tol: 8,
    th: String(state?.theme || 'damascus_oud').slice(0, 32),
    arch: String(state?.architectureShape || 'fluid').slice(0, 24),
    l: /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt',
    lang: /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt'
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
    th: String(state?.theme || 'damascus_oud').slice(0, 32),
    arch: String(state?.architectureShape || 'fluid').slice(0, 24),
    l: /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt',
    lang: /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt'
  };
  return safeExternalHref(`${SAYR_HUB_URLS.oud}#s=${toBase64Url(payload)}`);
}

/**
 * Builds a validated HTTPS deep-link opening the current scale/root/A4 in Sayr MicroLab.
 * @param {any} state
 */
export function buildMicrolabHubUrl(state) {
  const scaleId = String(state?.scaleId || 'maqam_rast');
  const entity = scaleId.replace(/^maqam_/, '') || 'rast';
  const lang = /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt';
  const payload = {
    v: 1,
    e: entity,
    r: (((Math.round(Number(state?.rootQ) || 0) % 24) + 24) % 24),
    t: 'arabic_24tet',
    a: Number(state?.refA4Hz) || 440,
    th: String(state?.theme || 'damascus_oud').slice(0, 32),
    arch: String(state?.architectureShape || 'fluid').slice(0, 24),
    l: lang,
    lang
  };
  return safeExternalHref(`${SAYR_HUB_URLS.microlab}#s=${toBase64Url(payload)}`);
}

export function buildIqaHubUrl(state) {
  const maqam = String(state?.scaleId || 'maqam_rast').replace(/^maqam_/, '');
  const lang = /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt';
  const payload = {
    v: 1,
    src: 'fretlab',
    app: 'iqa',
    e: maqam,
    th: String(state?.theme || 'damascus_oud'),
    arch: String(state?.architectureShape || 'fluid'),
    l: lang,
    lang
  };
  return safeExternalHref(`${SAYR_HUB_URLS.iqa}#s=${toBase64Url(payload)}`);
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

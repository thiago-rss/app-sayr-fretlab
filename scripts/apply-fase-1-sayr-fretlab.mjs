#!/usr/bin/env node
// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** @type {Array<{ relPath: string, action: string, content: string }>} */
const plannedWrites = [];
/** @type {string[]} */
const preflightErrors = [];

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    preflightErrors.push(`Arquivo ausente: ${relPath}`);
    return '';
  }
  return fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
}

function planWrite(relPath, content, action = 'CRIAR') {
  plannedWrites.push({ relPath, action, content });
}

function applyReplacements(relPath, replacements) {
  let src = readText(relPath);
  if (!src) return;
  for (const r of replacements) {
    if (r.skipIf && src.includes(r.skipIf)) continue;
    if (r.all) {
      if (!src.includes(r.find)) {
        preflightErrors.push(`Âncora não encontrada em ${relPath}: ${r.label || r.find.slice(0, 60)}`);
        continue;
      }
      src = src.split(r.find).join(r.replace);
    } else {
      if (!src.includes(r.find)) {
        preflightErrors.push(`Âncora não encontrada em ${relPath}: ${r.label || r.find.slice(0, 60)}`);
        continue;
      }
      src = src.replace(r.find, r.replace);
    }
  }
  planWrite(relPath, src, 'PATCH');
}

// =========================================================================
// 1. NOVO: js/core/securityGuard.js
// =========================================================================
planWrite(
  'js/core/securityGuard.js',
  `// @ts-check
/**
 * securityGuard.js — Zero-dependency Security Boundary for Sayr FretLab (Sayr Audio Labs)
 * Guards JSON/sayrpack/Scala parsing, URL deep-links, filenames, CSV cells, HTML & external links.
 */

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_JSON_DEPTH = 8;
const DEFAULT_MAX_JSON_BYTES = 128 * 1024;
const MAX_SCL_BYTES = 64 * 1024;
const MAX_SCL_LINES = 400;
const MAX_HASH_LENGTH = 2048;

/**
 * Strips prototype-pollution keys and enforces bounded nesting depth.
 * @param {any} value
 * @param {number} [depth=0]
 * @returns {any}
 */
export function stripDangerousKeys(value, depth = 0) {
  if (depth > MAX_JSON_DEPTH) {
    throw new Error('JSON depth limit exceeded');
  }
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1));
  }
  const clean = Object.create(null);
  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(value[key], depth + 1);
  }
  return Object.assign({}, clean);
}

/**
 * Safely parses untrusted JSON strings with size, null-byte and depth limits.
 * @param {unknown} raw
 * @param {{ maxBytes?: number, fallback?: any }} [opts]
 * @returns {any}
 */
export function safeParseUntrustedJson(raw, opts = {}) {
  const maxBytes = Number.isFinite(opts.maxBytes) ? Number(opts.maxBytes) : DEFAULT_MAX_JSON_BYTES;
  const fallback = Object.prototype.hasOwnProperty.call(opts, 'fallback') ? opts.fallback : null;
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  if (raw.length > maxBytes || raw.includes('\\u0000')) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return stripDangerousKeys(parsed, 0);
  } catch {
    return fallback;
  }
}

/**
 * Sanitizes plain text fields by stripping control chars and enforcing length.
 * @param {unknown} value
 * @param {number} [maxLen=96]
 * @returns {string}
 */
export function sanitizeTextField(value, maxLen = 96) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\\u0000-\\u001F\\u007F]/g, ' ')
    .replace(/\\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Escapes HTML special characters for safe template interpolation.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates and normalizes Scala (.scl) text payloads.
 * @param {unknown} raw
 * @returns {{ ok: boolean, text: string, error?: string }}
 */
export function sanitizeSclText(raw) {
  if (typeof raw !== 'string') return { ok: false, text: '', error: 'Invalid .scl payload' };
  if (raw.length === 0 || raw.length > MAX_SCL_BYTES) {
    return { ok: false, text: '', error: '.scl size limit exceeded (max 64 KB)' };
  }
  if (raw.includes('\\u0000')) {
    return { ok: false, text: '', error: 'Null byte detected in .scl file' };
  }
  const normalized = raw.replace(/\\r\\n?/g, '\\n');
  const lines = normalized.split('\\n');
  if (lines.length > MAX_SCL_LINES) {
    return { ok: false, text: '', error: '.scl line limit exceeded (max 400 lines)' };
  }
  return { ok: true, text: normalized };
}

/**
 * Guards #s=... and legacy #sa=... hashes against oversized or malformed payloads.
 * @param {unknown} hashStr
 * @returns {{ ok: boolean, prefix: '#s=' | '#sa=' | '', encoded: string }}
 */
export function guardDeepLinkHash(hashStr) {
  if (typeof hashStr !== 'string' || !hashStr) {
    return { ok: false, prefix: '', encoded: '' };
  }
  if (hashStr.length > MAX_HASH_LENGTH) {
    return { ok: false, prefix: '', encoded: '' };
  }
  let prefix = '';
  let encoded = '';
  if (hashStr.startsWith('#s=')) {
    prefix = '#s=';
    encoded = hashStr.slice(3);
  } else if (hashStr.startsWith('#sa=')) {
    prefix = '#sa=';
    encoded = hashStr.slice(4);
  } else {
    return { ok: false, prefix: '', encoded: '' };
  }
  if (!encoded || !/^[A-Za-z0-9_-]+$/.test(encoded)) {
    return { ok: false, prefix: '', encoded: '' };
  }
  return { ok: true, prefix: /** @type {'#s=' | '#sa='} */ (prefix), encoded };
}

/**
 * Validates imported file extension and byte size before reading.
 * @param {File | { name?: string, size?: number } | null | undefined} file
 * @param {{ allowedExts?: string[], maxBytes?: number }} [opts]
 */
export function validateImportedFile(file, opts = {}) {
  if (!file || typeof file !== 'object') {
    return { ok: false, error: 'Missing file' };
  }
  const maxBytes = Number.isFinite(opts.maxBytes) ? Number(opts.maxBytes) : DEFAULT_MAX_JSON_BYTES;
  const allowedExts = Array.isArray(opts.allowedExts) ? opts.allowedExts.map((e) => e.toLowerCase()) : [];
  const name = String(file.name || '').toLowerCase();
  const size = Number(file.size || 0);
  if (size <= 0 || size > maxBytes) {
    return { ok: false, error: \`File exceeds size limit (\${Math.round(maxBytes / 1024)} KB)\` };
  }
  if (allowedExts.length && !allowedExts.some((ext) => name.endsWith(ext))) {
    return { ok: false, error: \`Unsupported extension (\${allowedExts.join(', ')})\` };
  }
  return { ok: true };
}

/**
 * Neutralizes CSV formula injection (Excel/Sheets).
 * @param {unknown} value
 * @returns {string}
 */
export function sanitizeCsvCell(value) {
  const s = String(value ?? '').replace(/[\\r\\n]+/g, ' ');
  return /^[=+\\-@\\t]/.test(s) ? \`'\${s}\` : s;
}

/**
 * Produces a safe portable download filename.
 * @param {unknown} name
 * @param {string} [fallback='sayr-fretlab-export']
 * @returns {string}
 */
export function sanitizeFilename(name, fallback = 'sayr-fretlab-export') {
  const cleaned = sanitizeTextField(name, 80)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

/**
 * Allows only https: external URLs (blocks javascript:, data:, file:, etc.).
 * @param {unknown} url
 * @returns {string | null}
 */
export function safeExternalHref(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}
`,
  'CRIAR'
);

// =========================================================================
// 2. ATUALIZAR: js/core/sessionCodec.js (#s=... + #sa=... + Hub Bridges)
// =========================================================================
planWrite(
  'js/core/sessionCodec.js',
  `// @ts-check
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
  return btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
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
  return \`#s=\${toBase64Url(payload)}\`;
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
      const mappedScale = entityId.startsWith('maqam_') ? entityId : \`maqam_\${entityId}\`;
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
  return safeExternalHref(\`\${SAYR_HUB_URLS.melograph}#s=\${toBase64Url(payload)}\`);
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
  return safeExternalHref(\`\${SAYR_HUB_URLS.oud}#s=\${toBase64Url(payload)}\`);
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
        id: sanitizeTextField(item.id || \`sn_\${Date.now()}\`, 40),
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
`,
  'ATUALIZAR'
);

// =========================================================================
// 3. NOVO: js/core/sayrPack.js (sayrpack/v1 portable bundle)
// =========================================================================
planWrite(
  'js/core/sayrPack.js',
  `// @ts-check
/**
 * sayrPack.js — Portable Sayr Audio Labs Bundle (.sayrpack · sayrpack/v1)
 * Compatible with legacy string-atlas JSON backups and cross-app .sayrpack imports.
 */
import {
  safeParseUntrustedJson,
  sanitizeSclText,
  sanitizeTextField
} from './securityGuard.js';
import { extractShareablePayload } from './sessionCodec.js';
import { sanitizeCustomTuning } from './customTunings.js';

export const SAYRPACK_SCHEMA = 'sayrpack/v1';

/**
 * Serializes current Sayr FretLab studio state, scordaturas, snapshots & progress into sayrpack/v1.
 * @param {any} state
 */
export function buildSayrPack(state) {
  return {
    schema: SAYRPACK_SCHEMA,
    app: 'sayr-fretlab',
    version: '9.0.0',
    exportedAt: new Date().toISOString(),
    session: extractShareablePayload(state || {}),
    scala: state?.scalaEnabled && state?.scalaRawText
      ? {
          enabled: true,
          presetId: sanitizeTextField(state.scalaPresetId || 'custom', 48),
          sclText: String(state.scalaRawText).slice(0, 64 * 1024)
        }
      : null,
    snapshots: Array.isArray(state?.snapshots) ? state.snapshots.slice(0, 24) : [],
    customTunings: Array.isArray(state?.customTunings) ? state.customTunings.slice(0, 32) : [],
    completedLessons: Array.isArray(state?.completedLessons)
      ? state.completedLessons.map((x) => sanitizeTextField(x, 48)).filter(Boolean).slice(0, 120)
      : [],
    earStats: state?.earStats && typeof state.earStats === 'object'
      ? {
          correct: Math.max(0, Math.trunc(Number(state.earStats.correct) || 0)),
          total: Math.max(0, Math.trunc(Number(state.earStats.total) || 0)),
          streak: Math.max(0, Math.trunc(Number(state.earStats.streak) || 0)),
          bestStreak: Math.max(0, Math.trunc(Number(state.earStats.bestStreak) || 0))
        }
      : { correct: 0, total: 0, streak: 0, bestStreak: 0 }
  };
}

/**
 * Parses and validates an imported .sayrpack or legacy string-atlas .json backup.
 * @param {string} rawText
 */
export function parseSayrPack(rawText) {
  const parsed = safeParseUntrustedJson(rawText, { maxBytes: 128 * 1024, fallback: null });
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Invalid or unsafe JSON/.sayrpack payload' };
  }

  const isSayrPack = parsed.schema === SAYRPACK_SCHEMA;
  const isLegacyBackup = parsed.app === 'string-atlas' || parsed.app === 'sayr-fretlab';
  const isOudPack = parsed.schema === 'oudpack/v1';

  if (!isSayrPack && !isLegacyBackup && !isOudPack) {
    return { ok: false, error: 'Unrecognized Sayr pack or backup format' };
  }

  /** @type {Record<string, any>} */
  const patch = {};

  if (Array.isArray(parsed.snapshots)) {
    patch.snapshots = parsed.snapshots
      .filter((s) => s && typeof s === 'object' && s.payload && typeof s.payload === 'object')
      .slice(0, 24)
      .map((s) => ({
        id: sanitizeTextField(s.id || \`sn_\${Date.now()}\`, 40),
        name: sanitizeTextField(s.name || 'Snapshot', 48),
        meta: sanitizeTextField(s.meta || '', 64),
        payload: s.payload
      }));
  }

  if (Array.isArray(parsed.customTunings)) {
    patch.customTunings = parsed.customTunings
      .map((item, idx) => sanitizeCustomTuning(item, idx))
      .filter(Boolean)
      .slice(0, 32);
  }

  if (Array.isArray(parsed.completedLessons)) {
    patch.completedLessons = parsed.completedLessons
      .map((id) => sanitizeTextField(id, 48))
      .filter(Boolean)
      .slice(0, 120);
  }

  if (parsed.earStats && typeof parsed.earStats === 'object') {
    patch.earStats = {
      correct: Math.max(0, Math.trunc(Number(parsed.earStats.correct) || 0)),
      total: Math.max(0, Math.trunc(Number(parsed.earStats.total) || 0)),
      streak: Math.max(0, Math.trunc(Number(parsed.earStats.streak) || 0)),
      bestStreak: Math.max(0, Math.trunc(Number(parsed.earStats.bestStreak) || 0))
    };
  }

  let sclText = null;
  const rawScl = parsed.scala?.sclText || parsed.customSclText || null;
  if (typeof rawScl === 'string' && rawScl.trim()) {
    const checkScl = sanitizeSclText(rawScl);
    if (checkScl.ok) sclText = checkScl.text;
  }

  return {
    ok: true,
    schema: parsed.schema || 'legacy-backup',
    session: parsed.session && typeof parsed.session === 'object' ? parsed.session : null,
    sclText,
    patch
  };
}
`,
  'CRIAR'
);

// =========================================================================
// 4. ATUALIZAR: js/views/snapshotsView.js (.sayrpack + Hub Bridges + XSS-safe)
// =========================================================================
planWrite(
  'js/views/snapshotsView.js',
  `/**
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
    ? \`<p class="empty-hint">\${t(state.lang, 'snapEmpty')}</p>\`
    : \`
      <div class="snap-grid">
        \${list.map((snap, idx) => \`
          <div class="snap-card">
            <div class="snap-card-head">
              <strong>\${escapeHtml(snap.name)}</strong>
              <button type="button" class="btn-mini" data-sn-action="delete" data-idx="\${idx}" aria-label="Delete">✕</button>
            </div>
            <span class="mono-tag">\${escapeHtml(snap.meta)}</span>
            <button type="button" class="btn-mini active-mini" data-sn-action="load" data-idx="\${idx}">\${t(state.lang, 'snapLoad')}</button>
          </div>
        \`).join('')}
      </div>
    \`;

  drawer.innerHTML = \`
    <div class="panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>\${t(state.lang, 'snapTitle')}</span>
        <div class="pill-row">
          <button type="button" class="btn-pill active-teal" id="btnCopyShareUrl" data-sn-action="copyUrl">\${t(state.lang, 'snapCopyUrl')}</button>
          <button type="button" class="btn-mini" id="btnExportSayrPack" data-sn-action="exportSayrPack">\${isEn ? 'Export .sayrpack' : 'Exportar .sayrpack'}</button>
          <button type="button" class="btn-mini" id="btnImportSayrPack" data-sn-action="importBackup">\${isEn ? 'Import .sayrpack / JSON' : 'Importar .sayrpack / JSON'}</button>
          <input type="file" id="inpImportBackup" accept=".sayrpack,application/json,.json" hidden />
          <button type="button" class="btn-mini" data-sn-action="close">\${t(state.lang, 'atlasClose')}</button>
        </div>
      </div>

      <div class="pill-row" style="margin-bottom:10px;flex-wrap:wrap">
        <span class="mono-tag">Sayr Audio Labs Hub:</span>
        \${meloUrl ? \`<a class="btn-mini" id="linkHubMelograph" href="\${escapeHtml(meloUrl)}" target="_blank" rel="noopener noreferrer">\${isEn ? '↗ Open in Sayr Melograph' : '↗ Abrir no Sayr Melograph'}</a>\` : ''}
        \${oudUrl ? \`<a class="btn-mini" id="linkHubOud" href="\${escapeHtml(oudUrl)}" target="_blank" rel="noopener noreferrer">\${isEn ? '↗ Open in Oud Visualizer' : '↗ Abrir no Oud Visualizer'}</a>\` : ''}
      </div>

      <div class="snap-save-row">
        <input type="text" id="inpSnapName" class="search-input" placeholder="\${t(state.lang, 'snapPlaceholder')}" maxlength="48" />
        <button type="button" class="btn-primary" data-sn-action="save">\${t(state.lang, 'snapSaveBtn')}</button>
      </div>

      \${cardsHtml}
    </div>
  \`;

  drawer.onclick = (e) => {
    const btn = e.target.closest('button[data-sn-action]');
    if (!btn) return;
    const act = btn.dataset.snAction;
    const st = getState();

    if (act === 'close') {
      setState({ snapshotsOpen: false });
    } else if (act === 'copyUrl') {
      const hash = encodeSessionHash(st);
      const url = \`\${window.location.origin}\${window.location.pathname}\${hash}\`;
      window.history.replaceState(null, '', hash);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      showToast(t(st.lang, 'snapCopiedUrl'), 'success');
    } else if (act === 'save') {
      const inp = drawer.querySelector('#inpSnapName');
      const sc = getActiveScale();
      const tun = getActiveTuning();
      const rootName = qToNoteName(st.rootQ, false);
      const defaultName = \`\${rootName} \${st.lang === 'en' ? sc.nameEn : sc.namePt} · \${tun.short}\`;
      const name = sanitizeTextField((inp?.value || '').trim() || defaultName, 48);
      const newSnap = {
        id: \`sn_\${Date.now()}\`,
        name,
        meta: \`\${tun.short} · \${st.microMode}\`,
        payload: extractShareablePayload(st)
      };
      setState({ snapshots: [newSnap, ...st.snapshots] });
      showToast(\`\${t(st.lang, 'toastSnapSaved')}: \${name}\`, 'success');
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

  const lineHudHtml = state.lineModeRunning ? \`
    <div class="zen-live-hud" id="zenLiveHud">
      <strong class="mono-tag" id="zenLiveNote">● LIVE</strong>
      <div class="zen-mini-gauge">
        <span class="zen-mini-quarter"></span>
        <span class="zen-mini-needle" id="zenBendNeedle" style="left:16.7%"></span>
      </div>
    </div>
  \` : '';

  bar.innerHTML = \`
    <div class="zen-bar-inner">
      <div class="pill-row">
        <button type="button" class="btn-primary" data-z-action="toggleVamp">
          \${state.vampPlaying ? t(state.lang, 'vampStop') : t(state.lang, 'vampPlay')}
        </button>
        <button type="button" class="btn-pill \${state.droneOn ? 'active-teal' : ''}" data-z-action="toggleDrone">
          \${state.droneOn ? t(state.lang, 'droneOn') : t(state.lang, 'droneOff')}
        </button>
        <button type="button" class="btn-pill \${state.fretWindowOn ? 'active' : ''}" data-z-action="toggleWindow">
          \${state.fretWindowOn ? \`\${t(state.lang, 'fretWinShort')} \${state.fretWindowStart}–\${state.fretWindowStart + state.fretWindowSpan}\` : t(state.lang, 'fretWinFull')}
        </button>
        <button type="button" class="btn-mini \${getEffectiveFretZoom(state) === 12 ? 'active-mini' : ''}" data-z-action="toggleZoom">
          \${getEffectiveFretZoom(state) === 12 ? '0–12' : '0–22'}
        </button>
        <button type="button" class="btn-mini \${getEffectiveOrientation(state) === 'vertical' ? 'active-mini' : ''}" data-z-action="toggleOrient">\${getEffectiveOrientation(state) === 'vertical' ? '↕' : '↔'}</button>
        <button type="button" class="btn-mini \${state.leftHanded ? 'active-mini' : ''}" data-z-action="toggleLeft">⇄</button>
        <span class="mono-tag" id="zenVampHud"></span>
        \${lineHudHtml}
      </div>
      <button type="button" class="btn-ghost" data-z-action="exitZen">\${t(state.lang, 'zenExit')}</button>
    </div>
  \`;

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
`,
  'ATUALIZAR'
);

// =========================================================================
// 5. PATCH: js/state/store.js (Migração sayr_fretlab_prefs_v90 + safe JSON + A4 via #s=)
// =========================================================================
applyReplacements('js/state/store.js', [
  {
    label: 'import safeParseUntrustedJson',
    skipIf: "from '../core/securityGuard.js'",
    find: "import { decodeSessionHash, loadSnapshots, saveSnapshots } from '../core/sessionCodec.js';",
    replace:
      "import { decodeSessionHash, loadSnapshots, saveSnapshots } from '../core/sessionCodec.js';\n" +
      "import { safeParseUntrustedJson } from '../core/securityGuard.js';"
  },
  {
    label: 'STORAGE_KEY migration',
    skipIf: "sayr_fretlab_prefs_v90",
    find:
      "const STORAGE_KEY = 'string_atlas_prefs_v82';\n\n" +
      "function loadSavedPrefs() {\n" +
      "  try {\n" +
      "    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('string_atlas_prefs_v81') || localStorage.getItem('string_atlas_prefs_v8') || localStorage.getItem('string_atlas_prefs_v78') || localStorage.getItem('string_atlas_prefs_v7') || localStorage.getItem('string_atlas_prefs_v6') || localStorage.getItem('string_atlas_prefs_v5') || localStorage.getItem('string_atlas_prefs_v4');\n" +
      "    return raw ? JSON.parse(raw) : {};\n" +
      "  } catch {\n" +
      "    return {};\n" +
      "  }\n" +
      "}",
    replace:
      "const STORAGE_KEY = 'sayr_fretlab_prefs_v90';\n\n" +
      "function loadSavedPrefs() {\n" +
      "  try {\n" +
      "    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('string_atlas_prefs_v82') || localStorage.getItem('string_atlas_prefs_v81') || localStorage.getItem('string_atlas_prefs_v8') || localStorage.getItem('string_atlas_prefs_v78') || localStorage.getItem('string_atlas_prefs_v7') || localStorage.getItem('string_atlas_prefs_v6') || localStorage.getItem('string_atlas_prefs_v5') || localStorage.getItem('string_atlas_prefs_v4');\n" +
      "    const parsed = safeParseUntrustedJson(raw, { fallback: {} });\n" +
      "    return parsed && typeof parsed === 'object' ? parsed : {};\n" +
      "  } catch {\n" +
      "    return {};\n" +
      "  }\n" +
      "}"
  },
  {
    label: 'hashPayload before A4 resolution',
    skipIf: "hashPayload?.a4",
    find:
      "const saved = loadSavedPrefs();\n" +
      "const initialRefA4 = setReferenceA4(saved.refA4Hz || 440);\n" +
      "const hashPayload = typeof window !== 'undefined' ? decodeSessionHash(window.location.hash) : null;",
    replace:
      "const saved = loadSavedPrefs();\n" +
      "const hashPayload = typeof window !== 'undefined' ? decodeSessionHash(window.location.hash) : null;\n" +
      "const initialRefA4 = setReferenceA4(hashPayload?.a4 || saved.refA4Hz || 440);"
  }
]);

// =========================================================================
// 6. PATCH: js/core/plateExporter.js (STRING ATLAS -> SAYR FRETLAB)
// =========================================================================
{
  const plateSrc = readText('js/core/plateExporter.js');
  if (plateSrc) {
    let nextPlate = plateSrc;
    if (nextPlate.includes('STRING ATLAS')) {
      nextPlate = nextPlate.split('STRING ATLAS').join('SAYR FRETLAB');
    }
    if (nextPlate.includes('String Atlas')) {
      nextPlate = nextPlate.split('String Atlas').join('Sayr FretLab');
    }
    if (!nextPlate.includes('SAYR FRETLAB')) {
      preflightErrors.push('Não foi encontrada marca STRING ATLAS / SAYR FRETLAB em js/core/plateExporter.js');
    } else {
      planWrite('js/core/plateExporter.js', nextPlate, 'PATCH');
    }
  }
}

// =========================================================================
// 7. PATCH: js/main.js (hashchange + hostile hash guard + pagehide audio guard)
// =========================================================================
{
  let mainSrc = readText('js/main.js');
  if (mainSrc) {
    const marker = 'SAYR_FRETLAB_LIFECYCLE_GUARD_V9';
    if (!mainSrc.includes(marker)) {
      const importAnchor = "import { renderSnapshotsDrawer, renderZenBar } from './views/snapshotsView.js';";
      if (!mainSrc.includes(importAnchor)) {
        preflightErrors.push('Âncora renderSnapshotsDrawer não encontrada em js/main.js');
      } else {
        mainSrc = mainSrc.replace(
          importAnchor,
          "import { applySnapshotPayload, renderSnapshotsDrawer, renderZenBar } from './views/snapshotsView.js';\n" +
          "import { decodeSessionHash } from './core/sessionCodec.js';\n" +
          "import { guardDeepLinkHash } from './core/securityGuard.js';"
        );
        mainSrc +=
          `\n// ${marker}\n` +
          `if (typeof window !== 'undefined') {\n` +
          `  if (window.location.hash && !guardDeepLinkHash(window.location.hash).ok) {\n` +
          `    try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}\n` +
          `  }\n` +
          `  window.addEventListener('hashchange', () => {\n` +
          `    const h = window.location.hash;\n` +
          `    if (!h) return;\n` +
          `    if (!guardDeepLinkHash(h).ok) {\n` +
          `      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}\n` +
          `      return;\n` +
          `    }\n` +
          `    const decoded = decodeSessionHash(h);\n` +
          `    if (decoded) applySnapshotPayload(decoded);\n` +
          `  });\n` +
          `  window.addEventListener('pagehide', () => {\n` +
          `    try { stopAllAudioEngines(); } catch {}\n` +
          `  });\n` +
          `}\n`;
        planWrite('js/main.js', mainSrc, 'PATCH');
      }
    }
  }
}

// =========================================================================
// 8. PATCH: index.html (Brand Sayr FretLab + Strict CSP + no-referrer)
// =========================================================================
const CSP_META =
  `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self';" />\n` +
  `  <meta name="referrer" content="no-referrer" />`;

applyReplacements('index.html', [
  {
    label: 'CSP & referrer meta tags',
    skipIf: 'Content-Security-Policy',
    find: '  <meta name="theme-color" content="#0d1017" />',
    replace: `  ${CSP_META}\n  <meta name="theme-color" content="#0d1017" />`
  },
  {
    label: 'meta description',
    skipIf: 'Sayr FretLab — Sayr Audio Labs',
    find: '<meta name="description" content="String Atlas — Modal Guitar Lab: 24-TET & Scala (.scl) Microtonal, Vertical Mobile Fretboard, 6/7/8-String, Baritone B/A Standard, Line Mode, Voicings & 32-Lesson Study Guide." />',
    replace: '<meta name="description" content="Sayr FretLab — Sayr Audio Labs: 24-TET & Scala (.scl) Microtonal Guitar Studio, Vertical Mobile Fretboard, 6/7/8-String, Line Mode YIN, Luthier Tension A/B, .sayrpack & 40-Lesson Study Guide." />'
  },
  {
    label: 'title tag',
    skipIf: '<title>Sayr FretLab — Sayr Audio Labs</title>',
    find: '<title>String Atlas — Modal Guitar Lab</title>',
    replace: '<title>Sayr FretLab — Sayr Audio Labs</title>'
  },
  {
    label: 'brand title h1',
    skipIf: '<h1 class="brand-title">Sayr FretLab</h1>',
    find: '<h1 class="brand-title">String Atlas</h1>',
    replace: '<h1 class="brand-title">Sayr FretLab</h1>'
  },
  {
    label: 'footer version tag',
    skipIf: 'v9.0.0 · Sayr Audio Labs',
    find: '<span class="mono-tag">v8.10.0 · 24-TET · Studio Physical String Engine, Stereo Reverb &amp; Focused Stage</span>',
    replace: '<span class="mono-tag">v9.0.0 · Sayr Audio Labs · 24-TET &amp; Scala · .sayrpack &amp; #s= Hub Bridge</span>'
  }
]);

// =========================================================================
// 9. ATUALIZAR: manifest.json
// =========================================================================
planWrite(
  'manifest.json',
  JSON.stringify(
    {
      id: './',
      scope: './',
      name: 'Sayr FretLab — Modal Guitar Lab (Sayr Audio Labs)',
      short_name: 'Sayr FretLab',
      description:
        'Laboratório PWA offline-first da Sayr Audio Labs para guitarra elétrica 6/7/8 cordas: experimentação modal, microtonal (24-TET & Scala .scl), scordatura, tensão física, harmonia não-tercial, MIDI/MusicXML, .sayrpack e escuta ao vivo YIN.',
      start_url: './index.html',
      display: 'standalone',
      orientation: 'any',
      background_color: '#0d1017',
      theme_color: '#0d1017',
      categories: ['music', 'education', 'utilities'],
      icons: [
        {
          src: './assets/icons/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable'
        },
        {
          src: './assets/icons/icon-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable'
        },
        {
          src: './assets/icons/icon.svg',
          sizes: 'any',
          type: 'image/svg+xml'
        }
      ]
    },
    null,
    2
  ) + '\n',
  'ATUALIZAR'
);

// =========================================================================
// 10. PATCH: package.json
// =========================================================================
planWrite(
  'package.json',
  JSON.stringify(
    {
      name: 'sayr-fretlab',
      version: '9.0.0',
      private: true,
      type: 'module',
      description:
        'Sayr FretLab — Modal & Microtonal Guitar Lab by Sayr Audio Labs (v9.0.0: Sayr Identity, Strict CSP, Security Guard, .sayrpack, #s= Hub Bridges & Chrome Headless E2E)',
      scripts: {
        check: 'node scripts/check.mjs',
        'test:integrity': 'node scripts/check.mjs',
        'test:smoke': 'node scripts/smoke-browser.mjs',
        'test:all': 'node scripts/check.mjs && node scripts/smoke-browser.mjs',
        serve: 'python3 -m http.server 8080'
      }
    },
    null,
    2
  ) + '\n',
  'ATUALIZAR'
);

// =========================================================================
// 11. PATCH: sw.js (CACHE_NAME + securityGuard.js + sayrPack.js)
// =========================================================================
applyReplacements('sw.js', [
  {
    label: 'CACHE_NAME bump',
    skipIf: "sayr-fretlab-v9.0.0",
    find: "const CACHE_NAME = 'string-atlas-v8.10.3';",
    replace: "const CACHE_NAME = 'sayr-fretlab-v9.0.0';"
  },
  {
    label: 'CORE_ASSETS add securityGuard & sayrPack',
    skipIf: "'./js/core/securityGuard.js'",
    find: "  './js/core/sessionCodec.js',",
    replace:
      "  './js/core/sessionCodec.js',\n" +
      "  './js/core/securityGuard.js',\n" +
      "  './js/core/sayrPack.js',"
  }
]);

// =========================================================================
// 12. PATCH: scripts/check.mjs (v9.0 imports + plate check + Section 5m)
// =========================================================================
applyReplacements('scripts/check.mjs', [
  {
    label: 'import securityGuard & sayrPack & hub URLs',
    skipIf: "from '../js/core/securityGuard.js'",
    find: "import { decodeSessionHash, encodeSessionHash } from '../js/core/sessionCodec.js';",
    replace:
      "import { buildMelographHubUrl, buildOudHubUrl, decodeSessionHash, encodeSessionHash } from '../js/core/sessionCodec.js';\n" +
      "import { escapeHtml, guardDeepLinkHash, safeExternalHref, safeParseUntrustedJson, sanitizeCsvCell, sanitizeSclText } from '../js/core/securityGuard.js';\n" +
      "import { SAYRPACK_SCHEMA, buildSayrPack, parseSayrPack } from '../js/core/sayrPack.js';"
  },
  {
    label: 'add securityGuard & sayrPack to jsFiles',
    skipIf: "'js/core/securityGuard.js'",
    find: "  'js/core/sessionCodec.js',",
    replace:
      "  'js/core/sessionCodec.js',\n" +
      "  'js/core/securityGuard.js',\n" +
      "  'js/core/sayrPack.js',"
  },
  {
    label: 'plateExporter SAYR FRETLAB assertion',
    skipIf: "!plateOut.includes('SAYR FRETLAB')",
    find: "if (!plateOut.includes('D Maqam Bayati') || !plateOut.includes('STRING ATLAS')) {",
    replace: "if (!plateOut.includes('D Maqam Bayati') || !plateOut.includes('SAYR FRETLAB')) {"
  },
  {
    label: 'Section 5m Sayr FretLab v9.0 checks',
    skipIf: '5m. Unit-test Sayr FretLab v9.0',
    find: "// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk",
    replace:
      "// 5m. Unit-test Sayr FretLab v9.0 Identity, Security Guard, .sayrpack, Cross-App #s=... & CSP\n" +
      "const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));\n" +
      "const manifestJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));\n" +
      "if (pkgJson.name !== 'sayr-fretlab' || !manifestJson.name.includes('Sayr FretLab')) {\n" +
      "  fail('Sayr FretLab branding mismatch in package.json or manifest.json');\n" +
      "}\n" +
      "if (!idxHtml.includes('Content-Security-Policy') || !idxHtml.includes('name=\"referrer\" content=\"no-referrer\"') || !idxHtml.includes('<title>Sayr FretLab')) {\n" +
      "  fail('index.html missing Sayr FretLab title, strict CSP or no-referrer meta');\n" +
      "}\n" +
      "// Prototype pollution & JSON bomb guards\n" +
      "const polluted = safeParseUntrustedJson('{\"__proto__\":{\"pwned\":true},\"ok\":1}');\n" +
      "if (!polluted || polluted.ok !== 1 || ({}).pwned === true || Object.prototype.hasOwnProperty.call(polluted, '__proto__')) {\n" +
      "  fail('securityGuard failed prototype pollution stripping');\n" +
      "}\n" +
      "if (safeParseUntrustedJson('x'.repeat(140000)) !== null) fail('securityGuard did not block >128KB JSON bomb');\n" +
      "if (sanitizeSclText('! bad\\u0000file').ok) fail('securityGuard did not reject null-byte .scl');\n" +
      "if (guardDeepLinkHash('#s=<script>alert(1)</script>').ok) fail('securityGuard accepted hostile hash');\n" +
      "if (sanitizeCsvCell('=CMD()') !== \"'=CMD()\") fail('sanitizeCsvCell failed formula neutralization');\n" +
      "if (safeExternalHref('javascript:alert(1)') !== null || !safeExternalHref('https://thiago-rss.github.io/app-sayr-melograph/')) {\n" +
      "  fail('safeExternalHref validation mismatch');\n" +
      "}\n" +
      "if (escapeHtml('<b>\"x\"</b>') !== '&lt;b&gt;&quot;x&quot;&lt;/b&gt;') fail('escapeHtml mismatch');\n" +
      "// Cross-app #s= + legacy #sa= + Hub URLs\n" +
      "const v9Hash = encodeSessionHash({ scaleId: 'maqam_bayati', rootQ: 4, tuningId: '8_drop_e', refA4Hz: 432, microMode: 'bend', labelMode: 'note', chordId: 'quartal_3', voicingOverlayOn: false, harmonicsOn: false, rhythmId: 'iqa_maqsum', etudePatternId: 'linear_oud', vampPresetId: 'vamp_sayr_bayati', fretWindowOn: false, fretWindowStart: 0, fretWindowSpan: 5 });\n" +
      "if (!v9Hash.startsWith('#s=')) fail('encodeSessionHash must emit #s= prefix');\n" +
      "const legacySaHash = '#sa=' + v9Hash.slice(3);\n" +
      "if (decodeSessionHash(legacySaHash)?.t !== '8_drop_e') fail('Legacy #sa= backward compatibility failed');\n" +
      "const meloPayload = Buffer.from(JSON.stringify({ v: 1, m: 'MAQAM', e: 'maqam_hijaz', r: 4, a: 432 })).toString('base64url');\n" +
      "const decFromMelo = decodeSessionHash('#s=' + meloPayload);\n" +
      "if (!decFromMelo || decFromMelo.s !== 'maqam_hijaz' || decFromMelo.a4 !== 432) fail('Cross-app Melograph #s= decoding failed');\n" +
      "if (!buildMelographHubUrl({ scaleId: 'maqam_bayati', rootQ: 4, refA4Hz: 440 })?.includes('#s=') || !buildOudHubUrl({ scaleId: 'maqam_bayati', rootQ: 4, refA4Hz: 440 })?.includes('#s=')) {\n" +
      "  fail('Hub deep-link URL builders failed');\n" +
      "}\n" +
      "// .sayrpack round-trip\n" +
      "const packObj = buildSayrPack({ scaleId: 'maqam_bayati', rootQ: 4, tuningId: 'standard', refA4Hz: 440, snapshots: [], customTunings: [], completedLessons: ['l1'], earStats: { correct: 3, total: 4, streak: 2, bestStreak: 3 } });\n" +
      "const parsedPack = parseSayrPack(JSON.stringify(packObj));\n" +
      "if (!parsedPack.ok || parsedPack.schema !== SAYRPACK_SCHEMA || parsedPack.patch.completedLessons?.[0] !== 'l1') {\n" +
      "  fail('.sayrpack round-trip validation failed');\n" +
      "}\n" +
      "ok('Unit-tested Sayr FretLab v9.0 (Branding, CSP, SecurityGuard, .sayrpack, #s=/#sa= & Hub Bridges)');\n\n" +
      "// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk"
  },
  {
    label: 'final success message',
    skipIf: 'All Sayr FretLab v9.0 integrity checks passed.',
    find: "console.log('\\nAll String Atlas v8.10 integrity checks passed.');",
    replace: "console.log('\\nAll Sayr FretLab v9.0 integrity checks passed.');"
  }
]);

// =========================================================================
// 13. NOVO: scripts/smoke-browser.mjs (Chrome Headless E2E via native CDP)
// =========================================================================
planWrite(
  'scripts/smoke-browser.mjs',
  `#!/usr/bin/env node
// @ts-check
/**
 * Zero-dependency Chrome Headless E2E Smoke Test for Sayr FretLab (Sayr Audio Labs)
 * Run: node scripts/smoke-browser.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { encodeSessionHash } from '../js/core/sessionCodec.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf'
};

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error('Google Chrome/Chromium not found. Set CHROME_BIN to run smoke tests.');
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? '/index.html' : decodeURIComponent(cleanUrl);
      const fullPath = path.resolve(ROOT, '.' + rel);
      if (!fullPath.startsWith(ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ server, url: \`http://127.0.0.1:\${port}\` });
    });
  });
}

function launchChrome(bin) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--remote-debugging-port=0',
      '--window-size=1366,840',
      'about:blank'
    ];
    const proc = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderrBuf = '';
    const timeout = setTimeout(() => {
      proc.kill('SIGTERM');
      reject(new Error('Timeout waiting for Chrome DevTools endpoint'));
    }, 15000);

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString();
      const m = stderrBuf.match(/DevTools listening on (ws:\\/\\/127\\.0\\.0\\.1:(\\d+)\\/[^\\s]+)/);
      if (m) {
        clearTimeout(timeout);
        resolve({ proc, debugPort: Number(m[2]) });
      }
    });
    proc.on('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
}

async function connectPageCdp(debugPort) {
  let target = null;
  for (let i = 0; i < 20; i += 1) {
    const res = await fetch(\`http://127.0.0.1:\${debugPort}/json/list\`);
    const list = await res.json();
    target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (target) break;
    await new Promise((r) => setTimeout(r, 120));
  }
  if (!target) throw new Error('No inspectable Chrome page target found');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let nextId = 1;
  const pending = new Map();
  const jsExceptions = [];

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      jsExceptions.push(msg.params?.exceptionDetails || msg.params);
    }
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evalJs(expression) {
    const out = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (out.exceptionDetails) {
      throw new Error('Browser JS exception: ' + JSON.stringify(out.exceptionDetails));
    }
    return out.result?.value;
  }

  await send('Page.enable');
  await send('Runtime.enable');
  return { ws, send, evalJs, jsExceptions };
}

async function main() {
  const chromeBin = findChromeBinary();
  const { server, url } = await startStaticServer();
  const { proc, debugPort } = await launchChrome(chromeBin);
  let cdp = null;

  try {
    cdp = await connectPageCdp(debugPort);

    // 1. Desktop 1366x840 Boot & Focused First-Screen Stage
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1366, height: 840, deviceScaleFactor: 1, mobile: false
    });
    await cdp.send('Page.navigate', { url: url + '/' });
    await new Promise((r) => setTimeout(r, 950));

    const boot = await cdp.evalJs(\`(() => {
      const svg = document.querySelector('#fretboardContainer svg');
      const rect = svg ? svg.getBoundingClientRect() : null;
      return {
        title: document.title,
        brand: document.querySelector('.brand-title')?.textContent?.trim(),
        hasCsp: Boolean(document.querySelector('meta[http-equiv="Content-Security-Policy"]')),
        deckHidden: Boolean(document.getElementById('deckShell')?.hidden),
        svgW: rect ? Math.round(rect.width) : 0,
        svgH: rect ? Math.round(rect.height) : 0
      };
    })()\`);
    assert.ok(boot.title.includes('Sayr FretLab'), 'Title must include Sayr FretLab');
    assert.equal(boot.brand, 'Sayr FretLab');
    assert.equal(boot.hasCsp, true, 'Strict CSP meta required');
    assert.equal(boot.deckHidden, true, 'Controls drawer must start hidden');
    assert.ok(boot.svgW > 500 && boot.svgH > 150, \`Fretboard SVG invalid size: \${boot.svgW}x\${boot.svgH}\`);
    console.log(\`[OK] Desktop 1366x840: Sayr FretLab, CSP estrita, braço SVG \${boot.svgW}x\${boot.svgH}, palco limpo\`);

    // 2. Controls Drawer + Options Menu + .sayrpack & Hub Bridges
    const uiFlow = await cdp.evalJs(\`(() => {
      document.getElementById('btnTopControls')?.click();
      const deckOpen = !document.getElementById('deckShell')?.hidden;
      document.getElementById('btnTopControls')?.click();
      document.getElementById('btnHeaderMenu')?.click();
      const snapBtn = document.querySelector('#headerMenuDrawer button[data-hm-action="openSnapshots"]');
      snapBtn?.click();
      const hasPackBtn = Boolean(document.getElementById('btnExportSayrPack'));
      const meloHref = document.getElementById('linkHubMelograph')?.getAttribute('href') || '';
      const oudHref = document.getElementById('linkHubOud')?.getAttribute('href') || '';
      document.querySelector('#snapshotsDrawer button[data-sn-action="close"]')?.click();
      return { deckOpen, hasPackBtn, meloOk: meloHref.startsWith('https://'), oudOk: oudHref.startsWith('https://') };
    })()\`);
    assert.equal(uiFlow.deckOpen, true);
    assert.equal(uiFlow.hasPackBtn, true);
    assert.equal(uiFlow.meloOk, true);
    assert.equal(uiFlow.oudOk, true);
    console.log('[OK] Controles, gaveta .sayrpack e pontes HTTPS do Hub (Melograph + Oud) validados');

    // 3. Command Palette (Cmd+K) & Esc
    const cmdFlow = await cdp.evalJs(\`(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
      const opened = !document.getElementById('commandPaletteModal')?.hidden;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      const closed = Boolean(document.getElementById('commandPaletteModal')?.hidden);
      return { opened, closed };
    })()\`);
    assert.equal(cmdFlow.opened, true);
    assert.equal(cmdFlow.closed, true);
    console.log('[OK] Paleta de Comandos Cmd+K abre e fecha com Esc');

    // 4. Cold Boot Deep-Link (#s=...) + Hostile Hash Guard
    const targetHash = encodeSessionHash({
      scaleId: 'maqam_bayati',
      rootQ: 4,
      tuningId: '8_drop_e',
      refA4Hz: 432,
      microMode: 'bend',
      labelMode: 'note',
      chordId: 'quartal_3',
      voicingOverlayOn: false,
      harmonicsOn: false,
      rhythmId: 'iqa_maqsum',
      etudePatternId: 'linear_oud',
      vampPresetId: 'vamp_sayr_bayati',
      fretWindowOn: false,
      fretWindowStart: 0,
      fretWindowSpan: 5
    });
    await cdp.evalJs('window.localStorage.clear();');
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await new Promise((r) => setTimeout(r, 150));
    await cdp.send('Page.navigate', { url: url + '/' + targetHash });
    await new Promise((r) => setTimeout(r, 950));

    const deepCheck = await cdp.evalJs(\`(() => ({
      scaleTitle: document.getElementById('activeScaleTitle')?.textContent?.trim() || '',
      tuningPill: document.getElementById('activeTuningPill')?.textContent?.trim() || ''
    }))()\`);
    assert.ok(deepCheck.scaleTitle.toLowerCase().includes('bayati'), \`Expected Bayati, got \${deepCheck.scaleTitle}\`);
    assert.ok(deepCheck.tuningPill.includes('8c') || deepCheck.tuningPill.toLowerCase().includes('drop e'), \`Expected 8c Drop E, got \${deepCheck.tuningPill}\`);
    console.log(\`[OK] Cold boot Deep-Link #s=... restaurou "\${deepCheck.scaleTitle}" + "\${deepCheck.tuningPill}"\`);

    // Hostile hash resilience
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await new Promise((r) => setTimeout(r, 120));
    await cdp.send('Page.navigate', { url: url + '/#s=<script>alert(1)</script>' });
    await new Promise((r) => setTimeout(r, 850));
    const afterHostile = await cdp.evalJs('window.location.hash');
    assert.equal(afterHostile, '', 'Hostile hash must be stripped cleanly');
    console.log('[OK] Hash hostil #s=<script>... neutralizado e limpo sem exceção');

    // 5. Mobile Portrait 390x844 (Automatic Vertical Fretboard + Bottom Nav)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 2, mobile: true
    });
    await cdp.send('Page.navigate', { url: url + '/' });
    await new Promise((r) => setTimeout(r, 950));

    const mobileCheck = await cdp.evalJs(\`(() => {
      const svg = document.querySelector('#fretboardContainer svg');
      const rect = svg ? svg.getBoundingClientRect() : null;
      const nav = document.getElementById('mobileBottomNav');
      return {
        svgW: rect ? Math.round(rect.width) : 0,
        svgH: rect ? Math.round(rect.height) : 0,
        vertical: rect ? rect.height > rect.width : false,
        hasBottomNav: Boolean(nav && nav.children.length > 0),
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 4
      };
    })()\`);
    assert.equal(mobileCheck.vertical, true, \`Mobile fretboard should be vertical (\${mobileCheck.svgW}x\${mobileCheck.svgH})\`);
    assert.equal(mobileCheck.hasBottomNav, true, 'Mobile bottom nav required');
    assert.equal(mobileCheck.overflowX, false, 'No horizontal overflow on mobile 390px');
    console.log(\`[OK] Mobile 390x844: braço vertical automático (\${mobileCheck.svgW}x\${mobileCheck.svgH}), bottom nav, zero overflow\`);

    // 6. Lifecycle pagehide check
    await cdp.evalJs("window.dispatchEvent(new Event('pagehide')); true;");
    assert.equal(cdp.jsExceptions.length, 0, 'Zero uncaught JS exceptions expected: ' + JSON.stringify(cdp.jsExceptions));
    console.log('[OK] Ciclo de vida pagehide e zero exceções JS confirmados');

    console.log('\\n✅ Sayr FretLab Smoke E2E: todas as 6 etapas aprovadas no Chrome Headless.');
  } finally {
    try { cdp?.ws?.close(); } catch {}
    try { proc.kill('SIGTERM'); } catch {}
    server.close();
  }
}

main().catch((err) => {
  console.error('\\n❌ Smoke E2E falhou:', err?.message || err);
  process.exit(1);
});
`,
  'CRIAR'
);

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando Fase 1 — Sayr FretLab v9.0.0 (Identidade, CSP, SecurityGuard, .sayrpack, Hub #s= & Smoke E2E)...\n');
for (const item of plannedWrites) {
  const full = path.join(ROOT, item.relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, item.content, 'utf8');
  console.log(`  [${item.action}] ${item.relPath}`);
}

console.log('\nExecutando bateria completa (npm run test:all)...\n');
try {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/check.mjs')], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/smoke-browser.mjs')], { stdio: 'inherit' });
} catch {
  process.exit(1);
}

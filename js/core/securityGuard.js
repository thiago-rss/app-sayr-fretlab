// @ts-check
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
  if (raw.length > maxBytes || raw.includes('\u0000')) return fallback;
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
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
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
  if (raw.includes('\u0000')) {
    return { ok: false, text: '', error: 'Null byte detected in .scl file' };
  }
  const normalized = raw.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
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
    return { ok: false, error: `File exceeds size limit (${Math.round(maxBytes / 1024)} KB)` };
  }
  if (allowedExts.length && !allowedExts.some((ext) => name.endsWith(ext))) {
    return { ok: false, error: `Unsupported extension (${allowedExts.join(', ')})` };
  }
  return { ok: true };
}

/**
 * Neutralizes CSV formula injection (Excel/Sheets).
 * @param {unknown} value
 * @returns {string}
 */
export function sanitizeCsvCell(value) {
  const s = String(value ?? '').replace(/[\r\n]+/g, ' ');
  return /^[=+\-@\t]/.test(s) ? `'${s}` : s;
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

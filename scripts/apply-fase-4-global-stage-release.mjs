#!/usr/bin/env node
// @ts-check
/**
 * Fase 4 (v9.3.0) — Sayr FretLab · Release Final do Ecossistema Sayr Audio Labs
 * - 6 Idiomas (PT/EN/ES/FR/AR-RTL/TR) com 100% paridade e blindagem LTR no braço/HUD
 * - Simulador "Ouvir & Ver" no palco + Histórico de Evolução de Estudo (sparkline SVG)
 * - Setlist de Palco com alerta de troca física de afinação + pedal Bluetooth (PageDown/PageUp)
 * - Integração de Setlist e Histórico no .sayrpack (sayrpack/v1)
 * - Atualização de README.md, CHANGELOG.md, CI/CD, sw.js, check.mjs (Seção 5o) e smoke-browser.mjs (Etapa 2D)
 */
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

function readText(relPath, required = true) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    if (required) preflightErrors.push(`Arquivo ausente: ${relPath}`);
    return '';
  }
  return fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
}

function planWrite(relPath, content, action = 'CRIAR') {
  plannedWrites.push({ relPath, action, content });
}

function patchOnce(relPath, src, spec) {
  if (spec.marker && src.includes(spec.marker)) return src;
  if (!src.includes(spec.anchor)) {
    preflightErrors.push(`[${relPath}] Âncora não encontrada: ${spec.label}`);
    return src;
  }
  return src.replace(spec.anchor, spec.replacement);
}

// =========================================================================
// 1. NOVO: js/core/i18nLocales.js (6 Idiomas + Blindagem RTL)
// =========================================================================
planWrite(
  'js/core/i18nLocales.js',
  `// @ts-check
/**
 * i18nLocales.js — 6 Idiomas Oficiais da Sayr Audio Labs (PT/EN/ES/FR/AR-RTL/TR)
 * Inclui blindagem RTL automática para preservar braço SVG, pauta, fórmulas e cents em LTR.
 */

export const SUPPORTED_LANGS = Object.freeze(['pt', 'en', 'es', 'fr', 'ar', 'tr']);

export const LANG_META = Object.freeze({
  pt: { code: 'pt', htmlLang: 'pt-BR', short: 'PT', native: 'Português', dir: 'ltr' },
  en: { code: 'en', htmlLang: 'en', short: 'EN', native: 'English', dir: 'ltr' },
  es: { code: 'es', htmlLang: 'es', short: 'ES', native: 'Español', dir: 'ltr' },
  fr: { code: 'fr', htmlLang: 'fr', short: 'FR', native: 'Français', dir: 'ltr' },
  ar: { code: 'ar', htmlLang: 'ar', short: 'عربي', native: 'العربية', dir: 'rtl' },
  tr: { code: 'tr', htmlLang: 'tr', short: 'TR', native: 'Türkçe', dir: 'ltr' }
});

export function normalizeLang(lang) {
  const s = String(lang || 'pt').toLowerCase().slice(0, 2);
  return SUPPORTED_LANGS.includes(s) ? s : 'pt';
}

export function isRtlLang(lang) {
  return normalizeLang(lang) === 'ar';
}

/**
 * Dicionário core sincronizado com 100% de paridade nos 6 idiomas.
 */
export const CORE_LOCALES = Object.freeze({
  pt: {
    subtitle: 'Sayr Audio Labs · Modal & Microtonal Guitar Lab',
    headerMenuBtn: 'Opções',
    headerMenuTitle: 'Opções do Estúdio',
    hmDesignTitle: 'Design & 16 Temas Abstratos',
    hmSnapshotsSub: 'Link #s= · .sayrpack · Hub',
    hmPaletteSub: 'Busca instantânea (⌘K)',
    hmZenTitle: 'Modo Zen / Palco',
    hmZenSub: 'Foco total + Setlist + Pedal',
    hmLangSub: '6 idiomas (PT/EN/ES/FR/AR/TR)',
    hmGlossaryTitle: 'Glossário Interativo',
    hmGlossarySub: '39 termos com áudio Web Audio',
    hmShortcutsTitle: 'Atalhos de Teclado',
    hmShortcutsSub: 'Navegação rápida e pedal',
    hmSetlistTitle: 'Setlist de Palco',
    hmSetlistSub: 'Troca de afinação & Pedal BT',
    snapTitle: 'Snapshots, .sayrpack & Ponte do Hub',
    snapCopyUrl: 'Copiar Link #s=',
    themeGalleryTitle: 'Galeria Abstrata',
    listenSeeBtn: '▶ Ouvir & Ver',
    listenSeeStop: '■ Parar Demo',
    setlistTitle: 'Setlist de Palco (Pedal PageDown / PageUp)',
    setlistAdd: '+ Adicionar Setup Atual',
    setlistEmpty: 'Adicione setups ao seu repertório de palco para usar alertas de troca de afinação e pedal Bluetooth.',
    setlistTuningWarn: '⚠ Trocar afinação',
    historyTitle: 'Histórico de Evolução de Estudo',
    historyEmpty: 'Use "Ouvir & Ver", lições ou treino auditivo para registrar sua curva de evolução.',
    inspectorHint: 'Toque em qualquer nota no braço para ouvir e inspecionar.'
  },
  en: {
    subtitle: 'Sayr Audio Labs · Modal & Microtonal Guitar Lab',
    headerMenuBtn: 'Options',
    headerMenuTitle: 'Studio Options',
    hmDesignTitle: 'Design & 16 Abstract Themes',
    hmSnapshotsSub: '#s= Link · .sayrpack · Hub',
    hmPaletteSub: 'Instant search (⌘K)',
    hmZenTitle: 'Zen / Stage Mode',
    hmZenSub: 'Full focus + Setlist + Pedal',
    hmLangSub: '6 languages (PT/EN/ES/FR/AR/TR)',
    hmGlossaryTitle: 'Interactive Glossary',
    hmGlossarySub: '39 terms with Web Audio examples',
    hmShortcutsTitle: 'Keyboard Shortcuts',
    hmShortcutsSub: 'Quick navigation & pedal',
    hmSetlistTitle: 'Stage Setlist',
    hmSetlistSub: 'Tuning alerts & BT Pedal',
    snapTitle: 'Snapshots, .sayrpack & Hub Bridge',
    snapCopyUrl: 'Copy #s= Link',
    themeGalleryTitle: 'Abstract Gallery',
    listenSeeBtn: '▶ Listen & See',
    listenSeeStop: '■ Stop Demo',
    setlistTitle: 'Stage Setlist (PageDown / PageUp Pedal)',
    setlistAdd: '+ Add Current Setup',
    setlistEmpty: 'Add setups to your stage repertoire for physical tuning-change alerts and Bluetooth pedal control.',
    setlistTuningWarn: '⚠ Retune',
    historyTitle: 'Study Evolution History',
    historyEmpty: 'Use "Listen & See", lessons, or ear training to build your practice timeline.',
    inspectorHint: 'Tap any note on the fretboard to hear and inspect it.'
  },
  es: {
    subtitle: 'Sayr Audio Labs · Laboratorio Modal y Microtonal de Guitarra',
    headerMenuBtn: 'Opciones',
    headerMenuTitle: 'Opciones del Estudio',
    hmDesignTitle: 'Diseño y 16 Temas Abstractos',
    hmSnapshotsSub: 'Enlace #s= · .sayrpack · Hub',
    hmPaletteSub: 'Búsqueda instantánea (⌘K)',
    hmZenTitle: 'Modo Zen / Escenario',
    hmZenSub: 'Enfoque total + Setlist + Pedal',
    hmLangSub: '6 idiomas (PT/EN/ES/FR/AR/TR)',
    hmGlossaryTitle: 'Glosario Interactivo',
    hmGlossarySub: '39 términos con audio Web Audio',
    hmShortcutsTitle: 'Atajos de Teclado',
    hmShortcutsSub: 'Navegación rápida y pedal',
    hmSetlistTitle: 'Setlist de Escenario',
    hmSetlistSub: 'Cambio de afinación y Pedal BT',
    snapTitle: 'Snapshots, .sayrpack y Puente Hub',
    snapCopyUrl: 'Copiar Enlace #s=',
    themeGalleryTitle: 'Galería Abstracta',
    listenSeeBtn: '▶ Escuchar y Ver',
    listenSeeStop: '■ Detener Demo',
    setlistTitle: 'Setlist de Escenario (Pedal PageDown / PageUp)',
    setlistAdd: '+ Añadir Configuración Actual',
    setlistEmpty: 'Añade configuraciones a tu repertorio para activar alertas de cambio de afinación y pedal Bluetooth.',
    setlistTuningWarn: '⚠ Cambiar afinación',
    historyTitle: 'Historial de Evolución de Estudio',
    historyEmpty: 'Usa "Escuchar y Ver", lecciones o entrenamiento auditivo para registrar tu progreso.',
    inspectorHint: 'Toca cualquier nota en el mástil para escucharla e inspeccionarla.'
  },
  fr: {
    subtitle: 'Sayr Audio Labs · Studio Guitare Modale & Microtonale',
    headerMenuBtn: 'Options',
    headerMenuTitle: 'Options du Studio',
    hmDesignTitle: 'Design & 16 Thèmes Abstraits',
    hmSnapshotsSub: 'Lien #s= · .sayrpack · Hub',
    hmPaletteSub: 'Recherche instantanée (⌘K)',
    hmZenTitle: 'Mode Zen / Scène',
    hmZenSub: 'Plein écran + Setlist + Pédale',
    hmLangSub: '6 langues (PT/EN/ES/FR/AR/TR)',
    hmGlossaryTitle: 'Glossaire Interactif',
    hmGlossarySub: '39 termes avec audio Web Audio',
    hmShortcutsTitle: 'Raccourcis Clavier',
    hmShortcutsSub: 'Navigation rapide et pédale',
    hmSetlistTitle: 'Setlist de Scène',
    hmSetlistSub: 'Alerte d’accordage & Pédale BT',
    snapTitle: 'Instantanés, .sayrpack & Pont Hub',
    snapCopyUrl: 'Copier le lien #s=',
    themeGalleryTitle: 'Galerie Abstraite',
    listenSeeBtn: '▶ Écouter & Voir',
    listenSeeStop: '■ Arrêter Démo',
    setlistTitle: 'Setlist de Scène (Pédale PageDown / PageUp)',
    setlistAdd: '+ Ajouter le Réglage Actuel',
    setlistEmpty: 'Ajoutez vos morceaux pour activer les alertes de changement d’accordage et la pédale Bluetooth.',
    setlistTuningWarn: '⚠ Changer d’accordage',
    historyTitle: 'Historique d’Évolution d’Étude',
    historyEmpty: 'Utilisez « Écouter & Voir », les leçons ou l’entraînement auditif pour suivre votre progression.',
    inspectorHint: 'Touchez une note sur le manche pour l’écouter et l’inspecter.'
  },
  ar: {
    subtitle: 'Sayr Audio Labs · مختبر الغيتار المقامي والميكروتوني',
    headerMenuBtn: 'خيارات',
    headerMenuTitle: 'خيارات الاستوديو',
    hmDesignTitle: 'التصميم و ١٦ ثيماً تجريدياً',
    hmSnapshotsSub: 'رابط #s= · .sayrpack · Hub',
    hmPaletteSub: 'بحث فوري (⌘K)',
    hmZenTitle: 'وضع المسرح / Zen',
    hmZenSub: 'تركيز كامل + قائمة العزف + دواسة',
    hmLangSub: '٦ لغات (PT/EN/ES/FR/AR/TR)',
    hmGlossaryTitle: 'المعجم التفاعلي',
    hmGlossarySub: '٣٩ مصطلحاً بأمثلة صوتية',
    hmShortcutsTitle: 'اختصارات لوحة المفاتيح',
    hmShortcutsSub: 'تنقل سريع ودواسة بلوتوث',
    hmSetlistTitle: 'قائمة المسرح (Setlist)',
    hmSetlistSub: 'تنبيه تغيير الدوزان ودواسة BT',
    snapTitle: 'اللقطات و .sayrpack وجسر Hub',
    snapCopyUrl: 'نسخ رابط #s=',
    themeGalleryTitle: 'المعرض التجريدي',
    listenSeeBtn: '▶ استمع وشاهد',
    listenSeeStop: '■ إيقاف العرض',
    setlistTitle: 'قائمة المسرح (دواسة PageDown / PageUp)',
    setlistAdd: '+ إضافة الإعداد الحالي',
    setlistEmpty: 'أضف المقطوعات لتفعيل تنبيهات تغيير الدوزان والتحكم عبر دواسة البلوتوث.',
    setlistTuningWarn: '⚠ غيّر الدوزان',
    historyTitle: 'سجل تطور الدراسة',
    historyEmpty: 'استخدم «استمع وشاهد» أو الدروس لتسجيل منحنى تطورك الموسيقي.',
    inspectorHint: 'انقر على أي نغمة على الزند للاستماع والفحص.'
  },
  tr: {
    subtitle: 'Sayr Audio Labs · Makamsal ve Mikrotonal Gitar Stüdyosu',
    headerMenuBtn: 'Seçenekler',
    headerMenuTitle: 'Stüdyo Seçenekleri',
    hmDesignTitle: 'Tasarım ve 16 Soyut Tema',
    hmSnapshotsSub: '#s= Bağlantısı · .sayrpack · Hub',
    hmPaletteSub: 'Anında arama (⌘K)',
    hmZenTitle: 'Zen / Sahne Modu',
    hmZenSub: 'Tam odak + Setlist + Pedal',
    hmLangSub: '6 dil (PT/EN/ES/FR/AR/TR)',
    hmGlossaryTitle: 'Etkileşimli Sözlük',
    hmGlossarySub: 'Web Audio örnekli 39 terim',
    hmShortcutsTitle: 'Klavye Kısayolları',
    hmShortcutsSub: 'Hızlı gezinme ve pedal',
    hmSetlistTitle: 'Sahne Setlisti',
    hmSetlistSub: 'Akort uyarısı ve BT Pedal',
    snapTitle: 'Anlık Görüntüler, .sayrpack ve Hub',
    snapCopyUrl: '#s= Bağlantısını Kopyala',
    themeGalleryTitle: 'Soyut Galeri',
    listenSeeBtn: '▶ Dinle ve Gör',
    listenSeeStop: '■ Demoyu Durdur',
    setlistTitle: 'Sahne Setlisti (PageDown / PageUp Pedalı)',
    setlistAdd: '+ Mevcut Kurulumu Ekle',
    setlistEmpty: 'Fiziksel akort değişimi uyarıları ve Bluetooth pedal kontrolü için parçalar ekleyin.',
    setlistTuningWarn: '⚠ Akordu değiştir',
    historyTitle: 'Çalışma Gelişim Geçmişi',
    historyEmpty: 'Gelişim grafiğinizi oluşturmak için "Dinle ve Gör" veya dersleri kullanın.',
    inspectorHint: 'Dinlemek ve incelemek için klavyedeki herhangi bir notaya dokunun.'
  }
});

/**
 * Looks up a localized string in CORE_LOCALES for ES/FR/AR/TR (and overrides for PT/EN).
 * @param {string} lang
 * @param {string} key
 * @returns {string | null}
 */
export function lookupCoreLocale(lang, key) {
  const code = normalizeLang(lang);
  const dict = CORE_LOCALES[code];
  if (dict && Object.prototype.hasOwnProperty.call(dict, key)) {
    return dict[key];
  }
  return null;
}

/**
 * Applies html[lang], html[dir] and LTR shielding for musical technical surfaces.
 * @param {string} lang
 */
export function applyLanguageToDocument(lang) {
  const code = normalizeLang(lang);
  const meta = LANG_META[code];
  if (typeof document === 'undefined') return meta;

  document.documentElement.lang = meta.htmlLang;
  document.documentElement.dir = meta.dir;
  document.documentElement.dataset.lang = code;

  // Blindagem explícita dir="ltr" nos eixos musicais, braço SVG, pauta e estrobo
  const ltrSelectors = [
    '#fretboardContainer',
    '#notationPanel',
    '#liveStageHud',
    '#sayrAstrolabeCard',
    '#activeFormulaTag'
  ];
  for (const sel of ltrSelectors) {
    const el = document.querySelector(sel);
    if (el) el.setAttribute('dir', 'ltr');
  }

  // Atualiza elementos declarativos data-i18n presentes no HTML estático
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    if (!k) return;
    const translated = lookupCoreLocale(code, k);
    if (translated) el.textContent = translated;
  });

  return meta;
}
`,
  'CRIAR'
);

// =========================================================================
// 2. PATCH: js/core/i18n.js (Suporte transparente aos 6 idiomas + fallback limpo)
// =========================================================================
{
  const relPath = 'js/core/i18n.js';
  let src = readText(relPath);
  if (src && !src.includes('./i18nLocales.js')) {
    const fnMatch = src.match(/export\s+function\s+t\s*\(/);
    const constMatch = src.match(/export\s+const\s+t\s*=/);
    if (fnMatch) {
      src =
        "import { applyLanguageToDocument, isRtlLang, LANG_META, lookupCoreLocale, normalizeLang, SUPPORTED_LANGS } from './i18nLocales.js';\n" +
        src.replace(/export\s+function\s+t\s*\(/, 'function _legacyT(') +
        `\nexport { applyLanguageToDocument, isRtlLang, LANG_META, normalizeLang, SUPPORTED_LANGS };\n` +
        `export function t(lang, key, ...rest) {\n` +
        `  const code = normalizeLang(lang);\n` +
        `  const coreHit = lookupCoreLocale(code, key);\n` +
        `  if (coreHit !== null) return coreHit;\n` +
        `  return _legacyT(code === 'pt' ? 'pt' : 'en', key, ...rest);\n` +
        `}\n`;
      planWrite(relPath, src, 'PATCH');
    } else if (constMatch) {
      src =
        "import { applyLanguageToDocument, isRtlLang, LANG_META, lookupCoreLocale, normalizeLang, SUPPORTED_LANGS } from './i18nLocales.js';\n" +
        src.replace(/export\s+const\s+t\s*=/, 'const _legacyT =') +
        `\nexport { applyLanguageToDocument, isRtlLang, LANG_META, normalizeLang, SUPPORTED_LANGS };\n` +
        `export function t(lang, key, ...rest) {\n` +
        `  const code = normalizeLang(lang);\n` +
        `  const coreHit = lookupCoreLocale(code, key);\n` +
        `  if (coreHit !== null) return coreHit;\n` +
        `  return _legacyT(code === 'pt' ? 'pt' : 'en', key, ...rest);\n` +
        `}\n`;
      planWrite(relPath, src, 'PATCH');
    } else {
      preflightErrors.push('[js/core/i18n.js] Export de t() não reconhecido');
    }
  }
}

// =========================================================================
// 3. NOVO: js/core/studyProgressLog.js (Histórico de Evolução + Sparkline SVG)
// =========================================================================
planWrite(
  'js/core/studyProgressLog.js',
  `// @ts-check
/**
 * studyProgressLog.js — Histórico de Evolução de Estudo (Sayr FretLab v9.3)
 * Registra sessões de prática, lições concluídas e precisão auditiva com gráfico SVG CSP-safe.
 */
import { escapeHtml, safeParseUntrustedJson, sanitizeTextField } from './securityGuard.js';
import { t } from './i18n.js';

export const STUDY_HISTORY_KEY = 'sayr_fretlab_history_v9';

export function loadStudyHistory() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STUDY_HISTORY_KEY) : null;
    const parsed = safeParseUntrustedJson(raw, { fallback: [] });
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x === 'object' && Number.isFinite(Number(x.ts)))
      .slice(-40);
  } catch {
    return [];
  }
}

export function saveStudyHistory(entries) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STUDY_HISTORY_KEY, JSON.stringify((Array.isArray(entries) ? entries : []).slice(-40)));
    }
  } catch {}
}

/**
 * Records a concise practice event (Listen & See, Lesson complete, Ear session, Zahfa).
 * @param {{ kind: string, scaleName: string, tuningShort: string, scorePct?: number }} entry
 */
export function recordStudyEvent(entry) {
  const list = loadStudyHistory();
  const next = {
    ts: Date.now(),
    kind: sanitizeTextField(entry?.kind || 'practice', 24),
    scaleName: sanitizeTextField(entry?.scaleName || 'Scale', 48),
    tuningShort: sanitizeTextField(entry?.tuningShort || 'E Std', 24),
    scorePct: Math.max(0, Math.min(100, Math.round(Number(entry?.scorePct) || 85)))
  };
  list.push(next);
  saveStudyHistory(list);
  return list;
}

/**
 * Builds an inline SVG sparkline of study evolution scores.
 * @param {Array<{ scorePct: number, scaleName: string }>} entries
 */
export function buildEvolutionSparklineSvg(entries) {
  const pts = (Array.isArray(entries) ? entries : []).slice(-16);
  if (pts.length === 0) return '';
  const w = 320;
  const h = 64;
  const pad = 8;
  const stepX = pts.length > 1 ? (w - pad * 2) / (pts.length - 1) : 0;
  const coords = pts.map((p, i) => {
    const x = pts.length === 1 ? w / 2 : pad + i * stepX;
    const y = h - pad - ((Math.max(0, Math.min(100, Number(p.scorePct) || 0)) / 100) * (h - pad * 2));
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });
  const poly = coords.map((c) => \`\${c.x},\${c.y}\`).join(' ');
  const dots = coords.map((c) => \`<circle cx="\${c.x}" cy="\${c.y}" r="2.8" fill="var(--accent-gold)"/>\`).join('');
  return \`<svg class="sayr-history-svg" viewBox="0 0 \${w} \${h}" dir="ltr" role="img" aria-label="Study Evolution Chart">
    <line x1="\${pad}" y1="\${h - pad}" x2="\${w - pad}" y2="\${h - pad}" stroke="var(--border-subtle)" stroke-width="1"/>
    <polyline points="\${poly}" fill="none" stroke="var(--accent-compare)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    \${dots}
  </svg>\`;
}

export function renderStudyHistoryCard(state) {
  const tab = document.getElementById('tabStudyGuide');
  if (!tab) return;

  let card = document.getElementById('sayrStudyHistoryCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'sayrStudyHistoryCard';
    card.className = 'panel sayr-history-card';
    tab.prepend(card);
  }

  const list = loadStudyHistory();
  const completedCount = Array.isArray(state?.completedLessons) ? state.completedLessons.length : 0;
  const earTotal = Number(state?.earStats?.total || 0);
  const earAcc = earTotal > 0 ? Math.round((Number(state.earStats.correct || 0) / earTotal) * 100) : 0;

  const recentHtml = list.length === 0
    ? \`<p class="empty-hint">\${escapeHtml(t(state.lang, 'historyEmpty'))}</p>\`
    : \`
      <div class="sayr-history-body">
        \${buildEvolutionSparklineSvg(list)}
        <div class="sayr-history-chips" dir="ltr">
          \${list.slice(-4).reverse().map((ev) => \`<span class="mono-tag">\${escapeHtml(ev.scaleName)} · \${escapeHtml(ev.tuningShort)} (\${ev.scorePct}%)</span>\`).join('')}
        </div>
      </div>
    \`;

  card.innerHTML = \`
    <div class="section-heading" style="flex-wrap:wrap">
      <span>📈 \${escapeHtml(t(state.lang, 'historyTitle'))}</span>
      <div class="pill-row" dir="ltr">
        <span class="mono-tag">\${completedCount}/40</span>
        <span class="mono-tag">Ear: \${earAcc}%</span>
        <span class="mono-tag">Sessões: \${list.length}</span>
      </div>
    </div>
    \${recentHtml}
  \`;
}
`,
  'CRIAR'
);

// =========================================================================
// 4. NOVO: js/core/listenAndSee.js (Simulador "Ouvir & Ver" no Palco)
// =========================================================================
planWrite(
  'js/core/listenAndSee.js',
  `// @ts-check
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
        insp.innerHTML = \`<span class="mono-tag" dir="ltr">▶ Ouvir &amp; Ver (\${idx + 1}/\${seq.length}): <strong>\${noteName}</strong> · \${cents}¢ · \${hz.toFixed(1)} Hz · \${near.ratio.label} (\${near.ratio.name})</span>\`;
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
`,
  'CRIAR'
);

// =========================================================================
// 5. NOVO: js/views/stageSetlistView.js (Setlist de Palco + Alerta Afinação + Pedal BT)
// =========================================================================
planWrite(
  'js/views/stageSetlistView.js',
  `// @ts-check
/**
 * stageSetlistView.js — Setlist de Palco com Alerta de Troca de Afinação & Pedal Bluetooth
 * Portado do Oud Visualizer v5.8 para o Sayr FretLab (PageDown = próxima, PageUp = anterior).
 */
import { escapeHtml, safeParseUntrustedJson, sanitizeTextField } from '../core/securityGuard.js';
import { extractShareablePayload } from '../core/sessionCodec.js';
import { qToNoteName } from '../core/theory24.js';
import { t } from '../core/i18n.js';
import { getActiveScale, getActiveTuning, getState, setState } from '../state/store.js';
import { applySnapshotPayload } from './snapshotsView.js';
import { showToast } from './toastView.js';

export const SETLIST_STORAGE_KEY = 'sayr_fretlab_setlist_v9';

let drawerOpen = false;
let activeIndex = -1;
let pedalAttached = false;

export function loadStageSetlist() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SETLIST_STORAGE_KEY) : null;
    const parsed = safeParseUntrustedJson(raw, { fallback: [] });
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && item.payload && typeof item.payload === 'object')
      .slice(0, 40)
      .map((item) => ({
        id: sanitizeTextField(item.id || \`sl_\${Date.now()}\`, 40),
        title: sanitizeTextField(item.title || 'Track', 64),
        tuningId: sanitizeTextField(item.tuningId || 'standard', 40),
        tuningShort: sanitizeTextField(item.tuningShort || 'E Std', 28),
        scaleLabel: sanitizeTextField(item.scaleLabel || '', 48),
        payload: item.payload
      }));
  } catch {
    return [];
  }
}

export function saveStageSetlist(items) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SETLIST_STORAGE_KEY, JSON.stringify((Array.isArray(items) ? items : []).slice(0, 40)));
    }
  } catch {}
}

/**
 * Pure detector for physical tuning change alert between current and target setlist items.
 * @param {string} currentTuningId
 * @param {{ tuningId?: string, tuningShort?: string } | null | undefined} nextItem
 */
export function detectTuningChangeAlert(currentTuningId, nextItem) {
  if (!nextItem || !nextItem.tuningId || !currentTuningId) return { needed: false, label: '' };
  if (nextItem.tuningId === currentTuningId) return { needed: false, label: '' };
  return {
    needed: true,
    label: \`\${currentTuningId} → \${nextItem.tuningShort || nextItem.tuningId}\`
  };
}

export function setSetlistDrawerOpen(open) {
  drawerOpen = Boolean(open);
  renderStageSetlistDrawer(getState());
}

export function isSetlistDrawerOpen() {
  return drawerOpen;
}

export function addCurrentSetupToSetlist(customTitle = '') {
  const st = getState();
  const sc = getActiveScale();
  const tun = getActiveTuning();
  const rootName = qToNoteName(st.rootQ, false);
  const scaleName = st.lang === 'pt' ? sc.namePt : sc.nameEn;
  const title = sanitizeTextField(customTitle || \`\${rootName} \${scaleName}\`, 64);

  const list = loadStageSetlist();
  list.push({
    id: \`sl_\${Date.now()}_\${list.length}\`,
    title,
    tuningId: tun.id,
    tuningShort: tun.short,
    scaleLabel: \`\${rootName} \${scaleName}\`,
    payload: extractShareablePayload(st)
  });
  saveStageSetlist(list);
  activeIndex = list.length - 1;
  renderStageSetlistDrawer(getState());
  return list;
}

export function jumpSetlistByDelta(delta) {
  const list = loadStageSetlist();
  if (!list.length) return null;
  const curIdx = activeIndex >= 0 && activeIndex < list.length ? activeIndex : 0;
  const nextIdx = (curIdx + delta + list.length) % list.length;
  return loadSetlistItem(nextIdx);
}

export function loadSetlistItem(idx) {
  const list = loadStageSetlist();
  const item = list[idx];
  if (!item) return null;
  const curTuningId = getState().tuningId;
  const alert = detectTuningChangeAlert(curTuningId, item);
  activeIndex = idx;
  applySnapshotPayload(item.payload);
  renderStageSetlistDrawer(getState());
  const st = getState();
  if (alert.needed) {
    showToast(\`\${t(st.lang, 'setlistTuningWarn')}: \${item.tuningShort} (\${item.title})\`, 'warn', 3600);
  } else {
    showToast(\`Setlist [\${idx + 1}/\${list.length}]: \${item.title}\`, 'info', 2200);
  }
  return { item, alert };
}

export function renderStageSetlistDrawer(state) {
  const drawer = document.getElementById('setlistDrawer');
  if (!drawer) return;

  if (!drawerOpen) {
    drawer.hidden = true;
    return;
  }
  drawer.hidden = false;

  const list = loadStageSetlist();
  const curTuningId = state.tuningId;
  const nextItem = list.length > 1 ? list[(Math.max(0, activeIndex) + 1) % list.length] : null;
  const nextAlert = detectTuningChangeAlert(curTuningId, nextItem);

  const itemsHtml = list.length === 0
    ? \`<p class="empty-hint">\${escapeHtml(t(state.lang, 'setlistEmpty'))}</p>\`
    : \`
      <div class="sayr-setlist-list">
        \${list.map((it, i) => {
          const isCur = i === activeIndex;
          const alt = detectTuningChangeAlert(curTuningId, it);
          return \`
            <div class="sayr-setlist-row \${isCur ? 'is-active' : ''}">
              <button type="button" class="sayr-setlist-pick" data-sl-act="load" data-idx="\${i}">
                <span class="mono-tag">#\${i + 1}</span>
                <strong>\${escapeHtml(it.title)}</strong>
                <span class="mono-tag" dir="ltr">\${escapeHtml(it.tuningShort)}</span>
                \${alt.needed ? \`<span class="sayr-retune-pill">\${escapeHtml(t(state.lang, 'setlistTuningWarn'))}</span>\` : ''}
              </button>
              <button type="button" class="btn-mini" data-sl-act="remove" data-idx="\${i}" aria-label="Remove">✕</button>
            </div>
          \`;
        }).join('')}
      </div>
    \`;

  drawer.innerHTML = \`
    <div class="panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>🎸 \${escapeHtml(t(state.lang, 'setlistTitle'))}</span>
        <div class="pill-row">
          <button type="button" class="btn-mini" id="btnSetlistPrev" data-sl-act="prev">◀ PageUp</button>
          <button type="button" class="btn-mini" id="btnSetlistNext" data-sl-act="next">PageDown ▶</button>
          <button type="button" class="btn-mini" data-sl-act="close">✕</button>
        </div>
      </div>

      \${nextAlert.needed ? \`<div class="sayr-retune-banner" id="setlistRetuneBanner">\${escapeHtml(t(state.lang, 'setlistTuningWarn'))}: <strong>\${escapeHtml(nextItem?.tuningShort || '')}</strong> (\${escapeHtml(nextItem?.title || '')})</div>\` : ''}

      <div class="snap-save-row">
        <input type="text" id="inpSetlistTitle" class="search-input" maxlength="64" placeholder="Nome da música / seção..." />
        <button type="button" class="btn-primary" id="btnSetlistAdd" data-sl-act="add">\${escapeHtml(t(state.lang, 'setlistAdd'))}</button>
      </div>

      \${itemsHtml}
    </div>
  \`;

  drawer.onclick = (e) => {
    const btn = e.target.closest('[data-sl-act]');
    if (!btn) return;
    const act = btn.dataset.slAct;
    if (act === 'close') {
      setSetlistDrawerOpen(false);
    } else if (act === 'add') {
      const inp = /** @type {HTMLInputElement | null} */ (drawer.querySelector('#inpSetlistTitle'));
      addCurrentSetupToSetlist(inp ? inp.value : '');
    } else if (act === 'load') {
      loadSetlistItem(Number(btn.dataset.idx));
    } else if (act === 'remove') {
      const idx = Number(btn.dataset.idx);
      const next = loadStageSetlist().filter((_, i) => i !== idx);
      saveStageSetlist(next);
      if (activeIndex >= next.length) activeIndex = next.length - 1;
      renderStageSetlistDrawer(getState());
    } else if (act === 'prev') {
      jumpSetlistByDelta(-1);
    } else if (act === 'next') {
      jumpSetlistByDelta(1);
    }
  };
}

export function initBluetoothPedalListener() {
  if (pedalAttached || typeof window === 'undefined') return;
  pedalAttached = true;
  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'PageDown' && ev.key !== 'PageUp') return;
    const tag = (ev.target && /** @type {HTMLElement} */ (ev.target).tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const list = loadStageSetlist();
    if (!list.length) return;
    ev.preventDefault();
    jumpSetlistByDelta(ev.key === 'PageDown' ? 1 : -1);
  });
}
`,
  'CRIAR'
);

// =========================================================================
// 6. PATCH: js/state/store.js (Suporte a 6 idiomas via normalizeLang)
// =========================================================================
{
  const relPath = 'js/state/store.js';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'import normalizeLang in store.js',
      marker: "from '../core/i18nLocales.js'",
      anchor: "import { safeParseUntrustedJson } from '../core/securityGuard.js';",
      replacement:
        "import { safeParseUntrustedJson } from '../core/securityGuard.js';\n" +
        "import { normalizeLang } from '../core/i18nLocales.js';"
    });
    src = patchOnce(relPath, src, {
      label: 'normalizeLang(saved.lang) in store.js',
      marker: 'lang: normalizeLang(',
      anchor: "  lang: saved.lang === 'en' ? 'en' : 'pt',",
      replacement: '  lang: normalizeLang(saved.lang),'
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 7. PATCH: js/views/headerMenuView.js (6 Idiomas + Setlist de Palco)
// =========================================================================
{
  const relPath = 'js/views/headerMenuView.js';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'import LANG_META, SUPPORTED_LANGS & setSetlistDrawerOpen in headerMenuView.js',
      marker: './stageSetlistView.js',
      anchor: "import { t } from '../core/i18n.js';",
      replacement:
        "import { LANG_META, SUPPORTED_LANGS, t } from '../core/i18n.js';\n" +
        "import { setSetlistDrawerOpen } from './stageSetlistView.js';"
    });

    src = patchOnce(relPath, src, {
      label: 'add Setlist tile + 6-language pill bar in headerMenuView.js',
      marker: 'data-hm-lang',
      anchor:
        '        <button type="button" class="hm-tile" data-hm-action="toggleLang">\n' +
        '          <span class="hm-tile-icon">🌐</span>\n' +
        '          <span class="hm-tile-text">\n' +
        "            <strong>${state.lang === 'en' ? 'Language: EN → PT' : 'Idioma: PT → EN'}</strong>\n" +
        "            <small>${t(state.lang, 'hmLangSub')}</small>\n" +
        '          </span>\n' +
        '        </button>',
      replacement:
        '        <button type="button" class="hm-tile" id="btnOpenSetlistMenu" data-hm-action="openSetlist">\n' +
        '          <span class="hm-tile-icon">🎸</span>\n' +
        '          <span class="hm-tile-text">\n' +
        "            <strong>${t(state.lang, 'hmSetlistTitle')}</strong>\n" +
        "            <small>${t(state.lang, 'hmSetlistSub')}</small>\n" +
        '          </span>\n' +
        '        </button>\n\n' +
        '        <div class="hm-tile sayr-lang-tile" role="group" aria-label="Language (6)">\n' +
        '          <span class="hm-tile-icon">🌐</span>\n' +
        '          <span class="hm-tile-text">\n' +
        "            <strong>${LANG_META[state.lang]?.native || 'Português'}</strong>\n" +
        '            <div class="sayr-lang-pills">\n' +
        "              ${SUPPORTED_LANGS.map((code) => `<button type=\"button\" class=\"btn-mini ${state.lang === code ? 'active-mini' : ''}\" data-hm-lang=\"${code}\">${LANG_META[code].short}</button>`).join('')}\n" +
        '            </div>\n' +
        '          </span>\n' +
        '        </div>'
    });

    src = patchOnce(relPath, src, {
      label: 'handle data-hm-lang and openSetlist in headerMenuView.js onclick',
      marker: 'e.target.closest(\'button[data-hm-lang]\')',
      anchor:
        '  drawer.onclick = (e) => {\n' +
        "    const btnEl = e.target.closest('button[data-hm-action]');",
      replacement:
        '  drawer.onclick = (e) => {\n' +
        "    const langBtn = e.target.closest('button[data-hm-lang]');\n" +
        '    if (langBtn) {\n' +
        '      setState({ lang: langBtn.dataset.hmLang });\n' +
        '      return;\n' +
        '    }\n' +
        "    const btnEl = e.target.closest('button[data-hm-action]');\n" +
        "    if (btnEl?.dataset.hmAction === 'openSetlist') {\n" +
        '      setState({ headerMenuOpen: false, themeDrawerOpen: false, snapshotsOpen: false });\n' +
        '      setSetlistDrawerOpen(true);\n' +
        '      return;\n' +
        '    }'
    });

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 8. PATCH: js/core/sayrPack.js (Incluir Setlist e Histórico no .sayrpack)
// =========================================================================
{
  const relPath = 'js/core/sayrPack.js';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'bump sayrPack version to 9.3.0 & include setlist/studyHistory',
      marker: 'stageSetlist:',
      anchor: "    version: '9.0.0',",
      replacement:
        "    version: '9.3.0',\n" +
        '    stageSetlist: Array.isArray(state?.stageSetlist) ? state.stageSetlist.slice(0, 40) : [],\n' +
        '    studyHistory: Array.isArray(state?.studyHistory) ? state.studyHistory.slice(-40) : [],'
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 9. PATCH: index.html (setlistDrawer + footer v9.3.0)
// =========================================================================
{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'add #setlistDrawer in index.html',
      marker: 'id="setlistDrawer"',
      anchor: '<section id="snapshotsDrawer" class="snapshots-drawer" hidden></section>',
      replacement:
        '<section id="snapshotsDrawer" class="snapshots-drawer" hidden></section>\n' +
        '    <section id="setlistDrawer" class="snapshots-drawer" hidden></section>'
    });
    src = src.replace(
      /<span class="mono-tag">v9\.2\.0[^<]*<\/span>/,
      '<span class="mono-tag">v9.3.0 · Sayr Audio Labs · 6 Languages (RTL) · 16 Abstract Themes · Astrolabe 360° · Stage Setlist</span>'
    );
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 10. PATCH: js/main.js (applyLanguageToDocument, Listen&See, Setlist, History)
// =========================================================================
{
  const relPath = 'js/main.js';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'imports Phase 4 modules in js/main.js',
      marker: './core/listenAndSee.js',
      anchor: "import { initZahfaExpression, refreshZahfaUi, stopZahfaExpression } from './audio/zahfaExpression.js';",
      replacement:
        "import { initZahfaExpression, refreshZahfaUi, stopZahfaExpression } from './audio/zahfaExpression.js';\n" +
        "import { applyLanguageToDocument } from './core/i18n.js';\n" +
        "import { refreshListenAndSeeUi, stopListenAndSee } from './core/listenAndSee.js';\n" +
        "import { renderStudyHistoryCard } from './core/studyProgressLog.js';\n" +
        "import { initBluetoothPedalListener, renderStageSetlistDrawer } from './views/stageSetlistView.js';"
    });

    if (!src.includes('refreshListenAndSeeUi();')) {
      src = src.replace(/([ \t]*)refreshZahfaUi\(\);/g, '$1refreshZahfaUi();\n$1refreshListenAndSeeUi();\n$1applyLanguageToDocument(getState().lang);\n$1initBluetoothPedalListener();');
    }

    if (!src.includes('renderStudyHistoryCard(')) {
      src = src.replace(/([ \t]*)renderStudyGuideView\(([^)]+)\);/g, '$1renderStudyGuideView($2);\n$1renderStudyHistoryCard($2);');
    }

    if (!src.includes('renderStageSetlistDrawer(')) {
      src = src.replace(/([ \t]*)renderHeaderMenuDrawer\(([^)]+)\);/g, '$1renderHeaderMenuDrawer($2);\n$1renderStageSetlistDrawer($2);');
    }

    src = patchOnce(relPath, src, {
      label: 'stopListenAndSee on pagehide',
      marker: 'stopListenAndSee();',
      anchor: '    try { stopZahfaExpression(); stopAstrolabeAudio(); } catch {}',
      replacement: '    try { stopZahfaExpression(); stopAstrolabeAudio(); stopListenAndSee(); } catch {}'
    });

    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 11. PATCH: styles/themes.css (RTL Shielding + 6-Lang Pills + Setlist + History)
// =========================================================================
{
  const relPath = 'styles/themes.css';
  let src = readText(relPath);
  if (src) {
    const MARKER = '/* === SAYR_PHASE4_GLOBAL_STAGE_V93 === */';
    if (!src.includes(MARKER)) {
      src += `

${MARKER}
/* Blindagem RTL: preserva braço SVG, pauta, fórmulas e leituras numéricas em LTR */
:root[dir="rtl"] #fretboardContainer,
:root[dir="rtl"] #notationPanel,
:root[dir="rtl"] #liveStageHud,
:root[dir="rtl"] #sayrAstrolabeCard,
:root[dir="rtl"] .mono-tag,
:root[dir="rtl"] .stage-formula-sub,
:root[dir="rtl"] .sayr-beat-pill {
  direction: ltr;
  unicode-bidi: isolate;
}

.sayr-lang-tile {
  cursor: default;
}

.sayr-lang-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.sayr-lang-pills .btn-mini {
  padding: 2px 6px;
  font-size: 11px;
}

.sayr-setlist-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
}

.sayr-setlist-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
}

.sayr-setlist-row.is-active {
  border-color: var(--accent-gold);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent-gold) 35%, transparent);
}

.sayr-setlist-pick {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  background: transparent;
  border: 0;
  color: var(--text-primary);
  cursor: pointer;
  text-align: start;
  padding: 0;
}

.sayr-retune-pill,
.sayr-retune-banner {
  font-size: 11px;
  font-weight: 700;
  color: var(--status-warn);
  background: color-mix(in srgb, var(--status-warn) 14%, var(--bg-control));
  border: 1px solid var(--status-warn);
  border-radius: 999px;
  padding: 2px 8px;
}

.sayr-retune-banner {
  border-radius: 8px;
  padding: 6px 10px;
  margin-bottom: 8px;
}

.sayr-history-card {
  margin-bottom: 12px;
}

.sayr-history-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sayr-history-svg {
  width: 100%;
  max-width: 420px;
  height: 64px;
  display: block;
}

.sayr-history-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
`;
      planWrite(relPath, src, 'PATCH');
    }
  }
}

// =========================================================================
// 12. ATUALIZAR: package.json, sw.js, README.md, CHANGELOG.md, deploy.yml
// =========================================================================
{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.version = '9.3.0';
    pkg.description =
      'Sayr FretLab — Modal & Microtonal Guitar Lab by Sayr Audio Labs (v9.3.0: 6 Languages RTL, 16 Abstract Themes × 4 Architectures, 360° Astrolabe, EDO Lab, Zahfa/Hazza, Stage Setlist & .sayrpack)';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v9.3.0';");
    src = patchOnce(relPath, src, {
      label: 'add Phase 4 assets to sw.js CORE_ASSETS',
      marker: "'./js/core/i18nLocales.js'",
      anchor: "  './js/views/edoLabView.js',",
      replacement:
        "  './js/views/edoLabView.js',\n" +
        "  './js/core/i18nLocales.js',\n" +
        "  './js/core/studyProgressLog.js',\n" +
        "  './js/core/listenAndSee.js',\n" +
        "  './js/views/stageSetlistView.js',"
    });
    planWrite(relPath, src, 'PATCH');
  }
}

planWrite(
  'README.md',
  `# Sayr FretLab — Modal & Microtonal Guitar Lab (Sayr Audio Labs) · v9.3.0

**Sayr FretLab** *(anteriormente String Atlas)* é o laboratório PWA **offline-first** da **Sayr Audio Labs** para guitarra elétrica de **6, 7 e 8 cordas**, focado em experimentação **modal, microtonal (24-TET, 53-TET, EDOs & Scala \`.scl\`), óptica polar 360°, expressão contínua (*Zahfa/Hazza*), harmonia não-tercial, escuta ao vivo YIN e luthieria física** — 100% em Vanilla JavaScript (ES Modules), HTML5, CSS3 e Web Audio API, sem frameworks nem etapas de build.

> **Ecossistema Sayr Audio Labs:** interoperável via links compactos \`#s=...\` (retrocompatível com \`#sa=...\`) e pacotes portáteis **\`.sayrpack\` (\`sayrpack/v1\`)** com o [Oud Visualizer](https://thiago-rss.github.io/app-oud-visualizer/) e o [Sayr Melograph & Intonation Lab](https://thiago-rss.github.io/app-sayr-melograph/).

## Pilares do Estúdio (v9.3.0)

| Pilar | Recursos |
| :--- | :--- |
| **Estética Abstrata Sayr** | **16 Temas Estéticos WCAG AA/AAA** (8 Escuros + 8 Claros) × **16 Formas Artísticas SVG** × **4 Arquiteturas de Forma** (\`Fluido\`, \`Facetado\`, \`Editorial\`, \`Monolito\`) com braço arquitetônico abstrato. |
| **6 Idiomas & Blindagem RTL** | **Português, English, Español, Français, العربية (RTL) e Türkçe** com proteção \`dir="ltr"\` em braço SVG, pauta, tablatura, estrobo e fórmulas. |
| **Óptica & Xenharmonia** | **Astrolábio Microtonal 360°** (anel comparativo \`24-TET vs 53-TET / Scala\` + **Modo Bicorde** com razão justa e batimento em Hz), **Laboratório EDO & Razões** (\`12/17/19/22/24/31/41/53-EDO\` + frações livres → \`.scl\`), 74 escalas e 39 afinações. |
| **Expressão & Áudio Físico** | Motor **Karplus-Strong** com *3-band cabinet tone stack* e reverb estéreo, **Zahfa Magnético** (±21¢ *smoothstep*) + **Hazza (LFO)** no braço SVG, **YIN (34–1480 Hz)** com Estrobo ±4¢, Micro-Bend +50¢ e **Medidor de Batimento (Hz)**. |
| **Palco, Pedagogia & Luthieria** | Simulador **Ouvir & Ver**, **Histórico de Evolução**, **Setlist de Palco** com alerta de troca física de afinação e pedal Bluetooth (\`PageDown\`/\`PageUp\`), **40 lições/dossiês**, 39 termos no Glossário e **Calculadora Física de Tensão A/B** (Multi-Scale e Truss Rod). |
| **Exportação & Segurança** | PNG 2×/SVG, MIDI 24-TET (\`.mid\`), MusicXML 4.0 (tablatura 6/7/8c), \`.scl\`, Tab ASCII, **\`.sayrpack\`**, CSP estrita e \`securityGuard.js\`. |

## Execução Local & QA Automatizado

\`\`\`bash
# 1. Auditoria integral (sintaxe, WCAG AA/AAA, 6 idiomas, DSP YIN, Scala, EDO, Astrolábio, Setlist, CSP)
npm run test:integrity

# 2. Bateria completa (Integridade + Smoke E2E no Chrome Headless)
npm run test:all

# 3. Servidor local (libera Mic / Interface DI em localhost)
npm run serve
\`\`\`

Abra \`http://localhost:8080\` no navegador.

## Licença

Distribuído sob licença **MIT** (\`LICENSE\`).
`,
  'ATUALIZAR'
);

{
  const relPath = 'CHANGELOG.md';
  const cur = readText(relPath, false);
  const v9Header = '## [9.3.0] — Sayr FretLab (Sayr Audio Labs)';
  if (!cur.includes(v9Header)) {
    const entry = `${v9Header}

### Adicionado & Refatorado (v9.0.0 → v9.3.0)
- **v9.3.0 — Global, Palco & Release:** suporte a **6 idiomas (\`PT / EN / ES / FR / AR-RTL / TR\`)** com blindagem \`dir="ltr"\` no braço/pauta/estrobo; Simulador **Ouvir & Ver** no palco; **Histórico de Evolução de Estudo** (sparkline SVG); **Setlist de Palco** com alerta de troca física de afinação e pedal Bluetooth (\`PageDown\`/\`PageUp\`).
- **v9.2.0 — Óptica, Xenharmonia & Expressão:** **Astrolábio Microtonal 360°** com anel comparativo 53-TET/Scala e **Modo Bicorde**; **Laboratório Experimental EDO & Razões → \`.scl\`**; **Medidor de Batimento Acústico (Hz)** + razão justa no HUD; **Zahfa Magnético + Hazza (LFO)** contínuos no braço SVG.
- **v9.1.0 — Estética Abstrata Sayr:** migração definitiva dos temas realistas para **16 Temas Abstratos WCAG AA/AAA (8 Escuros + 8 Claros) × 16 Formas Artísticas SVG × 4 Arquiteturas (\`data-shape\`)** com braço arquitetônico abstrato.
- **v9.0.0 — Identidade Sayr FretLab & Segurança:** renomeação completa para **Sayr FretLab** (com migração transparente de \`localStorage\`), CSP estrita, \`securityGuard.js\`, pacotes portáteis **\`.sayrpack\` (\`sayrpack/v1\`)**, links **\`#s=...\`** (retrocompatíveis com \`#sa=...\`), pontes para *Sayr Melograph* e *Oud Visualizer*, e suíte **Chrome Headless E2E (\`scripts/smoke-browser.mjs\`)**.

---

`;
    planWrite(relPath, entry + cur, 'ATUALIZAR');
  }
}

{
  const wfPath = '.github/workflows/deploy.yml';
  const wfSrc = readText(wfPath, false);
  if (wfSrc && wfSrc.includes('String Atlas')) {
    planWrite(wfPath, wfSrc.split('String Atlas').join('Sayr FretLab'), 'PATCH');
  }
}

// =========================================================================
// 13. PATCH: scripts/check.mjs (Seção 5o — 6 Idiomas RTL, Setlist, History, Listen&See)
// =========================================================================
{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'imports Phase 4 modules in check.mjs',
      marker: "from '../js/core/i18nLocales.js'",
      anchor: "import { centsToPolarAngle, computeAstrolabeNodes } from '../js/views/polarAstrolabeView.js';",
      replacement:
        "import { centsToPolarAngle, computeAstrolabeNodes } from '../js/views/polarAstrolabeView.js';\n" +
        "import { CORE_LOCALES, isRtlLang, normalizeLang, SUPPORTED_LANGS } from '../js/core/i18nLocales.js';\n" +
        "import { t as i18nT } from '../js/core/i18n.js';\n" +
        "import { buildEvolutionSparklineSvg } from '../js/core/studyProgressLog.js';\n" +
        "import { detectTuningChangeAlert } from '../js/views/stageSetlistView.js';"
    });

    src = patchOnce(relPath, src, {
      label: 'add Phase 4 modules to jsFiles in check.mjs',
      marker: "'js/core/i18nLocales.js'",
      anchor: "  'js/views/edoLabView.js',",
      replacement:
        "  'js/views/edoLabView.js',\n" +
        "  'js/core/i18nLocales.js',\n" +
        "  'js/core/studyProgressLog.js',\n" +
        "  'js/core/listenAndSee.js',\n" +
        "  'js/views/stageSetlistView.js',"
    });

    src = patchOnce(relPath, src, {
      label: 'Section 5o Phase 4 unit tests in check.mjs',
      marker: '5o. Unit-test Phase 4 v9.3',
      anchor: '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk',
      replacement:
        "// 5o. Unit-test Phase 4 v9.3 (6 Languages 100% Parity & RTL, Evolution Sparkline & Stage Setlist Alert)\n" +
        "if (SUPPORTED_LANGS.length !== 6) fail(`Expected 6 supported languages, got ${SUPPORTED_LANGS.length}`);\n" +
        "const baseKeys = Object.keys(CORE_LOCALES.pt).sort();\n" +
        "for (const lc of SUPPORTED_LANGS) {\n" +
        "  const keys = Object.keys(CORE_LOCALES[lc] || {}).sort();\n" +
        "  if (JSON.stringify(keys) !== JSON.stringify(baseKeys)) fail(`i18n parity mismatch in locale: ${lc}`);\n" +
        "}\n" +
        "if (!isRtlLang('ar') || isRtlLang('pt') || normalizeLang('tr-TR') !== 'tr') fail('RTL/normalizeLang check failed');\n" +
        "if (!i18nT('ar', 'headerMenuBtn') || !i18nT('tr', 'setlistTitle') || !i18nT('es', 'listenSeeBtn') || !i18nT('fr', 'historyTitle')) {\n" +
        "  fail('i18n t() lookup failed across 6 languages');\n" +
        "}\n" +
        "const sparkSvg = buildEvolutionSparklineSvg([{ scorePct: 70, scaleName: 'Bayati' }, { scorePct: 92, scaleName: 'Rast' }]);\n" +
        "if (!sparkSvg.includes('<polyline') || !sparkSvg.includes('dir=\"ltr\"')) fail('Evolution sparkline SVG failed');\n" +
        "const retuneYes = detectTuningChangeAlert('standard', { tuningId: '8_drop_e', tuningShort: '8c Drop E' });\n" +
        "const retuneNo = detectTuningChangeAlert('standard', { tuningId: 'standard', tuningShort: 'E Std' });\n" +
        "if (!retuneYes.needed || retuneNo.needed) fail('Stage Setlist tuning-change detector mismatch');\n" +
        "ok(`Unit-tested Phase 4 v9.3 (6 Languages × ${baseKeys.length} core keys parity, Arabic RTL, Evolution Sparkline & Stage Setlist)`);\n\n" +
        '// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk'
    });

    src = patchOnce(relPath, src, {
      label: 'update check.mjs v9.3 final message',
      marker: 'All Sayr FretLab v9.3 integrity checks passed.',
      anchor: "console.log('\\nAll Sayr FretLab v9.2 integrity checks passed.');",
      replacement: "console.log('\\nAll Sayr FretLab v9.3 integrity checks passed.');"
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 14. PATCH: scripts/smoke-browser.mjs (Step 2D: 6 Idiomas RTL, Ouvir & Ver, Setlist + Pedal)
// =========================================================================
{
  const relPath = 'scripts/smoke-browser.mjs';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'add Step 2D Phase 4 E2E in smoke-browser.mjs',
      marker: 'phase4Flow.rtlDir',
      anchor: '    // 3. Command Palette (Cmd+K) & Esc',
      replacement:
        "    // 2D. Phase 4 v9.3 E2E: 6 Languages + Arabic RTL Shield, Listen & See, Stage Setlist + BT Pedal\n" +
        "    const phase4Flow = await cdp.evalJs(`(async () => {\n" +
        "      const wait = (ms) => new Promise((r) => setTimeout(r, ms));\n" +
        "      // 1) Listen & See toggle\n" +
        "      const lsBtn = document.getElementById('btnListenAndSee');\n" +
        "      lsBtn?.click();\n" +
        "      await wait(120);\n" +
        "      const lsActive = lsBtn?.getAttribute('aria-pressed') === 'true';\n" +
        "      lsBtn?.click();\n" +
        "      await wait(80);\n" +
        "      // 2) Switch to Arabic RTL via Options Menu and verify LTR fretboard shield\n" +
        "      document.getElementById('btnHeaderMenu')?.click();\n" +
        "      await wait(160);\n" +
        "      const langCount = document.querySelectorAll('#headerMenuDrawer button[data-hm-lang]').length;\n" +
        "      document.querySelector('#headerMenuDrawer button[data-hm-lang=\"ar\"]')?.click();\n" +
        "      await wait(140);\n" +
        "      const rtlDir = document.documentElement.dir;\n" +
        "      const fbDir = document.getElementById('fretboardContainer')?.getAttribute('dir');\n" +
        "      // Restore PT\n" +
        "      document.querySelector('#headerMenuDrawer button[data-hm-lang=\"pt\"]')?.click();\n" +
        "      await wait(120);\n" +
        "      // 3) Open Stage Setlist, add track & test Bluetooth PageDown pedal\n" +
        "      document.getElementById('btnOpenSetlistMenu')?.click();\n" +
        "      await wait(160);\n" +
        "      document.getElementById('btnSetlistAdd')?.click();\n" +
        "      await wait(100);\n" +
        "      const setlistRows = document.querySelectorAll('#setlistDrawer .sayr-setlist-row').length;\n" +
        "      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));\n" +
        "      await wait(100);\n" +
        "      document.querySelector('#setlistDrawer button[data-sl-act=\"close\"]')?.click();\n" +
        "      await wait(80);\n" +
        "      return { lsActive, langCount, rtlDir, fbDir, restoredDir: document.documentElement.dir, setlistRows };\n" +
        "    })()`);\n" +
        "    assert.equal(phase4Flow.lsActive, true, 'Listen & See falhou: ' + JSON.stringify(phase4Flow));\n" +
        "    assert.equal(phase4Flow.langCount, 6, 'Esperados 6 botões de idioma: ' + JSON.stringify(phase4Flow));\n" +
        "    assert.equal(phase4Flow.rtlDir, 'rtl', 'Árabe deve ativar dir=rtl: ' + JSON.stringify(phase4Flow));\n" +
        "    assert.equal(phase4Flow.fbDir, 'ltr', 'Braço SVG deve manter blindagem dir=ltr em RTL: ' + JSON.stringify(phase4Flow));\n" +
        "    assert.equal(phase4Flow.restoredDir, 'ltr', 'PT deve restaurar dir=ltr');\n" +
        "    assert.ok(phase4Flow.setlistRows >= 1, 'Setlist deve adicionar faixa atual: ' + JSON.stringify(phase4Flow));\n" +
        "    console.log('[OK] Fase 4 v9.3: 6 Idiomas + Árabe RTL (braço LTR), Ouvir & Ver e Setlist + Pedal PageDown validados');\n\n" +
        '    // 3. Command Palette (Cmd+K) & Esc'
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da Fase 4 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando Fase 4 — Sayr FretLab v9.3.0 (6 Idiomas RTL, Ouvir & Ver, Histórico, Setlist & Release Kit)...\n');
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

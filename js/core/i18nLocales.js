// @ts-check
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
    subtitle: 'Modal & Microtonal Guitar Studio',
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
    subtitle: 'Modal & Microtonal Guitar Studio',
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
    subtitle: 'Laboratorio Modal y Microtonal de Guitarra',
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
    subtitle: 'Studio Guitare Modale & Microtonale',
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
    subtitle: 'Modal ve Mikrotonal Gitar Stüdyosu',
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

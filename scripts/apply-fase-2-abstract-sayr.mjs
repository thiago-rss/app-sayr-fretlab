#!/usr/bin/env node
// @ts-check
/**
 * Fase 2 (v9.1.0) — Estética Abstrata Sayr para o Sayr FretLab
 * - 16 Temas Abstratos WCAG AA/AAA (8 Escuros + 8 Claros) × 16 Formas Artísticas
 * - 4 Arquiteturas de Forma (data-shape: fluid | faceted | editorial | monolith)
 * - Mapeamento automático 1:1 das variáveis CSS legadas + tokens Sayr Audio Labs
 * - Braço SVG 100% abstrato/geométrico + auditoria WCAG e teste E2E em Chrome Headless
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

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    preflightErrors.push(`Arquivo ausente: ${relPath}`);
    return '';
  }
  return fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
}

function planWrite(relPath, content, action = 'ATUALIZAR') {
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
// 1. OS 16 TEMAS ABSTRATOS WCAG AA/AAA × 16 FORMAS ARTÍSTICAS (SAYR)
// =========================================================================
const ABSTRACT_THEMES = [
  // --- 8 ESCUROS ---
  {
    id: 'damascus_oud', namePt: 'Damasco · Octagrama', nameEn: 'Damascus · Octagram', scheme: 'dark',
    motifId: 'sadaf_octagram', material: 'obsidian', shape: 'fluid',
    eraPt: 'Geometria Escura', eraEn: 'Dark Geometry',
    ornamentTagPt: 'Octagrama · Fluido', ornamentTagEn: 'Octagram · Fluid',
    descPt: 'Campo abstrato âmbar-marfim com octagrama geométrico e contraste sereno.',
    descEn: 'Abstract amber-ivory field with geometric octagram and serene contrast.',
    fontPreview: '"Cinzel", Georgia, serif',
    bgPrimary: '#120d09', bgPanel: '#1c140e', bgElevated: '#251b13', bgControl: '#302318',
    textPrimary: '#f7efe2', textMuted: '#ccbba6',
    accentGold: '#ebb95e', accentMicro: '#d6a3f0', accentCompare: '#6ec6ff',
    ambientA: '#d98a2b', ambientB: '#7a3e8c',
    statusOk: '#5cd69a', statusWarn: '#f0a94d', statusDanger: '#f07575',
    borderSubtle: 'rgba(247, 232, 208, 0.14)', borderStrong: 'rgba(235, 185, 94, 0.36)',
    inlayStyle: 'armorial_sun', nodeShape: 'jewel'
  },
  {
    id: 'cairo_night', namePt: 'Cairo · Shamsa', nameEn: 'Cairo · Shamsa', scheme: 'dark',
    motifId: 'cairo_shamsa', material: 'lacquer', shape: 'fluid',
    eraPt: 'Índigo Noturno', eraEn: 'Nocturne Indigo',
    ornamentTagPt: 'Shamsa · Fluido', ornamentTagEn: 'Shamsa · Fluid',
    descPt: 'Azul abissal abstrato com irradiação solar dourada e linhas ciano.',
    descEn: 'Abstract abyssal blue with golden solar radiation and cyan lines.',
    fontPreview: '"Space Grotesk", sans-serif',
    bgPrimary: '#08111d', bgPanel: '#0f1c2e', bgElevated: '#16273f', bgControl: '#1e3352',
    textPrimary: '#f0f6ff', textMuted: '#a8bdd9',
    accentGold: '#f5c656', accentMicro: '#e09be8', accentCompare: '#5ee2ff',
    ambientA: '#1a5cc4', ambientB: '#d49a2a',
    statusOk: '#54dfa0', statusWarn: '#f2b054', statusDanger: '#f27979',
    borderSubtle: 'rgba(216, 234, 255, 0.14)', borderStrong: 'rgba(245, 198, 86, 0.36)',
    inlayStyle: 'doom_monolith', nodeShape: 'brass_ring'
  },
  {
    id: 'istanbul_ebony', namePt: 'Istambul · Tulipa', nameEn: 'Istanbul · Tulip', scheme: 'dark',
    motifId: 'istanbul_tulip', material: 'lacquer', shape: 'editorial',
    eraPt: 'Carmesim Editorial', eraEn: 'Editorial Crimson',
    ornamentTagPt: 'Tulipa · Editorial', ornamentTagEn: 'Tulip · Editorial',
    descPt: 'Superfície carmesim profunda com tipografia editorial e acentos dourados.',
    descEn: 'Deep crimson abstract surface with editorial typography and gold accents.',
    fontPreview: '"Cormorant Garamond", Georgia, serif',
    bgPrimary: '#17090e', bgPanel: '#240f17', bgElevated: '#311520', bgControl: '#3f1c2a',
    textPrimary: '#faf0f3', textMuted: '#d9b2be',
    accentGold: '#f2be63', accentMicro: '#f59ec4', accentCompare: '#6fd0ff',
    ambientA: '#b52248', ambientB: '#d99636',
    statusOk: '#5ed99f', statusWarn: '#f2ac52', statusDanger: '#ff7a8a',
    borderSubtle: 'rgba(250, 224, 234, 0.15)', borderStrong: 'rgba(242, 190, 99, 0.36)',
    inlayStyle: 'archtop_split_block', nodeShape: 'bloom'
  },
  {
    id: 'baghdad_cedar', namePt: 'Bagdá · Astrolábio', nameEn: 'Baghdad · Astrolabe', scheme: 'dark',
    motifId: 'baghdad_astrolabe', material: 'stone', shape: 'faceted',
    eraPt: 'Bronze Facetado', eraEn: 'Faceted Bronze',
    ornamentTagPt: 'Astrolábio · Facetado', ornamentTagEn: 'Astrolabe · Faceted',
    descPt: 'Cobre abstrato e turquesa astronômica em geometria chanfrada de precisão.',
    descEn: 'Abstract copper and astronomical turquoise in precision faceted geometry.',
    fontPreview: '"Chakra Petch", sans-serif',
    bgPrimary: '#160e08', bgPanel: '#22160d', bgElevated: '#2d1e12', bgControl: '#3a2718',
    textPrimary: '#faf0e6', textMuted: '#d6bca4',
    accentGold: '#f5ae52', accentMicro: '#e699b8', accentCompare: '#6ec9e8',
    ambientA: '#bf5c1d', ambientB: '#2b7e8c',
    statusOk: '#62d99b', statusWarn: '#f2a84b', statusDanger: '#f2776f',
    borderSubtle: 'rgba(250, 230, 212, 0.15)', borderStrong: 'rgba(245, 174, 82, 0.36)',
    inlayStyle: 'avant_crosshair', nodeShape: 'hex'
  },
  {
    id: 'isfahan_lapis', namePt: 'Isfahan · Girih', nameEn: 'Isfahan · Girih', scheme: 'dark',
    motifId: 'isfahan_girih', material: 'ceramic', shape: 'faceted',
    eraPt: 'Lápis Geométrico', eraEn: 'Geometric Lapis',
    ornamentTagPt: 'Girih · Facetado', ornamentTagEn: 'Girih · Faceted',
    descPt: 'Lápis-lazúli fosco com malha girih de doze pontas e brilho turquesa.',
    descEn: 'Matte lapis lazuli with twelve-fold girih tessellation and turquoise glow.',
    fontPreview: '"Syne", sans-serif',
    bgPrimary: '#071129', bgPanel: '#0d1c40', bgElevated: '#132757', bgControl: '#1a3470',
    textPrimary: '#eef4ff', textMuted: '#adc2eb',
    accentGold: '#f5cb5c', accentMicro: '#c9a8ff', accentCompare: '#4be8e0',
    ambientA: '#1c52db', ambientB: '#0eb8b2',
    statusOk: '#5ce3a7', statusWarn: '#f5b65b', statusDanger: '#f57c84',
    borderSubtle: 'rgba(210, 230, 255, 0.16)', borderStrong: 'rgba(75, 232, 224, 0.36)',
    inlayStyle: 'armorial_sun', nodeShape: 'hex'
  },
  {
    id: 'aleppo_obsidian', namePt: 'Alepo · Hexagrama', nameEn: 'Aleppo · Hexagram', scheme: 'dark',
    motifId: 'aleppo_hexagram', material: 'stone', shape: 'faceted',
    eraPt: 'Basalto Estrutural', eraEn: 'Structural Basalt',
    ornamentTagPt: 'Hexagrama · Facetado', ornamentTagEn: 'Hexagram · Faceted',
    descPt: 'Basalto grafite minimalista com hexagrama metálico e leitura cirúrgica.',
    descEn: 'Minimalist graphite basalt with metallic hexagram and surgical legibility.',
    fontPreview: '"JetBrains Mono", monospace',
    bgPrimary: '#0c1013', bgPanel: '#151b20', bgElevated: '#1e262d', bgControl: '#28323b',
    textPrimary: '#f2f6f9', textMuted: '#b3c2cc',
    accentGold: '#e6c273', accentMicro: '#bfa8f5', accentCompare: '#73d2ff',
    ambientA: '#426680', ambientB: '#a68849',
    statusOk: '#5ad99e', statusWarn: '#f0ae54', statusDanger: '#f07878',
    borderSubtle: 'rgba(226, 238, 246, 0.14)', borderStrong: 'rgba(230, 194, 115, 0.34)',
    inlayStyle: 'offset_block', nodeShape: 'hex'
  },
  {
    id: 'chiaroscuro', namePt: 'Chiaroscuro · Abertura', nameEn: 'Chiaroscuro · Aperture', scheme: 'dark',
    motifId: 'chiaroscuro_aperture', material: 'obsidian', shape: 'monolith',
    eraPt: 'Monolito Puro', eraEn: 'Pure Monolith',
    ornamentTagPt: 'Abertura · Monolito', ornamentTagEn: 'Aperture · Monolith',
    descPt: 'Preto absoluto de osciloscópio com alto contraste AAA e geometria silenciosa.',
    descEn: 'Absolute oscilloscope black with AAA contrast and silent geometry.',
    fontPreview: '"Space Mono", monospace',
    bgPrimary: '#050505', bgPanel: '#0f0f0f', bgElevated: '#181818', bgControl: '#232323',
    textPrimary: '#fcfcfc', textMuted: '#bebebe',
    accentGold: '#f7d070', accentMicro: '#e0b0ff', accentCompare: '#78caff',
    ambientA: '#947324', ambientB: '#3a3a3a',
    statusOk: '#60e0a0', statusWarn: '#f5b759', statusDanger: '#f77c7c',
    borderSubtle: 'rgba(255, 255, 255, 0.14)', borderStrong: 'rgba(247, 208, 112, 0.38)',
    inlayStyle: 'avant_crosshair', nodeShape: 'bauhaus'
  },
  {
    id: 'samarqand_teal', namePt: 'Samarqand · Mosaico', nameEn: 'Samarqand · Mosaic', scheme: 'dark',
    motifId: 'samarqand_mosaic', material: 'ceramic', shape: 'fluid',
    eraPt: 'Turquesa Cerâmica', eraEn: 'Ceramic Turquoise',
    ornamentTagPt: 'Mosaico · Fluido', ornamentTagEn: 'Mosaic · Fluid',
    descPt: 'Turquesa mineral profunda com estrela de oito pontas e ouro suave.',
    descEn: 'Deep mineral turquoise with eight-pointed star and soft gold.',
    fontPreview: '"Plus Jakarta Sans", sans-serif',
    bgPrimary: '#05171a', bgPanel: '#0a2529', bgElevated: '#103338', bgControl: '#164249',
    textPrimary: '#ebfaf9', textMuted: '#a1cfcc',
    accentGold: '#f5c663', accentMicro: '#d9a6f5', accentCompare: '#5ee8ff',
    ambientA: '#0e9494', ambientB: '#cc922d',
    statusOk: '#5ee3a6', statusWarn: '#f2b257', statusDanger: '#f27c7c',
    borderSubtle: 'rgba(210, 248, 246, 0.16)', borderStrong: 'rgba(94, 232, 255, 0.36)',
    inlayStyle: 'armorial_sun', nodeShape: 'ceramic'
  },

  // --- 8 CLAROS ---
  {
    id: 'fez_ivory', namePt: 'Fez · Zellige', nameEn: 'Fez · Zellige', scheme: 'light',
    motifId: 'fez_zellige', material: 'ceramic', shape: 'fluid',
    eraPt: 'Marfim Mineral', eraEn: 'Mineral Ivory',
    ornamentTagPt: 'Zellige · Fluido', ornamentTagEn: 'Zellige · Fluid',
    descPt: 'Marfim luminoso abstrato com geometria zellige ocre e azul cobalto.',
    descEn: 'Luminous abstract ivory with ochre and cobalt zellige geometry.',
    fontPreview: '"Fraunces", Georgia, serif',
    bgPrimary: '#f7f1e6', bgPanel: '#ede4d5', bgElevated: '#fdfaf4', bgControl: '#e0d5c1',
    textPrimary: '#1c140e', textMuted: '#544638',
    accentGold: '#854e05', accentMicro: '#6b2896', accentCompare: '#0c5594',
    ambientA: '#cc8b2e', ambientB: '#1e68ad',
    statusOk: '#106b43', statusWarn: '#8c4d06', statusDanger: '#a82020',
    borderSubtle: 'rgba(28, 20, 14, 0.14)', borderStrong: 'rgba(133, 78, 5, 0.38)',
    inlayStyle: 'armorial_sun', nodeShape: 'ceramic'
  },
  {
    id: 'tezhip_parchment', namePt: 'Tezhip · Iluminura', nameEn: 'Tezhip · Illumination', scheme: 'light',
    motifId: 'tezhip_shamsa', material: 'vellum', shape: 'editorial',
    eraPt: 'Pergaminho Claro', eraEn: 'Archival Vellum',
    ornamentTagPt: 'Shamsa · Editorial', ornamentTagEn: 'Shamsa · Editorial',
    descPt: 'Pergaminho claro com rosácea editorial e contraste profundo para estudo.',
    descEn: 'Light archival parchment with editorial rosette and deep study contrast.',
    fontPreview: '"Playfair Display", Georgia, serif',
    bgPrimary: '#f6ecd8', bgPanel: '#ebe0c6', bgElevated: '#fcf6e9', bgControl: '#dfd0af',
    textPrimary: '#211509', textMuted: '#59452d',
    accentGold: '#874804', accentMicro: '#78227a', accentCompare: '#0f548c',
    ambientA: '#cc801d', ambientB: '#a12d44',
    statusOk: '#126940', statusWarn: '#874805', statusDanger: '#a61f24',
    borderSubtle: 'rgba(33, 21, 9, 0.15)', borderStrong: 'rgba(135, 72, 4, 0.40)',
    inlayStyle: 'doom_monolith', nodeShape: 'hanko'
  },
  {
    id: 'kufic_linen', namePt: 'Kufic · Labirinto', nameEn: 'Kufic · Maze', scheme: 'light',
    motifId: 'kufic_maze', material: 'linen', shape: 'monolith',
    eraPt: 'Linho Suíço', eraEn: 'Swiss Linen',
    ornamentTagPt: 'Kufic · Monolito', ornamentTagEn: 'Kufic · Monolith',
    descPt: 'Grade ortogonal inspirada na caligrafia kúfica quadrada sobre linho frio.',
    descEn: 'Orthogonal grid inspired by square Kufic calligraphy over cool linen.',
    fontPreview: '"Work Sans", sans-serif',
    bgPrimary: '#f3f4f6', bgPanel: '#e6e9ef', bgElevated: '#ffffff', bgControl: '#d6dce6',
    textPrimary: '#11161f', textMuted: '#465061',
    accentGold: '#734a06', accentMicro: '#5d2b99', accentCompare: '#0b5591',
    ambientA: '#5a6e8c', ambientB: '#ab7d29',
    statusOk: '#116944', statusWarn: '#8a4a05', statusDanger: '#a82025',
    borderSubtle: 'rgba(17, 22, 31, 0.14)', borderStrong: 'rgba(17, 22, 31, 0.32)',
    inlayStyle: 'offset_block', nodeShape: 'bauhaus'
  },
  {
    id: 'andalus_sand', namePt: 'Andalus · Arco', nameEn: 'Andalus · Arch', scheme: 'light',
    motifId: 'andalus_arch', material: 'stone', shape: 'editorial',
    eraPt: 'Terracota Suave', eraEn: 'Soft Terracotta',
    ornamentTagPt: 'Arco · Editorial', ornamentTagEn: 'Arch · Editorial',
    descPt: 'Areia cálida e arco de ferradura abstrato em equilíbrio editorial.',
    descEn: 'Warm sand and abstract horseshoe arch in editorial balance.',
    fontPreview: '"Cormorant Garamond", Georgia, serif',
    bgPrimary: '#f8ede2', bgPanel: '#efe0d0', bgElevated: '#fff9f2', bgControl: '#e3cfba',
    textPrimary: '#24140c', textMuted: '#5c4334',
    accentGold: '#8f4207', accentMicro: '#7a2678', accentCompare: '#0f5885',
    ambientA: '#cf5d27', ambientB: '#bd8728',
    statusOk: '#14663f', statusWarn: '#8c4506', statusDanger: '#a32121',
    borderSubtle: 'rgba(36, 20, 12, 0.15)', borderStrong: 'rgba(143, 66, 7, 0.38)',
    inlayStyle: 'archtop_split_block', nodeShape: 'bloom'
  },
  {
    id: 'cordoba_stone', namePt: 'Córdoba · Nervura', nameEn: 'Cordoba · Ribs', scheme: 'light',
    motifId: 'cordoba_ribs', material: 'stone', shape: 'faceted',
    eraPt: 'Calcário Facetado', eraEn: 'Faceted Limestone',
    ornamentTagPt: 'Nervura · Facetado', ornamentTagEn: 'Ribs · Faceted',
    descPt: 'Pedra calcária neutra cortada por nervuras geométricas de cúpula.',
    descEn: 'Neutral limestone crossed by geometric dome ribs.',
    fontPreview: '"DM Sans", sans-serif',
    bgPrimary: '#f2efe9', bgPanel: '#e6e1d8', bgElevated: '#faf8f4', bgControl: '#d9d2c5',
    textPrimary: '#1c1814', textMuted: '#524a42',
    accentGold: '#7d4b08', accentMicro: '#6c2b8c', accentCompare: '#0f5387',
    ambientA: '#a33e29', ambientB: '#a38246',
    statusOk: '#146642', statusWarn: '#874906', statusDanger: '#a62121',
    borderSubtle: 'rgba(28, 24, 20, 0.15)', borderStrong: 'rgba(125, 75, 8, 0.36)',
    inlayStyle: 'avant_crosshair', nodeShape: 'hex'
  },
  {
    id: 'nile_papyrus', namePt: 'Nilo · Lótus', nameEn: 'Nile · Lotus', scheme: 'light',
    motifId: 'nile_lotus', material: 'vellum', shape: 'fluid',
    eraPt: 'Papiro Botânico', eraEn: 'Botanical Papyrus',
    ornamentTagPt: 'Lótus · Fluido', ornamentTagEn: 'Lotus · Fluid',
    descPt: 'Papiro verde-mineral sereno com pétalas geométricas e leitura leve.',
    descEn: 'Serene mineral-green papyrus with geometric petals and light legibility.',
    fontPreview: '"Shippori Mincho", serif',
    bgPrimary: '#eff5ed', bgPanel: '#e1ece0', bgElevated: '#f9fcf8', bgControl: '#d1e2cf',
    textPrimary: '#111f14', textMuted: '#3f5744',
    accentGold: '#6e4e05', accentMicro: '#652b8f', accentCompare: '#0d5985',
    ambientA: '#2b8a57', ambientB: '#ba9029',
    statusOk: '#10663d', statusWarn: '#854906', statusDanger: '#a32121',
    borderSubtle: 'rgba(17, 31, 20, 0.14)', borderStrong: 'rgba(16, 102, 61, 0.36)',
    inlayStyle: 'pearl_dot', nodeShape: 'ceramic'
  },
  {
    id: 'levant_marble', namePt: 'Levante · Ablaq', nameEn: 'Levant · Ablaq', scheme: 'light',
    motifId: 'levant_ablaq', material: 'stone', shape: 'monolith',
    eraPt: 'Mármore Ablaq', eraEn: 'Ablaq Marble',
    ornamentTagPt: 'Ablaq · Monolito', ornamentTagEn: 'Ablaq · Monolith',
    descPt: 'Mármore claro com alternância cromática ablaq e traço arquitetônico.',
    descEn: 'Light marble with ablaq chromatic alternation and architectural stroke.',
    fontPreview: '"Oswald", sans-serif',
    bgPrimary: '#f6f0f5', bgPanel: '#ebe2ea', bgElevated: '#fdfafd', bgControl: '#dfd2de',
    textPrimary: '#1f131f', textMuted: '#544254',
    accentGold: '#7d4a07', accentMicro: '#6e2294', accentCompare: '#11528c',
    ambientA: '#943e8f', ambientB: '#bd8131',
    statusOk: '#126641', statusWarn: '#874805', statusDanger: '#a32028',
    borderSubtle: 'rgba(31, 19, 31, 0.14)', borderStrong: 'rgba(110, 34, 148, 0.36)',
    inlayStyle: 'doom_monolith', nodeShape: 'hanko'
  },
  {
    id: 'bosphorus_day', namePt: 'Bósforo · Rosa dos Ventos', nameEn: 'Bosphorus · Compass', scheme: 'light',
    motifId: 'bosphorus_compass', material: 'ceramic', shape: 'faceted',
    eraPt: 'Bruma Marítima', eraEn: 'Maritime Mist',
    ornamentTagPt: 'Bússola · Facetado', ornamentTagEn: 'Compass · Faceted',
    descPt: 'Azul névoa claro com bússola náutica abstrata e facetas limpas.',
    descEn: 'Crisp mist blue with abstract nautical compass and clean facets.',
    fontPreview: '"Space Grotesk", sans-serif',
    bgPrimary: '#edf4f9', bgPanel: '#deeaf3', bgElevated: '#f8fbfe', bgControl: '#cddfed',
    textPrimary: '#0d1b26', textMuted: '#3d5366',
    accentGold: '#7a4b06', accentMicro: '#5f2a99', accentCompare: '#0a5394',
    ambientA: '#1b7dc2', ambientB: '#bd8724',
    statusOk: '#0f6642', statusWarn: '#874905', statusDanger: '#a61f26',
    borderSubtle: 'rgba(13, 27, 38, 0.14)', borderStrong: 'rgba(10, 83, 148, 0.36)',
    inlayStyle: 'avant_crosshair', nodeShape: 'brass_ring'
  }
].map((t) => ({
  ...t,
  themeColor: t.bgPrimary,
  fretboardHex: t.bgPanel,
  swatches: [t.bgPrimary, t.bgElevated, t.accentGold, t.accentCompare, t.accentMicro],
  // Campo abstrato de escala para fretboardView.js (zero madeira/realismo)
  fretboard: {
    woodStops: [t.bgElevated, t.bgPanel, t.bgPrimary],
    bindingColor: t.borderStrong,
    inlayStyle: t.inlayStyle,
    inlayFill: t.accentGold,
    inlayStroke: t.accentCompare,
    nodeShape: t.nodeShape
  }
}));

// Auditoria matemática WCAG AA/AAA ainda no pre-flight
{
  const lum = (hex) => {
    const h = hex.replace(/^#/, '');
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const th of ABSTRACT_THEMES) {
    if (ratio(th.textPrimary, th.bgPrimary) < 7.0) preflightErrors.push(`${th.id}: textPrimary/bgPrimary < 7.0`);
    if (ratio(th.textPrimary, th.bgControl) < 7.0) preflightErrors.push(`${th.id}: textPrimary/bgControl < 7.0`);
    if (ratio(th.textMuted, th.bgPanel) < 4.5) preflightErrors.push(`${th.id}: textMuted/bgPanel < 4.5`);
    if (ratio(th.accentGold, th.bgPanel) < 4.5) preflightErrors.push(`${th.id}: accentGold/bgPanel < 4.5`);
  }
}

// =========================================================================
// 2. INSPEÇÃO DINÂMICA DAS VARIÁVEIS CSS LEGADAS EM styles/themes.css
// =========================================================================
const currentThemesCss = readText('styles/themes.css');
const laylBlockMatch = currentThemesCss.match(/\[data-theme="layl"\][^{]*\{([\s\S]*?)\}/);
const discoveredLegacyVars = new Set();
if (laylBlockMatch) {
  for (const m of laylBlockMatch[1].matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
    discoveredLegacyVars.add(m[1]);
  }
}

function buildCssVarsForTheme(t) {
  const isLight = t.scheme === 'light';
  const map = {
    // Tokens canônicos Sayr Audio Labs
    '--bg-primary': t.bgPrimary,
    '--bg-stage': t.bgPrimary,
    '--bg-panel': t.bgPanel,
    '--bg-elevated': t.bgElevated,
    '--bg-control': t.bgControl,
    '--text-primary': t.textPrimary,
    '--text-muted': t.textMuted,
    '--accent-gold': t.accentGold,
    '--accent-micro': t.accentMicro,
    '--accent-compare': t.accentCompare,
    '--ambient-1': t.ambientA,
    '--ambient-2': t.ambientB,
    '--status-ok': t.statusOk,
    '--status-warn': t.statusWarn,
    '--status-danger': t.statusDanger,
    '--border-subtle': t.borderSubtle,
    '--border-strong': t.borderStrong,

    // Aliases legados do FretLab / String Atlas (styles/main.css)
    '--bg': t.bgPrimary,
    '--bg-0': t.bgPrimary,
    '--bg-1': t.bgPanel,
    '--bg-2': t.bgElevated,
    '--bg-deep': t.bgPrimary,
    '--bg-grad': `radial-gradient(ellipse 70% 52% at 14% 12%, color-mix(in srgb, ${t.ambientA} 18%, transparent), transparent 72%), radial-gradient(ellipse 64% 56% at 88% 84%, color-mix(in srgb, ${t.ambientB} 15%, transparent), transparent 72%), ${t.bgPrimary}`,
    '--surface': t.bgPanel,
    '--surface-2': t.bgElevated,
    '--surface-3': t.bgControl,
    '--panel': `color-mix(in srgb, ${t.bgPanel} ${isLight ? '88%' : '82%'}, ${t.ambientA} ${isLight ? '4%' : '8%'})`,
    '--panel-2': t.bgElevated,
    '--panel-alt': t.bgElevated,
    '--panel-solid': t.bgPanel,
    '--card': t.bgElevated,
    '--card-bg': t.bgElevated,
    '--control-bg': t.bgControl,
    '--input-bg': t.bgControl,
    '--ink': t.textPrimary,
    '--text': t.textPrimary,
    '--text-main': t.textPrimary,
    '--text-dim': t.textMuted,
    '--muted': t.textMuted,
    '--border': t.borderSubtle,
    '--line': t.borderSubtle,
    '--accent': t.accentGold,
    '--accent-root': t.accentGold,
    '--accent-scale': t.accentCompare,
    '--accent-char': t.statusOk,
    '--accent-teal': t.accentCompare,
    '--accent-2': t.accentMicro,
    '--accent-warn': t.statusWarn,
    '--accent-danger': t.statusDanger,
    '--ok': t.statusOk,
    '--warn': t.statusWarn,
    '--danger': t.statusDanger,
    '--string-color': isLight ? 'rgba(28, 20, 14, 0.36)' : 'rgba(247, 239, 226, 0.36)',
    '--fret-color': isLight ? 'rgba(28, 20, 14, 0.24)' : 'rgba(247, 239, 226, 0.24)',
    '--nut-color': t.accentGold,
    '--font-display': t.fontPreview,
    '--grain-opacity': isLight ? '0.024' : '0.032',
    '--panel-surface': isLight
      ? `linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.12) 100%)`
      : `linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.12) 100%)`,
    '--panel-inset-rim': isLight
      ? 'inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -1px 0 rgba(20,16,12,0.08)'
      : 'inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.28)',
    '--shadow': isLight ? '0 10px 26px rgba(24, 18, 12, 0.08)' : '0 14px 36px rgba(0, 0, 0, 0.42)'
  };

  // Garante cobertura de qualquer variável extra descoberta no bloco layl original
  for (const v of discoveredLegacyVars) {
    if (Object.prototype.hasOwnProperty.call(map, v)) continue;
    if (/root|gold|primary|warm/i.test(v)) map[v] = t.accentGold;
    else if (/micro|purple|magenta|bend/i.test(v)) map[v] = t.accentMicro;
    else if (/scale|teal|cyan|blue|info/i.test(v)) map[v] = t.accentCompare;
    else if (/ok|green|char|good|tune/i.test(v)) map[v] = t.statusOk;
    else if (/warn|amber/i.test(v)) map[v] = t.statusWarn;
    else if (/danger|err|red/i.test(v)) map[v] = t.statusDanger;
    else if (/muted|dim|sub/i.test(v)) map[v] = t.textMuted;
    else if (/text|ink|fg/i.test(v)) map[v] = t.textPrimary;
    else if (/border|line|stroke/i.test(v)) map[v] = t.borderSubtle;
    else if (/panel|card|surf|elev|well|chip/i.test(v)) map[v] = t.bgElevated;
    else if (/bg|stage|neck|fret/i.test(v)) map[v] = t.bgPanel;
  }

  return Object.entries(map)
    .map(([k, val]) => `  ${k}: ${val};`)
    .join('\n');
}

// =========================================================================
// 3. ATUALIZAR: js/core/themes.js
// =========================================================================
planWrite(
  'js/core/themes.js',
  `// @ts-check
/**
 * themes.js — 16 Temas Abstratos WCAG AA/AAA × 16 Formas Artísticas & 4 Arquiteturas (Sayr FretLab)
 */

export const ARCHITECTURES = Object.freeze([
  { id: 'fluid', labelPt: 'Fluido', labelEn: 'Fluid' },
  { id: 'faceted', labelPt: 'Facetado', labelEn: 'Faceted' },
  { id: 'editorial', labelPt: 'Editorial', labelEn: 'Editorial' },
  { id: 'monolith', labelPt: 'Monolito', labelEn: 'Monolith' }
]);

export const VALID_ARCHITECTURE_IDS = new Set(ARCHITECTURES.map((a) => a.id));

const LEGACY_THEME_MAP = Object.freeze({
  layl: 'damascus_oud',
  nahar: 'fez_ivory',
  analog70s: 'baghdad_cedar',
  doom: 'chiaroscuro',
  djent: 'aleppo_obsidian',
  avant: 'kufic_linen',
  brasilidade: 'andalus_sand',
  shoegaze: 'isfahan_lapis',
  kintsugi: 'tezhip_parchment',
  bluenote: 'cairo_night'
});

export const THEMES = Object.freeze(${JSON.stringify(ABSTRACT_THEMES, null, 2)});

export const VALID_THEME_IDS = new Set([
  ...THEMES.map((t) => t.id),
  ...Object.keys(LEGACY_THEME_MAP)
]);

export function resolveThemeId(id) {
  if (!id) return THEMES[0].id;
  if (THEMES.some((t) => t.id === id)) return id;
  if (Object.prototype.hasOwnProperty.call(LEGACY_THEME_MAP, id)) {
    return LEGACY_THEME_MAP[/** @type {keyof typeof LEGACY_THEME_MAP} */ (id)];
  }
  return THEMES[0].id;
}

export function getThemeById(id) {
  const resolved = resolveThemeId(id);
  return THEMES.find((t) => t.id === resolved) || THEMES[0];
}

export function applyThemeToDocument(id, shapeId = null) {
  const th = getThemeById(id);
  const arch = VALID_ARCHITECTURE_IDS.has(shapeId) ? shapeId : th.shape;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = th.id;
    document.documentElement.dataset.colorScheme = th.scheme;
    document.documentElement.dataset.motif = th.motifId;
    document.documentElement.dataset.material = th.material;
    document.documentElement.dataset.shape = arch;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', th.themeColor || th.bgPrimary);
  }
  return th;
}
`
);

// =========================================================================
// 4. ATUALIZAR: js/core/themeGraphics.js (16 Formas Artísticas Abstratas em SVG)
// =========================================================================
planWrite(
  'js/core/themeGraphics.js',
  `// @ts-check
/**
 * themeGraphics.js — 16 Formas Artísticas Abstratas em SVG (Sayr Audio Labs · CSP-Safe)
 */
import { getThemeById } from './themes.js';

function motifBodySvg(motifId) {
  switch (motifId) {
    case 'cairo_shamsa':
      return '<circle cx="60" cy="60" r="46"/><polygon points="60,10 71,42 104,36 81,60 104,84 71,78 60,110 49,78 16,84 39,60 16,36 49,42"/><circle cx="60" cy="60" r="14"/>';
    case 'istanbul_tulip':
      return '<ellipse cx="60" cy="60" rx="34" ry="48"/><path d="M60 18 C78 40 78 80 60 102 C42 80 42 40 60 18 Z"/><polygon points="60,38 78,60 60,82 42,60"/>';
    case 'baghdad_astrolabe':
      return '<circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="38" stroke-dasharray="4 4"/><circle cx="66" cy="54" r="24"/><line x1="16" y1="84" x2="104" y2="36"/>';
    case 'isfahan_girih':
      return '<circle cx="60" cy="60" r="48"/><rect x="28" y="28" width="64" height="64"/><rect x="28" y="28" width="64" height="64" transform="rotate(30 60 60)"/><rect x="28" y="28" width="64" height="64" transform="rotate(60 60 60)"/>';
    case 'aleppo_hexagram':
      return '<polygon points="60,12 102,84 18,84"/><polygon points="60,108 18,36 102,36"/><circle cx="60" cy="60" r="20"/>';
    case 'chiaroscuro_aperture':
      return '<circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="32" stroke-dasharray="10 8"/><circle cx="60" cy="60" r="10"/><line x1="8" y1="60" x2="22" y2="60"/><line x1="98" y1="60" x2="112" y2="60"/>';
    case 'samarqand_mosaic':
      return '<polygon points="60,8 73,47 112,60 73,73 60,112 47,73 8,60 47,47"/><circle cx="60" cy="60" r="22"/><circle cx="60" cy="60" r="9"/>';
    case 'fez_zellige':
      return '<circle cx="60" cy="60" r="48"/><rect x="30" y="30" width="60" height="60"/><rect x="30" y="30" width="60" height="60" transform="rotate(45 60 60)"/><circle cx="60" cy="60" r="14"/>';
    case 'tezhip_shamsa':
      return '<circle cx="60" cy="60" r="44"/><polygon points="60,14 70,44 100,40 78,60 100,80 70,76 60,106 50,76 20,80 42,60 20,40 50,44"/><circle cx="60" cy="60" r="18" stroke-dasharray="3 4"/>';
    case 'kufic_maze':
      return '<rect x="16" y="16" width="88" height="88"/><rect x="30" y="30" width="60" height="60"/><rect x="44" y="44" width="32" height="32"/><line x1="60" y1="16" x2="60" y2="30"/><line x1="60" y1="90" x2="60" y2="104"/>';
    case 'andalus_arch':
      return '<rect x="20" y="16" width="80" height="88" rx="4"/><path d="M36 104 V62 A24 24 0 1 1 84 62 V104"/><circle cx="60" cy="54" r="10"/>';
    case 'cordoba_ribs':
      return '<circle cx="60" cy="60" r="46"/><line x1="27" y1="27" x2="93" y2="93"/><line x1="93" y1="27" x2="27" y2="93"/><line x1="60" y1="14" x2="60" y2="106"/><line x1="14" y1="60" x2="106" y2="60"/><circle cx="60" cy="60" r="18"/>';
    case 'nile_lotus':
      return '<circle cx="60" cy="60" r="46"/><path d="M60 16 Q82 60 60 104 Q38 60 60 16 Z"/><path d="M16 60 Q60 38 104 60 Q60 82 16 60 Z"/><circle cx="60" cy="60" r="10"/>';
    case 'levant_ablaq':
      return '<circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="36" stroke-width="2.2" stroke-dasharray="12 10"/><polygon points="60,28 92,60 60,92 28,60"/>';
    case 'bosphorus_compass':
      return '<circle cx="60" cy="60" r="46"/><polygon points="60,12 71,49 108,60 71,71 60,108 49,71 12,60 49,49"/><circle cx="60" cy="60" r="12"/>';
    case 'sadaf_octagram':
    default:
      return '<circle cx="60" cy="60" r="47" stroke-dasharray="2.5 5.5"/><rect x="31" y="31" width="58" height="58"/><rect x="31" y="31" width="58" height="58" transform="rotate(45 60 60)"/><circle cx="60" cy="60" r="12"/>';
  }
}

export function getThemeBrandMedallionSvg(themeId) {
  const th = getThemeById(themeId);
  return \`<svg viewBox="0 0 120 120" width="34" height="34" fill="none" stroke="var(--accent-gold, currentColor)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" data-motif="\${th.motifId}">\${motifBodySvg(th.motifId)}</svg>\`;
}

export function getThemeBackdropWatermarkSvg(themeId) {
  const th = getThemeById(themeId);
  return \`<svg viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" fill="none" data-motif="\${th.motifId}">
    <g transform="translate(860 40) scale(3.4)" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.065" stroke-width="0.9">\${motifBodySvg(th.motifId)}</g>
    <g transform="translate(-80 340) scale(2.8)" stroke="var(--accent-compare, currentColor)" stroke-opacity="0.055" stroke-width="0.9">\${motifBodySvg(th.motifId)}</g>
  </svg>\`;
}

export function getThemeHeaderBannerSvg(themeId) {
  const th = getThemeById(themeId);
  return \`<svg class="ornament-art-svg" viewBox="0 0 960 20" preserveAspectRatio="none" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.32" stroke-width="1.15" data-motif="\${th.motifId}"><line x1="24" y1="10" x2="454" y2="10" stroke-dasharray="4 6"/><polygon points="480,3 488,10 480,17 472,10"/><line x1="506" y1="10" x2="936" y2="10" stroke-dasharray="4 6"/></svg>\`;
}

export function getThemePanelCrownSvg(themeId) {
  const th = getThemeById(themeId);
  return \`<svg viewBox="0 0 160 16" width="116" height="12" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.48" stroke-width="1.2" data-motif="\${th.motifId}"><line x1="12" y1="10" x2="148" y2="10"/><polygon points="80,2 88,10 80,15 72,10"/></svg>\`;
}

export function getThemeCornerFiligreeSvg(themeId) {
  const th = getThemeById(themeId);
  return \`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.34" stroke-width="1.3" data-motif="\${th.motifId}"><path d="M2 20 V2 H20"/><circle cx="6" cy="6" r="1.6" fill="var(--accent-gold, currentColor)"/></svg>\`;
}

export function getThemeFooterOrnamentSvg(themeId) {
  const th = getThemeById(themeId);
  return \`<svg viewBox="0 0 640 14" preserveAspectRatio="none" fill="none" stroke="var(--accent-gold, currentColor)" stroke-opacity="0.28" stroke-width="1.1" data-motif="\${th.motifId}"><line x1="20" y1="7" x2="620" y2="7" stroke-dasharray="3 7"/><rect x="316" y="3" width="8" height="8" transform="rotate(45 320 7)"/></svg>\`;
}

export function getThemeMotifBadgeSvg(motifId) {
  return \`<svg viewBox="0 0 120 120" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${motifBodySvg(motifId)}</svg>\`;
}
`
);

// =========================================================================
// 5. ATUALIZAR: js/views/themeDrawerView.js (16 Temas Abstratos + 4 Arquiteturas)
// =========================================================================
planWrite(
  'js/views/themeDrawerView.js',
  `/**
 * Abstract Visual Design Studio Gallery Drawer (#themeDrawer) v9.1
 * 16 Abstract WCAG AA/AAA Themes (8 Dark + 8 Light) × 16 Artistic Motifs + 4 Architectures (data-shape)
 */
import { ARCHITECTURES, THEMES, applyThemeToDocument, getThemeById } from '../core/themes.js';
import {
  getThemeBackdropWatermarkSvg,
  getThemeBrandMedallionSvg,
  getThemeCornerFiligreeSvg,
  getThemeFooterOrnamentSvg,
  getThemeHeaderBannerSvg,
  getThemeMotifBadgeSvg,
  getThemePanelCrownSvg
} from '../core/themeGraphics.js';
import { t } from '../core/i18n.js';
import { getState, setState } from '../state/store.js';
import { showToast } from './toastView.js';

export function updateThemeHeaderButton(state) {
  const th = applyThemeToDocument(state.theme, state.architectureShape);
  const btn = document.getElementById('btnThemeToggle');
  if (btn) {
    const shortName = (state.lang === 'en' ? th.nameEn : th.namePt).split('·')[0].trim();
    btn.innerHTML = \`<span class="theme-btn-dot" style="background:\${th.swatches[2]};border-color:\${th.swatches[3]}"></span><span>\${shortName}</span>\`;
    btn.classList.toggle('is-open', Boolean(state.themeDrawerOpen));
  }

  // Inject all 6 bespoke abstract inline SVG ornamental layers (zero-thrash cache check per theme)
  const ornBar = document.getElementById('themeOrnamentBar');
  if (ornBar && ornBar.dataset.renderedTheme !== th.id) {
    ornBar.innerHTML = getThemeHeaderBannerSvg(th.id);
    ornBar.dataset.renderedTheme = th.id;
  }

  const brandMed = document.getElementById('brandMedallion');
  if (brandMed && brandMed.dataset.renderedTheme !== th.id) {
    brandMed.innerHTML = getThemeBrandMedallionSvg(th.id);
    brandMed.dataset.renderedTheme = th.id;
  }

  const footerOrn = document.getElementById('themeFooterOrnament');
  if (footerOrn && footerOrn.dataset.renderedTheme !== th.id) {
    footerOrn.innerHTML = getThemeFooterOrnamentSvg(th.id);
    footerOrn.dataset.renderedTheme = th.id;
  }

  const fbCrown = document.getElementById('fretboardCrown');
  if (fbCrown && fbCrown.dataset.renderedTheme !== th.id) {
    fbCrown.innerHTML = getThemePanelCrownSvg(th.id);
    fbCrown.dataset.renderedTheme = th.id;
  }

  const cornerSvg = getThemeCornerFiligreeSvg(th.id);
  document.querySelectorAll('.panel-corners[data-corner-mount]').forEach((mount) => {
    if (mount.dataset.renderedTheme === th.id) return;
    mount.innerHTML = \`
      <span class="corner-finial c-tl">\${cornerSvg}</span>
      <span class="corner-finial c-tr">\${cornerSvg}</span>
      <span class="corner-finial c-bl">\${cornerSvg}</span>
      <span class="corner-finial c-br">\${cornerSvg}</span>
    \`;
    mount.dataset.renderedTheme = th.id;
  });

  const backdrop = document.getElementById('themeStageBackdrop');
  if (backdrop && backdrop.dataset.renderedTheme !== th.id) {
    backdrop.innerHTML = getThemeBackdropWatermarkSvg(th.id);
    backdrop.dataset.renderedTheme = th.id;
  }
}

export function renderThemeDrawer(state) {
  updateThemeHeaderButton(state);

  const drawer = document.getElementById('themeDrawer');
  if (!drawer) return;

  if (!state.themeDrawerOpen) {
    drawer.hidden = true;
    return;
  }
  drawer.hidden = false;

  const isEn = state.lang === 'en';
  const activeTheme = getThemeById(state.theme);
  const activeShape = state.architectureShape || activeTheme.shape || 'fluid';

  const shapeRowHtml = \`
    <div class="sayr-shape-row" role="group" aria-label="\${isEn ? 'Interface Architecture' : 'Arquitetura de Forma'}">
      \${ARCHITECTURES.map((a) => \`
        <button type="button" class="sayr-shape-btn \${a.id === activeShape ? 'is-active' : ''}" data-th-action="shape" data-shape="\${a.id}">
          \${isEn ? a.labelEn : a.labelPt}
        </button>
      \`).join('')}
    </div>
  \`;

  const renderGroup = (items) => items.map((th) => {
    const isActive = activeTheme.id === th.id;
    const title = isEn ? th.nameEn : th.namePt;
    const ornTag = isEn ? th.ornamentTagEn : th.ornamentTagPt;
    const swatchesHtml = th.swatches
      .slice(0, 4)
      .map((hex) => \`<span class="theme-swatch" style="background:\${hex}"></span>\`)
      .join('');

    return \`
      <button type="button" class="sayr-theme-card \${isActive ? 'is-active' : ''}" data-th-action="pick" data-id="\${th.id}"
        style="--tc-bg:\${th.bgPrimary};--tc-panel:\${th.bgElevated};--tc-ink:\${th.textPrimary};--tc-muted:\${th.textMuted};--tc-accent:\${th.accentGold};--tc-amb1:\${th.ambientA}">
        <span class="sayr-theme-card-emblem">\${getThemeMotifBadgeSvg(th.motifId)}</span>
        <span class="sayr-theme-card-meta">
          <strong style="font-family:\${th.fontPreview}">\${title}</strong>
          <small>\${ornTag}</small>
          <span class="theme-swatches-row" style="margin-top:4px">\${swatchesHtml}</span>
        </span>
      </button>
    \`;
  }).join('');

  const darkThemes = THEMES.filter((x) => x.scheme === 'dark');
  const lightThemes = THEMES.filter((x) => x.scheme === 'light');

  drawer.innerHTML = \`
    <div class="panel theme-gallery-panel">
      <div class="section-heading" style="flex-wrap:wrap">
        <span>\${t(state.lang, 'themeGalleryTitle')} · 16 Sayr</span>
        <div class="pill-row">
          <span class="mono-tag">WCAG AA/AAA</span>
          <button type="button" class="btn-mini" data-th-action="cycle">\${t(state.lang, 'themeCycleBtn')}</button>
          <button type="button" class="btn-mini" data-th-action="close">\${t(state.lang, 'atlasClose')}</button>
        </div>
      </div>

      \${shapeRowHtml}

      <div class="sayr-theme-section-label">\${isEn ? 'Dark Atmospheres (8)' : 'Atmosferas Escuras (8)'}</div>
      <div class="sayr-theme-grid-16">\${renderGroup(darkThemes)}</div>

      <div class="sayr-theme-section-label" style="margin-top:12px">\${isEn ? 'Light Atmospheres (8)' : 'Atmosferas Claras (8)'}</div>
      <div class="sayr-theme-grid-16">\${renderGroup(lightThemes)}</div>
    </div>
  \`;

  drawer.onclick = (e) => {
    const btn = e.target.closest('button[data-th-action]');
    if (!btn) return;
    const act = btn.dataset.thAction;

    if (act === 'close') {
      setState({ themeDrawerOpen: false });
    } else if (act === 'pick') {
      const nextTheme = getThemeById(btn.dataset.id);
      setState({ theme: nextTheme.id, architectureShape: null });
    } else if (act === 'shape') {
      setState({ architectureShape: btn.dataset.shape });
    } else if (act === 'cycle') {
      cycleNextTheme();
    }
  };
}

export function cycleNextTheme() {
  const st = getState();
  const cur = getThemeById(st.theme);
  const idx = THEMES.findIndex((th) => th.id === cur.id);
  const next = THEMES[(idx + 1) % THEMES.length];
  setState({ theme: next.id, architectureShape: null });
  showToast(st.lang === 'en' ? next.nameEn : next.namePt, 'info', 1700);
}
`
);

// =========================================================================
// 6. PATCH: styles/themes.css (Anexa os 16 blocos abstratos + 4 Arquiteturas)
// =========================================================================
{
  const MARKER = '/* === SAYR_ABSTRACT_THEMES_V91 === */';
  const baseCss = currentThemesCss.includes(MARKER)
    ? currentThemesCss.slice(0, currentThemesCss.indexOf(MARKER)).trimEnd()
    : currentThemesCss.trimEnd();

  const abstractBlocks = ABSTRACT_THEMES.map((t) => {
    return `[data-theme="${t.id}"] {\n  color-scheme: ${t.scheme};\n${buildCssVarsForTheme(t)}\n}`;
  }).join('\n\n');

  const extraCss = `

${MARKER}
${abstractBlocks}

/* Atmosfera abstrata global para os 16 temas Sayr */
:root[data-motif] body {
  background: var(--bg-grad, var(--bg-primary));
  color: var(--text-primary);
}

/* 4 Arquiteturas Formais (data-shape) — sem clip-path em containers pais de popovers/drawers */
:root[data-shape="fluid"] .panel {
  border-radius: 18px;
}
:root[data-shape="fluid"] .btn-ghost,
:root[data-shape="fluid"] .btn-pill,
:root[data-shape="fluid"] .btn-mini,
:root[data-shape="fluid"] .btn-primary {
  border-radius: 999px;
}

:root[data-shape="faceted"] .panel {
  border-radius: 4px;
  border-color: var(--border-strong);
}
:root[data-shape="faceted"] .btn-ghost,
:root[data-shape="faceted"] .btn-pill,
:root[data-shape="faceted"] .btn-mini,
:root[data-shape="faceted"] .btn-primary {
  border-radius: 3px;
  border-color: var(--border-strong);
}

:root[data-shape="editorial"] .panel {
  border-radius: 10px;
}
:root[data-shape="editorial"] .brand-title,
:root[data-shape="editorial"] .stage-title,
:root[data-shape="editorial"] .section-heading {
  font-family: "Cormorant Garamond", "Playfair Display", Georgia, serif;
  letter-spacing: 0.01em;
}

:root[data-shape="monolith"] .panel,
:root[data-shape="monolith"] .btn-ghost,
:root[data-shape="monolith"] .btn-pill,
:root[data-shape="monolith"] .btn-mini,
:root[data-shape="monolith"] .btn-primary {
  border-radius: 2px;
  box-shadow: none;
}
:root[data-shape="monolith"] .panel {
  border-color: var(--border-strong);
}

/* Seletor de Arquitetura & Galeria 16 Temas Abstratos */
.sayr-shape-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  margin: 8px 0 12px;
}

.sayr-shape-btn {
  padding: 7px 10px;
  font-size: 12px;
  font-weight: 700;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-control);
  color: var(--text-primary);
  cursor: pointer;
}

.sayr-shape-btn.is-active {
  border-color: var(--accent-gold);
  background: color-mix(in srgb, var(--accent-gold) 18%, var(--bg-control));
  color: var(--accent-gold);
}

.sayr-theme-section-label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.sayr-theme-grid-16 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 960px) {
  .sayr-theme-grid-16 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .sayr-theme-grid-16,
  .sayr-shape-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.sayr-theme-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
  background:
    radial-gradient(circle at 14% 50%, color-mix(in srgb, var(--tc-amb1, var(--ambient-1)) 22%, transparent), transparent 68%),
    var(--tc-panel, var(--bg-elevated));
  color: var(--tc-ink, var(--text-primary));
  cursor: pointer;
  text-align: left;
  transition: border-color 140ms ease, transform 140ms ease;
}

.sayr-theme-card:hover {
  border-color: var(--tc-accent, var(--accent-gold));
  transform: translateY(-1px);
}

.sayr-theme-card.is-active {
  border-color: var(--tc-accent, var(--accent-gold));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--tc-accent, var(--accent-gold)) 35%, transparent);
}

.sayr-theme-card-emblem {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--tc-accent, var(--accent-gold));
  background: color-mix(in srgb, var(--tc-bg, var(--bg-primary)) 72%, transparent);
  border: 1px solid color-mix(in srgb, var(--tc-accent, var(--accent-gold)) 45%, transparent);
}

.sayr-theme-card-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.sayr-theme-card-meta strong {
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sayr-theme-card-meta small {
  font-size: 10.5px;
  color: var(--tc-muted, var(--text-muted));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
`;

  planWrite('styles/themes.css', baseCss + extraCss, 'PATCH');
}

// =========================================================================
// 7. PATCH: js/state/store.js (architectureShape + resolveThemeId)
// =========================================================================
{
  const relPath = 'js/state/store.js';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'import VALID_ARCHITECTURE_IDS e resolveThemeId',
      marker: 'VALID_ARCHITECTURE_IDS',
      anchor: "import { VALID_THEME_IDS } from '../core/themes.js';",
      replacement: "import { VALID_ARCHITECTURE_IDS, VALID_THEME_IDS, resolveThemeId } from '../core/themes.js';"
    });
    src = patchOnce(relPath, src, {
      label: 'persist architectureShape in savePrefs',
      marker: 'architectureShape: state.architectureShape',
      anchor: '        leftHanded: state.leftHanded',
      replacement:
        '        leftHanded: state.leftHanded,\n' +
        '        architectureShape: state.architectureShape'
    });
    src = patchOnce(relPath, src, {
      label: 'resolve legacy theme IDs and init architectureShape',
      marker: 'resolveThemeId((hashPayload',
      anchor:
        "  theme: (hashPayload && VALID_THEME_IDS.has(hashPayload.th))\n" +
        "    ? hashPayload.th\n" +
        "    : (VALID_THEME_IDS.has(saved.theme) ? saved.theme : 'layl'),",
      replacement:
        "  theme: resolveThemeId((hashPayload && VALID_THEME_IDS.has(hashPayload.th)) ? hashPayload.th : saved.theme),\n" +
        "  architectureShape: VALID_ARCHITECTURE_IDS.has(saved.architectureShape) ? saved.architectureShape : null,"
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 8. PATCH: index.html, package.json, sw.js
// =========================================================================
{
  const relPath = 'index.html';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'default html data-theme -> damascus_oud',
      marker: 'data-theme="damascus_oud"',
      anchor: '<html lang="pt-BR" data-theme="layl">',
      replacement: '<html lang="pt-BR" data-theme="damascus_oud" data-color-scheme="dark" data-shape="fluid">'
    });
    src = patchOnce(relPath, src, {
      label: 'footer version v9.1.0',
      marker: 'v9.1.0 · Sayr Audio Labs',
      anchor: '<span class="mono-tag">v9.0.0 · Sayr Audio Labs · 24-TET &amp; Scala · .sayrpack &amp; #s= Hub Bridge</span>',
      replacement: '<span class="mono-tag">v9.1.0 · Sayr Audio Labs · 16 Abstract Themes · 4 Architectures · 24-TET &amp; Scala</span>'
    });
    planWrite(relPath, src, 'PATCH');
  }
}

{
  const relPath = 'package.json';
  const src = readText(relPath);
  if (src) {
    const pkg = JSON.parse(src);
    pkg.version = '9.1.0';
    pkg.description =
      'Sayr FretLab — Modal & Microtonal Guitar Lab by Sayr Audio Labs (v9.1.0: 16 Abstract WCAG Themes × 16 Artistic Motifs × 4 Architectures & Abstract Fretboard)';
    planWrite(relPath, JSON.stringify(pkg, null, 2) + '\n', 'ATUALIZAR');
  }
}

{
  const relPath = 'sw.js';
  let src = readText(relPath);
  if (src) {
    src = src.replace(/const CACHE_NAME = 'sayr-fretlab-v[^']+';/, "const CACHE_NAME = 'sayr-fretlab-v9.1.0';");
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 9. PATCH: scripts/check.mjs (Auditoria 16 Temas + 16 Formas + WCAG AA/AAA)
// =========================================================================
{
  const relPath = 'scripts/check.mjs';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'import ARCHITECTURES & resolveThemeId in check.mjs',
      marker: 'resolveThemeId',
      anchor: "import { THEMES } from '../js/core/themes.js';",
      replacement: "import { ARCHITECTURES, THEMES, resolveThemeId } from '../js/core/themes.js';"
    });
    src = patchOnce(relPath, src, {
      label: 'audit 16 abstract themes, 16 motifs, 4 architectures & WCAG AA/AAA',
      marker: 'Expected 16 abstract WCAG AA/AAA themes',
      anchor:
        "if (THEMES.length < 10) fail(`Expected at least 10 curated visual themes, got ${THEMES.length}`);\n" +
        "for (const reqTh of ['shoegaze', 'kintsugi', 'bluenote']) {\n" +
        "  if (!THEMES.some((th) => th.id === reqTh)) fail(`Missing v8.7 theme: ${reqTh}`);\n" +
        "}",
      replacement:
        "if (THEMES.length !== 16) fail(`Expected 16 abstract WCAG AA/AAA themes, got ${THEMES.length}`);\n" +
        "if (ARCHITECTURES.length !== 4) fail(`Expected 4 shape architectures, got ${ARCHITECTURES.length}`);\n" +
        "if (new Set(THEMES.map((t) => t.motifId)).size !== 16) fail('Expected 16 unique abstract motifs');\n" +
        "if (resolveThemeId('layl') !== 'damascus_oud' || resolveThemeId('nahar') !== 'fez_ivory') fail('Legacy theme migration map failed');\n" +
        "const relLum = (hex) => {\n" +
        "  const h = String(hex || '#000000').replace(/^#/, '');\n" +
        "  const rgb = [0, 2, 4].map((i) => {\n" +
        "    const c = parseInt(h.slice(i, i + 2), 16) / 255;\n" +
        "    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);\n" +
        "  });\n" +
        "  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];\n" +
        "};\n" +
        "const crRatio = (a, b) => (Math.max(relLum(a), relLum(b)) + 0.05) / (Math.min(relLum(a), relLum(b)) + 0.05);\n" +
        "for (const th of THEMES) {\n" +
        "  if (crRatio(th.textPrimary, th.bgPrimary) < 7.0 || crRatio(th.textMuted, th.bgPanel) < 4.5 || crRatio(th.accentGold, th.bgPanel) < 4.5) {\n" +
        "    fail(`WCAG AA/AAA contrast audit failed for ${th.id}`);\n" +
        "  }\n" +
        "}"
    });
    src = patchOnce(relPath, src, {
      label: 'update check.mjs success message to v9.1',
      marker: 'All Sayr FretLab v9.1 integrity checks passed.',
      anchor: "console.log('\\nAll Sayr FretLab v9.0 integrity checks passed.');",
      replacement: "console.log('\\nAll Sayr FretLab v9.1 integrity checks passed.');"
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// 10. PATCH: scripts/smoke-browser.mjs (Validação E2E dos 16 Temas + 4 Arquiteturas)
// =========================================================================
{
  const relPath = 'scripts/smoke-browser.mjs';
  let src = readText(relPath);
  if (src) {
    src = patchOnce(relPath, src, {
      label: 'add 16 abstract themes & 4 architectures E2E step',
      marker: 'themeFlow.count16',
      anchor: "    // 3. Command Palette (Cmd+K) & Esc",
      replacement:
        "    // 2B. 16 Abstract Themes & 4 Architectures (data-shape) E2E\n" +
        "    const themeFlow = await cdp.evalJs(`(async () => {\n" +
        "      const wait = (ms) => new Promise((r) => setTimeout(r, ms));\n" +
        "      document.getElementById('btnHeaderMenu')?.click();\n" +
        "      await wait(180);\n" +
        "      document.querySelector('#headerMenuDrawer button[data-hm-action=\"openThemes\"]')?.click();\n" +
        "      await wait(180);\n" +
        "      const count16 = document.querySelectorAll('#themeDrawer .sayr-theme-card').length;\n" +
        "      document.querySelector('#themeDrawer button[data-id=\"fez_ivory\"]')?.click();\n" +
        "      await wait(120);\n" +
        "      const lightScheme = document.documentElement.dataset.colorScheme;\n" +
        "      document.querySelector('#themeDrawer button[data-id=\"baghdad_cedar\"]')?.click();\n" +
        "      await wait(120);\n" +
        "      document.querySelector('#themeDrawer button[data-shape=\"monolith\"]')?.click();\n" +
        "      await wait(120);\n" +
        "      const monoShape = document.documentElement.dataset.shape;\n" +
        "      document.querySelector('#themeDrawer button[data-id=\"damascus_oud\"]')?.click();\n" +
        "      await wait(120);\n" +
        "      document.querySelector('#themeDrawer button[data-th-action=\"close\"]')?.click();\n" +
        "      await wait(100);\n" +
        "      return { count16, lightScheme, monoShape, restoredTheme: document.documentElement.dataset.theme };\n" +
        "    })()`);\n" +
        "    assert.equal(themeFlow.count16, 16, 'Expected 16 abstract theme cards: ' + JSON.stringify(themeFlow));\n" +
        "    assert.equal(themeFlow.lightScheme, 'light', 'fez_ivory must set light colorScheme');\n" +
        "    assert.equal(themeFlow.monoShape, 'monolith', 'Architecture switcher must set data-shape=monolith');\n" +
        "    assert.equal(themeFlow.restoredTheme, 'damascus_oud', 'Should restore damascus_oud');\n" +
        "    console.log('[OK] 16 Temas Abstratos WCAG (8 Escuros + 8 Claros) & 4 Arquiteturas (data-shape) validados');\n\n" +
        "    // 3. Command Palette (Cmd+K) & Esc"
    });
    planWrite(relPath, src, 'PATCH');
  }
}

// =========================================================================
// PRE-FLIGHT GATE & EXECUÇÃO ATÔMICA
// =========================================================================
if (preflightErrors.length > 0) {
  console.error('\n❌ Pre-flight da Fase 2 falhou — nenhum arquivo foi modificado:\n');
  for (const err of preflightErrors) console.error('  • ' + err);
  process.exit(1);
}

console.log('\nAplicando Fase 2 — Sayr FretLab v9.1.0 (16 Temas Abstratos WCAG AA/AAA, 16 Formas & 4 Arquiteturas)...\n');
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

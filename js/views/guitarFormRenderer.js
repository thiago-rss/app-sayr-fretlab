// @ts-check
/**
 * guitarFormRenderer.js — Motor Escultórico Pós-Esqueumórfico para Guitarra 6/7/8 Cordas (v10.1.0)
 * Inspirado diretamente em artisticFormRenderer.js do Oud Visualizer:
 * - 16 Formas Artísticas únicas de Cabeçote (4 topologias abertas: Cascata de Harpa, Arco Solar, Chevron, Espiral S)
 * - 16 Composições Escultóricas de Corpo em espaço negativo com fade suave na extremidade
 * - 16 Focos Acústicos / Captadores Escultóricos clicáveis + filetes & dissolução do espelho por tema
 */

export const GUITAR_ARTISTIC_FORMS = Object.freeze([
  { id: 'orbital', namePt: 'Anéis Orbitais', nameEn: 'Orbital Rings' },
  { id: 'lyre_wing', namePt: 'Asas Botânicas', nameEn: 'Botanical Wings' },
  { id: 'terraces', namePt: 'Terraços em Arco', nameEn: 'Layered Arcs' },
  { id: 'artdeco', namePt: 'Art Déco · Streamline', nameEn: 'Art Deco · Streamline' },
  { id: 'totem', namePt: 'Crescentes Esculpidos', nameEn: 'Carved Crescents' },
  { id: 'solar_horizon', namePt: 'Horizonte Solar', nameEn: 'Solar Horizon' },
  { id: 'stained_glass', namePt: 'Art Nouveau · Vitral', nameEn: 'Art Nouveau · Stained Glass' },
  { id: 'neoconcrete', namePt: 'Neoconcreto · Planos', nameEn: 'Neo-Concrete · Planes' },
  { id: 'sumie_wave', namePt: 'Onda Sumi-e & Kintsugi', nameEn: 'Sumi-e Wave & Kintsugi' },
  { id: 'bauhaus', namePt: 'Bauhaus · Construtivo', nameEn: 'Bauhaus · Constructive' },
  { id: 'ogival', namePt: 'Arco Ogival & Cúpula', nameEn: 'Ogival Arch & Dome' },
  { id: 'faceted_prism', namePt: 'Prisma Facetado', nameEn: 'Faceted Prism' },
  { id: 'baroque', namePt: 'Voluta Clássica', nameEn: 'Baroque Scroll' },
  { id: 'mosaic_star', namePt: 'Mosaico Geométrico', nameEn: 'Geometric Mosaic' },
  { id: 'botanical_crown', namePt: 'Coroa Botânica', nameEn: 'Botanical Crown' },
  { id: 'monolith_portal', namePt: 'Pórtico Monolítico', nameEn: 'Monolithic Portal' }
]);

const f1 = (n) => Number(n).toFixed(1);

function starPoints(cx, cy, pts, outerR, innerR, rot = -Math.PI / 2) {
  const out = [];
  for (let i = 0; i < pts * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / pts;
    out.push(`${f1(cx + r * Math.cos(a))},${f1(cy + r * Math.sin(a))}`);
  }
  return out.join(' ');
}

function mapBodyPt(frame, u, v) {
  if (frame.isVert) return [frame.centerPerp + v, frame.axisOrigin + u];
  return [frame.axisOrigin + (frame.dir || 1) * u, frame.centerPerp + v];
}

function mapHeadPt(frame, u, v) {
  if (frame.isVert) return [frame.centerPerp + v, frame.openAxis + frame.awayDir * u];
  return [frame.openAxis + frame.awayDir * u, frame.centerPerp + v];
}

/**
 * Avalia (u, v) de cada corda (0..numStrings-1) nas 4 topologias abertas de cabeçote.
 */
function evalStringTunerUV(formId, slotIdx, numStrings, openRel, availAxis) {
  const half = Math.max(1, (numStrings - 1) / 2);
  const norm = (slotIdx - half) / half; // -1..+1
  const distEdge = Math.min(slotIdx, numStrings - 1 - slotIdx);
  const edgeRatio = half > 0 ? distEdge / half : 0; // 0 na borda externa, 1 no centro

  if (formId === 'neoconcrete' || formId === 'bauhaus' || formId === 'sumie_wave') {
    const tDiag = formId === 'bauhaus' ? (1 - slotIdx / Math.max(1, numStrings - 1)) : (slotIdx / Math.max(1, numStrings - 1));
    return { u: availAxis * (0.30 + 0.62 * (1 - tDiag)), v: openRel * 1.08, straight: true };
  }
  if (formId === 'solar_horizon' || formId === 'mosaic_star') {
    return { u: availAxis * (0.38 + 0.52 * Math.pow(Math.abs(norm), 1.2)), v: openRel * 1.24, straight: false };
  }
  if (formId === 'orbital') {
    return { u: availAxis * (0.58 + 0.24 * Math.sin(norm * 1.48) + 0.10 * Math.abs(norm)), v: openRel * 1.18, straight: false };
  }
  if (formId === 'artdeco' || formId === 'totem' || formId === 'terraces') {
    return { u: availAxis * (0.90 - edgeRatio * 0.48), v: openRel * 1.24, straight: false };
  }
  if (formId === 'stained_glass' || formId === 'baroque') {
    return { u: availAxis * (0.60 - 0.26 * Math.sin(norm * Math.PI * 0.85) - 0.06 * norm), v: openRel * 1.18, straight: false };
  }
  if (formId === 'ogival') {
    return { u: availAxis * (0.42 + 0.48 * (1 - Math.pow(Math.abs(norm), 1.45))), v: openRel * 1.20, straight: false };
  }
  if (formId === 'faceted_prism') {
    const zig = slotIdx % 2 === 0 ? 0.10 : -0.06;
    return { u: availAxis * Math.min(0.94, Math.max(0.32, (0.86 - edgeRatio * 0.42) + zig)), v: openRel * 1.22, straight: false };
  }
  if (formId === 'monolith_portal') {
    const step = slotIdx < numStrings / 2 ? (0.36 + (slotIdx / half) * 0.48) : (0.84 - ((slotIdx - half) / half) * 0.48);
    return { u: availAxis * Math.max(0.32, Math.min(0.92, step)), v: openRel * 1.12, straight: true };
  }
  if (formId === 'botanical_crown') {
    const petal = edgeRatio < 0.35 ? 0.88 : (edgeRatio < 0.7 ? 0.54 : 0.78);
    return { u: availAxis * petal, v: openRel * 1.20, straight: false };
  }
  // lyre_wing
  return { u: availAxis * (0.88 - edgeRatio * 0.48), v: openRel * 1.22, straight: false };
}

/**
 * Gera <defs> específicos do acabamento luthier do tema ativo (espelho, tampo, cabeçote, fade mask).
 */
export function buildGuitarSculpturalDefs({ luthier, isVertical, leftHanded, svgW, svgH, boardEndAxis }) {
  const pal = luthier.palette;
  const peg = luthier.pegbox;
  const cross = isVertical ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';
  const axis = isVertical ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="0"';

  const fadeMask = isVertical
    ? `
      <linearGradient id="saBodyFadeGrad" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(svgH - 46)}" x2="0" y2="${f1(svgH - 2)}">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
        <stop offset="55%" stop-color="#ffffff" stop-opacity="0.65"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <mask id="saBodyFadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${svgW}" height="${svgH}">
        <rect x="0" y="0" width="${svgW}" height="${f1(svgH - 46)}" fill="#ffffff"/>
        <rect x="0" y="${f1(svgH - 46)}" width="${svgW}" height="46" fill="url(#saBodyFadeGrad)"/>
      </mask>`
    : (leftHanded
      ? `
        <linearGradient id="saBodyFadeGrad" gradientUnits="userSpaceOnUse" x1="56" y1="0" x2="4" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
          <stop offset="55%" stop-color="#ffffff" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <mask id="saBodyFadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${svgW}" height="${svgH}">
          <rect x="56" y="0" width="${f1(svgW - 56)}" height="${svgH}" fill="#ffffff"/>
          <rect x="0" y="0" width="56" height="${svgH}" fill="url(#saBodyFadeGrad)"/>
        </mask>`
      : `
        <linearGradient id="saBodyFadeGrad" gradientUnits="userSpaceOnUse" x1="${f1(svgW - 56)}" y1="0" x2="${f1(svgW - 4)}" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
          <stop offset="55%" stop-color="#ffffff" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <mask id="saBodyFadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${svgW}" height="${svgH}">
          <rect x="0" y="0" width="${f1(svgW - 56)}" height="${svgH}" fill="#ffffff"/>
          <rect x="${f1(svgW - 56)}" y="0" width="56" height="${svgH}" fill="url(#saBodyFadeGrad)"/>
        </mask>`);

  return `
      <!-- Espelho do braço governado pela paleta luthier do tema ativo -->
      <linearGradient id="saWoodGrad" ${cross}>
        <stop offset="0%" stop-color="${pal.ebonyDark}"/>
        <stop offset="18%" stop-color="${pal.ebonyLight}"/>
        <stop offset="42%" stop-color="${pal.ebony}"/>
        <stop offset="78%" stop-color="${pal.ebony}"/>
        <stop offset="100%" stop-color="${pal.ebonyDark}"/>
      </linearGradient>

      <linearGradient id="saEbonySheen" ${cross}>
        <stop offset="0%" stop-color="#fff2d8" stop-opacity="0.06"/>
        <stop offset="18%" stop-color="#fff4de" stop-opacity="0.15"/>
        <stop offset="38%" stop-color="#ffffff" stop-opacity="0.02"/>
        <stop offset="78%" stop-color="#000000" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.40"/>
      </linearGradient>

      <!-- Tampo / Corpo escultórico exclusivo do tema -->
      <linearGradient id="saSoundboardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal.soundboard}"/>
        <stop offset="58%" stop-color="${pal.soundboard}"/>
        <stop offset="100%" stop-color="${pal.soundboardEdge}"/>
      </linearGradient>

      <linearGradient id="saGlassPlaneB" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${pal.inlayStripe}" stop-opacity="0.34"/>
        <stop offset="48%" stop-color="${pal.rosetteRing}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${pal.ebony}" stop-opacity="0.44"/>
      </linearGradient>

      <linearGradient id="saHeadSculptGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${peg.woodLight}" stop-opacity="0.90"/>
        <stop offset="52%" stop-color="${peg.woodMid}" stop-opacity="0.78"/>
        <stop offset="100%" stop-color="${peg.woodDark}" stop-opacity="0.62"/>
      </linearGradient>

      <linearGradient id="saNodeFill" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${peg.woodLight}"/>
        <stop offset="52%" stop-color="${peg.woodMid}"/>
        <stop offset="100%" stop-color="${peg.woodDark}"/>
      </linearGradient>

      <radialGradient id="saNodeCore" cx="38%" cy="34%" r="68%">
        <stop offset="0%" stop-color="${peg.woodMid}" stop-opacity="0.96"/>
        <stop offset="72%" stop-color="${peg.woodDark}" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="#060403" stop-opacity="0.98"/>
      </radialGradient>

      <radialGradient id="saApertureCavity" cx="40%" cy="36%" r="68%">
        <stop offset="0%" stop-color="#050302" stop-opacity="0.94"/>
        <stop offset="68%" stop-color="#110b08" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="${pal.ebony}" stop-opacity="0.72"/>
      </radialGradient>

      <linearGradient id="saGoldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal.inlayStripe}"/>
        <stop offset="42%" stop-color="${pal.rosetteRing}"/>
        <stop offset="78%" stop-color="${peg.trim}"/>
        <stop offset="100%" stop-color="${pal.inlayStripe}"/>
      </linearGradient>

      <linearGradient id="saNutGrad" ${axis}>
        <stop offset="0%" stop-color="#b9a382"/>
        <stop offset="30%" stop-color="#fffbf2"/>
        <stop offset="68%" stop-color="#efe2c6"/>
        <stop offset="100%" stop-color="#876b47"/>
      </linearGradient>

      <linearGradient id="saFretGrad" ${axis}>
        <stop offset="0%" stop-color="#7c756b"/>
        <stop offset="36%" stop-color="#f7f2ea"/>
        <stop offset="68%" stop-color="#cfc6b8"/>
        <stop offset="100%" stop-color="#565048"/>
      </linearGradient>

      <linearGradient id="saNeckDissolve" ${axis}>
        <stop offset="0%" stop-color="${pal.ebony}" stop-opacity="0.82"/>
        <stop offset="55%" stop-color="${pal.ebony}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${pal.ebony}" stop-opacity="0"/>
      </linearGradient>

      <radialGradient id="saPearlGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>
        <stop offset="65%" stop-color="${pal.sadaf}" stop-opacity="0.86"/>
        <stop offset="100%" stop-color="${pal.rosetteRing}" stop-opacity="0.48"/>
      </radialGradient>

      <pattern id="saBoardTexture" width="180" height="28" patternUnits="userSpaceOnUse">
        <path d="M0 6 Q 45 4, 90 7 T 180 6" fill="none" stroke="rgba(255,240,214,0.032)" stroke-width="1"/>
        <path d="M0 16 Q 60 18, 120 15 T 180 17" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1.1"/>
        <path d="M0 24 Q 40 22, 95 25 T 180 23" fill="none" stroke="rgba(255,240,214,0.025)" stroke-width="0.9"/>
      </pattern>

      <linearGradient id="saNeckSheen" ${axis}>
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.04"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.08"/>
      </linearGradient>

      <linearGradient id="saNeckVignette" ${cross}>
        <stop offset="0%" stop-color="#000000" stop-opacity="0.34"/>
        <stop offset="14%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="86%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.36"/>
      </linearGradient>

      <filter id="saArtShadow" x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="1.2" dy="2.4" stdDeviation="2.6" flood-color="#050302" flood-opacity="0.30"/>
      </filter>

      ${fadeMask}
  `;
}

/**
 * Renderiza o Cabeçote Escultórico (16 formas) + cordas convergentes + nós de afinação clicáveis (6/7/8c).
 */
export function renderGuitarHeadstockSculpture(cfg) {
  const {
    formId, luthier, isVert, nutAxis, openAxis, awayDir, availAxis,
    centerPerp, nutHalfW, stringsInfo
  } = cfg;

  const pal = luthier.palette;
  const peg = luthier.pegbox;
  const accent = peg.trim || pal.rosetteRing;
  const eye = peg.eye || pal.inlayStripe;
  const collar = peg.collar || accent;
  const frame = { isVert, awayDir, openAxis, centerPerp };
  const A = availAxis;
  const H = nutHalfW;

  const pt = (u, v) => {
    const [x, y] = mapHeadPt(frame, u, v);
    return `${f1(x)},${f1(y)}`;
  };
  const xy = (u, v) => mapHeadPt(frame, u, v);

  let sculptD = '';
  let extraMarkup = '';

  if (formId === 'neoconcrete') {
    sculptD = `M ${pt(-2, -H * 0.90)} L ${pt(A * 0.98, -H * 1.12)} Q ${pt(A * 0.70, 0)} ${pt(A * 0.34, H * 1.10)} L ${pt(-2, H * 0.88)} Q ${pt(A * 0.22, 0)} ${pt(-2, -H * 0.90)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.14, -H * 1.05)} L ${pt(A * 0.94, -H * 0.80)} L ${pt(A * 0.54, H * 0.94)} L ${pt(A * 0.08, H * 0.40)} Z" fill="url(#saGlassPlaneB)" opacity="0.54" stroke="${accent}" stroke-width="0.9"/>
      <path d="M ${pt(A * 0.96, -H * 1.14)} L ${pt(A * 0.30, H * 1.14)}" fill="none" stroke="url(#saGoldBezel)" stroke-width="2.1"/>`;
  } else if (formId === 'ogival') {
    sculptD = `M ${pt(A * 0.12, -H * 0.86)} C ${pt(A * 0.54, -H * 1.20)} ${pt(A * 0.84, -H * 0.60)} ${pt(A * 1.02, 0)} C ${pt(A * 0.84, H * 0.60)} ${pt(A * 0.54, H * 1.20)} ${pt(A * 0.12, H * 0.86)} C ${pt(A * 0.42, H * 0.62)} ${pt(A * 0.54, H * 0.26)} ${pt(A * 0.60, 0)} C ${pt(A * 0.54, -H * 0.26)} ${pt(A * 0.42, -H * 0.62)} ${pt(A * 0.12, -H * 0.86)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.22, -H * 0.72)} Q ${pt(A * 0.76, 0)} ${pt(A * 0.22, H * 0.72)}" fill="none" stroke="${eye}" stroke-width="1.15" stroke-opacity="0.72"/>`;
  } else if (formId === 'faceted_prism') {
    sculptD = `M ${pt(A * 0.14, -H * 0.92)} L ${pt(A * 0.62, -H * 1.20)} L ${pt(A * 1.00, -H * 0.50)} L ${pt(A * 0.80, 0)} L ${pt(A * 1.00, H * 0.50)} L ${pt(A * 0.62, H * 1.20)} L ${pt(A * 0.14, H * 0.92)} L ${pt(A * 0.44, H * 0.44)} L ${pt(A * 0.30, 0)} L ${pt(A * 0.44, -H * 0.44)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.50, -H * 0.84)} L ${pt(A * 0.78, 0)} L ${pt(A * 0.50, H * 0.84)} L ${pt(A * 0.36, 0)} Z" fill="none" stroke="${eye}" stroke-width="1.2" stroke-opacity="0.76"/>`;
  } else if (formId === 'baroque') {
    sculptD = `M ${pt(A * 0.10, -H * 0.80)} C ${pt(A * 0.42, -H * 1.22)} ${pt(A * 0.94, -H * 1.02)} ${pt(A * 0.98, -H * 0.22)} C ${pt(A * 1.02, H * 0.44)} ${pt(A * 0.80, H * 1.20)} ${pt(A * 0.22, H * 1.02)} C ${pt(A * 0.50, H * 0.76)} ${pt(A * 0.64, H * 0.22)} ${pt(A * 0.54, -H * 0.18)} C ${pt(A * 0.46, -H * 0.52)} ${pt(A * 0.28, -H * 0.70)} ${pt(A * 0.10, -H * 0.80)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.24, -H * 0.84)} C ${pt(A * 0.72, -H * 0.74)} ${pt(A * 0.84, H * 0.56)} ${pt(A * 0.34, H * 0.84)}" fill="none" stroke="${accent}" stroke-width="1.3" stroke-opacity="0.76"/>`;
  } else if (formId === 'mosaic_star') {
    sculptD = `M ${pt(A * 0.94, -H * 1.22)} C ${pt(A * 0.34, -H * 1.22)} ${pt(A * 0.12, -H * 0.56)} ${pt(A * 0.26, 0)} C ${pt(A * 0.12, H * 0.56)} ${pt(A * 0.34, H * 1.22)} ${pt(A * 0.94, H * 1.22)} L ${pt(A * 0.76, H * 0.90)} C ${pt(A * 0.46, H * 0.82)} ${pt(A * 0.40, H * 0.32)} ${pt(A * 0.50, 0)} C ${pt(A * 0.40, -H * 0.32)} ${pt(A * 0.46, -H * 0.82)} ${pt(A * 0.76, -H * 0.90)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.84, -H * 1.08)} L ${pt(A * 0.44, -H * 0.52)} L ${pt(A * 0.44, H * 0.52)} L ${pt(A * 0.84, H * 1.08)}" fill="none" stroke="${eye}" stroke-width="1.1" stroke-opacity="0.70"/>`;
  } else if (formId === 'botanical_crown') {
    sculptD = `M ${pt(A * 0.14, -H * 0.94)} C ${pt(A * 0.56, -H * 1.24)} ${pt(A * 0.94, -H * 0.90)} ${pt(A * 0.88, -H * 0.36)} L ${pt(A * 1.04, 0)} L ${pt(A * 0.88, H * 0.36)} C ${pt(A * 0.94, H * 0.90)} ${pt(A * 0.56, H * 1.24)} ${pt(A * 0.14, H * 0.94)} C ${pt(A * 0.46, H * 0.68)} ${pt(A * 0.56, H * 0.22)} ${pt(A * 0.40, 0)} C ${pt(A * 0.56, -H * 0.22)} ${pt(A * 0.46, -H * 0.68)} ${pt(A * 0.14, -H * 0.94)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.26, -H * 0.76)} Q ${pt(A * 0.80, -H * 0.46)} ${pt(A * 0.94, 0)} Q ${pt(A * 0.80, H * 0.46)} ${pt(A * 0.26, H * 0.76)}" fill="none" stroke="${accent}" stroke-width="1.25" stroke-opacity="0.74"/>`;
  } else if (formId === 'monolith_portal') {
    sculptD = `M ${pt(A * 0.12, -H * 1.08)} L ${pt(A * 0.94, -H * 1.08)} L ${pt(A * 0.94, -H * 0.76)} L ${pt(A * 0.40, -H * 0.76)} L ${pt(A * 0.40, H * 0.76)} L ${pt(A * 0.94, H * 0.76)} L ${pt(A * 0.94, H * 1.08)} L ${pt(A * 0.12, H * 1.08)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.60, -H * 0.54)} L ${pt(A * 0.84, -H * 0.54)} L ${pt(A * 0.84, H * 0.54)} L ${pt(A * 0.60, H * 0.54)}" fill="none" stroke="${eye}" stroke-width="1.35" stroke-opacity="0.72"/>`;
  } else if (formId === 'bauhaus') {
    sculptD = `M ${pt(A * 0.26, -H * 1.10)} L ${pt(A * 0.98, H * 1.10)} L ${pt(A * 0.68, H * 1.10)} L ${pt(A * 0.06, -H * 1.10)} Z`;
    const [cx, cy] = xy(A * 0.54, -H * 0.22);
    extraMarkup = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(H * 0.50)}" fill="none" stroke="${accent}" stroke-width="1.25" stroke-opacity="0.68"/>
      <path d="M ${pt(A * 0.24, -H * 1.12)} L ${pt(A * 0.98, H * 1.12)}" fill="none" stroke="${eye}" stroke-width="1.5" stroke-opacity="0.72"/>`;
  } else if (formId === 'sumie_wave') {
    sculptD = `M ${pt(A * 1.00, -H * 1.12)} C ${pt(A * 0.86, -H * 0.34)} ${pt(A * 0.64, H * 0.40)} ${pt(A * 0.32, H * 1.10)} C ${pt(A * 0.16, H * 1.00)} ${pt(A * 0.42, H * 0.28)} ${pt(A * 0.72, -H * 0.42)} C ${pt(A * 0.84, -H * 0.74)} ${pt(A * 0.82, -H * 1.04)} ${pt(A * 1.00, -H * 1.12)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.96, -H * 1.14)} C ${pt(A * 0.74, -H * 0.28)} ${pt(A * 0.58, H * 0.34)} ${pt(A * 0.28, H * 1.12)}" fill="none" stroke="#eab949" stroke-width="1.8" stroke-linecap="round"/>`;
  } else if (formId === 'solar_horizon') {
    sculptD = `M ${pt(A * 0.98, -H * 1.18)} C ${pt(A * 0.54, -H * 0.74)} ${pt(A * 0.54, H * 0.74)} ${pt(A * 0.98, H * 1.18)} C ${pt(A * 0.76, H * 1.20)} ${pt(A * 0.22, H * 0.68)} ${pt(A * 0.22, 0)} C ${pt(A * 0.22, -H * 0.68)} ${pt(A * 0.76, -H * 1.20)} ${pt(A * 0.98, -H * 1.18)} Z`;
    const [sx, sy] = xy(A * 0.80, 0);
    extraMarkup = `<path d="M ${pt(A * 0.82, -H * 1.08)} Q ${pt(A * 0.30, 0)} ${pt(A * 0.82, H * 1.08)}" fill="none" stroke="${accent}" stroke-width="1.05" stroke-opacity="0.62"/>
      <circle cx="${f1(sx)}" cy="${f1(sy)}" r="9.5" fill="${accent}" fill-opacity="0.28" stroke="${eye}" stroke-width="1.1"/>`;
  } else if (formId === 'artdeco') {
    sculptD = `M ${pt(A * 0.98, -H * 1.20)} L ${pt(A * 0.32, -H * 0.14)} L ${pt(A * 0.98, H * 1.20)} L ${pt(A * 0.72, H * 1.20)} L ${pt(A * 0.14, H * 0.14)} L ${pt(A * 0.14, -H * 0.14)} L ${pt(A * 0.72, -H * 1.20)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.84, -H * 1.14)} L ${pt(A * 0.26, 0)} L ${pt(A * 0.84, H * 1.14)}" fill="none" stroke="${accent}" stroke-width="1.05" stroke-opacity="0.65"/>`;
  } else if (formId === 'totem') {
    sculptD = `M ${pt(A * 0.96, -H * 1.22)} C ${pt(A * 0.60, -H * 0.98)} ${pt(A * 0.30, -H * 0.54)} ${pt(A * 0.28, 0)} C ${pt(A * 0.30, H * 0.54)} ${pt(A * 0.60, H * 0.98)} ${pt(A * 0.96, H * 1.22)} C ${pt(A * 0.68, H * 1.26)} ${pt(A * 0.12, H * 0.68)} ${pt(A * 0.12, 0)} C ${pt(A * 0.12, -H * 0.68)} ${pt(A * 0.68, -H * 1.26)} ${pt(A * 0.96, -H * 1.22)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.84, -H * 1.06)} Q ${pt(A * 0.42, 0)} ${pt(A * 0.84, H * 1.06)}" fill="none" stroke="${eye}" stroke-width="1.15" stroke-dasharray="5 4" stroke-opacity="0.58"/>`;
  } else if (formId === 'stained_glass') {
    sculptD = `M ${pt(A * 0.90, -H * 1.16)} C ${pt(A * 0.32, -H * 0.72)} ${pt(A * 0.94, H * 0.08)} ${pt(A * 0.44, H * 1.12)} C ${pt(A * 0.22, H * 1.08)} ${pt(A * 0.68, H * 0.10)} ${pt(A * 0.16, -H * 0.70)} C ${pt(A * 0.40, -H * 1.12)} ${pt(A * 0.72, -H * 1.20)} ${pt(A * 0.90, -H * 1.16)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.84, -H * 1.12)} C ${pt(A * 0.26, -H * 0.68)} ${pt(A * 0.90, H * 0.10)} ${pt(A * 0.38, H * 1.12)}" fill="none" stroke="url(#saGoldBezel)" stroke-width="1.6"/>`;
  } else if (formId === 'terraces') {
    sculptD = `M ${pt(A * 0.96, -H * 1.18)} C ${pt(A * 0.58, -H * 0.84)} ${pt(A * 0.34, -H * 0.34)} ${pt(A * 0.34, 0)} C ${pt(A * 0.34, H * 0.34)} ${pt(A * 0.58, H * 0.84)} ${pt(A * 0.96, H * 1.18)} L ${pt(A * 0.74, H * 1.18)} C ${pt(A * 0.40, H * 0.82)} ${pt(A * 0.18, H * 0.32)} ${pt(A * 0.18, 0)} C ${pt(A * 0.18, -H * 0.32)} ${pt(A * 0.40, -H * 0.82)} ${pt(A * 0.74, -H * 1.18)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.90, -H * 0.92)} Q ${pt(A * 0.46, 0)} ${pt(A * 0.90, H * 0.92)}" fill="none" stroke="url(#saGoldBezel)" stroke-width="1.35"/>`;
  } else if (formId === 'lyre_wing') {
    sculptD = `M ${pt(A * 0.94, -H * 1.20)} C ${pt(A * 0.54, -H * 0.82)} ${pt(A * 0.28, -H * 0.36)} ${pt(A * 0.32, 0)} C ${pt(A * 0.28, H * 0.36)} ${pt(A * 0.54, H * 0.82)} ${pt(A * 0.94, H * 1.20)} C ${pt(A * 0.66, H * 1.12)} ${pt(A * 0.14, H * 0.62)} ${pt(A * 0.16, 0)} C ${pt(A * 0.14, -H * 0.62)} ${pt(A * 0.66, -H * 1.12)} ${pt(A * 0.94, -H * 1.20)} Z`;
    extraMarkup = `<path d="M ${pt(A * 0.88, -H * 1.10)} Q ${pt(A * 0.26, 0)} ${pt(A * 0.88, H * 1.10)}" fill="none" stroke="${eye}" stroke-width="1.1" stroke-opacity="0.62"/>`;
  } else {
    // orbital
    sculptD = `M ${pt(A * 0.84, -H * 1.16)} C ${pt(A * 0.40, -H * 0.62)} ${pt(A * 0.92, H * 0.34)} ${pt(A * 0.94, H * 1.14)} C ${pt(A * 0.70, H * 1.18)} ${pt(A * 0.62, H * 0.32)} ${pt(A * 0.20, -H * 0.50)} C ${pt(A * 0.34, -H * 0.92)} ${pt(A * 0.60, -H * 1.16)} ${pt(A * 0.84, -H * 1.16)} Z`;
    const [ox, oy] = xy(A * 0.58, 0);
    extraMarkup = `<circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(H * 0.82)}" fill="none" stroke="${accent}" stroke-width="1.05" stroke-opacity="0.52" stroke-dasharray="4 3"/>
      <circle cx="${f1(ox)}" cy="${f1(oy)}" r="${f1(H * 0.44)}" fill="none" stroke="${eye}" stroke-width="0.85" stroke-opacity="0.44"/>`;
  }

  // Cordas convergindo da pestana até os 6/7/8 nós escultóricos clicáveis
  const numStrings = stringsInfo.length;
  const nodeR = isVert ? (numStrings >= 8 ? 10.6 : 12.0) : (numStrings >= 8 ? 11.4 : 13.0);
  const stringsParts = [];
  const nodesParts = [];

  stringsInfo.forEach((s, slotIdx) => {
    const openRel = s.openPerp - centerPerp;
    const uv = evalStringTunerUV(formId, slotIdx, numStrings, openRel, A);
    const [nx, ny] = mapHeadPt(frame, uv.u, uv.v);
    const anchorU = Math.max(8, uv.u - nodeR * 0.85);
    const anchorV = openRel + (uv.v - openRel) * 0.86;
    const [ax, ay] = mapHeadPt(frame, anchorU, anchorV);

    const axEnd = openAxis + awayDir * anchorU;
    const c1 = openAxis + awayDir * (anchorU * 0.48);
    const c2 = openAxis + awayDir * (anchorU * 0.72);
    const strD = isVert
      ? `M ${f1(s.openPerp)},${f1(nutAxis)} L ${f1(s.openPerp)},${f1(openAxis)} C ${f1(s.openPerp)},${f1(c1)} ${f1(ax)},${f1(c2)} ${f1(ax)},${f1(ay)}`
      : `M ${f1(nutAxis)},${f1(s.openPerp)} L ${f1(openAxis)},${f1(s.openPerp)} C ${f1(c1)},${f1(s.openPerp)} ${f1(c2)},${f1(ay)} ${f1(ax)},${f1(ay)}`;

    const sColor = s.isWound ? pal.bassString : pal.trebleString;
    stringsParts.push(`<path d="${strD}" fill="none" stroke="rgba(0,0,0,0.40)" stroke-width="${(s.strokeW + 0.5).toFixed(2)}" transform="translate(1,1.4)"/>`);
    stringsParts.push(`<path d="${strD}" fill="none" stroke="${sColor}" stroke-width="${s.strokeW.toFixed(2)}" opacity="0.88"/>`);
    stringsParts.push(`<circle cx="${f1(ax)}" cy="${f1(ay)}" r="2.4" fill="${peg.chamberTop}" stroke="${collar}" stroke-width="1"/>`);

    // Silhueta exclusiva do nó de afinação por forma artística
    let shapeSvg = '';
    if (formId === 'orbital' || formId === 'faceted_prism') {
      shapeSvg = `<polygon points="${starPoints(0, 0, 8, nodeR * 1.14, nodeR * 0.86)}" fill="url(#saNodeFill)" stroke="${accent}" stroke-width="1.1"/>
        <circle cx="0" cy="0" r="${f1(nodeR * 0.76)}" fill="url(#saNodeCore)" stroke="${eye}" stroke-width="0.55" stroke-opacity="0.45"/>`;
    } else if (formId === 'artdeco') {
      const d = nodeR * 1.04; const c = d * 0.48;
      shapeSvg = `<polygon points="${f1(-c)},${f1(-d)} ${f1(c)},${f1(-d)} ${f1(d)},${f1(-c)} ${f1(d)},${f1(c)} ${f1(c)},${f1(d)} ${f1(-c)},${f1(d)} ${f1(-d)},${f1(c)} ${f1(-d)},${f1(-c)}" fill="url(#saNodeFill)" stroke="${accent}" stroke-width="1.2"/>
        <circle cx="0" cy="0" r="${f1(nodeR * 0.74)}" fill="url(#saNodeCore)"/>`;
    } else if (formId === 'sumie_wave' || formId === 'monolith_portal') {
      const side = nodeR * 1.88;
      shapeSvg = `<rect x="${f1(-side / 2)}" y="${f1(-side / 2)}" width="${f1(side)}" height="${f1(side)}" rx="${formId === 'sumie_wave' ? '5.5' : '2'}" fill="url(#saNodeFill)" stroke="${formId === 'sumie_wave' ? '#eab949' : accent}" stroke-width="1.2"/>
        <rect x="${f1(-side * 0.39)}" y="${f1(-side * 0.39)}" width="${f1(side * 0.78)}" height="${f1(side * 0.78)}" rx="${formId === 'sumie_wave' ? '3.5' : '1'}" fill="url(#saNodeCore)"/>`;
    } else if (formId === 'mosaic_star') {
      const sq = nodeR * 1.66;
      shapeSvg = `<rect x="${f1(-sq / 2)}" y="${f1(-sq / 2)}" width="${f1(sq)}" height="${f1(sq)}" rx="1.4" fill="url(#saNodeFill)" stroke="${accent}" stroke-width="1.1"/>
        <rect x="${f1(-sq / 2)}" y="${f1(-sq / 2)}" width="${f1(sq)}" height="${f1(sq)}" rx="1.4" transform="rotate(45)" fill="url(#saNodeCore)" stroke="${eye}" stroke-width="0.85"/>`;
    } else if (formId === 'solar_horizon' || formId === 'baroque') {
      shapeSvg = `<ellipse cx="0" cy="0" rx="${f1(nodeR * 1.12)}" ry="${f1(nodeR * 0.94)}" fill="url(#saNodeFill)" stroke="${accent}" stroke-width="1.25"/>
        <ellipse cx="0" cy="0" rx="${f1(nodeR * 0.84)}" ry="${f1(nodeR * 0.70)}" fill="url(#saNodeCore)"/>`;
    } else if (formId === 'ogival') {
      shapeSvg = `<polygon points="${starPoints(0, 0, 6, nodeR * 1.16, nodeR * 0.88)}" fill="url(#saNodeFill)" stroke="${accent}" stroke-width="1.15"/>
        <circle cx="0" cy="0" r="${f1(nodeR * 0.74)}" fill="url(#saNodeCore)"/>`;
    } else if (formId === 'neoconcrete') {
      shapeSvg = `<path d="M ${f1(-nodeR * 1.15)},${f1(-nodeR * 0.22)} A ${f1(nodeR * 1.16)},${f1(nodeR * 1.16)} 0 0 1 ${f1(nodeR * 0.94)},${f1(-nodeR * 0.68)}" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="${f1(nodeR * 0.96)}" fill="url(#saNodeCore)" stroke="${accent}" stroke-width="1.15"/>`;
    } else if (formId === 'bauhaus') {
      shapeSvg = `<circle cx="0" cy="0" r="${f1(nodeR * 1.06)}" fill="none" stroke="${accent}" stroke-width="1.05" stroke-opacity="0.75"/>
        <circle cx="0" cy="0" r="${f1(nodeR * 0.88)}" fill="url(#saNodeCore)" stroke="${eye}" stroke-width="0.9"/>
        <circle cx="${f1(-nodeR * 0.78)}" cy="${f1(-nodeR * 0.58)}" r="2.1" fill="${accent}"/>`;
    } else {
      shapeSvg = `<circle cx="0" cy="0" r="${f1(nodeR * 1.04)}" fill="url(#saNodeFill)" stroke="${accent}" stroke-width="1.15"/>
        <circle cx="0" cy="0" r="${f1(nodeR * 0.80)}" fill="url(#saNodeCore)" stroke="${eye}" stroke-width="0.6" stroke-opacity="0.45"/>`;
    }

    nodesParts.push(`
      <g class="guitar-peg-node" data-peg-str="${s.strIdx}" data-peg-q="${s.openQ}" transform="translate(${f1(nx)}, ${f1(ny)})" style="cursor:pointer" role="button" aria-label="Corda ${s.guitarStrNum} ${s.noteLabel}">
        <circle cx="0" cy="0" r="${f1(nodeR + 3.5)}" fill="transparent"/>
        ${shapeSvg}
        <text x="0" y="${f1(-nodeR * 0.22)}" text-anchor="middle" fill="${collar}" font-size="6.6" font-weight="700" pointer-events="none">${s.guitarStrNum}ª</text>
        <text x="0" y="${f1(nodeR * 0.44)}" text-anchor="middle" fill="#fbf6ec" font-size="${nodeR < 11.5 ? '8.4' : '9.4'}" font-weight="800" pointer-events="none">${s.noteLabel}</text>
      </g>
    `);
  });

  return `
    <g class="guitar-headstock-group" data-artistic-form="${formId}">
      <path class="guitar-headstock-body" d="${sculptD}" fill="url(#saHeadSculptGrad)" fill-opacity="0.76" stroke="${accent}" stroke-width="1.2" stroke-opacity="0.82" filter="url(#saArtShadow)"/>
      <g pointer-events="none">${extraMarkup}</g>
      <g pointer-events="none">${stringsParts.join('')}</g>
      ${nodesParts.join('')}
    </g>
  `;
}

/**
 * Renderiza o Corpo Escultórico aberto (16 formas) + Foco Acústico / Captador clicável (16 formas).
 */
export function renderGuitarBodySculpture(cfg) {
  const { formId, luthier, isVert, dir, axisOrigin, farAxis, centerPerp, neckHalfPerp, maxHalfPerp } = cfg;
  const pal = luthier.palette;
  const accent = pal.rosetteRing;
  const inlay = pal.inlayStripe || pal.sadaf;
  const frame = { isVert, dir, axisOrigin, centerPerp };
  const farU = Math.abs(farAxis - axisOrigin);
  const hE = neckHalfPerp;
  const W = maxHalfPerp;
  const fU = Math.min(farU * 0.56, 72);
  const R = Math.min(34, W * 0.24);
  const [focalX, focalY] = mapBodyPt(frame, fU, 0);

  const pt = (u, v) => {
    const [x, y] = mapBodyPt(frame, u, v);
    return `${f1(x)},${f1(y)}`;
  };
  const xy = (u, v) => mapBodyPt(frame, u, v);

  let primaryD = '';
  let planes = [];
  let lines = '';

  if (formId === 'neoconcrete') {
    primaryD = `M ${pt(-4, -hE * 0.94)} C ${pt(32, -W * 1.02)} ${pt(100, -W * 0.90)} ${pt(farU, -W * 0.42)} L ${pt(farU, -W * 0.06)} C ${pt(90, -W * 0.24)} ${pt(40, -W * 0.34)} ${pt(-4, -hE * 0.30)} Z`;
    planes.push(`<path d="M ${pt(18, W * 0.24)} L ${pt(farU, W * 0.14)} L ${pt(farU, W * 0.92)} L ${pt(44, W * 0.86)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.82" stroke="${accent}" stroke-width="1"/>`);
    lines = `<path d="M ${pt(4, -hE * 0.90)} C ${pt(42, -W * 0.98)} ${pt(102, -W * 0.84)} ${pt(farU - 2, -W * 0.38)}" fill="none" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.78"/>`;
  } else if (formId === 'ogival') {
    primaryD = `M ${pt(-4, -hE * 0.90)} C ${pt(22, -W * 1.00)} ${pt(82, -W * 1.02)} ${pt(farU, -W * 0.42)} L ${pt(farU, W * 0.42)} C ${pt(82, W * 1.02)} ${pt(22, W * 1.00)} ${pt(-4, hE * 0.90)} C ${pt(18, W * 0.42)} ${pt(18, -W * 0.42)} ${pt(-4, -hE * 0.90)} Z`;
    planes.push(`<path d="M ${pt(20, -W * 0.76)} C ${pt(60, -W * 0.94)} ${pt(104, -W * 0.74)} ${pt(farU, -W * 0.24)} L ${pt(farU, -W * 0.54)} C ${pt(100, -W * 0.92)} ${pt(54, -W * 1.04)} ${pt(20, -W * 0.76)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.76" stroke="${accent}" stroke-width="1"/>`);
  } else if (formId === 'faceted_prism') {
    primaryD = `M ${pt(-2, -hE * 0.92)} L ${pt(36, -W * 0.92)} L ${pt(92, -W * 1.00)} L ${pt(farU, -W * 0.52)} L ${pt(farU, W * 0.52)} L ${pt(92, W * 1.00)} L ${pt(36, W * 0.92)} L ${pt(-2, hE * 0.92)} Z`;
    planes.push(`<path d="M ${pt(40, -W * 0.84)} L ${pt(90, -W * 0.92)} L ${pt(farU - 8, -W * 0.60)} L ${pt(76, -W * 0.52)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.78" stroke="${inlay}" stroke-width="1"/>`);
  } else if (formId === 'baroque') {
    primaryD = `M ${pt(-4, -hE * 0.86)} C ${pt(26, -W * 0.82)} ${pt(70, -W * 1.06)} ${pt(farU, -W * 0.70)} L ${pt(farU, W * 0.70)} C ${pt(70, W * 1.06)} ${pt(26, W * 0.82)} ${pt(-4, hE * 0.86)} Z`;
    lines = `<path d="M ${pt(6, -hE * 0.62)} C ${pt(48, -W * 0.76)} ${pt(96, -W * 0.82)} ${pt(farU - 4, -W * 0.54)} M ${pt(6, hE * 0.62)} C ${pt(48, W * 0.76)} ${pt(96, W * 0.82)} ${pt(farU - 4, W * 0.54)}" fill="none" stroke="${inlay}" stroke-width="1" stroke-opacity="0.54"/>`;
  } else if (formId === 'mosaic_star') {
    primaryD = `M ${pt(-2, -hE * 0.88)} C ${pt(16, -W * 1.06)} ${pt(74, -W * 1.04)} ${pt(110, -W * 0.74)} L ${pt(farU, -W * 0.64)} L ${pt(farU, W * 0.64)} L ${pt(110, W * 0.74)} C ${pt(74, W * 1.04)} ${pt(16, W * 1.06)} ${pt(-2, hE * 0.88)} Z`;
    planes.push(`<path d="M ${pt(24, -W * 0.90)} L ${pt(68, -W * 0.96)} L ${pt(96, -W * 0.76)} L ${pt(50, -W * 0.70)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.80" stroke="${accent}" stroke-width="1"/>`);
  } else if (formId === 'botanical_crown') {
    primaryD = `M ${pt(-4, -hE * 0.88)} C ${pt(32, -W * 1.02)} ${pt(80, -W * 0.88)} ${pt(118, -W * 0.96)} L ${pt(farU, -W * 0.46)} L ${pt(farU, W * 0.46)} L ${pt(118, W * 0.96)} C ${pt(80, W * 0.88)} ${pt(32, W * 1.02)} ${pt(-4, hE * 0.88)} Z`;
    lines = `<path d="M ${pt(12, -W * 0.72)} C ${pt(54, -W * 0.90)} ${pt(92, -W * 0.66)} ${pt(farU - 4, -W * 0.50)}" fill="none" stroke="${accent}" stroke-width="1.2" stroke-opacity="0.65"/>`;
  } else if (formId === 'monolith_portal') {
    primaryD = `M ${pt(2, -W * 0.86)} L ${pt(farU, -W * 0.86)} L ${pt(farU, W * 0.86)} L ${pt(2, W * 0.86)} L ${pt(2, W * 0.52)} L ${pt(26, W * 0.52)} L ${pt(26, -W * 0.52)} L ${pt(2, -W * 0.52)} Z`;
    planes.push(`<path d="M ${pt(36, -W * 0.76)} L ${pt(farU - 8, -W * 0.76)} L ${pt(farU - 8, -W * 0.54)} L ${pt(36, -W * 0.54)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.82" stroke="${accent}" stroke-width="1"/>
      <path d="M ${pt(36, W * 0.54)} L ${pt(farU - 8, W * 0.54)} L ${pt(farU - 8, W * 0.76)} L ${pt(36, W * 0.76)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.82" stroke="${accent}" stroke-width="1"/>`);
  } else if (formId === 'bauhaus') {
    primaryD = `M ${pt(10, -W * 0.90)} A 118,118 0 0 ${isVert ? 1 : (dir > 0 ? 1 : 0)} ${pt(farU, W * 0.20)} L ${pt(farU, -W * 0.90)} Z`;
    planes.push(`<path d="M ${pt(24, W * 0.34)} C ${pt(64, W * 0.16)} ${pt(112, W * 0.36)} ${pt(farU, W * 0.86)} L ${pt(44, W * 0.94)} C ${pt(16, W * 0.82)} ${pt(10, W * 0.50)} ${pt(24, W * 0.34)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.78" stroke="${accent}" stroke-width="1"/>`);
    const [cx, cy] = xy(48, -W * 0.54);
    lines = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="19" fill="none" stroke="${accent}" stroke-width="1.35" stroke-opacity="0.68"/>`;
  } else if (formId === 'sumie_wave') {
    primaryD = `M ${pt(4, -W * 0.76)} C ${pt(42, -W * 1.02)} ${pt(96, -W * 0.88)} ${pt(farU, -W * 0.52)} L ${pt(farU, -W * 0.12)} C ${pt(92, -W * 0.40)} ${pt(44, -W * 0.50)} ${pt(4, -W * 0.76)} Z`;
    planes.push(`<path d="M ${pt(20, W * 0.82)} C ${pt(54, W * 0.44)} ${pt(98, W * 0.34)} ${pt(farU, W * 0.54)} L ${pt(farU, W * 0.94)} C ${pt(96, W * 0.92)} ${pt(56, W * 0.94)} ${pt(20, W * 0.82)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.84" stroke="${accent}" stroke-width="0.95"/>`);
    lines = `<path d="M ${pt(12, -W * 0.70)} C ${pt(44, -W * 0.44)} ${pt(64, -8)} ${pt(90, W * 0.22)} S ${pt(122, W * 0.56)} ${pt(farU - 4, W * 0.72)}" fill="none" stroke="#eab949" stroke-width="1.8" stroke-linecap="round"/>`;
  } else if (formId === 'stained_glass') {
    primaryD = `M ${pt(-4, -hE * 0.86)} C ${pt(20, -W * 1.04)} ${pt(86, -W * 0.98)} ${pt(farU, -W * 0.44)} C ${pt(104, -W * 0.08)} ${pt(64, W * 0.14)} ${pt(26, -W * 0.16)} C ${pt(8, -W * 0.30)} ${pt(0, -hE * 0.56)} ${pt(-4, -hE * 0.86)} Z`;
    planes.push(`<path d="M ${pt(24, W * 0.56)} C ${pt(60, W * 0.92)} ${pt(106, W * 0.90)} ${pt(farU, W * 0.62)} C ${pt(104, W * 0.70)} ${pt(62, W * 0.62)} ${pt(24, W * 0.56)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.84" stroke="${accent}" stroke-width="1"/>`);
  } else if (formId === 'solar_horizon') {
    primaryD = `M ${pt(4, -hE * 0.76)} C ${pt(36, -W * 1.02)} ${pt(98, -W * 0.96)} ${pt(farU, -W * 0.76)} L ${pt(farU, -W * 0.30)} C ${pt(90, -W * 0.42)} ${pt(42, -W * 0.48)} ${pt(4, -hE * 0.76)} Z`;
    planes.push(`<path d="M ${pt(4, hE * 0.76)} C ${pt(36, W * 1.02)} ${pt(98, W * 0.96)} ${pt(farU, W * 0.76)} L ${pt(farU, W * 0.30)} C ${pt(90, W * 0.42)} ${pt(42, W * 0.48)} ${pt(4, hE * 0.76)} Z" fill="url(#saSoundboardGrad)" fill-opacity="0.84" stroke="${accent}" stroke-width="1.2"/>`);
  } else if (formId === 'artdeco') {
    primaryD = `M ${pt(12, -W * 0.82)} C ${pt(60, -W * 1.00)} ${pt(110, -W * 0.94)} ${pt(farU, -W * 0.80)} L ${pt(farU, -W * 0.42)} C ${pt(104, -W * 0.56)} ${pt(60, -W * 0.60)} ${pt(12, -W * 0.82)} Z`;
    planes.push(
      `<path d="M ${pt(12, W * 0.82)} C ${pt(60, W * 1.00)} ${pt(110, W * 0.94)} ${pt(farU, W * 0.80)} L ${pt(farU, W * 0.42)} C ${pt(104, W * 0.56)} ${pt(60, W * 0.60)} ${pt(12, W * 0.82)} Z" fill="url(#saSoundboardGrad)" fill-opacity="0.82" stroke="${accent}" stroke-width="1.2"/>`,
      `<path d="M ${pt(32, -W * 0.40)} C ${pt(78, -W * 0.52)} ${pt(116, -W * 0.44)} ${pt(farU, -W * 0.30)} L ${pt(farU, W * 0.30)} C ${pt(116, W * 0.44)} ${pt(78, W * 0.52)} ${pt(32, W * 0.40)} C ${pt(50, 0)} ${pt(50, 0)} ${pt(32, -W * 0.40)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.62" stroke="${inlay}" stroke-width="0.9"/>`
    );
  } else if (formId === 'totem') {
    primaryD = `M ${pt(8, -W * 0.70)} C ${pt(44, -W * 1.02)} ${pt(100, -W * 0.94)} ${pt(farU, -W * 0.62)} C ${pt(98, -W * 0.64)} ${pt(54, -W * 0.62)} ${pt(22, -W * 0.26)} C ${pt(12, -W * 0.42)} ${pt(8, -W * 0.56)} ${pt(8, -W * 0.70)} Z`;
    planes.push(`<path d="M ${pt(8, W * 0.70)} C ${pt(44, W * 1.02)} ${pt(100, W * 0.94)} ${pt(farU, W * 0.62)} C ${pt(98, W * 0.64)} ${pt(54, W * 0.62)} ${pt(22, W * 0.26)} C ${pt(12, W * 0.42)} ${pt(8, W * 0.56)} ${pt(8, W * 0.70)} Z" fill="url(#saSoundboardGrad)" fill-opacity="0.86" stroke="${accent}" stroke-width="1.2"/>`);
  } else if (formId === 'lyre_wing') {
    primaryD = `M ${pt(6, -hE * 0.74)} C ${pt(40, -W * 1.00)} ${pt(100, -W * 0.92)} ${pt(farU, -W * 0.42)} C ${pt(98, -W * 0.54)} ${pt(48, -W * 0.46)} ${pt(6, -hE * 0.74)} Z`;
    planes.push(`<path d="M ${pt(6, hE * 0.74)} C ${pt(40, W * 1.00)} ${pt(100, W * 0.92)} ${pt(farU, W * 0.42)} C ${pt(98, W * 0.54)} ${pt(48, W * 0.46)} ${pt(6, hE * 0.74)} Z" fill="url(#saSoundboardGrad)" fill-opacity="0.84" stroke="${accent}" stroke-width="1.15"/>`);
  } else if (formId === 'terraces') {
    primaryD = `M ${pt(14, -W * 0.92)} C ${pt(72, -W * 0.98)} ${pt(118, -W * 0.68)} ${pt(farU, -W * 0.32)} L ${pt(farU, -W * 0.08)} C ${pt(110, -W * 0.38)} ${pt(68, -W * 0.62)} ${pt(14, -W * 0.56)} Z`;
    planes.push(`<path d="M ${pt(14, W * 0.92)} C ${pt(72, W * 0.98)} ${pt(118, W * 0.68)} ${pt(farU, W * 0.32)} L ${pt(farU, W * 0.08)} C ${pt(110, W * 0.38)} ${pt(68, W * 0.62)} ${pt(14, W * 0.56)} Z" fill="url(#saSoundboardGrad)" fill-opacity="0.82" stroke="${accent}" stroke-width="1.15"/>`);
  } else {
    // orbital
    primaryD = `M ${pt(6, -W * 0.86)} C ${pt(52, -W * 1.02)} ${pt(110, -W * 0.76)} ${pt(farU, -W * 0.24)} C ${pt(104, -W * 0.44)} ${pt(60, -W * 0.54)} ${pt(16, -W * 0.34)} C ${pt(10, -W * 0.54)} ${pt(6, -W * 0.70)} ${pt(6, -W * 0.86)} Z`;
    planes.push(`<path d="M ${pt(20, W * 0.84)} C ${pt(64, W * 1.00)} ${pt(114, W * 0.82)} ${pt(farU, W * 0.34)} C ${pt(106, W * 0.52)} ${pt(66, W * 0.56)} ${pt(28, W * 0.36)} C ${pt(22, W * 0.54)} ${pt(20, W * 0.70)} ${pt(20, W * 0.84)} Z" fill="url(#saGlassPlaneB)" fill-opacity="0.82" stroke="${accent}" stroke-width="1.1"/>`);
    lines = `<circle cx="${f1(focalX)}" cy="${f1(focalY)}" r="${f1(W * 0.62)}" fill="none" stroke="${accent}" stroke-width="0.95" stroke-opacity="0.42" stroke-dasharray="5 4"/>`;
  }

  // Foco acústico / captador escultórico exclusivo por forma artística (clicável p/ tocar a escala!)
  let focalSvg = '';
  if (formId === 'orbital') {
    focalSvg = `<circle cx="${f1(focalX)}" cy="${f1(focalY)}" r="${f1(R * 1.04)}" fill="url(#saApertureCavity)" stroke="url(#saGoldBezel)" stroke-width="1.45"/>
      <polygon points="${starPoints(focalX, focalY, 8, R * 0.86, R * 0.38)}" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="0.95"/>`;
  } else if (formId === 'artdeco') {
    focalSvg = `<path d="M ${pt(fU - 20, -40)} C ${pt(fU + 16, -44)} ${pt(fU + 32, -18)} ${pt(fU + 32, 0)} C ${pt(fU + 32, 18)} ${pt(fU + 16, 44)} ${pt(fU - 20, 40)} C ${pt(fU - 8, 16)} ${pt(fU - 8, -16)} ${pt(fU - 20, -40)} Z" fill="url(#saApertureCavity)" stroke="${accent}" stroke-width="1.4"/>`;
  } else if (formId === 'ogival' || formId === 'faceted_prism') {
    const pts = formId === 'ogival' ? 12 : 16;
    focalSvg = `<polygon points="${starPoints(focalX, focalY, pts, R * 1.12, R * 0.82)}" fill="url(#saApertureCavity)" stroke="${accent}" stroke-width="1.35"/>
      <polygon points="${starPoints(focalX, focalY, 8, R * 0.68, R * 0.42)}" fill="none" stroke="${inlay}" stroke-width="0.95"/>`;
  } else if (formId === 'mosaic_star' || formId === 'monolith_portal') {
    const sq = R * 1.48;
    focalSvg = `<rect x="${f1(focalX - sq / 2)}" y="${f1(focalY - sq / 2)}" width="${f1(sq)}" height="${f1(sq)}" rx="2" fill="url(#saApertureCavity)" stroke="${accent}" stroke-width="1.45"/>
      <rect x="${f1(focalX - sq * 0.36)}" y="${f1(focalY - sq * 0.36)}" width="${f1(sq * 0.72)}" height="${f1(sq * 0.72)}" rx="1" ${formId === 'mosaic_star' ? `transform="rotate(45 ${f1(focalX)} ${f1(focalY)})"` : ''} fill="none" stroke="${inlay}" stroke-width="1.05"/>`;
  } else if (formId === 'sumie_wave') {
    focalSvg = `<path d="M ${pt(fU - 12, -46)} C ${pt(fU + 26, -36)} ${pt(fU + 28, 6)} ${pt(fU - 10, 18)} C ${pt(fU + 10, 0)} ${pt(fU + 8, -28)} ${pt(fU - 12, -46)} Z" fill="url(#saApertureCavity)" stroke="#eab949" stroke-width="1.4"/>`;
  } else if (formId === 'neoconcrete') {
    focalSvg = `<path d="M ${pt(fU - 14, -40)} C ${pt(fU + 28, -38)} ${pt(fU + 28, 18)} ${pt(fU - 10, 26)} Z" fill="url(#saApertureCavity)" stroke="${accent}" stroke-width="1.4"/>
      <path d="M ${pt(fU - 20, -4)} L ${pt(fU + 18, -26)} L ${pt(fU + 20, 18)} L ${pt(fU - 16, 36)} Z" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="1"/>`;
  } else if (formId === 'totem') {
    focalSvg = `<path d="M ${pt(fU, -W * 0.44)} C ${pt(fU + 22, -W * 0.18)} ${pt(fU + 22, W * 0.18)} ${pt(fU, W * 0.44)} C ${pt(fU - 18, W * 0.18)} ${pt(fU - 18, -W * 0.18)} ${pt(fU, -W * 0.44)} Z" fill="url(#saApertureCavity)" stroke="${accent}" stroke-width="1.45"/>`;
  } else if (formId === 'lyre_wing' || formId === 'botanical_crown') {
    focalSvg = `<path d="M ${pt(fU - 24, 0)} C ${pt(fU - 10, -26)} ${pt(fU + 16, -28)} ${pt(fU + 26, 0)} C ${pt(fU + 16, 28)} ${pt(fU - 10, 26)} ${pt(fU - 24, 0)} Z" fill="url(#saApertureCavity)" stroke="${accent}" stroke-width="1.35"/>
      <path d="M ${pt(fU - 12, 0)} Q ${pt(fU + 4, -12)} ${pt(fU + 14, 0)} Q ${pt(fU + 4, 12)} ${pt(fU - 12, 0)} Z" fill="${accent}" fill-opacity="0.24" stroke="${inlay}" stroke-width="0.9"/>`;
  } else {
    // solar_horizon / stained_glass / terraces / baroque / bauhaus
    focalSvg = `<circle cx="${f1(focalX)}" cy="${f1(focalY)}" r="${f1(R * 0.98)}" fill="url(#saApertureCavity)" stroke="${accent}" stroke-width="1.55"/>
      <circle cx="${f1(focalX)}" cy="${f1(focalY)}" r="${f1(R * 0.60)}" fill="${accent}" fill-opacity="0.22" stroke="${inlay}" stroke-width="1"/>`;
  }

  return `
    <g class="guitar-body-group" data-artistic-form="${formId}" mask="url(#saBodyFadeMask)">
      <path class="guitar-soundboard-body" d="${primaryD}" fill="url(#saSoundboardGrad)" fill-opacity="0.84" stroke="url(#saGoldBezel)" stroke-width="1.25" stroke-opacity="0.82"/>
      ${planes.join('')}
      <g pointer-events="none">${lines}</g>
    </g>
    <g class="guitar-acoustic-focal" data-artistic-form="${formId}" data-focal-play="1" style="cursor:pointer" role="button" aria-label="Tocar escala">
      ${focalSvg}
      <circle cx="${f1(focalX)}" cy="${f1(focalY)}" r="4.2" fill="${accent}" fill-opacity="0.62" pointer-events="none"/>
    </g>
  `;
}

/**
 * Filetes finos do braço + dissolução líquida suave na entrada do corpo (adaptados por tema).
 */
export function renderGuitarNeckDress({ formId, luthier, isVert, dir, nutAxis, endAxis, perpA, perpB }) {
  const pal = luthier.palette;
  const accent = pal.rosetteRing;
  const inlay = pal.inlayStripe || pal.sadaf;
  const d = isVert ? 1 : dir;
  const pt = (ax, pr) => (isVert ? `${f1(pr)},${f1(ax)}` : `${f1(ax)},${f1(pr)}`);
  const a1 = perpA + 2.8;
  const b1 = perpB - 2.8;
  const midP = (perpA + perpB) * 0.5;
  const half = Math.abs(perpB - perpA) * 0.5;
  const waveOut = 20;

  return `
    <g class="guitar-neck-dress" data-artistic-form="${formId}" pointer-events="none">
      <line x1="${isVert ? f1(a1) : f1(nutAxis)}" y1="${isVert ? f1(nutAxis) : f1(a1)}" x2="${isVert ? f1(a1) : f1(endAxis)}" y2="${isVert ? f1(endAxis) : f1(a1)}" stroke="${inlay}" stroke-width="0.85" opacity="0.42"/>
      <line x1="${isVert ? f1(b1) : f1(nutAxis)}" y1="${isVert ? f1(nutAxis) : f1(b1)}" x2="${isVert ? f1(b1) : f1(endAxis)}" y2="${isVert ? f1(endAxis) : f1(b1)}" stroke="${accent}" stroke-width="0.90" opacity="0.52"/>
      <path d="M ${pt(endAxis - d * 2, perpA)} C ${pt(endAxis + d * waveOut, midP - half * 0.52)} ${pt(endAxis + d * (waveOut * 0.35), midP + half * 0.16)} ${pt(endAxis + d * (waveOut * 0.65), perpB)} L ${pt(endAxis - d * 2, perpB)} Z" fill="url(#saNeckDissolve)" opacity="0.72"/>
    </g>
  `;
}

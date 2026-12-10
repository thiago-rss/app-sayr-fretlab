// @ts-check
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

export const THEMES = Object.freeze([
  {
    "id": "damascus_oud",
    "namePt": "Obsidiana Âmbar",
    "nameEn": "Obsidian Amber",
    "scheme": "dark",
    "motifId": "sadaf_octagram",
    "material": "obsidian",
    "shape": "fluid",
    "eraPt": "Escuro Quente",
    "eraEn": "Warm Dark",
    "ornamentTagPt": "Prisma · Fluido",
    "ornamentTagEn": "Prism · Fluid",
    "descPt": "Campo escuro âmbar-marfim com geometria abstrata e contraste AAA.",
    "descEn": "Warm amber-ivory dark field with abstract geometry and AAA contrast.",
    "fontPreview": "\"Cinzel\", Georgia, serif",
    "bgPrimary": "#120d09",
    "bgPanel": "#1c140e",
    "bgElevated": "#251b13",
    "bgControl": "#302318",
    "textPrimary": "#f7efe2",
    "textMuted": "#ccbba6",
    "accentGold": "#ebb95e",
    "accentMicro": "#d6a3f0",
    "accentCompare": "#6ec6ff",
    "ambientA": "#d98a2b",
    "ambientB": "#7a3e8c",
    "statusOk": "#5cd69a",
    "statusWarn": "#f0a94d",
    "statusDanger": "#f07575",
    "borderSubtle": "rgba(247, 232, 208, 0.14)",
    "borderStrong": "rgba(235, 185, 94, 0.36)",
    "inlayStyle": "armorial_sun",
    "nodeShape": "jewel",
    "themeColor": "#120d09",
    "fretboardHex": "#1c140e",
    "swatches": [
      "#120d09",
      "#251b13",
      "#ebb95e",
      "#6ec6ff",
      "#d6a3f0"
    ],
    "fretboard": {
      "woodStops": [
        "#251b13",
        "#1c140e",
        "#120d09"
      ],
      "bindingColor": "rgba(235, 185, 94, 0.36)",
      "inlayStyle": "armorial_sun",
      "inlayFill": "#ebb95e",
      "inlayStroke": "#6ec6ff",
      "nodeShape": "jewel",
      "bindingStroke": "#ebb95e",
      "fretStops": [
        "#ccbba6",
        "#f7efe2",
        "#302318"
      ],
      "grainColor": "transparent",
      "grainStyle": "#ebb95e",
      "headstockFill": "#ebb95e",
      "nutStops": [
        "#ebb95e",
        "#302318",
        "#ccbba6"
      ],
      "sideDotColor": "#ebb95e",
      "stringPlain": "#ebb95e",
      "stringWound": "#ebb95e"
    },
    "artisticForm": "orbital",
    "luthier": {
      "palette": {
        "soundboard": "#bd8d57",
        "soundboardEdge": "#744c26",
        "ebony": "#17120f",
        "ebonyLight": "#29201b",
        "ebonyDark": "#0b0807",
        "rosetteRing": "#d4a64e",
        "inlayStripe": "#ece2cf",
        "sadaf": "#efe5d4",
        "bassString": "#cf9342",
        "trebleString": "#dde5ef"
      },
      "pegbox": {
        "woodLight": "#573924",
        "woodMid": "#2e1c11",
        "woodDark": "#140b06",
        "chamberTop": "#080503",
        "trim": "#d8ac54",
        "collar": "#e1b760",
        "eye": "#f5edde"
      }
    }
  },
  {
    "id": "cairo_night",
    "namePt": "Índigo Noturno",
    "nameEn": "Midnight Indigo",
    "scheme": "dark",
    "motifId": "cairo_shamsa",
    "material": "lacquer",
    "shape": "fluid",
    "eraPt": "Azul Profundo",
    "eraEn": "Deep Indigo",
    "ornamentTagPt": "Órbita · Fluido",
    "ornamentTagEn": "Orbit · Fluid",
    "descPt": "Azul abissal abstrato com acentos dourados e linhas ciano.",
    "descEn": "Abstract deep indigo with gold accents and crisp cyan lines.",
    "fontPreview": "\"Space Grotesk\", sans-serif",
    "bgPrimary": "#08111d",
    "bgPanel": "#0f1c2e",
    "bgElevated": "#16273f",
    "bgControl": "#1e3352",
    "textPrimary": "#f0f6ff",
    "textMuted": "#a8bdd9",
    "accentGold": "#f5c656",
    "accentMicro": "#e09be8",
    "accentCompare": "#5ee2ff",
    "ambientA": "#1a5cc4",
    "ambientB": "#d49a2a",
    "statusOk": "#54dfa0",
    "statusWarn": "#f2b054",
    "statusDanger": "#f27979",
    "borderSubtle": "rgba(216, 234, 255, 0.14)",
    "borderStrong": "rgba(245, 198, 86, 0.36)",
    "inlayStyle": "doom_monolith",
    "nodeShape": "brass_ring",
    "themeColor": "#08111d",
    "fretboardHex": "#0f1c2e",
    "swatches": [
      "#08111d",
      "#16273f",
      "#f5c656",
      "#5ee2ff",
      "#e09be8"
    ],
    "fretboard": {
      "woodStops": [
        "#16273f",
        "#0f1c2e",
        "#08111d"
      ],
      "bindingColor": "rgba(245, 198, 86, 0.36)",
      "inlayStyle": "doom_monolith",
      "inlayFill": "#f5c656",
      "inlayStroke": "#5ee2ff",
      "nodeShape": "brass_ring",
      "bindingStroke": "#f5c656",
      "fretStops": [
        "#a8bdd9",
        "#f0f6ff",
        "#1e3352"
      ],
      "grainColor": "transparent",
      "grainStyle": "#f5c656",
      "headstockFill": "#f5c656",
      "nutStops": [
        "#f5c656",
        "#1e3352",
        "#a8bdd9"
      ],
      "sideDotColor": "#f5c656",
      "stringPlain": "#f5c656",
      "stringWound": "#f5c656"
    },
    "artisticForm": "lyre_wing",
    "luthier": {
      "palette": {
        "soundboard": "#d9c6a3",
        "soundboardEdge": "#85704e",
        "ebony": "#101826",
        "ebonyLight": "#1f2d45",
        "ebonyDark": "#070c14",
        "rosetteRing": "#e2bd6d",
        "inlayStripe": "#dfeef9",
        "sadaf": "#a9d4ea",
        "bassString": "#d8b26a",
        "trebleString": "#e4f0fb"
      },
      "pegbox": {
        "woodLight": "#2b3e5a",
        "woodMid": "#182538",
        "woodDark": "#0a101a",
        "chamberTop": "#05080e",
        "trim": "#e0b964",
        "collar": "#a9d4ea",
        "eye": "#f0f7ff"
      }
    }
  },
  {
    "id": "istanbul_ebony",
    "namePt": "Veludo Carmesim",
    "nameEn": "Crimson Velvet",
    "scheme": "dark",
    "motifId": "istanbul_tulip",
    "material": "lacquer",
    "shape": "editorial",
    "eraPt": "Editorial Escuro",
    "eraEn": "Dark Editorial",
    "ornamentTagPt": "Meridiano · Editorial",
    "ornamentTagEn": "Meridian · Editorial",
    "descPt": "Superfície carmesim profunda com tipografia editorial e ouro suave.",
    "descEn": "Deep crimson abstract surface with editorial typography and soft gold.",
    "fontPreview": "\"Cormorant Garamond\", Georgia, serif",
    "bgPrimary": "#17090e",
    "bgPanel": "#240f17",
    "bgElevated": "#311520",
    "bgControl": "#3f1c2a",
    "textPrimary": "#faf0f3",
    "textMuted": "#d9b2be",
    "accentGold": "#f2be63",
    "accentMicro": "#f59ec4",
    "accentCompare": "#6fd0ff",
    "ambientA": "#b52248",
    "ambientB": "#d99636",
    "statusOk": "#5ed99f",
    "statusWarn": "#f2ac52",
    "statusDanger": "#ff7a8a",
    "borderSubtle": "rgba(250, 224, 234, 0.15)",
    "borderStrong": "rgba(242, 190, 99, 0.36)",
    "inlayStyle": "archtop_split_block",
    "nodeShape": "bloom",
    "themeColor": "#17090e",
    "fretboardHex": "#240f17",
    "swatches": [
      "#17090e",
      "#311520",
      "#f2be63",
      "#6fd0ff",
      "#f59ec4"
    ],
    "fretboard": {
      "woodStops": [
        "#311520",
        "#240f17",
        "#17090e"
      ],
      "bindingColor": "rgba(242, 190, 99, 0.36)",
      "inlayStyle": "archtop_split_block",
      "inlayFill": "#f2be63",
      "inlayStroke": "#6fd0ff",
      "nodeShape": "bloom",
      "bindingStroke": "#f2be63",
      "fretStops": [
        "#d9b2be",
        "#faf0f3",
        "#3f1c2a"
      ],
      "grainColor": "transparent",
      "grainStyle": "#f2be63",
      "headstockFill": "#f2be63",
      "nutStops": [
        "#f2be63",
        "#3f1c2a",
        "#d9b2be"
      ],
      "sideDotColor": "#f2be63",
      "stringPlain": "#f2be63",
      "stringWound": "#f2be63"
    },
    "artisticForm": "botanical_crown",
    "luthier": {
      "palette": {
        "soundboard": "#c78c6c",
        "soundboardEdge": "#6e322e",
        "ebony": "#1e0e14",
        "ebonyLight": "#331823",
        "ebonyDark": "#0e0609",
        "rosetteRing": "#ebb65e",
        "inlayStripe": "#f5e2e8",
        "sadaf": "#f5dce4",
        "bassString": "#db9c58",
        "trebleString": "#f2e8ec"
      },
      "pegbox": {
        "woodLight": "#6b293b",
        "woodMid": "#3f1622",
        "woodDark": "#1b080e",
        "chamberTop": "#0c0407",
        "trim": "#ebb65e",
        "collar": "#f2c374",
        "eye": "#fff0f5"
      }
    }
  },
  {
    "id": "baghdad_cedar",
    "namePt": "Bronze Fumê",
    "nameEn": "Smoked Bronze",
    "scheme": "dark",
    "motifId": "baghdad_astrolabe",
    "material": "stone",
    "shape": "faceted",
    "eraPt": "Cobre Facetado",
    "eraEn": "Faceted Bronze",
    "ornamentTagPt": "Compasso · Facetado",
    "ornamentTagEn": "Compass · Faceted",
    "descPt": "Cobre abstrato e turquesa em geometria chanfrada de estúdio.",
    "descEn": "Abstract bronze and turquoise in precision faceted studio geometry.",
    "fontPreview": "\"Chakra Petch\", sans-serif",
    "bgPrimary": "#160e08",
    "bgPanel": "#22160d",
    "bgElevated": "#2d1e12",
    "bgControl": "#3a2718",
    "textPrimary": "#faf0e6",
    "textMuted": "#d6bca4",
    "accentGold": "#f5ae52",
    "accentMicro": "#e699b8",
    "accentCompare": "#6ec9e8",
    "ambientA": "#bf5c1d",
    "ambientB": "#2b7e8c",
    "statusOk": "#62d99b",
    "statusWarn": "#f2a84b",
    "statusDanger": "#f2776f",
    "borderSubtle": "rgba(250, 230, 212, 0.15)",
    "borderStrong": "rgba(245, 174, 82, 0.36)",
    "inlayStyle": "avant_crosshair",
    "nodeShape": "hex",
    "themeColor": "#160e08",
    "fretboardHex": "#22160d",
    "swatches": [
      "#160e08",
      "#2d1e12",
      "#f5ae52",
      "#6ec9e8",
      "#e699b8"
    ],
    "fretboard": {
      "woodStops": [
        "#2d1e12",
        "#22160d",
        "#160e08"
      ],
      "bindingColor": "rgba(245, 174, 82, 0.36)",
      "inlayStyle": "avant_crosshair",
      "inlayFill": "#f5ae52",
      "inlayStroke": "#6ec9e8",
      "nodeShape": "hex",
      "bindingStroke": "#f5ae52",
      "fretStops": [
        "#d6bca4",
        "#faf0e6",
        "#3a2718"
      ],
      "grainColor": "transparent",
      "grainStyle": "#f5ae52",
      "headstockFill": "#f5ae52",
      "nutStops": [
        "#f5ae52",
        "#3a2718",
        "#d6bca4"
      ],
      "sideDotColor": "#f5ae52",
      "stringPlain": "#f5ae52",
      "stringWound": "#f5ae52"
    },
    "artisticForm": "terraces",
    "luthier": {
      "palette": {
        "soundboard": "#ba6c42",
        "soundboardEdge": "#683219",
        "ebony": "#1e1410",
        "ebonyLight": "#302019",
        "ebonyDark": "#0e0806",
        "rosetteRing": "#e49d5d",
        "inlayStripe": "#e8dcc8",
        "sadaf": "#7cdcb2",
        "bassString": "#e09452",
        "trebleString": "#e8e3d8"
      },
      "pegbox": {
        "woodLight": "#65331d",
        "woodMid": "#3c1c0f",
        "woodDark": "#1c0c06",
        "chamberTop": "#0b0604",
        "trim": "#e49d5d",
        "collar": "#e8a86a",
        "eye": "#7cdcb2"
      }
    }
  },
  {
    "id": "isfahan_lapis",
    "namePt": "Lápis Profundo",
    "nameEn": "Deep Lapis",
    "scheme": "dark",
    "motifId": "isfahan_girih",
    "material": "ceramic",
    "shape": "faceted",
    "eraPt": "Mineral Azul",
    "eraEn": "Mineral Blue",
    "ornamentTagPt": "Malha · Facetado",
    "ornamentTagEn": "Lattice · Faceted",
    "descPt": "Azul mineral fosco com malha geométrica e brilho turquesa.",
    "descEn": "Matte mineral blue with geometric lattice and turquoise highlights.",
    "fontPreview": "\"Syne\", sans-serif",
    "bgPrimary": "#071129",
    "bgPanel": "#0d1c40",
    "bgElevated": "#132757",
    "bgControl": "#1a3470",
    "textPrimary": "#eef4ff",
    "textMuted": "#adc2eb",
    "accentGold": "#f5cb5c",
    "accentMicro": "#c9a8ff",
    "accentCompare": "#4be8e0",
    "ambientA": "#1c52db",
    "ambientB": "#0eb8b2",
    "statusOk": "#5ce3a7",
    "statusWarn": "#f5b65b",
    "statusDanger": "#f57c84",
    "borderSubtle": "rgba(210, 230, 255, 0.16)",
    "borderStrong": "rgba(75, 232, 224, 0.36)",
    "inlayStyle": "armorial_sun",
    "nodeShape": "hex",
    "themeColor": "#071129",
    "fretboardHex": "#0d1c40",
    "swatches": [
      "#071129",
      "#132757",
      "#f5cb5c",
      "#4be8e0",
      "#c9a8ff"
    ],
    "fretboard": {
      "woodStops": [
        "#132757",
        "#0d1c40",
        "#071129"
      ],
      "bindingColor": "rgba(75, 232, 224, 0.36)",
      "inlayStyle": "armorial_sun",
      "inlayFill": "#f5cb5c",
      "inlayStroke": "#4be8e0",
      "nodeShape": "hex",
      "bindingStroke": "#f5cb5c",
      "fretStops": [
        "#adc2eb",
        "#eef4ff",
        "#1a3470"
      ],
      "grainColor": "transparent",
      "grainStyle": "#f5cb5c",
      "headstockFill": "#f5cb5c",
      "nutStops": [
        "#f5cb5c",
        "#1a3470",
        "#adc2eb"
      ],
      "sideDotColor": "#f5cb5c",
      "stringPlain": "#f5cb5c",
      "stringWound": "#f5cb5c"
    },
    "artisticForm": "ogival",
    "luthier": {
      "palette": {
        "soundboard": "#b89054",
        "soundboardEdge": "#5c4223",
        "ebony": "#0e182c",
        "ebonyLight": "#1c2d4f",
        "ebonyDark": "#060c18",
        "rosetteRing": "#e5b95a",
        "inlayStripe": "#6fd1d4",
        "sadaf": "#f2e5c6",
        "bassString": "#d9a44a",
        "trebleString": "#dfeef7"
      },
      "pegbox": {
        "woodLight": "#264275",
        "woodMid": "#152748",
        "woodDark": "#091224",
        "chamberTop": "#050a16",
        "trim": "#e6ba5e",
        "collar": "#6fd1d4",
        "eye": "#f7eedb"
      }
    }
  },
  {
    "id": "aleppo_obsidian",
    "namePt": "Basalto Grafite",
    "nameEn": "Basalt Mono",
    "scheme": "dark",
    "motifId": "aleppo_hexagram",
    "material": "stone",
    "shape": "faceted",
    "eraPt": "Grafite Técnico",
    "eraEn": "Technical Slate",
    "ornamentTagPt": "Hexágono · Facetado",
    "ornamentTagEn": "Hex Grid · Faceted",
    "descPt": "Grafite minimalista de precisão com contraste metálico neutro.",
    "descEn": "Minimalist graphite surface with neutral metallic contrast.",
    "fontPreview": "\"JetBrains Mono\", monospace",
    "bgPrimary": "#0c1013",
    "bgPanel": "#151b20",
    "bgElevated": "#1e262d",
    "bgControl": "#28323b",
    "textPrimary": "#f2f6f9",
    "textMuted": "#b3c2cc",
    "accentGold": "#e6c273",
    "accentMicro": "#bfa8f5",
    "accentCompare": "#73d2ff",
    "ambientA": "#426680",
    "ambientB": "#a68849",
    "statusOk": "#5ad99e",
    "statusWarn": "#f0ae54",
    "statusDanger": "#f07878",
    "borderSubtle": "rgba(226, 238, 246, 0.14)",
    "borderStrong": "rgba(230, 194, 115, 0.34)",
    "inlayStyle": "offset_block",
    "nodeShape": "hex",
    "themeColor": "#0c1013",
    "fretboardHex": "#151b20",
    "swatches": [
      "#0c1013",
      "#1e262d",
      "#e6c273",
      "#73d2ff",
      "#bfa8f5"
    ],
    "fretboard": {
      "woodStops": [
        "#1e262d",
        "#151b20",
        "#0c1013"
      ],
      "bindingColor": "rgba(230, 194, 115, 0.34)",
      "inlayStyle": "offset_block",
      "inlayFill": "#e6c273",
      "inlayStroke": "#73d2ff",
      "nodeShape": "hex",
      "bindingStroke": "#e6c273",
      "fretStops": [
        "#b3c2cc",
        "#f2f6f9",
        "#28323b"
      ],
      "grainColor": "transparent",
      "grainStyle": "#e6c273",
      "headstockFill": "#e6c273",
      "nutStops": [
        "#e6c273",
        "#28323b",
        "#b3c2cc"
      ],
      "sideDotColor": "#e6c273",
      "stringPlain": "#e6c273",
      "stringWound": "#e6c273"
    },
    "artisticForm": "faceted_prism",
    "luthier": {
      "palette": {
        "soundboard": "#8a929e",
        "soundboardEdge": "#414954",
        "ebony": "#14191f",
        "ebonyLight": "#242d36",
        "ebonyDark": "#090c0f",
        "rosetteRing": "#e0bc6c",
        "inlayStripe": "#e4ecf2",
        "sadaf": "#e4edf5",
        "bassString": "#cfa862",
        "trebleString": "#e4edf6"
      },
      "pegbox": {
        "woodLight": "#36414c",
        "woodMid": "#202830",
        "woodDark": "#0e1217",
        "chamberTop": "#070a0d",
        "trim": "#e0bc6c",
        "collar": "#d6e2ec",
        "eye": "#f5f9fc"
      }
    }
  },
  {
    "id": "chiaroscuro",
    "namePt": "Chiaroscuro",
    "nameEn": "Chiaroscuro",
    "scheme": "dark",
    "motifId": "chiaroscuro_aperture",
    "material": "obsidian",
    "shape": "monolith",
    "eraPt": "Monolito Puro",
    "eraEn": "Pure Monolith",
    "ornamentTagPt": "Abertura · Monolito",
    "ornamentTagEn": "Aperture · Monolith",
    "descPt": "Preto absoluto de estúdio com contraste AAA e traço silencioso.",
    "descEn": "Absolute studio black with AAA contrast and quiet precision lines.",
    "fontPreview": "\"Space Mono\", monospace",
    "bgPrimary": "#050505",
    "bgPanel": "#0f0f0f",
    "bgElevated": "#181818",
    "bgControl": "#232323",
    "textPrimary": "#fcfcfc",
    "textMuted": "#bebebe",
    "accentGold": "#f7d070",
    "accentMicro": "#e0b0ff",
    "accentCompare": "#78caff",
    "ambientA": "#947324",
    "ambientB": "#3a3a3a",
    "statusOk": "#60e0a0",
    "statusWarn": "#f5b759",
    "statusDanger": "#f77c7c",
    "borderSubtle": "rgba(255, 255, 255, 0.14)",
    "borderStrong": "rgba(247, 208, 112, 0.38)",
    "inlayStyle": "avant_crosshair",
    "nodeShape": "bauhaus",
    "themeColor": "#050505",
    "fretboardHex": "#0f0f0f",
    "swatches": [
      "#050505",
      "#181818",
      "#f7d070",
      "#78caff",
      "#e0b0ff"
    ],
    "fretboard": {
      "woodStops": [
        "#181818",
        "#0f0f0f",
        "#050505"
      ],
      "bindingColor": "rgba(247, 208, 112, 0.38)",
      "inlayStyle": "avant_crosshair",
      "inlayFill": "#f7d070",
      "inlayStroke": "#78caff",
      "nodeShape": "bauhaus",
      "bindingStroke": "#f7d070",
      "fretStops": [
        "#bebebe",
        "#fcfcfc",
        "#232323"
      ],
      "grainColor": "transparent",
      "grainStyle": "#f7d070",
      "headstockFill": "#f7d070",
      "nutStops": [
        "#f7d070",
        "#232323",
        "#bebebe"
      ],
      "sideDotColor": "#f7d070",
      "stringPlain": "#f7d070",
      "stringWound": "#f7d070"
    },
    "artisticForm": "artdeco",
    "luthier": {
      "palette": {
        "soundboard": "#302c2a",
        "soundboardEdge": "#121114",
        "ebony": "#070709",
        "ebonyLight": "#18181f",
        "ebonyDark": "#010102",
        "rosetteRing": "#f4c86a",
        "inlayStripe": "#f5ebd4",
        "sadaf": "#f4c86a",
        "bassString": "#f0b956",
        "trebleString": "#f2f5fa"
      },
      "pegbox": {
        "woodLight": "#292830",
        "woodMid": "#15151b",
        "woodDark": "#060608",
        "chamberTop": "#000000",
        "trim": "#f4c86a",
        "collar": "#f7d078",
        "eye": "#ffffff"
      }
    }
  },
  {
    "id": "samarqand_teal",
    "namePt": "Turquesa Mineral",
    "nameEn": "Mineral Teal",
    "scheme": "dark",
    "motifId": "samarqand_mosaic",
    "material": "ceramic",
    "shape": "fluid",
    "eraPt": "Verde-Azul Escuro",
    "eraEn": "Deep Mineral Teal",
    "ornamentTagPt": "Onda · Fluido",
    "ornamentTagEn": "Wavefield · Fluid",
    "descPt": "Turquesa mineral profunda com acentos dourados e ciano.",
    "descEn": "Deep mineral teal with warm gold and cyan harmonic accents.",
    "fontPreview": "\"Plus Jakarta Sans\", sans-serif",
    "bgPrimary": "#05171a",
    "bgPanel": "#0a2529",
    "bgElevated": "#103338",
    "bgControl": "#164249",
    "textPrimary": "#ebfaf9",
    "textMuted": "#a1cfcc",
    "accentGold": "#f5c663",
    "accentMicro": "#d9a6f5",
    "accentCompare": "#5ee8ff",
    "ambientA": "#0e9494",
    "ambientB": "#cc922d",
    "statusOk": "#5ee3a6",
    "statusWarn": "#f2b257",
    "statusDanger": "#f27c7c",
    "borderSubtle": "rgba(210, 248, 246, 0.16)",
    "borderStrong": "rgba(94, 232, 255, 0.36)",
    "inlayStyle": "armorial_sun",
    "nodeShape": "ceramic",
    "themeColor": "#05171a",
    "fretboardHex": "#0a2529",
    "swatches": [
      "#05171a",
      "#103338",
      "#f5c663",
      "#5ee8ff",
      "#d9a6f5"
    ],
    "fretboard": {
      "woodStops": [
        "#103338",
        "#0a2529",
        "#05171a"
      ],
      "bindingColor": "rgba(94, 232, 255, 0.36)",
      "inlayStyle": "armorial_sun",
      "inlayFill": "#f5c663",
      "inlayStroke": "#5ee8ff",
      "nodeShape": "ceramic",
      "bindingStroke": "#f5c663",
      "fretStops": [
        "#a1cfcc",
        "#ebfaf9",
        "#164249"
      ],
      "grainColor": "transparent",
      "grainStyle": "#f5c663",
      "headstockFill": "#f5c663",
      "nutStops": [
        "#f5c663",
        "#164249",
        "#a1cfcc"
      ],
      "sideDotColor": "#f5c663",
      "stringPlain": "#f5c663",
      "stringWound": "#f5c663"
    },
    "artisticForm": "totem",
    "luthier": {
      "palette": {
        "soundboard": "#2d8084",
        "soundboardEdge": "#124246",
        "ebony": "#0b2024",
        "ebonyLight": "#15363c",
        "ebonyDark": "#051113",
        "rosetteRing": "#f2c45e",
        "inlayStripe": "#d4f5f2",
        "sadaf": "#94ece6",
        "bassString": "#e4b054",
        "trebleString": "#e0f7f6"
      },
      "pegbox": {
        "woodLight": "#1b4f54",
        "woodMid": "#0f3236",
        "woodDark": "#071a1c",
        "chamberTop": "#041012",
        "trim": "#f2c45e",
        "collar": "#7ae3dc",
        "eye": "#eefcfa"
      }
    }
  },
  {
    "id": "fez_ivory",
    "namePt": "Marfim Quente",
    "nameEn": "Warm Ivory",
    "scheme": "light",
    "motifId": "fez_zellige",
    "material": "ceramic",
    "shape": "fluid",
    "eraPt": "Claro Mineral",
    "eraEn": "Light Mineral",
    "ornamentTagPt": "Tesselação · Fluido",
    "ornamentTagEn": "Tessera · Fluid",
    "descPt": "Marfim luminoso abstrato com acentos ocre e cobalto de alta leitura.",
    "descEn": "Luminous abstract ivory with ochre and cobalt studio accents.",
    "fontPreview": "\"Fraunces\", Georgia, serif",
    "bgPrimary": "#f7f1e6",
    "bgPanel": "#ede4d5",
    "bgElevated": "#fdfaf4",
    "bgControl": "#e0d5c1",
    "textPrimary": "#1c140e",
    "textMuted": "#544638",
    "accentGold": "#854e05",
    "accentMicro": "#6b2896",
    "accentCompare": "#0c5594",
    "ambientA": "#cc8b2e",
    "ambientB": "#1e68ad",
    "statusOk": "#106b43",
    "statusWarn": "#8c4d06",
    "statusDanger": "#a82020",
    "borderSubtle": "rgba(28, 20, 14, 0.14)",
    "borderStrong": "rgba(133, 78, 5, 0.38)",
    "inlayStyle": "armorial_sun",
    "nodeShape": "ceramic",
    "themeColor": "#f7f1e6",
    "fretboardHex": "#ede4d5",
    "swatches": [
      "#f7f1e6",
      "#fdfaf4",
      "#854e05",
      "#0c5594",
      "#6b2896"
    ],
    "fretboard": {
      "woodStops": [
        "#fdfaf4",
        "#ede4d5",
        "#f7f1e6"
      ],
      "bindingColor": "rgba(133, 78, 5, 0.38)",
      "inlayStyle": "armorial_sun",
      "inlayFill": "#854e05",
      "inlayStroke": "#0c5594",
      "nodeShape": "ceramic",
      "bindingStroke": "#854e05",
      "fretStops": [
        "#544638",
        "#e0d5c1",
        "#1c140e"
      ],
      "grainColor": "transparent",
      "grainStyle": "#854e05",
      "headstockFill": "#854e05",
      "nutStops": [
        "#854e05",
        "#e0d5c1",
        "#544638"
      ],
      "sideDotColor": "#854e05",
      "stringPlain": "#854e05",
      "stringWound": "#854e05"
    },
    "artisticForm": "solar_horizon",
    "luthier": {
      "palette": {
        "soundboard": "#d6a464",
        "soundboardEdge": "#95612c",
        "ebony": "#241711",
        "ebonyLight": "#39251b",
        "ebonyDark": "#130b07",
        "rosetteRing": "#b87d2a",
        "inlayStripe": "#f6ecd8",
        "sadaf": "#f2e4c8",
        "bassString": "#c98634",
        "trebleString": "#f4efe6"
      },
      "pegbox": {
        "woodLight": "#784523",
        "woodMid": "#4d2a13",
        "woodDark": "#241207",
        "chamberTop": "#120904",
        "trim": "#c98f36",
        "collar": "#e3b254",
        "eye": "#fff6e5"
      }
    }
  },
  {
    "id": "tezhip_parchment",
    "namePt": "Pergaminho Claro",
    "nameEn": "Archival Vellum",
    "scheme": "light",
    "motifId": "tezhip_shamsa",
    "material": "vellum",
    "shape": "editorial",
    "eraPt": "Papel Editorial",
    "eraEn": "Editorial Paper",
    "ornamentTagPt": "Rosácea · Editorial",
    "ornamentTagEn": "Rosette · Editorial",
    "descPt": "Papel arquivístico claro com contraste profundo para longas sessões.",
    "descEn": "Light archival paper tone with deep contrast for long study sessions.",
    "fontPreview": "\"Playfair Display\", Georgia, serif",
    "bgPrimary": "#f6ecd8",
    "bgPanel": "#ebe0c6",
    "bgElevated": "#fcf6e9",
    "bgControl": "#dfd0af",
    "textPrimary": "#211509",
    "textMuted": "#59452d",
    "accentGold": "#874804",
    "accentMicro": "#78227a",
    "accentCompare": "#0f548c",
    "ambientA": "#cc801d",
    "ambientB": "#a12d44",
    "statusOk": "#126940",
    "statusWarn": "#874805",
    "statusDanger": "#a61f24",
    "borderSubtle": "rgba(33, 21, 9, 0.15)",
    "borderStrong": "rgba(135, 72, 4, 0.40)",
    "inlayStyle": "doom_monolith",
    "nodeShape": "hanko",
    "themeColor": "#f6ecd8",
    "fretboardHex": "#ebe0c6",
    "swatches": [
      "#f6ecd8",
      "#fcf6e9",
      "#874804",
      "#0f548c",
      "#78227a"
    ],
    "fretboard": {
      "woodStops": [
        "#fcf6e9",
        "#ebe0c6",
        "#f6ecd8"
      ],
      "bindingColor": "rgba(135, 72, 4, 0.40)",
      "inlayStyle": "doom_monolith",
      "inlayFill": "#874804",
      "inlayStroke": "#0f548c",
      "nodeShape": "hanko",
      "bindingStroke": "#874804",
      "fretStops": [
        "#59452d",
        "#dfd0af",
        "#211509"
      ],
      "grainColor": "transparent",
      "grainStyle": "#874804",
      "headstockFill": "#874804",
      "nutStops": [
        "#874804",
        "#dfd0af",
        "#59452d"
      ],
      "sideDotColor": "#874804",
      "stringPlain": "#874804",
      "stringWound": "#874804"
    },
    "artisticForm": "sumie_wave",
    "luthier": {
      "palette": {
        "soundboard": "#e4d3b3",
        "soundboardEdge": "#b09164",
        "ebony": "#1d2530",
        "ebonyLight": "#2f3c4e",
        "ebonyDark": "#10151c",
        "rosetteRing": "#c48d2d",
        "inlayStripe": "#faf3e4",
        "sadaf": "#fcf7ec",
        "bassString": "#c88d32",
        "trebleString": "#e8eff7"
      },
      "pegbox": {
        "woodLight": "#384f6e",
        "woodMid": "#213147",
        "woodDark": "#111a27",
        "chamberTop": "#0b121c",
        "trim": "#d49f3a",
        "collar": "#e0ac44",
        "eye": "#fff8eb"
      }
    }
  },
  {
    "id": "kufic_linen",
    "namePt": "Linho Suíço",
    "nameEn": "Swiss Linen",
    "scheme": "light",
    "motifId": "kufic_maze",
    "material": "linen",
    "shape": "monolith",
    "eraPt": "Grade Clara",
    "eraEn": "Light Grid",
    "ornamentTagPt": "Grade · Monolito",
    "ornamentTagEn": "Grid · Monolith",
    "descPt": "Superfície ortogonal limpa sobre linho frio de estúdio.",
    "descEn": "Clean orthogonal surface over cool studio linen.",
    "fontPreview": "\"Work Sans\", sans-serif",
    "bgPrimary": "#f3f4f6",
    "bgPanel": "#e6e9ef",
    "bgElevated": "#ffffff",
    "bgControl": "#d6dce6",
    "textPrimary": "#11161f",
    "textMuted": "#465061",
    "accentGold": "#734a06",
    "accentMicro": "#5d2b99",
    "accentCompare": "#0b5591",
    "ambientA": "#5a6e8c",
    "ambientB": "#ab7d29",
    "statusOk": "#116944",
    "statusWarn": "#8a4a05",
    "statusDanger": "#a82025",
    "borderSubtle": "rgba(17, 22, 31, 0.14)",
    "borderStrong": "rgba(17, 22, 31, 0.32)",
    "inlayStyle": "offset_block",
    "nodeShape": "bauhaus",
    "themeColor": "#f3f4f6",
    "fretboardHex": "#e6e9ef",
    "swatches": [
      "#f3f4f6",
      "#ffffff",
      "#734a06",
      "#0b5591",
      "#5d2b99"
    ],
    "fretboard": {
      "woodStops": [
        "#ffffff",
        "#e6e9ef",
        "#f3f4f6"
      ],
      "bindingColor": "rgba(17, 22, 31, 0.32)",
      "inlayStyle": "offset_block",
      "inlayFill": "#734a06",
      "inlayStroke": "#0b5591",
      "nodeShape": "bauhaus",
      "bindingStroke": "#734a06",
      "fretStops": [
        "#465061",
        "#d6dce6",
        "#11161f"
      ],
      "grainColor": "transparent",
      "grainStyle": "#734a06",
      "headstockFill": "#734a06",
      "nutStops": [
        "#734a06",
        "#d6dce6",
        "#465061"
      ],
      "sideDotColor": "#734a06",
      "stringPlain": "#734a06",
      "stringWound": "#734a06"
    },
    "artisticForm": "bauhaus",
    "luthier": {
      "palette": {
        "soundboard": "#e6dfd0",
        "soundboardEdge": "#beb095",
        "ebony": "#232730",
        "ebonyLight": "#363c4a",
        "ebonyDark": "#12151a",
        "rosetteRing": "#8c5a20",
        "inlayStripe": "#f5f5f2",
        "sadaf": "#d2dce8",
        "bassString": "#a6753d",
        "trebleString": "#eef2f6"
      },
      "pegbox": {
        "woodLight": "#404654",
        "woodMid": "#262a34",
        "woodDark": "#12141a",
        "chamberTop": "#0a0b0e",
        "trim": "#a87030",
        "collar": "#c49558",
        "eye": "#f8fafc"
      }
    }
  },
  {
    "id": "andalus_sand",
    "namePt": "Névoa Terracota",
    "nameEn": "Terracotta Mist",
    "scheme": "light",
    "motifId": "andalus_arch",
    "material": "stone",
    "shape": "editorial",
    "eraPt": "Areia Editorial",
    "eraEn": "Warm Sand",
    "ornamentTagPt": "Arco · Editorial",
    "ornamentTagEn": "Arch · Editorial",
    "descPt": "Areia cálida com acentos terracota em equilíbrio editorial.",
    "descEn": "Warm sand surface with soft terracotta editorial accents.",
    "fontPreview": "\"Cormorant Garamond\", Georgia, serif",
    "bgPrimary": "#f8ede2",
    "bgPanel": "#efe0d0",
    "bgElevated": "#fff9f2",
    "bgControl": "#e3cfba",
    "textPrimary": "#24140c",
    "textMuted": "#5c4334",
    "accentGold": "#8f4207",
    "accentMicro": "#7a2678",
    "accentCompare": "#0f5885",
    "ambientA": "#cf5d27",
    "ambientB": "#bd8728",
    "statusOk": "#14663f",
    "statusWarn": "#8c4506",
    "statusDanger": "#a32121",
    "borderSubtle": "rgba(36, 20, 12, 0.15)",
    "borderStrong": "rgba(143, 66, 7, 0.38)",
    "inlayStyle": "archtop_split_block",
    "nodeShape": "bloom",
    "themeColor": "#f8ede2",
    "fretboardHex": "#efe0d0",
    "swatches": [
      "#f8ede2",
      "#fff9f2",
      "#8f4207",
      "#0f5885",
      "#7a2678"
    ],
    "fretboard": {
      "woodStops": [
        "#fff9f2",
        "#efe0d0",
        "#f8ede2"
      ],
      "bindingColor": "rgba(143, 66, 7, 0.38)",
      "inlayStyle": "archtop_split_block",
      "inlayFill": "#8f4207",
      "inlayStroke": "#0f5885",
      "nodeShape": "bloom",
      "bindingStroke": "#8f4207",
      "fretStops": [
        "#5c4334",
        "#e3cfba",
        "#24140c"
      ],
      "grainColor": "transparent",
      "grainStyle": "#8f4207",
      "headstockFill": "#8f4207",
      "nutStops": [
        "#8f4207",
        "#e3cfba",
        "#5c4334"
      ],
      "sideDotColor": "#8f4207",
      "stringPlain": "#8f4207",
      "stringWound": "#8f4207"
    },
    "artisticForm": "stained_glass",
    "luthier": {
      "palette": {
        "soundboard": "#e5c696",
        "soundboardEdge": "#aa7745",
        "ebony": "#2d1c15",
        "ebonyLight": "#452c21",
        "ebonyDark": "#180e0a",
        "rosetteRing": "#b8502e",
        "inlayStripe": "#f8f0e2",
        "sadaf": "#6ca0cf",
        "bassString": "#cc7a3d",
        "trebleString": "#f7f3eb"
      },
      "pegbox": {
        "woodLight": "#8a4227",
        "woodMid": "#5b2816",
        "woodDark": "#2b1209",
        "chamberTop": "#140804",
        "trim": "#d47344",
        "collar": "#e09a5c",
        "eye": "#9ac5ec"
      }
    }
  },
  {
    "id": "cordoba_stone",
    "namePt": "Calcário Neutro",
    "nameEn": "Limestone",
    "scheme": "light",
    "motifId": "cordoba_ribs",
    "material": "stone",
    "shape": "faceted",
    "eraPt": "Pedra Facetada",
    "eraEn": "Faceted Stone",
    "ornamentTagPt": "Abóbada · Facetado",
    "ornamentTagEn": "Vault · Faceted",
    "descPt": "Pedra neutra clara cortada por linhas geométricas sutis.",
    "descEn": "Neutral light limestone crossed by subtle geometric lines.",
    "fontPreview": "\"DM Sans\", sans-serif",
    "bgPrimary": "#f2efe9",
    "bgPanel": "#e6e1d8",
    "bgElevated": "#faf8f4",
    "bgControl": "#d9d2c5",
    "textPrimary": "#1c1814",
    "textMuted": "#524a42",
    "accentGold": "#7d4b08",
    "accentMicro": "#6c2b8c",
    "accentCompare": "#0f5387",
    "ambientA": "#a33e29",
    "ambientB": "#a38246",
    "statusOk": "#146642",
    "statusWarn": "#874906",
    "statusDanger": "#a62121",
    "borderSubtle": "rgba(28, 24, 20, 0.15)",
    "borderStrong": "rgba(125, 75, 8, 0.36)",
    "inlayStyle": "avant_crosshair",
    "nodeShape": "hex",
    "themeColor": "#f2efe9",
    "fretboardHex": "#e6e1d8",
    "swatches": [
      "#f2efe9",
      "#faf8f4",
      "#7d4b08",
      "#0f5387",
      "#6c2b8c"
    ],
    "fretboard": {
      "woodStops": [
        "#faf8f4",
        "#e6e1d8",
        "#f2efe9"
      ],
      "bindingColor": "rgba(125, 75, 8, 0.36)",
      "inlayStyle": "avant_crosshair",
      "inlayFill": "#7d4b08",
      "inlayStroke": "#0f5387",
      "nodeShape": "hex",
      "bindingStroke": "#7d4b08",
      "fretStops": [
        "#524a42",
        "#d9d2c5",
        "#1c1814"
      ],
      "grainColor": "transparent",
      "grainStyle": "#7d4b08",
      "headstockFill": "#7d4b08",
      "nutStops": [
        "#7d4b08",
        "#d9d2c5",
        "#524a42"
      ],
      "sideDotColor": "#7d4b08",
      "stringPlain": "#7d4b08",
      "stringWound": "#7d4b08"
    },
    "artisticForm": "baroque",
    "luthier": {
      "palette": {
        "soundboard": "#c9975a",
        "soundboardEdge": "#7a4d22",
        "ebony": "#231812",
        "ebonyLight": "#38271d",
        "ebonyDark": "#120c08",
        "rosetteRing": "#b36e28",
        "inlayStripe": "#f2e6d0",
        "sadaf": "#f4ead8",
        "bassString": "#c78538",
        "trebleString": "#f2ebe0"
      },
      "pegbox": {
        "woodLight": "#694022",
        "woodMid": "#402411",
        "woodDark": "#1d1007",
        "chamberTop": "#0e0703",
        "trim": "#c98534",
        "collar": "#dfa450",
        "eye": "#faf0dc"
      }
    }
  },
  {
    "id": "nile_papyrus",
    "namePt": "Sálvia Botânica",
    "nameEn": "Botanical Sage",
    "scheme": "light",
    "motifId": "nile_lotus",
    "material": "vellum",
    "shape": "fluid",
    "eraPt": "Verde Mineral",
    "eraEn": "Mineral Sage",
    "ornamentTagPt": "Folha · Fluido",
    "ornamentTagEn": "Leaf · Fluid",
    "descPt": "Verde mineral claro sereno com leitura descansada.",
    "descEn": "Serene light mineral sage with effortless readability.",
    "fontPreview": "\"Shippori Mincho\", serif",
    "bgPrimary": "#eff5ed",
    "bgPanel": "#e1ece0",
    "bgElevated": "#f9fcf8",
    "bgControl": "#d1e2cf",
    "textPrimary": "#111f14",
    "textMuted": "#3f5744",
    "accentGold": "#6e4e05",
    "accentMicro": "#652b8f",
    "accentCompare": "#0d5985",
    "ambientA": "#2b8a57",
    "ambientB": "#ba9029",
    "statusOk": "#10663d",
    "statusWarn": "#854906",
    "statusDanger": "#a32121",
    "borderSubtle": "rgba(17, 31, 20, 0.14)",
    "borderStrong": "rgba(16, 102, 61, 0.36)",
    "inlayStyle": "pearl_dot",
    "nodeShape": "ceramic",
    "themeColor": "#eff5ed",
    "fretboardHex": "#e1ece0",
    "swatches": [
      "#eff5ed",
      "#f9fcf8",
      "#6e4e05",
      "#0d5985",
      "#652b8f"
    ],
    "fretboard": {
      "woodStops": [
        "#f9fcf8",
        "#e1ece0",
        "#eff5ed"
      ],
      "bindingColor": "rgba(16, 102, 61, 0.36)",
      "inlayStyle": "pearl_dot",
      "inlayFill": "#6e4e05",
      "inlayStroke": "#0d5985",
      "nodeShape": "ceramic",
      "bindingStroke": "#6e4e05",
      "fretStops": [
        "#3f5744",
        "#d1e2cf",
        "#111f14"
      ],
      "grainColor": "transparent",
      "grainStyle": "#6e4e05",
      "headstockFill": "#6e4e05",
      "nutStops": [
        "#6e4e05",
        "#d1e2cf",
        "#3f5744"
      ],
      "sideDotColor": "#6e4e05",
      "stringPlain": "#6e4e05",
      "stringWound": "#6e4e05"
    },
    "artisticForm": "mosaic_star",
    "luthier": {
      "palette": {
        "soundboard": "#cfa266",
        "soundboardEdge": "#855a2c",
        "ebony": "#162720",
        "ebonyLight": "#254035",
        "ebonyDark": "#0b1611",
        "rosetteRing": "#187c64",
        "inlayStripe": "#f3ecdc",
        "sadaf": "#f5f0e2",
        "bassString": "#c2863a",
        "trebleString": "#f4f2ea"
      },
      "pegbox": {
        "woodLight": "#245749",
        "woodMid": "#15382f",
        "woodDark": "#0a1c17",
        "chamberTop": "#06120f",
        "trim": "#c99445",
        "collar": "#d9a857",
        "eye": "#faf6ec"
      }
    }
  },
  {
    "id": "levant_marble",
    "namePt": "Quartzo Rosa",
    "nameEn": "Rose Quartz",
    "scheme": "light",
    "motifId": "levant_ablaq",
    "material": "stone",
    "shape": "monolith",
    "eraPt": "Mármore Claro",
    "eraEn": "Light Marble",
    "ornamentTagPt": "Estrato · Monolito",
    "ornamentTagEn": "Strata · Monolith",
    "descPt": "Mármore suave com contraste violeta e ocre arquitetônico.",
    "descEn": "Soft marble tone with architectural plum and ochre contrast.",
    "fontPreview": "\"Oswald\", sans-serif",
    "bgPrimary": "#f6f0f5",
    "bgPanel": "#ebe2ea",
    "bgElevated": "#fdfafd",
    "bgControl": "#dfd2de",
    "textPrimary": "#1f131f",
    "textMuted": "#544254",
    "accentGold": "#7d4a07",
    "accentMicro": "#6e2294",
    "accentCompare": "#11528c",
    "ambientA": "#943e8f",
    "ambientB": "#bd8131",
    "statusOk": "#126641",
    "statusWarn": "#874805",
    "statusDanger": "#a32028",
    "borderSubtle": "rgba(31, 19, 31, 0.14)",
    "borderStrong": "rgba(110, 34, 148, 0.36)",
    "inlayStyle": "doom_monolith",
    "nodeShape": "hanko",
    "themeColor": "#f6f0f5",
    "fretboardHex": "#ebe2ea",
    "swatches": [
      "#f6f0f5",
      "#fdfafd",
      "#7d4a07",
      "#11528c",
      "#6e2294"
    ],
    "fretboard": {
      "woodStops": [
        "#fdfafd",
        "#ebe2ea",
        "#f6f0f5"
      ],
      "bindingColor": "rgba(110, 34, 148, 0.36)",
      "inlayStyle": "doom_monolith",
      "inlayFill": "#7d4a07",
      "inlayStroke": "#11528c",
      "nodeShape": "hanko",
      "bindingStroke": "#7d4a07",
      "fretStops": [
        "#544254",
        "#dfd2de",
        "#1f131f"
      ],
      "grainColor": "transparent",
      "grainStyle": "#7d4a07",
      "headstockFill": "#7d4a07",
      "nutStops": [
        "#7d4a07",
        "#dfd2de",
        "#544254"
      ],
      "sideDotColor": "#7d4a07",
      "stringPlain": "#7d4a07",
      "stringWound": "#7d4a07"
    },
    "artisticForm": "monolith_portal",
    "luthier": {
      "palette": {
        "soundboard": "#d5c6d4",
        "soundboardEdge": "#8f798e",
        "ebony": "#241826",
        "ebonyLight": "#3a273d",
        "ebonyDark": "#120b14",
        "rosetteRing": "#8c4e96",
        "inlayStripe": "#f5eef5",
        "sadaf": "#efe4f2",
        "bassString": "#b8844c",
        "trebleString": "#f4eef7"
      },
      "pegbox": {
        "woodLight": "#57365c",
        "woodMid": "#351f38",
        "woodDark": "#180d1a",
        "chamberTop": "#0d060e",
        "trim": "#b88248",
        "collar": "#d6a468",
        "eye": "#faf2fc"
      }
    }
  },
  {
    "id": "bosphorus_day",
    "namePt": "Bruma Diurna",
    "nameEn": "Daylight Mist",
    "scheme": "light",
    "motifId": "bosphorus_compass",
    "material": "ceramic",
    "shape": "faceted",
    "eraPt": "Azul Claro",
    "eraEn": "Light Mist",
    "ornamentTagPt": "Horizonte · Facetado",
    "ornamentTagEn": "Horizon · Faceted",
    "descPt": "Azul névoa nítido com facetas limpas para uso à luz do dia.",
    "descEn": "Crisp mist blue with clean facets built for daylight clarity.",
    "fontPreview": "\"Space Grotesk\", sans-serif",
    "bgPrimary": "#edf4f9",
    "bgPanel": "#deeaf3",
    "bgElevated": "#f8fbfe",
    "bgControl": "#cddfed",
    "textPrimary": "#0d1b26",
    "textMuted": "#3d5366",
    "accentGold": "#7a4b06",
    "accentMicro": "#5f2a99",
    "accentCompare": "#0a5394",
    "ambientA": "#1b7dc2",
    "ambientB": "#bd8724",
    "statusOk": "#0f6642",
    "statusWarn": "#874905",
    "statusDanger": "#a61f26",
    "borderSubtle": "rgba(13, 27, 38, 0.14)",
    "borderStrong": "rgba(10, 83, 148, 0.36)",
    "inlayStyle": "avant_crosshair",
    "nodeShape": "brass_ring",
    "themeColor": "#edf4f9",
    "fretboardHex": "#deeaf3",
    "swatches": [
      "#edf4f9",
      "#f8fbfe",
      "#7a4b06",
      "#0a5394",
      "#5f2a99"
    ],
    "fretboard": {
      "woodStops": [
        "#f8fbfe",
        "#deeaf3",
        "#edf4f9"
      ],
      "bindingColor": "rgba(10, 83, 148, 0.36)",
      "inlayStyle": "avant_crosshair",
      "inlayFill": "#7a4b06",
      "inlayStroke": "#0a5394",
      "nodeShape": "brass_ring",
      "bindingStroke": "#7a4b06",
      "fretStops": [
        "#3d5366",
        "#cddfed",
        "#0d1b26"
      ],
      "grainColor": "transparent",
      "grainStyle": "#7a4b06",
      "headstockFill": "#7a4b06",
      "nutStops": [
        "#7a4b06",
        "#cddfed",
        "#3d5366"
      ],
      "sideDotColor": "#7a4b06",
      "stringPlain": "#7a4b06",
      "stringWound": "#7a4b06"
    },
    "artisticForm": "neoconcrete",
    "luthier": {
      "palette": {
        "soundboard": "#dfd0b4",
        "soundboardEdge": "#ab8b5e",
        "ebony": "#162436",
        "ebonyLight": "#263c57",
        "ebonyDark": "#0c1521",
        "rosetteRing": "#1f5da8",
        "inlayStripe": "#f5f2ea",
        "sadaf": "#f8f5ee",
        "bassString": "#c77d1e",
        "trebleString": "#dce6f2"
      },
      "pegbox": {
        "woodLight": "#2c4c78",
        "woodMid": "#1a304f",
        "woodDark": "#0e1b2e",
        "chamberTop": "#091220",
        "trim": "#dfa02e",
        "collar": "#e3a634",
        "eye": "#fff8eb"
      }
    }
  }
]);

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

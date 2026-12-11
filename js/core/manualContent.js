// @ts-check
/**
 * manualContent.js — Manual de Instruções (8 Capítulos) & Onboarding do Sayr FretLab (PT/EN)
 * Portado e adaptado do App Oud Visualizer para guitarra e baixo de 6, 7 e 8 cordas.
 */

export const MANUAL_CHAPTERS = Object.freeze([
  {
    id: 'ch1_stage',
    num: 1,
    titlePt: 'Palco, Braço 6/7/8 Cordas & Clareza',
    titleEn: 'Stage, 6/7/8-String Fretboard & Clarity',
    bodyPt: 'Use a barra de comando de 4 cápsulas para alternar Instrumento/Afinação, Escala/Tônica, Digitação (3NPS/CAGED/Livre) e Som. No topo, o ícone de olho liga/desliga a legenda e a paleta alterna entre os 16 temas WCAG e 4 arquiteturas.',
    bodyEn: 'Use the 4-capsule command bar to control Tuning, Scale/Root, Fingering (3NPS/CAGED/Free), and Sound. At the top bar, toggle the legend or open the 16-theme gallery and 4 shape architectures.'
  },
  {
    id: 'ch2_micro',
    num: 2,
    titlePt: 'Microtonalidade 24-TET, Zahfa & Micro-Bends',
    titleEn: '24-TET Microtonality, Zahfa & Micro-Bends',
    bodyPt: 'Graus neutros (meio-bemol / meio-sustenido) são marcados em destaque no braço com instrução de micro-bend (+50c) para guitarras com trastes ou posição exata para instrumentos fretless. Arraste horizontalmente no braço para testar Zahfa/Hazza.',
    bodyEn: 'Neutral quarter-tone degrees are highlighted with +50c micro-bend guidance for fretted guitars or exact positions for fretless instruments. Drag horizontally to audition continuous Zahfa/Hazza glides.'
  },
  {
    id: 'ch3_systems',
    num: 3,
    titlePt: 'Sistemas 3NPS, CAGED, Acordes & Voicings',
    titleEn: '3NPS, CAGED, Chords & Voicings',
    bodyPt: 'Na aba Harmonia, construa voicings adaptados à sua scordatura atual e descubra escalas compatíveis com qualquer acorde (ex.: m7(9)). Combine com o Comparador Modal A/B para visualizar exatamente quais notas mudam entre dois modos.',
    bodyEn: 'In Harmony, generate voicing maps adapted to your active tuning and match compatible scales to any chord. Pair with the A/B Modal Diff comparator to inspect exact pitch shifts between modes.'
  },
  {
    id: 'ch4_rhythm',
    num: 4,
    titlePt: 'Motor de Ritmo, Polimetria, Tap Tempo & Speed Trainer',
    titleEn: 'Rhythm Engine, Polymeter, Tap Tempo & Speed Trainer',
    bodyPt: 'Pratique Iqa\'at árabes e compassos compostos Aksak (7/8, 9/8, 10/8) com pulso polimétrico independente. Use Tap Tempo para marcar o andamento e ative o Speed Trainer para acelerar progressivamente a cada ciclo.',
    bodyEn: 'Practice Arabic Iqa\'at and Aksak odd meters alongside an independent polymetric pulse. Use Tap Tempo to set BPM naturally and enable Speed Trainer to step up tempo every N cycles.'
  },
  {
    id: 'ch5_vamp_xml',
    num: 5,
    titlePt: 'Vamp Modal, Estudos Procedurais & MusicXML 24-TET',
    titleEn: 'Modal Vamp, Procedural Etudes & 24-TET MusicXML',
    bodyPt: 'Monte ciclos de Vamp modal em loop para improvisar sobre mudanças de centro tonal. Na Pauta/TAB, exporte MIDI 24-TET ou MusicXML 4.0 e importe arquivos .musicxml externos direto para o braço.',
    bodyEn: 'Loop modal Vamp progressions to practice shifting tonal centers. In the Staff/TAB panel, export 24-TET MIDI or MusicXML 4.0 and import external .musicxml scores directly onto your fretboard.'
  },
  {
    id: 'ch6_scala_luthier',
    num: 6,
    titlePt: 'Laboratório Scala (.scl), N-EDO & Física de Tensão',
    titleEn: 'Scala (.scl) Lab, N-EDO & String Tension Physics',
    bodyPt: 'Gere divisões iguais 12/17/19/22/24/31/41/53-EDO ou razões puras (ex.: 11/9, 7/4) para projetar desvios em cents no braço. Na aba Luthier, compare tensão por corda em escalas multi-scale (25.5" a 27").',
    bodyEn: 'Generate 12–53 EDO or pure ratios to project exact cent offsets on the fretboard. In the Luthier tab, calculate per-string tension and multi-scale balance (25.5" to 27").'
  },
  {
    id: 'ch7_midi_pedal',
    num: 7,
    titlePt: 'Escuta ao Vivo, Web MIDI/MPE & Pedal Mãos-Livres',
    titleEn: 'Live Audio, Web MIDI/MPE & Hands-Free Pedal',
    bodyPt: 'Ative o microfone ou interface DI (com AudioWorklet YIN) para ver sua afinação no braço com rastro vivo. Conecte pedais MIDI (CC/PC) ou Bluetooth (PageDown/PageUp) no Mapeador de Pedal para trocar itens de Setlist ou disparar o Vamp sem tirar as mãos do instrumento.',
    bodyEn: 'Enable mic or DI input (with YIN AudioWorklet) to track pitch with a live fretboard trail. Map MIDI CC/PC or Bluetooth HID pedals to control Setlist, Vamp, Rhythm, or Zen mode hands-free.'
  },
  {
    id: 'ch8_hub_packs',
    num: 8,
    titlePt: 'Setlist de Palco, Pacotes .sayrpack & Sayr Hub',
    titleEn: 'Stage Setlist, .sayrpack Bundles & Sayr Hub',
    bodyPt: 'Salve snapshots e exporte tudo num único arquivo .sayrpack interoperável com o Oud Visualizer e o Sayr Melograph. Use os links do menu ⋯ para abrir a mesma escala e tema diretamente nos outros estúdios da suíte.',
    bodyEn: 'Save snapshots and bundle your work into a portable .sayrpack interoperable with Oud Visualizer and Sayr Melograph. Launch sister studios from the ⋯ menu preserving your active scale and theme.'
  }
]);

export const ONBOARDING_STEPS = Object.freeze([
  {
    titlePt: '1. Configure Instrumento e Escala',
    titleEn: '1. Pick Tuning and Scale',
    bodyPt: 'Escolha 6, 7 ou 8 cordas na barra flutuante e selecione qualquer Maqam ou escala microtonal. O braço adapta imediatamente as posições e marcas de +50c.',
    bodyEn: 'Pick 6, 7, or 8 strings in the floating bar and load any Maqam or modal scale. The fretboard adapts immediately with +50c microtonal cues.'
  },
  {
    titlePt: '2. Estude com Ritmo, Vamp e SRS',
    titleEn: '2. Practice with Rhythm, Vamp & SRS',
    bodyPt: 'Abra o Guia de Estudos para trilhar os 9 capítulos com Revisão Espaçada (SRS) e use o Speed Trainer no motor de Ritmo para evoluir o andamento com precisão.',
    bodyEn: 'Follow the 9-chapter Study Guide with Spaced Repetition (SRS) and use Rhythm Speed Trainer to step up BPM cleanly.'
  },
  {
    titlePt: '3. Mãos Livres e Ecossistema Sayr',
    titleEn: '3. Hands-Free & Sayr Ecosystem',
    bodyPt: 'Mapeie seu pedal MIDI/Bluetooth no menu ⋯, importe partituras MusicXML na Pauta e compartilhe pacotes .sayrpack com o Oud Visualizer e o Sayr Melograph.',
    bodyEn: 'Map your MIDI/Bluetooth pedal in the ⋯ menu, import MusicXML in Staff/TAB, and exchange .sayrpack files with Oud Visualizer and Sayr Melograph.'
  }
]);

/**
 * Busca capítulos do manual por palavra-chave.
 * @param {string} query
 * @param {string} [lang='pt']
 */
export function searchManualChapters(query, lang = 'pt') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [...MANUAL_CHAPTERS];
  const isEn = lang === 'en';
  return MANUAL_CHAPTERS.filter((ch) => {
    const hay = `${isEn ? ch.titleEn : ch.titlePt} ${isEn ? ch.bodyEn : ch.bodyPt}`.toLowerCase();
    return hay.includes(q);
  });
}

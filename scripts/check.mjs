/**
 * Pre-commit integrity validator for String Atlas v7.0
 * Run: node scripts/check.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { A4_Q, getReferenceA4, qToFreq, setReferenceA4 } from '../js/core/theory24.js';
import { DB } from '../js/core/database.js';
import { getState as getStoreState } from '../js/state/store.js';
import { ARCHITECTURES, THEMES, resolveThemeId } from '../js/core/themes.js';
import { getThemeBackdropWatermarkSvg, getThemeBrandMedallionSvg, getThemeCornerFiligreeSvg, getThemeFooterOrnamentSvg, getThemeHeaderBannerSvg, getThemePanelCrownSvg } from '../js/core/themeGraphics.js';
import { calculateSetTension, classifyTrussRodDelta, compareTensionSetups, getDefaultPackForCount, recommendBalancedGauges } from '../js/core/tensionEngine.js';
import { createCustomTuning, sanitizeCustomTuning } from '../js/core/customTunings.js';
import { FRET_DISPLAY_MODES, computeNoteGeometry, getNoteVisualTier, resolveFretDisplayPatch } from '../js/core/fretClarity.js';
import { generateVoicings } from '../js/core/voicingEngine.js';
import { ETUDE_PATTERNS, exportEtudeToAsciiTab, generateEtude } from '../js/core/etudeGenerator.js';
import { VAMP_PRESETS, buildVampFromCurrentLab } from '../js/core/vampEngine.js';
import { compareScales24, findParallelMutations, findPivotModulations } from '../js/core/modulationRadar.js';
import { MICRO_INTERVAL_SETS, createEarQuestion } from '../js/core/earTrainer.js';
import {
  exportEventsToMidi,
  exportEventsToMusicXML,
  exportVampToMidi
} from '../js/core/exportEngine.js';
import { buildEditorialPlateSvg, resolveCssVarsInSvg } from '../js/core/plateExporter.js';
import { SCALA_PRESETS, exportToSclText, mapScalaToFretboard, parseSclText } from '../js/core/scalaEngine.js';
import { buildMelographHubUrl, buildOudHubUrl, decodeSessionHash, encodeSessionHash } from '../js/core/sessionCodec.js';
import { escapeHtml, guardDeepLinkHash, safeExternalHref, safeParseUntrustedJson, sanitizeCsvCell, sanitizeSclText } from '../js/core/securityGuard.js';
import { SAYRPACK_SCHEMA, buildSayrPack, parseSayrPack } from '../js/core/sayrPack.js';
import { analyzeHarmonicBeating, analyzeIntervalPair, applyZahfaMagneticSnap, findNearestJustRatio, generateEdoScl, generateRatiosScl } from '../js/core/acousticBeatEngine.js';
import { centsToPolarAngle, computeAstrolabeNodes } from '../js/views/polarAstrolabeView.js';
import { CORE_LOCALES, isRtlLang, normalizeLang, SUPPORTED_LANGS } from '../js/core/i18nLocales.js';
import { t as i18nT } from '../js/core/i18n.js';
import { buildEvolutionSparklineSvg } from '../js/core/studyProgressLog.js';
import { detectTuningChangeAlert } from '../js/views/stageSetlistView.js';
import { GUITAR_ARTISTIC_FORMS } from '../js/views/guitarFormRenderer.js';
import { UI_ICONS, iconSvg } from '../js/core/uiIcons.js';
import { buildChordRecipe, findCompatibleScales } from '../js/core/chordBuilderEngine.js';
import { computeModalDiff24 } from '../js/core/modalDiffEngine.js';
import { compute3npsPattern, computeCagedPattern } from '../js/core/fingeringSystems.js';
import { MpeChannelAllocator, freqToMidiMpePacket, qToMidiMpePacket } from '../js/audio/midiMpeBridge.js';
import { buildAssignmentBundle, encodeAssignmentLink, parseAssignmentFromHash } from '../js/core/assignmentCodec.js';
import { STUDY_LESSONS, STUDY_LEVELS, STUDY_MODULES } from '../js/core/studyGuide.js';
import { GLOSSARY_CATEGORIES, GLOSSARY_TERMS } from '../js/core/glossary.js';
import { STUDY_DOSSIERS } from '../js/core/studyDossiers.js';
import { computeTuningInputCalibration, PitchStabilizer, analyzePitch24, buildConstraintFallbackChain, detectPitchYIN } from '../js/audio/pitchDetector.js';
import { generateStereoReverbImpulse, synthesizeKarplusStrongSamples } from '../js/audio/synthEngine.js';
import { isBluetoothDeviceLabel } from '../js/audio/mobileAudioGuard.js';

const ROOT = process.cwd();
let errors = 0;

function fail(msg) {
  console.error(`✖ ${msg}`);
  errors += 1;
}

function ok(msg) {
  console.log(`✔ ${msg}`);
}

const jsFiles = [
  'sw.js',
  'js/main.js',
  'js/state/store.js',
  'js/core/theory24.js',
  'js/core/database.js',
  'js/core/i18n.js',
  'js/core/themes.js',
  'js/core/themeGraphics.js',
  'js/core/customTunings.js',
  'js/core/fretClarity.js',
  'js/core/tensionEngine.js',
  'js/core/voicingEngine.js',
  'js/core/etudeGenerator.js',
  'js/core/vampEngine.js',
  'js/core/modulationRadar.js',
  'js/core/earTrainer.js',
  'js/core/exportEngine.js',
  'js/core/plateExporter.js',
  'js/core/scalaEngine.js',
  'js/core/sessionCodec.js',
  'js/core/securityGuard.js',
  'js/core/sayrSyncBridge.js',
  'js/core/soundPhysicsEngine.js',
  'js/core/sayrPack.js',
  'js/core/acousticBeatEngine.js',
  'js/audio/zahfaExpression.js',
  'js/views/polarAstrolabeView.js',
  'js/views/edoLabView.js',
  'js/core/i18nLocales.js',
  'js/core/uiIcons.js',
  'js/core/hubLauncher.js',
  'js/views/assignmentView.js',
  'js/core/assignmentCodec.js',
  'js/audio/worklets/yinPitchWorklet.js',
  'js/audio/workletPitchBridge.js',
  'js/audio/midiMpeBridge.js',
  'js/views/riffRecorderView.js',
  'js/views/modalDiffView.js',
  'js/core/fingeringSystems.js',
  'js/core/modalDiffEngine.js',
  'js/core/chordBuilderEngine.js',
  'js/core/studyProgressLog.js',
  'js/core/listenAndSee.js',
  'js/views/stageSetlistView.js',
  'js/views/atelierChromeView.js',
  'js/views/guitarFormRenderer.js',
  'js/core/studyGuide.js',
  'js/core/studyDossiers.js',
  'js/core/glossary.js',
  'js/audio/mobileAudioGuard.js',
  'js/audio/synthEngine.js',
  'js/audio/rhythmEngine.js',
  'js/audio/pitchDetector.js',
  'js/views/fretboardView.js',
  'js/views/deckPanelsView.js',
  'js/views/notationView.js',
  'js/views/themeDrawerView.js',
  'js/views/headerMenuView.js',
  'js/views/toastView.js',
  'js/views/radarView.js',
  'js/views/physicsLabView.js',
  'js/views/scalaView.js',
  'js/views/mobileNavView.js',
  'js/views/vampView.js',
  'js/views/earLabView.js',
  'js/views/snapshotsView.js',
  'js/views/commandPaletteView.js',
  'js/views/studyGuideView.js',
  'js/views/glossaryView.js',
  'js/views/lineModeView.js',
  'js/views/harmonyView.js',
  'js/views/etudeView.js',
  'js/views/rhythmView.js',
  'js/views/tensionView.js',
  'js/views/dossierView.js',
  'js/core/musicXmlImporter.js',
  'js/core/spacedReview.js',
  'js/core/rhythmTransport.js',
  'js/core/handsFreePedal.js',
  'js/core/improvArcEngine.js',
  'js/core/manualContent.js',
  'js/views/studioUtilitiesModalView.js'
];

// 1. Validate JS syntax across all modules
for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing JS file: ${rel}`);
    continue;
  }
  try {
    execSync(`node --check "${full}"`, { stdio: 'pipe' });
  } catch (err) {
    fail(`Syntax error in ${rel}: ${err.stderr?.toString() || err.message}`);
  }
}
if (errors === 0) ok(`JS syntax valid across ${jsFiles.length} modules`);

// 2. Validate 6-, 7-, and 8-string tunings & Voicing Solver across extended range
const scaleIds = new Set(DB.scales.map((s) => s.id));
const tuningIds = new Set(DB.tunings.map((t) => t.id));
const chordIds = new Set(DB.chords.map((c) => c.id));
const rhythmIds = new Set(DB.rhythms.map((r) => r.id));
const patternIds = new Set(ETUDE_PATTERNS.map((p) => p.id));

for (const tun of DB.tunings) {
  if (![6, 7, 8].includes(tun.stringsQ.length)) {
    fail(`Tuning ${tun.id} has unsupported string count: ${tun.stringsQ.length}`);
  }
}

for (const tunId of ['standard', 'b_standard', 'a_standard', '7_b_standard', '8_fs_standard', '8_drop_e']) {
  const tun = DB.tunings.find((t) => t.id === tunId);
  if (!tun) { fail(`Missing key tuning: ${tunId}`); continue; }
  for (const c of DB.chords) {
    const v = generateVoicings({ rootQ: 4, intervalsQ: c.intervalsQ, stringsQ: tun.stringsQ, limit: 4 });
    if (!v.length) fail(`0 voicings for ${c.id} on ${tunId}`);
  }
}
ok(`Validated ${DB.scales.length} scales, ${DB.tunings.length} tunings (6/7/8 strings) & ${DB.chords.length} chords`);

// 3. Validate Procedural Etudes + 24-TET MIDI & MusicXML 4.0 Exports on 6, 7 & 8 strings
const bayati = DB.scales.find((s) => s.id === 'maqam_bayati');
const dorian = DB.scales.find((s) => s.id === 'std_dorian');
const tun8 = DB.tunings.find((t) => t.id === '8_drop_e');

for (const pat of ETUDE_PATTERNS) {
  const etude = generateEtude({
    scale: bayati, rootQ: 4, stringsQ: tun8.stringsQ,
    microMode: 'bend', patternId: pat.id, zoneId: 'mid', groupingId: 'group5', length: 16, seed: 2
  });
  if (!etude.events.length) fail(`Etude returned 0 events on 8-string for ${pat.id}`);
  const ascii = exportEtudeToAsciiTab({ etude, scaleName: bayati.namePt, rootQ: 4, stringsQ: tun8.stringsQ, microMode: 'bend' });
  if (!ascii.includes('|')) fail(`Invalid 8-string ASCII tab for ${pat.id}`);
}

const sampleEtude = generateEtude({
  scale: bayati, rootQ: 4, stringsQ: tun8.stringsQ,
  microMode: 'bend', patternId: 'micro_bend_lab', zoneId: 'mid', groupingId: 'group5', length: 16, seed: 1
});
const midiBytes = exportEventsToMidi({ events: sampleEtude.events, bpm: 92, title: 'D Bayati 8-String' });
const headerStr = String.fromCharCode(...midiBytes.slice(0, 4));
if (headerStr !== 'MThd' || midiBytes.length < 60) fail('Invalid MIDI SMF0 binary header');
// Verify +50c quarter-tone pitch bend byte (0xE0, 0x00, 0x50) is emitted for Bayati microtones
let hasQuarterBend = false;
for (let i = 0; i < midiBytes.length - 2; i += 1) {
  if (midiBytes[i] === 0xe0 && midiBytes[i + 1] === 0x00 && midiBytes[i + 2] === 0x50) {
    hasQuarterBend = true;
    break;
  }
}
if (!hasQuarterBend) fail('MIDI export missing 24-TET +50c pitch bend message for Bayati');

const vampMidi = exportVampToMidi({
  steps: VAMP_PRESETS[0].steps,
  bpm: 88,
  beatsPerBar: 4,
  getChordIntervals: (cid) => (DB.chords.find((c) => c.id === cid) || DB.chords[0]).intervalsQ
});
if (String.fromCharCode(...vampMidi.slice(0, 4)) !== 'MThd') fail('Invalid Vamp MIDI binary');

const xmlOut = exportEventsToMusicXML({
  events: sampleEtude.events,
  stringsQ: tun8.stringsQ,
  bpm: 92,
  title: 'D Bayati 8-String'
});
if (!xmlOut.includes('<staff-lines>8</staff-lines>') || !xmlOut.includes('<bend-alter>0.5</bend-alter>')) {
  fail('MusicXML 4.0 export missing 8-string staff-lines or quarter-tone bend-alter');
}
ok('Validated 24-TET MIDI (.mid, SMF0 + RPN ±2st Pitch Bend) & MusicXML 4.0 (6/7/8-string TAB)');

// 4. Validate Modal Radar, Ear Trainer, Vamps, Codec & Study Guide
if (compareScales24({ rootA: 4, intervalsA: dorian.intervalsQ, rootB: 4, intervalsB: bayati.intervalsQ }).sharedCount < 5) {
  fail('Modal Radar comparison failed');
}
if (!findParallelMutations({ rootQ: 4, scale: bayati, allScales: DB.scales }).length ||
    !findPivotModulations({ rootQ: 4, scale: bayati, allScales: DB.scales }).length) {
  fail('Modal Radar empty results');
}
for (const mode of ['micro_intervals', 'scales_modes', 'chord_colors']) {
  const q = createEarQuestion({ mode, intervalSetId: MICRO_INTERVAL_SETS[0].id, scalePool: 'arabic', rootQ: 4, scales: DB.scales, chords: DB.chords });
  if (!q.choices.some((c) => c.id === q.answerId)) fail(`Ear Trainer failed for ${mode}`);
}
if (buildVampFromCurrentLab({ rootQ: 22, scale: bayati, chordId: 'min_maj7_9' }).length !== 2) fail('Vamp builder failed');
const dec = decodeSessionHash(encodeSessionHash({ scaleId: 'maqam_bayati', rootQ: 4, tuningId: '8_drop_e', microMode: 'bend', labelMode: 'note', chordId: 'quartal_3', voicingOverlayOn: false, harmonicsOn: false, rhythmId: 'iqa_maqsum', etudePatternId: 'linear_oud', vampPresetId: 'vamp_sayr_bayati', fretWindowOn: false, fretWindowStart: 0, fretWindowSpan: 5 }));
if (!dec || dec.t !== '8_drop_e') fail('Session codec failed for 8-string tuning');
const modIds = new Set(STUDY_MODULES.map((m) => m.id));
for (const l of STUDY_LESSONS) {
  if (!modIds.has(l.moduleId) || !STUDY_DOSSIERS[l.id] || !scaleIds.has(l.preset.scaleId) || !tuningIds.has(l.preset.tuningId) || !chordIds.has(l.preset.chordId) || !rhythmIds.has(l.preset.rhythmId) || !patternIds.has(l.preset.etudePatternId)) {
    fail(`Study lesson ${l.id} failed validation`);
  }
}
ok('Validated Modal Radar, Ear Trainer, Vamps, URL Codec & Progressive Study Guide');

// 5. Unit-test YIN 24-TET DSP engine down to 8-String Low E1 (41.2 Hz)!
const sr = 48000;
const testTones = [
  { label: 'E1 (8c Drop E)', hz: 41.203, expected: 'E1', maxErr: 0.4 },
  { label: 'A1 (A Std)', hz: 55.0, expected: 'A1', maxErr: 0.4 },
  { label: 'B1 (B Std)', hz: 61.735, expected: 'B1', maxErr: 0.5 },
  { label: 'E½♭3 (+50c)', hz: 440 * Math.pow(2, (103 - 138) / 24), expected: 'E½♭3', maxErr: 0.8 }
];
for (const tc of testTones) {
  const buf = new Float32Array(4096);
  for (let i = 0; i < buf.length; i += 1) {
    buf[i] = 0.65 * Math.sin((2 * Math.PI * tc.hz * i) / sr) + 0.25 * Math.sin((4 * Math.PI * tc.hz * i) / sr);
  }
  const det = detectPitchYIN(buf, sr, 0.01);
  if (!det.freq || Math.abs(det.freq - tc.hz) > tc.maxErr || analyzePitch24(det.freq).noteName24 !== tc.expected) {
    fail(`YIN DSP check failed on ${tc.label}: got ${det.freq}`);
  }
}
ok('Unit-tested YIN 24-TET DSP engine (8-String E1 41.2Hz, A1 55Hz, B1 61.7Hz & E½♭3 +50¢)');

// 5b. Validate Multi-Design Studio Themes & CSS selectors
const themeCss = fs.readFileSync(path.join(ROOT, 'styles/themes.css'), 'utf8');
const mainCss = fs.readFileSync(path.join(ROOT, 'styles/main.css'), 'utf8');
const allCss = mainCss + '\n' + themeCss;
for (const th of THEMES) {
  if (!allCss.includes(`[data-theme="${th.id}"]`)) {
    fail(`Missing CSS [data-theme="${th.id}"] block`);
  }
  if (!getThemeHeaderBannerSvg(th.id).includes('<svg') || !getThemeBackdropWatermarkSvg(th.id).includes('<svg') || !getThemeBrandMedallionSvg(th.id).includes('<svg') || !getThemeCornerFiligreeSvg(th.id).includes('<svg') || !getThemeFooterOrnamentSvg(th.id).includes('<svg') || !getThemePanelCrownSvg(th.id).includes('<svg')) {
    fail(`Theme ${th.id} missing custom SVG artwork in themeGraphics.js`);
  }
  if (!th.fretboard?.woodStops || th.fretboard.woodStops.length !== 3 || !th.fretboard.inlayStyle || !th.fretboard.nodeShape) {
    fail(`Theme ${th.id} missing luthier fretboard skin definition`);
  }
}
if (THEMES.length !== 16) fail(`Expected 16 abstract WCAG AA/AAA themes, got ${THEMES.length}`);
if (ARCHITECTURES.length !== 4) fail(`Expected 4 shape architectures, got ${ARCHITECTURES.length}`);
if (new Set(THEMES.map((t) => t.motifId)).size !== 16) fail('Expected 16 unique abstract motifs');
if (resolveThemeId('layl') !== 'damascus_oud' || resolveThemeId('nahar') !== 'fez_ivory') fail('Legacy theme migration map failed');
const relLum = (hex) => {
  const h = String(hex || '#000000').replace(/^#/, '');
  const rgb = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};
const crRatio = (a, b) => (Math.max(relLum(a), relLum(b)) + 0.05) / (Math.min(relLum(a), relLum(b)) + 0.05);
for (const th of THEMES) {
  if (crRatio(th.textPrimary, th.bgPrimary) < 7.0 || crRatio(th.textMuted, th.bgPanel) < 4.5 || crRatio(th.accentGold, th.bgPanel) < 4.5) {
    fail(`WCAG AA/AAA contrast audit failed for ${th.id}`);
  }
}
ok(`Validated ${THEMES.length} curated musical-aesthetic designs in themes.js & styles/themes.css`);

// 5c. Unit-test String Tension Physics Engine (E Std 10-46, B Std, A Std 27", 8c Multi-Scale & Inverse Solver)
const stdTun = DB.tunings.find((t) => t.id === 'standard');
const pack1046 = getDefaultPackForCount(6, 'standard');
const calcStd = calculateSetTension({
  stringsQ: stdTun.stringsQ,
  gauges: pack1046.strings,
  scaleTrebleIn: 25.5,
  scaleBassIn: 25.5,
  multiScale: false
});
if (calcStd.totalLbs < 98 || calcStd.totalLbs > 110) {
  fail(`Unexpected E Std 10-46 @ 25.5" total tension: ${calcStd.totalLbs.toFixed(1)} lbs`);
}

const aStdTun = DB.tunings.find((t) => t.id === 'a_standard');
const recAStd = recommendBalancedGauges({
  stringsQ: aStdTun.stringsQ,
  scaleTrebleIn: 27.0,
  scaleBassIn: 27.0,
  multiScale: false,
  targetLbs: 16.5
});
const calcRecA = calculateSetTension({
  stringsQ: aStdTun.stringsQ,
  gauges: recAStd,
  scaleTrebleIn: 27.0,
  scaleBassIn: 27.0,
  multiScale: false
});
if (calcRecA.balanceScore < 75 || recAStd.length !== 6) {
  fail(`Balanced gauge solver underperformed for A Std 27": balance=${calcRecA.balanceScore}%`);
}

const tun8Ms = DB.tunings.find((t) => t.id === '8_drop_e');
const pack8 = getDefaultPackForCount(8, '8_drop_e');
const calc8Ms = calculateSetTension({
  stringsQ: tun8Ms.stringsQ,
  gauges: pack8.strings,
  scaleTrebleIn: 25.5,
  scaleBassIn: 28.0,
  multiScale: true
});
if (calc8Ms.rows[0].scaleIn !== 28.0 || calc8Ms.rows[7].scaleIn !== 25.5) {
  fail('Multi-scale interpolation failed on 8-string Drop E');
}
ok(`Unit-tested String Tension Physics (E Std 10-46=${calcStd.totalLbs.toFixed(1)} lbs, A Std 27" Solver=${calcRecA.balanceScore}% balance, 8c Multi-Scale OK)`);

// 5d. Unit-test Editorial Plate SVG Exporter & CSS Variable Resolver
const resolvedSvg = resolveCssVarsInSvg('<rect fill="var(--accent-root)" stroke="var(--missing, #fff)"/>', (k) => (k === '--accent-root' ? '#e5a955' : ''));
if (!resolvedSvg.includes('fill="#e5a955"') || !resolvedSvg.includes('stroke="#fff"')) {
  fail('resolveCssVarsInSvg failed token substitution');
}
const plateOut = buildEditorialPlateSvg({
  fretboardSvgMarkup: '<svg viewBox="0 0 1240 278"><rect width="1240" height="278" fill="#111"/></svg>',
  title: 'D Maqam Bayati',
  formula: '1 · 2½♭ · ♭3 · 4 · 5 · ♭6 · ♭7',
  tuningLabel: '6c B Std',
  themeName: 'Doom Ritual',
  palette: {}
});
if (!plateOut.includes('D Maqam Bayati') || !plateOut.includes('SAYR FRETLAB')) {
  fail('buildEditorialPlateSvg output incomplete');
}
ok('Unit-tested Editorial Plate SVG Exporter & CSS var resolver');

// 5e. Unit-test Scala (.scl) Parser, 53-TET, 5-Limit JI, Bohlen-Pierce & Fretboard Mapper
const scalaIds = new Set();
for (const sp of SCALA_PRESETS) {
  if (scalaIds.has(sp.id)) fail(`Duplicate Scala preset id: ${sp.id}`);
  scalaIds.add(sp.id);
  const parsed = parseSclText(sp.scl);
  if (!parsed.ok) {
    fail(`Scala preset ${sp.id} failed parsing: ${parsed.error}`);
    continue;
  }
  const roundTrip = parseSclText(exportToSclText(parsed));
  if (!roundTrip.ok || roundTrip.noteCount !== parsed.noteCount) {
    fail(`Scala export round-trip failed for ${sp.id}`);
  }
  const mapped = mapScalaToFretboard({ parsed, rootQ: 0, stringsQ: stdTun.stringsQ, maxFrets: 12 });
  if (!mapped.length) fail(`Scala fretboard mapper returned 0 markers for ${sp.id}`);
}
const ji5 = parseSclText(SCALA_PRESETS.find((p) => p.id === 'ji_5limit').scl);
if (Math.abs(ji5.degrees[2].cents - 386.3137) > 0.05) {
  fail(`Expected 5/4 Just Major 3rd = 386.31c, got ${ji5.degrees[2].cents}`);
}
const bp13 = parseSclText(SCALA_PRESETS.find((p) => p.id === 'bohlen_pierce_13').scl);
if (bp13.isOctave || Math.abs(bp13.periodCents - 1901.955) > 0.2) {
  fail(`Expected Bohlen-Pierce 3/1 tritave = 1901.96c, got ${bp13.periodCents}`);
}
for (const l of STUDY_LESSONS) {
  if (l.preset.scalaPresetId && !scalaIds.has(l.preset.scalaPresetId)) {
    fail(`Study lesson ${l.id} references unknown scalaPresetId: ${l.preset.scalaPresetId}`);
  }
}
ok(`Unit-tested Scala (.scl) Engine (${SCALA_PRESETS.length} presets: JI 5/7-limit, 53-TET, Bohlen-Pierce 3/1, Gamelan) & ${STUDY_LESSONS.length} lessons across ${STUDY_MODULES.length} chapters`);

// 5f. Unit-test Mobile Audio Hardening (3-tier getUserMedia fallback, Bluetooth detection & 16kHz HFP YIN)
const chain = buildConstraintFallbackChain({ mode: 'line', deviceId: 'usb-scarlett-2i2', channel: 'ch2' });
if (chain.length !== 3 || chain[0].constraints.audio.channelCount?.ideal !== 2 || chain[2].constraints.audio !== true) {
  fail('buildConstraintFallbackChain did not produce valid 3-tier fallback');
}
if (!isBluetoothDeviceLabel('AirPods Pro Hands-Free') || isBluetoothDeviceLabel('Scarlett 2i2 USB')) {
  fail('isBluetoothDeviceLabel heuristic mismatch');
}
// Verify YIN works accurately even if iOS/Bluetooth drops sampleRate to 16 kHz (e.g. A2 = 110 Hz)
const srBt = 16000;
const btBuf = new Float32Array(4096);
for (let i = 0; i < btBuf.length; i += 1) {
  btBuf[i] = 0.7 * Math.sin((2 * Math.PI * 110.0 * i) / srBt) + 0.2 * Math.sin((4 * Math.PI * 110.0 * i) / srBt);
}
const btDet = detectPitchYIN(btBuf, srBt, 0.01);
if (!btDet.freq || Math.abs(btDet.freq - 110.0) > 0.6) {
  fail(`YIN 16kHz Bluetooth HFP test failed: got ${btDet.freq}`);
}
ok('Unit-tested Mobile Audio Hardening (3-tier fallback, AirPods/BT detection & 16kHz HFP YIN)');

// 5g. Validate Interactive Bilingual Glossary & 4-Level 40-Lesson Curriculum Contract
const glCatIds = new Set(GLOSSARY_CATEGORIES.map((c) => c.id));
const glIds = new Set();
for (const g of GLOSSARY_TERMS) {
  if (glIds.has(g.id)) fail(`Duplicate glossary term id: ${g.id}`);
  glIds.add(g.id);
  if (!glCatIds.has(g.category)) fail(`Glossary term ${g.id} unknown category: ${g.category}`);
  if (!g.termPt || !g.termEn || !g.defPt || !g.defEn || !g.guitarTipPt || !g.guitarTipEn) {
    fail(`Glossary term ${g.id} incomplete bilingual fields`);
  }
}
if (STUDY_MODULES.length < 12 || STUDY_LESSONS.length < 52) {
  fail(`Expected >= 12 chapters and >= 52 lessons, got ${STUDY_MODULES.length} chapters / ${STUDY_LESSONS.length} lessons`);
}
const validLvlIds = new Set(STUDY_LEVELS.map((lv) => lv.id));
STUDY_LESSONS.forEach((l, idx) => {
  if (l.number !== idx + 1) fail(`Lesson ${l.id} has non-sequential number ${l.number} (expected ${idx + 1})`);
  if (!validLvlIds.has(l.level)) fail(`Lesson ${l.id} has invalid level: ${l.level}`);
  for (const gid of l.glossaryIds || []) {
    if (!glIds.has(gid)) fail(`Lesson ${l.id} references unknown glossaryId: ${gid}`);
  }
});
ok(`Validated ${GLOSSARY_TERMS.length} bilingual glossary terms & 4-level progressive curriculum (${STUDY_MODULES.length} chapters, ${STUDY_LESSONS.length} sequential lessons)`);

// 5h. Unit-test Advanced Luthier (A/B Tension Comparator, Truss-Rod Advisory & Saved Scordaturas)
const aStdPack = getDefaultPackForCount(6, 'a_standard');
const cmpAB = compareTensionSetups(
  { stringsQ: aStdTun.stringsQ, gauges: aStdPack.strings, scaleTrebleIn: 25.5, scaleBassIn: 25.5, multiScale: false },
  { stringsQ: aStdTun.stringsQ, gauges: aStdPack.strings, scaleTrebleIn: 27.0, scaleBassIn: 27.0, multiScale: false }
);
if (cmpAB.deltaTotalLbs <= 8 || cmpAB.rows.length !== 6) {
  fail(`Expected A Std 27.0" vs 25.5" to increase total tension > 8 lbs, got ${cmpAB.deltaTotalLbs.toFixed(1)} lbs`);
}
if (classifyTrussRodDelta(3.2) !== 'minimal' || classifyTrussRodDelta(12.0) !== 'slight' || classifyTrussRodDelta(-22.5) !== 'significant') {
  fail('classifyTrussRodDelta thresholds mismatch');
}
const customScord = createCustomTuning({ name: 'Syrian Oud Bridge', stringsQ: [72, 82, 90, 100, 110, 120] });
if (!customScord || !customScord.custom || customScord.stringsQ.length !== 6 || !customScord.id.startsWith('custom_tun_')) {
  fail('createCustomTuning failed for 6-string custom scordatura');
}
if (sanitizeCustomTuning({ stringsQ: [80, 90] }) !== null) {
  fail('sanitizeCustomTuning should reject invalid < 6 string arrays');
}
ok(`Unit-tested Advanced Luthier (A/B Comparator Δ=+${cmpAB.deltaTotalLbs.toFixed(1)} lbs for 25.5"→27.0", Truss Advisory & Saved Scordaturas)`);

// 5i. Unit-test v8.8 Acoustic Refinement (A4 Reference Calibration, Karplus-Strong Waveguide & PitchStabilizer)
setReferenceA4(432);
if (getReferenceA4() !== 432 || Math.abs(qToFreq(A4_Q) - 432) > 0.001) {
  fail(`Reference A4 calibration failed: got ${getReferenceA4()} / ${qToFreq(A4_Q)}`);
}
const a432Analysis = analyzePitch24(432, 432);
if (a432Analysis.noteName24 !== 'A4' || Math.abs(a432Analysis.centsFrom24) > 0.05) {
  fail(`analyzePitch24 failed for A4=432 Hz: got ${a432Analysis.noteName24} (${a432Analysis.centsFrom24}c)`);
}
setReferenceA4(440); // Restore standard concert pitch

// Verify Karplus-Strong physical string waveguide generates clean pitched samples (A2 = 110 Hz)
const ksBuf = synthesizeKarplusStrongSamples(110.0, 48000, 0.45);
if (!(ksBuf instanceof Float32Array) || ksBuf.length < 18000) {
  fail('synthesizeKarplusStrongSamples produced invalid buffer');
}
const ksTail = ksBuf.subarray(4096, 8192);
const ksDet = detectPitchYIN(ksTail, 48000, 0.005);
if (!ksDet.freq || Math.abs(ksDet.freq - 110.0) > 1.2) {
  fail(`Karplus-Strong pitch accuracy failed for 110 Hz: detected ${ksDet.freq}`);
}

// Verify PitchStabilizer rejects single-frame octave glitch on low baritone A1 (55 Hz)
const stab = new PitchStabilizer();
stab.push(55.0);
stab.push(55.1);
stab.push(54.9);
const afterGlitch = stab.push(110.0); // single-frame 2nd-harmonic jump
if (!afterGlitch || Math.abs(afterGlitch.freq - 55.0) > 1.0) {
  fail(`PitchStabilizer failed to reject single-frame octave glitch: got ${afterGlitch?.freq}`);
}
ok('Unit-tested v8.8 Acoustic Refinement (A4 415–446Hz, Karplus-Strong 110Hz YIN lock & Bass PitchStabilizer)');

// 5j. Unit-test v8.9 Focused UX, Store Bootstrap & 3-Tier Fretboard Clarity Hierarchy
const initStore = getStoreState();
if (!initStore || initStore.deckCompartment !== null || initStore.fretDisplayMode !== 'clean' || initStore.fretWindowOn !== false) {
  fail(`store.js initial v8.9 state check failed: deckCompartment=${initStore?.deckCompartment}, fretDisplayMode=${initStore?.fretDisplayMode}`);
}
if (FRET_DISPLAY_MODES.length !== 4) fail('Expected 4 fretboard clarity modes');
const posPatch = resolveFretDisplayPatch('position', { fretWindowStart: 14, fretWindowSpan: 5 });
if (!posPatch.fretWindowOn || posPatch.fretZoomOverride !== 12 || posPatch.fretWindowStart > 7) {
  fail(`resolveFretDisplayPatch('position') failed: ${JSON.stringify(posPatch)}`);
}
const cleanPatch = resolveFretDisplayPatch('clean', {});
const fullPatch = resolveFretDisplayPatch('full', {});
if (cleanPatch.fretWindowOn !== false || fullPatch.fretZoomOverride !== 22) {
  fail('resolveFretDisplayPatch clean/full mismatch');
}
if (
  getNoteVisualTier({ isRoot: true }) !== 'root' ||
  getNoteVisualTier({ isChar: true }) !== 'accent' ||
  getNoteVisualTier({ isMicroStep: true }) !== 'accent' ||
  getNoteVisualTier({}) !== 'scale'
) {
  fail('getNoteVisualTier 3-tier classification mismatch');
}
const gRootWide = computeNoteGeometry({ tier: 'root', fretSpanPx: 72, strGapPx: 42 });
const gCharWide = computeNoteGeometry({ tier: 'accent', fretSpanPx: 72, strGapPx: 42 });
const gSkelWide = computeNoteGeometry({ tier: 'scale', fretSpanPx: 72, strGapPx: 42 });
const gRootTight = computeNoteGeometry({ tier: 'root', fretSpanPx: 26, strGapPx: 42 });
if (!(gRootWide.radius > gCharWide.radius && gCharWide.radius > gSkelWide.radius)) {
  fail(`Expected strict 3-tier radius hierarchy root>accent>scale, got ${gRootWide.radius}/${gCharWide.radius}/${gSkelWide.radius}`);
}
if (!(gRootTight.radius < gRootWide.radius)) {
  fail(`Expected adaptive sizing to shrink markers on narrow upper frets: wide=${gRootWide.radius}, tight=${gRootTight.radius}`);
}
const idxHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!idxHtml.includes('id="deckShell" hidden') || !idxHtml.includes('id="btnTopControls"') || !idxHtml.includes('id="btnStageScalePicker"')) {
  fail('index.html missing v8.9 clean initial stage elements (#deckShell hidden, #btnTopControls, #btnStageScalePicker)');
}
ok(`Unit-tested v8.9 Focused Stage & 3-Tier Fretboard Clarity (root=${gRootWide.radius}px > accent=${gCharWide.radius}px > scale=${gSkelWide.radius}px; upper-fret shrink=${gRootTight.radius}px)`);

// 5k. Unit-test v8.10 Studio Sound Engine (2nd-Gen Electric Pickup Waveguide & Procedural Stereo Reverb IR)
const ksElec = synthesizeKarplusStrongSamples(220.0, 48000, 0.45, { pickPos: 0.19, pickupPos: 0.24, brightness: 0.62 });
const ksElecDet = detectPitchYIN(ksElec.subarray(4096, 8192), 48000, 0.005);
if (!ksElecDet.freq || Math.abs(ksElecDet.freq - 220.0) > 0.8) {
  fail(`v8.10 Electric pickup waveguide pitch accuracy failed for 220 Hz: detected ${ksElecDet.freq}`);
}
const revIr = generateStereoReverbImpulse(48000, 1.4, 2.6);
if (!(revIr.left instanceof Float32Array) || !(revIr.right instanceof Float32Array) || revIr.left.length !== revIr.right.length || revIr.length < 48000) {
  fail('generateStereoReverbImpulse produced invalid stereo impulse buffer');
}
let irEnergyL = 0;
let irEnergyR = 0;
for (let i = 0; i < 4096; i += 1) {
  irEnergyL += revIr.left[i] * revIr.left[i];
  irEnergyR += revIr.right[i] * revIr.right[i];
}
if (irEnergyL <= 0.001 || irEnergyR <= 0.001 || Math.abs(irEnergyL - irEnergyR) < 1e-6) {
  fail('generateStereoReverbImpulse should yield non-zero decorrelated stereo channels');
}
ok('Unit-tested v8.10 Studio Sound Engine (Electric Waveguide 220Hz YIN lock & Decorrelated Stereo Reverb IR)');

// 5l. Unit-test v8.10.3 Field & Ergonomics Tuning Input Calibration
const cal8 = computeTuningInputCalibration([64, 74, 84, 94, 104, 114, 124, 134], 440);
if (!(cal8.lowestHz < 60 && cal8.rmsGate < 0.012 && cal8.inputGain > 1.0)) {
  fail(`computeTuningInputCalibration failed for 8-string low E1: ${JSON.stringify(cal8)}`);
}
ok(`Unit-tested v8.10.3 Tuning Input Calibration (8c low ${cal8.lowestHz}Hz -> gain=${cal8.inputGain}x, gate=${cal8.rmsGate})`);

// 5m. Unit-test Sayr FretLab v9.0 Identity, Security Guard, .sayrpack, Cross-App #s=... & CSP
const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const manifestJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
if (pkgJson.name !== 'sayr-fretlab' || !manifestJson.name.includes('Sayr FretLab')) {
  fail('Sayr FretLab branding mismatch in package.json or manifest.json');
}
if (!idxHtml.includes('Content-Security-Policy') || !idxHtml.includes('name="referrer" content="no-referrer"') || !idxHtml.includes('<title>Sayr FretLab')) {
  fail('index.html missing Sayr FretLab title, strict CSP or no-referrer meta');
}
// Prototype pollution & JSON bomb guards
const polluted = safeParseUntrustedJson('{"__proto__":{"pwned":true},"ok":1}');
if (!polluted || polluted.ok !== 1 || ({}).pwned === true || Object.prototype.hasOwnProperty.call(polluted, '__proto__')) {
  fail('securityGuard failed prototype pollution stripping');
}
if (safeParseUntrustedJson('x'.repeat(140000)) !== null) fail('securityGuard did not block >128KB JSON bomb');
if (sanitizeSclText('! bad\u0000file').ok) fail('securityGuard did not reject null-byte .scl');
if (guardDeepLinkHash('#s=<script>alert(1)</script>').ok) fail('securityGuard accepted hostile hash');
if (sanitizeCsvCell('=CMD()') !== "'=CMD()") fail('sanitizeCsvCell failed formula neutralization');
if (safeExternalHref('javascript:alert(1)') !== null || !safeExternalHref('https://thiago-rss.github.io/app-sayr-melograph/')) {
  fail('safeExternalHref validation mismatch');
}
if (escapeHtml('<b>"x"</b>') !== '&lt;b&gt;&quot;x&quot;&lt;/b&gt;') fail('escapeHtml mismatch');
// Cross-app #s= + legacy #sa= + Hub URLs
const v9Hash = encodeSessionHash({ scaleId: 'maqam_bayati', rootQ: 4, tuningId: '8_drop_e', refA4Hz: 432, microMode: 'bend', labelMode: 'note', chordId: 'quartal_3', voicingOverlayOn: false, harmonicsOn: false, rhythmId: 'iqa_maqsum', etudePatternId: 'linear_oud', vampPresetId: 'vamp_sayr_bayati', fretWindowOn: false, fretWindowStart: 0, fretWindowSpan: 5 });
if (!v9Hash.startsWith('#s=')) fail('encodeSessionHash must emit #s= prefix');
const legacySaHash = '#sa=' + v9Hash.slice(3);
if (decodeSessionHash(legacySaHash)?.t !== '8_drop_e') fail('Legacy #sa= backward compatibility failed');
const meloPayload = Buffer.from(JSON.stringify({ v: 1, m: 'MAQAM', e: 'maqam_hijaz', r: 4, a: 432 })).toString('base64url');
const decFromMelo = decodeSessionHash('#s=' + meloPayload);
if (!decFromMelo || decFromMelo.s !== 'maqam_hijaz' || decFromMelo.a4 !== 432) fail('Cross-app Melograph #s= decoding failed');
if (!buildMelographHubUrl({ scaleId: 'maqam_bayati', rootQ: 4, refA4Hz: 440 })?.includes('#s=') || !buildOudHubUrl({ scaleId: 'maqam_bayati', rootQ: 4, refA4Hz: 440 })?.includes('#s=')) {
  fail('Hub deep-link URL builders failed');
}
// .sayrpack round-trip
const packObj = buildSayrPack({ scaleId: 'maqam_bayati', rootQ: 4, tuningId: 'standard', refA4Hz: 440, snapshots: [], customTunings: [], completedLessons: ['l1'], earStats: { correct: 3, total: 4, streak: 2, bestStreak: 3 } });
const parsedPack = parseSayrPack(JSON.stringify(packObj));
if (!parsedPack.ok || parsedPack.schema !== SAYRPACK_SCHEMA || parsedPack.patch.completedLessons?.[0] !== 'l1') {
  fail('.sayrpack round-trip validation failed');
}
ok('Unit-tested Sayr FretLab v9.0 (Branding, CSP, SecurityGuard, .sayrpack, #s=/#sa= & Hub Bridges)');

// 5n. Unit-test Phase 3 v9.2 (Acoustic Beat Hz, Zahfa Magnetic Snap, EDO/Ratios -> .scl & 360° Astrolabe)
const beatPure = analyzeHarmonicBeating(330.0, 220.0, 330.0);
if (!beatPure || beatPure.ratioLabel !== '3/2' || beatPure.consonance !== 'PURE' || beatPure.beatHz > 0.1) {
  fail('Acoustic beating check failed on pure 3/2 fifth');
}
const beatDetuned = analyzeHarmonicBeating(332.0, 220.0, 330.0);
if (!beatDetuned || beatDetuned.beatHz < 3.5 || beatDetuned.consonance !== 'FAST') {
  fail('Acoustic beating check failed on detuned fifth');
}
if (findNearestJustRatio(348).ratio.label !== '11/9') fail('findNearestJustRatio failed for 11/9 Zalzal');
const dyadRes = analyzeIntervalPair({ label: 'D', cents: 0, freqHz: 293.66 }, { label: 'A', cents: 700, freqHz: 440.0 });
if (!dyadRes || dyadRes.ratioLabel !== '3/2') fail('analyzeIntervalPair failed on D-A fifth');
const snapIn = applyZahfaMagneticSnap(358, [0, 200, 350, 500, 700]);
const snapOut = applyZahfaMagneticSnap(410, [0, 200, 350, 500, 700]);
if (!(snapIn.snappedCents < 358 && snapIn.snappedCents > 350 && snapOut.deltaCents === 0)) {
  fail('applyZahfaMagneticSnap smoothstep validation failed');
}
for (const edoN of [19, 31, 53]) {
  const sclTxt = generateEdoScl(edoN);
  const pEdo = parseSclText(sclTxt);
  if (!pEdo.ok || pEdo.noteCount !== edoN) fail(`generateEdoScl(${edoN}) failed round-trip`);
}
const ratiosOut = generateRatiosScl('12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1');
if (!ratiosOut.ok || !parseSclText(ratiosOut.scl).ok) fail('generateRatiosScl failed .scl generation');
if (Math.abs(centsToPolarAngle(0) - (-Math.PI / 2)) > 1e-6 || Math.abs(centsToPolarAngle(600) - (Math.PI / 2)) > 1e-6) {
  fail('Astrolabe polar angle geometry mismatch');
}
const astroNodes = computeAstrolabeNodes({ intervalsQ: [0, 4, 7, 10, 14, 18, 21], rootQ: 0, compareMode: '53tet' });
const rast3 = astroNodes.find((n) => n.relQ === 7);
if (!rast3 || !rast3.hasCompare || Math.abs(rast3.deltaCents) < 25) fail('Astrolabe 53-TET comparative ring delta missing');
ok('Unit-tested Phase 3 v9.2 (Acoustic Beat Hz, Zahfa Smoothstep, 19/31/53-EDO & Ratios -> .scl, 360° Astrolabe)');

// 5o. Unit-test Phase 4 v9.3 (6 Languages 100% Parity & RTL, Evolution Sparkline & Stage Setlist Alert)
if (SUPPORTED_LANGS.length !== 6) fail(`Expected 6 supported languages, got ${SUPPORTED_LANGS.length}`);
const baseKeys = Object.keys(CORE_LOCALES.pt).sort();
for (const lc of SUPPORTED_LANGS) {
  const keys = Object.keys(CORE_LOCALES[lc] || {}).sort();
  if (JSON.stringify(keys) !== JSON.stringify(baseKeys)) fail(`i18n parity mismatch in locale: ${lc}`);
}
if (!isRtlLang('ar') || isRtlLang('pt') || normalizeLang('tr-TR') !== 'tr') fail('RTL/normalizeLang check failed');
if (!i18nT('ar', 'headerMenuBtn') || !i18nT('tr', 'setlistTitle') || !i18nT('es', 'listenSeeBtn') || !i18nT('fr', 'historyTitle')) {
  fail('i18n t() lookup failed across 6 languages');
}
const sparkSvg = buildEvolutionSparklineSvg([{ scorePct: 70, scaleName: 'Bayati' }, { scorePct: 92, scaleName: 'Rast' }]);
if (!sparkSvg.includes('<polyline') || !sparkSvg.includes('dir="ltr"')) fail('Evolution sparkline SVG failed');
const retuneYes = detectTuningChangeAlert('standard', { tuningId: '8_drop_e', tuningShort: '8c Drop E' });
const retuneNo = detectTuningChangeAlert('standard', { tuningId: 'standard', tuningShort: 'E Std' });
if (!retuneYes.needed || retuneNo.needed) fail('Stage Setlist tuning-change detector mismatch');
ok(`Unit-tested Phase 4 v9.3 (6 Languages × ${baseKeys.length} core keys parity, Arabic RTL, Evolution Sparkline & Stage Setlist)`);

// 5p. Unit-test v10.1 16 Unique Sculptural Guitar Forms & Per-Theme Luthier Palettes
if (GUITAR_ARTISTIC_FORMS.length !== 16) fail(`Expected 16 guitar artistic forms, got ${GUITAR_ARTISTIC_FORMS.length}`);
const formSet = new Set(THEMES.map((t) => t.artisticForm));
if (formSet.size !== 16) fail(`Expected 16 unique artisticForm IDs across THEMES, got ${formSet.size}`);
for (const th of THEMES) {
  if (!th.luthier?.palette?.ebony || !th.luthier?.palette?.soundboard || !th.luthier?.pegbox?.woodMid) {
    fail(`Theme ${th.id} missing luthier palette/pegbox definition`);
  }
}
ok('Unit-tested v10.1 Sculptural Guitar Engine (16 unique headstock/body forms & 16 luthier palettes)');

// 5q. Unit-test v10.2 Custom SVG Icon Library & Zero Pictorial Emojis in Main UI Chrome
const iconKeys = Object.keys(UI_ICONS);
if (iconKeys.length < 25) fail(`Expected >= 25 custom SVG icons, got ${iconKeys.length}`);
for (const ik of iconKeys) {
  const markup = iconSvg(ik, 15);
  if (!markup.includes('<svg') || !markup.includes('aria-hidden="true"')) fail(`Invalid SVG icon: ${ik}`);
}
const pictorialEmojiRe = /[\u{1F300}-\u{1FAFF}]/u;
for (const uiFile of ['index.html', 'js/views/atelierChromeView.js', 'js/views/headerMenuView.js', 'js/views/edoLabView.js', 'js/views/stageSetlistView.js']) {
  const txt = fs.readFileSync(path.join(ROOT, uiFile), 'utf8');
  if (pictorialEmojiRe.test(txt)) fail(`Pictorial emoji left in ${uiFile}`);
}
ok(`Unit-tested v10.2 Custom SVG Icon Library (${iconKeys.length} icons) & Zero UI Emojis in Atelier Chrome`);

// 5r. Unit-test v10.7 Stage 2 Creative Guitar Tools (Chord Builder, Modal Diff A/B, 3NPS/CAGED)
const min9 = buildChordRecipe({ qualityId: 'min', seventhId: 'b7', extensions: ['9'] });
if (min9.intervalsQ.length !== 5 || min9.symbol !== 'm7(9)') fail(`Unexpected m7(9) recipe: ${JSON.stringify(min9)}`);
const compat = findCompatibleScales(0, min9.intervalsQ, DB.scales, 6);
if (compat.length < 2) fail('Expected >= 2 compatible scales for m7(9)');
const hepta = DB.scales.filter((s) => s.intervalsQ.length === 7);
const scMajor = hepta.find((s) => /ionian|maior|major/i.test(s.id + ' ' + s.nameEn)) || hepta[0] || DB.scales[0];
const scDorian = hepta.find((s) => /dorian|dorio/i.test(s.id + ' ' + s.nameEn)) || hepta[1] || DB.scales[1];
const diffRes = computeModalDiff24({ rootA: 0, scaleA: scMajor, rootB: 0, scaleB: scDorian });
if (diffRes.sharedPcs.length < 4 || diffRes.shifts.length < 1) fail(`Unexpected modal diff: ${JSON.stringify(diffRes)}`);
const pat3nps6 = compute3npsPattern({ stringsQ: DB.tunings[0].stringsQ, rootQ: 0, intervalsQ: scMajor.intervalsQ, shapeIdx: 0 });
if (pat3nps6.notesCount !== 18) fail(`Expected 18 notes for 6-string 3NPS, got ${pat3nps6.notesCount}`);
const tun8Stage2 = DB.tunings.find((x) => x.stringsQ.length === 8);
const pat3nps8 = compute3npsPattern({ stringsQ: tun8Stage2.stringsQ, rootQ: 0, intervalsQ: scMajor.intervalsQ, shapeIdx: 0 });
if (pat3nps8.notesCount !== 24) fail(`Expected 24 notes for 8-string 3NPS, got ${pat3nps8.notesCount}`);
const patCaged = computeCagedPattern({ stringsQ: DB.tunings[0].stringsQ, rootQ: 0, intervalsQ: scMajor.intervalsQ, shapeIdx: 3 });
if (patCaged.formId !== 'E' || patCaged.notesCount < 8) fail(`Unexpected CAGED E pattern: ${JSON.stringify(patCaged)}`);
ok(`Unit-tested v10.7 Stage 2 Tools (m7(9) -> ${compat.length} scales, Modal Diff shifts=${diffRes.shifts.length}, 3NPS 6c=18 / 8c=24 & CAGED=${patCaged.notesCount} notes)`);

// 5s. Unit-test v10.8 Stage 3 (Web MIDI/MPE 24-TET, AudioWorklet Processor & Teacher Assignments)
const pktC4 = qToMidiMpePacket(96, { bendRangeSemitones: 2, channel: 2 });
if (pktC4.note !== 60 || pktC4.bend14 !== 8192) fail(`Expected C4 MIDI 60 / bend 8192, got ${JSON.stringify(pktC4)}`);
const pktMicro = qToMidiMpePacket(97, { bendRangeSemitones: 2, channel: 3 });
if (pktMicro.note !== 60 || pktMicro.centsOffset !== 50 || pktMicro.bend14 < 10200) fail(`Expected +50c microtone bend, got ${JSON.stringify(pktMicro)}`);
const pktA4 = freqToMidiMpePacket(440, { bendRangeSemitones: 2, channel: 4 });
if (pktA4.note !== 69 || Math.abs(pktA4.bend14 - 8192) > 2) fail(`Expected A4=69/8192, got ${JSON.stringify(pktA4)}`);
const alloc = new MpeChannelAllocator();
const chSeq = [alloc.next(true), alloc.next(true), alloc.next(true)];
if (chSeq.join(',') !== '1,2,3') fail(`Unexpected MPE allocator sequence: ${chSeq.join(',')}`);
const workletSrc = fs.readFileSync(path.join(ROOT, 'js/audio/worklets/yinPitchWorklet.js'), 'utf8');
if (!workletSrc.includes("registerProcessor('sayr-yin-capture'")) fail('AudioWorklet processor registration missing');
const mockAsgState = { scaleId: 'pent_minor', rootQ: 0, tuningId: DB.tunings[0].id, customStringsQ: DB.tunings[0].stringsQ, bpm: 104, fingeringSystem: '3nps', fingeringShapeIdx: 1 };
const asgBundle = buildAssignmentBundle(mockAsgState, { title: 'Tarefa 3NPS', teacher: 'Prof. Sayr', targetBpm: 110, targetMinutes: 20, checklist: ['Passo 1', 'Passo 2'] });
const asgParsed = parseSayrPack(JSON.stringify(asgBundle));
if (!asgParsed.ok || asgParsed.patch?.activeAssignment?.title !== 'Tarefa 3NPS' || asgParsed.patch?.activeAssignment?.targetBpm !== 110) fail('Assignment .sayrpack round-trip failed');
const asgLink = encodeAssignmentLink(mockAsgState, { title: 'Link Tarefa', teacher: 'Sayr', targetBpm: 108, targetMinutes: 15, checklist: ['A', 'B'] }, 'https://example.test/');
const asgFromUrl = parseAssignmentFromHash(asgLink.split('#')[1]);
if (!asgFromUrl || asgFromUrl.title !== 'Link Tarefa' || asgFromUrl.targetBpm !== 108) fail('Assignment URL hash round-trip failed');
ok('Unit-tested v10.8 Stage 3 (MIDI/MPE +50c=10240, AudioWorklet processor, Teacher Assignment .sayrpack & URL codec)');

// 5t. Validate v11.0 Release (hub.html Portal, CSP & 3 Sayr Studio Links)
const hubHtml = fs.readFileSync(path.join(ROOT, 'hub.html'), 'utf8');
if (!hubHtml.includes('Content-Security-Policy')) fail('hub.html missing strict CSP');
if (!hubHtml.includes('app-oud-visualizer') || !hubHtml.includes('app-sayr-melograph') || !hubHtml.includes('app-sayr-fretlab')) fail('hub.html missing cross-app links for all 3 Sayr studios');
ok('Validated v11.0 Release (hub.html Portal Vitrine, strict CSP & 3-studio Sayr Hub links)');

// 5u. Unit-test Point 6 Universal Audio Registry & Signal Chain
const regMod = await import('../js/audio/instrumentAudioRegistry.js');
const chainMod = await import('../js/audio/audioSignalChain.js');
const allProfs = regMod.listInstrumentAudioProfiles();
regMod.registerInstrumentAudioProfile({ id: 'tanbur_test', family: 'plucked', namePt: 'Tanbur', minHz: 82, maxHz: 980, baseOctave: 3 });
const tanbur = regMod.getInstrumentAudioProfile('tanbur_test');
const removed = regMod.unregisterInstrumentAudioProfile('tanbur_test');
const hfpSafe = regMod.resolveInstrumentCaptureSettings('guitar', 16000);
const calHot = chainMod.analyzeNoiseFloorSamples([0.48, 0.52, 0.44]);
const rt = chainMod.parseSignalChainState(chainMod.serializeSignalChainState({
  capture: { ...chainMod.CAPTURE_PRESETS.ELECTRIC_DI, trimGain: 1.4 },
  master: { ...chainMod.MASTER_FX_PRESETS.STAGE_CLARITY, eqHighDb: 2.0 }
}));
if (allProfs.length < 10 || tanbur.id !== 'tanbur_test' || !removed || hfpSafe.lpfHz > 7040 || calHot.quality !== 'HOT_CLIP' || Math.abs(rt.capture.trimGain - 1.4) > 0.01) {
  fail('Point 6 Universal Audio Registry / Signal Chain contract failed');
}
ok('Unit-tested Point 6 Universal Audio Engine (' + allProfs.length + ' instruments, extensible registry, 16kHz HFP safe & noise calibration)');

// 6. Validate sw.js CORE_ASSETS (including PNG icons) exist on disk
const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const assetMatches = [...swSrc.matchAll(/'(\.\/[^']+)'/g)].map((m) => m[1]);
for (const asset of assetMatches) {
  if (asset === './') continue;
  const diskPath = path.join(ROOT, asset.replace(/^\.\//, ''));
  if (!fs.existsSync(diskPath)) fail(`sw.js CORE_ASSETS missing on disk: ${asset}`);
}
ok(`Verified ${assetMatches.length} sw.js CORE_ASSETS entries (incl. PNG PWA icons)`);

if (errors > 0) {
  console.error(`\nFailed with ${errors} error(s).`);
  process.exit(1);
}
console.log('\nAll Sayr FretLab v11.0 Atelier Edition Release checks passed.');

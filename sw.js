const CACHE_NAME = 'sayr-fretlab-v11.2.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './js/core/hubLauncher.js',
  './hub.html',
  './manifest.json',
  './styles/main.css',
  './styles/themes.css',
  './styles/mobile.css',
  './styles/atelier.css',
  './styles/sayrInstrumentarium.css',
  './styles/hub.css',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './js/main.js',
  './js/views/sayrTrailBanner.js',
  './js/state/store.js',
  './js/core/theory24.js',
  './js/core/database.js',
  './js/core/i18n.js',
  './js/core/themes.js',
  './js/core/themeGraphics.js',
  './js/core/customTunings.js',
  './js/core/fretClarity.js',
  './js/core/tensionEngine.js',
  './js/core/voicingEngine.js',
  './js/core/etudeGenerator.js',
  './js/core/vampEngine.js',
  './js/core/modulationRadar.js',
  './js/core/earTrainer.js',
  './js/core/exportEngine.js',
  './js/core/plateExporter.js',
  './js/core/scalaEngine.js',
  './js/core/sessionCodec.js',
  './js/core/safeDom.js',
  './js/core/securityGuard.js',
  './js/core/sayrSyncBridge.js',
  './js/core/soundPhysicsEngine.js',
  './js/core/sayrPack.js',
  './js/core/acousticBeatEngine.js',
  './js/audio/zahfaExpression.js',
  './js/views/polarAstrolabeView.js',
  './js/views/edoLabView.js',
  './js/core/i18nLocales.js',
  './js/core/uiIcons.js',
  './js/views/assignmentView.js',
  './js/core/assignmentCodec.js',
  './js/audio/worklets/yinPitchWorklet.js',
  './js/audio/workletPitchBridge.js',
  './js/audio/midiMpeBridge.js',
  './js/views/riffRecorderView.js',
  './js/views/modalDiffView.js',
  './js/core/fingeringSystems.js',
  './js/core/modalDiffEngine.js',
  './js/core/chordBuilderEngine.js',
  './js/core/studyProgressLog.js',
  './js/core/listenAndSee.js',
  './js/views/stageSetlistView.js',
  './js/views/atelierChromeView.js',
  './js/views/guitarFormRenderer.js',
  './js/core/studyGuide.js',
  './js/core/studyDossiers.js',
  './js/core/glossary.js',
  './js/audio/mobileAudioGuard.js',
  './js/audio/synthEngine.js',
  './js/audio/rhythmEngine.js',
  './js/audio/pitchDetector.js',
  './js/audio/instrumentAudioRegistry.js',
  './js/audio/audioSignalChain.js',
  './js/views/fretboardView.js',
  './js/views/deckPanelsView.js',
  './js/views/notationView.js',
  './js/views/themeDrawerView.js',
  './js/views/headerMenuView.js',
  './js/views/toastView.js',
  './js/views/radarView.js',
  './js/views/scalaView.js',
  './js/views/mobileNavView.js',
  './js/views/vampView.js',
  './js/views/earLabView.js',
  './js/views/snapshotsView.js',
  './js/views/commandPaletteView.js',
  './js/views/studyGuideView.js',
  './js/views/glossaryView.js',
  './js/views/lineModeView.js',
  './js/views/harmonyView.js',
  './js/views/etudeView.js',
  './js/views/rhythmView.js',
  './js/views/tensionView.js',
  './js/views/dossierView.js',
  './js/core/musicXmlImporter.js',
  './js/core/spacedReview.js',
  './js/core/rhythmTransport.js',
  './js/core/handsFreePedal.js',
  './js/core/improvArcEngine.js',
  './js/core/manualContent.js',
  './js/views/studioUtilitiesModalView.js',
  './js/views/audioCalibrationPanel.js',
  './js/core/sayrpackCodec.js',
  './js/core/bibliographyRegistry.js',
  './js/audio/fieldReportEngine.js',
  './js/core/sayrUrlCodec.js',
  './js/views/physicsLabView.js',
  './js/audio/worklets/onsetDetectorWorklet.js',
  './js/audio/workletOnsetBridge.js',
  './js/audio/audioCaptureBus.js',
  './js/audio/worklets/masterClockWorklet.js',
  './js/audio/workletClockBridge.js',
  './js/audio/workletSynthBridge.js',
  './js/audio/worklets/sayrSynthWorklet.js',
  './js/audio/sayrDspEngine.js',
  './js/audio/takeLabEngine.js',
  './js/audio/polyCqtEngine.js',
  './js/audio/microtonalTranscriber.js',
  './js/views/workbookExporter.js',
  './js/views/termPopover.js',
  './js/views/runtimeProfile.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-First com fallback offline para o cache (garante atualização imediata em dev e produção)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});

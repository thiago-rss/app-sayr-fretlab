// @ts-check
/**
 * rhythmTransport.js — Tap Tempo & Speed Trainer progressivo para o Sayr FretLab
 * Zero DOM: pode ser acoplado ao rhythmEngine e validado em Node.js.
 */

/**
 * Cria um rastreador de Tap Tempo baseado nas últimas N batidas.
 * @param {{ minBpm?: number, maxBpm?: number, maxGapMs?: number, windowSize?: number }} [opts]
 */
export function createTapTempoTracker(opts = {}) {
  const minBpm = opts.minBpm ?? 48;
  const maxBpm = opts.maxBpm ?? 200;
  const maxGapMs = opts.maxGapMs ?? 2400;
  const windowSize = opts.windowSize ?? 6;
  /** @type {number[]} */
  let taps = [];

  return {
    /** @param {number} [nowMs=Date.now()] */
    tap(nowMs = Date.now()) {
      if (taps.length && nowMs - taps[taps.length - 1] > maxGapMs) {
        taps = [];
      }
      taps.push(nowMs);
      if (taps.length > windowSize) taps = taps.slice(-windowSize);
      if (taps.length < 2) return null;
      let sum = 0;
      for (let i = 1; i < taps.length; i += 1) {
        sum += taps[i] - taps[i - 1];
      }
      const avgMs = sum / (taps.length - 1);
      if (avgMs <= 0) return null;
      const rawBpm = Math.round(60000 / avgMs);
      return Math.max(minBpm, Math.min(maxBpm, rawBpm));
    },
    reset() {
      taps = [];
    },
    getCount() {
      return taps.length;
    }
  };
}

/**
 * Controlador de Speed Trainer: aumenta o BPM automaticamente a cada N ciclos completos.
 * @param {{ enabled?: boolean, stepBpm?: number, everyCycles?: number, targetBpm?: number, maxBpm?: number }} [initial]
 */
export function createSpeedTrainer(initial = {}) {
  const cfg = {
    enabled: Boolean(initial.enabled),
    stepBpm: Math.max(1, Math.min(20, Math.round(initial.stepBpm ?? 4))),
    everyCycles: Math.max(1, Math.min(16, Math.round(initial.everyCycles ?? 2))),
    targetBpm: Math.max(60, Math.min(200, Math.round(initial.targetBpm ?? 140))),
    maxBpm: Math.max(60, Math.min(200, Math.round(initial.maxBpm ?? 200)))
  };
  let completedCycles = 0;

  return {
    getConfig() {
      return { ...cfg, completedCycles };
    },
    /** @param {Partial<typeof cfg>} patch */
    update(patch = {}) {
      if (typeof patch.enabled === 'boolean') cfg.enabled = patch.enabled;
      if (Number.isFinite(patch.stepBpm)) cfg.stepBpm = Math.max(1, Math.min(20, Math.round(patch.stepBpm)));
      if (Number.isFinite(patch.everyCycles)) cfg.everyCycles = Math.max(1, Math.min(16, Math.round(patch.everyCycles)));
      if (Number.isFinite(patch.targetBpm)) cfg.targetBpm = Math.max(60, Math.min(cfg.maxBpm, Math.round(patch.targetBpm)));
      if (!cfg.enabled) completedCycles = 0;
      return this.getConfig();
    },
    resetCycles() {
      completedCycles = 0;
    },
    /**
     * Chamar ao completar um ciclo do ritmo. Retorna o novo BPM se houve incremento, ou null.
     * @param {number} currentBpm
     */
    onCycleComplete(currentBpm) {
      if (!cfg.enabled) return null;
      completedCycles += 1;
      if (completedCycles < cfg.everyCycles) return null;
      completedCycles = 0;
      const cur = Math.round(Number(currentBpm) || 90);
      if (cur >= cfg.targetBpm) return null;
      return Math.min(cfg.targetBpm, cfg.maxBpm, cur + cfg.stepBpm);
    }
  };
}

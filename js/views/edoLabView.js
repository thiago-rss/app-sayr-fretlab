// @ts-check
/**
 * edoLabView.js — Laboratório Experimental EDO & Razões -> Scala (.scl) (Sayr FretLab v9.2)
 * Gera instantaneamente 12/17/19/22/24/31/41/53-EDO ou frações livres e projeta no braço 6/7/8c.
 */
import { EDO_PRESETS, generateEdoScl, generateRatiosScl } from '../core/acousticBeatEngine.js';
import { parseSclText } from '../core/scalaEngine.js';
import { getState, setState } from '../state/store.js';
import { iconSvg } from '../core/uiIcons.js';
import { showToast } from './toastView.js';

import { setSafeHtml } from '../core/safeDom.js';
const SCALA_ENABLE_KEY = 'scalaOverlayOn';
let lastRatiosInput = '12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1';
let activeEdoTag = '';

export function renderEdoLabSection(state) {
  const tab = document.getElementById('tabScala');
  if (!tab) return;

  let card = document.getElementById('sayrEdoLabCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'sayrEdoLabCard';
    card.className = 'panel sayr-edo-lab';
    tab.prepend(card);
  }

  const isEn = state.lang === 'en';
  const edoButtons = EDO_PRESETS.map((n) => `
    <button type="button" class="btn-mini ${activeEdoTag === String(n) ? 'active-mini' : ''}" data-edo-n="${n}" id="btnEdo${n}">
      ${n}-EDO
    </button>
  `).join('');

  setSafeHtml(card, `
    <div class="section-heading" style="flex-wrap:wrap">
      <span>${iconSvg('flask', 15)} ${isEn ? 'Experimental EDO & Just Ratios Lab → .scl' : 'Laboratório Experimental EDO & Razões → .scl'}</span>
      <span class="mono-tag">${isEn ? 'Instant fretboard ±¢ projection' : 'Projeção instantânea ±¢ no braço'}</span>
    </div>

    <div class="pill-row" style="flex-wrap:wrap;margin-bottom:10px">
      ${edoButtons}
    </div>

    <div class="sayr-edo-ratios-row">
      <input type="text" id="inpSayrRatios" class="search-input" dir="ltr" value="${lastRatiosInput}" placeholder="12/11, 9/8, 11/9, 4/3, 3/2, 7/4, 2/1" aria-label="Custom Ratios or Cents" />
      <button type="button" class="btn-primary" id="btnApplySayrRatios" data-edo-act="applyRatios">
        ${isEn ? 'Project Ratios (.scl)' : 'Projetar Razões (.scl)'}
      </button>
    </div>
  `);

  card.onclick = (e) => {
    const edoBtn = e.target.closest('button[data-edo-n]');
    if (edoBtn) {
      const n = Number(edoBtn.dataset.edoN);
      const scl = generateEdoScl(n);
      const parsed = parseSclText(scl);
      if (!parsed.ok) return;
      activeEdoTag = String(n);
      setState({
        scalaCustomText: scl,
        [SCALA_ENABLE_KEY]: true
      });
      showToast(`${n}-EDO → .scl (${(1200 / n).toFixed(1)}¢/step)`, 'success');
      return;
    }

    const actBtn = e.target.closest('button[data-edo-act="applyRatios"]');
    if (actBtn) {
      const inp = /** @type {HTMLInputElement | null} */ (card.querySelector('#inpSayrRatios'));
      const raw = inp ? inp.value : lastRatiosInput;
      lastRatiosInput = raw;
      const res = generateRatiosScl(raw);
      if (!res.ok) {
        showToast(res.error || 'Razões inválidas', 'warn');
        return;
      }
      activeEdoTag = '';
      setState({
        scalaCustomText: res.scl,
        [SCALA_ENABLE_KEY]: true
      });
      showToast(
        getState().lang === 'en'
          ? `Projected ${res.noteCount} custom ratios onto fretboard`
          : `${res.noteCount} razões projetadas no braço (.scl)`,
        'success'
      );
    }
  };
}

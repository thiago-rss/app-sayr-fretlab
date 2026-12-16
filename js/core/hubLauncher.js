// @ts-check
/**
 * hubLauncher.js — Propaga automaticamente o hash de estado #s=... entre os 4 estúdios da Sayr Audio Labs.
 */
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const hash = window.location.hash || '';
  if (hash.startsWith('#s=') || hash.startsWith('#sa=')) {
    ['hubLinkFretlab', 'hubLinkOud', 'hubLinkMelograph', 'hubLinkMicrolab', 'hubLinkIqa'].forEach((id) => {
      const a = /** @type {HTMLAnchorElement | null} */ (document.getElementById(id));
      if (a && !a.href.includes('#')) {
        a.href = a.href + hash;
      }
    });
  }
}

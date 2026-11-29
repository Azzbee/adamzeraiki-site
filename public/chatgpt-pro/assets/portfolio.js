/* The visual page stays small; the full collection lives in archive.js. */
(() => {
  'use strict';
  const canvas = document.querySelector('#sculpture-canvas');
  const toggle = document.querySelector('#motion-toggle');
  const reset = document.querySelector('#reset-sculpture');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (!canvas || !window.AtlasSculpture) return;
  let userPaused = false;
  try { userPaused = sessionStorage.getItem('atlas-motion') === 'off'; } catch (_) {}
  const syncMotionClass = () => document.documentElement.classList.toggle('motion-on', !userPaused && !preference.matches);
  const sculpture = window.AtlasSculpture.mount(canvas, {
    mode: 'build',
    paused: userPaused,
    scale: 1.04,
    onPauseChange(paused, { reducedMotion }) {
      toggle.classList.toggle('is-paused', paused);
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', reducedMotion ? 'Motion disabled by your reduced-motion preference' : paused ? 'Resume sculpture motion' : 'Pause sculpture motion');
      toggle.disabled = reducedMotion;
      document.querySelector('#motion-label').textContent = paused ? 'Resume motion' : 'Pause motion';
    }
  });
  syncMotionClass();
  // Collection dialogs can pause motion without changing the user's choice.
  window.atlasScene = { setMotion(enabled) { sculpture.setPaused(!enabled); } };
  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    try { sessionStorage.setItem('atlas-motion', userPaused ? 'off' : 'on'); } catch (_) {}
    syncMotionClass();
    sculpture.setPaused(userPaused);
  });
  reset.addEventListener('click', () => sculpture.reset());
  // Keep Space in sync with the visible toggle and saved session preference.
  canvas.addEventListener('keydown', event => {
    if (event.key !== ' ') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!preference.matches) toggle.click();
  }, true);
  preference.addEventListener('change', syncMotionClass);
  window.addEventListener('pagehide', event => {
    if (event.persisted) sculpture.setPaused(true);
    else { sculpture.destroy(); preference.removeEventListener('change', syncMotionClass); }
  });
  window.addEventListener('pageshow', event => { if (event.persisted) sculpture.setPaused(userPaused); });
})();

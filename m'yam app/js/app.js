(() => {
  'use strict';

  const splash = document.querySelector('.splash');
  if (!splash) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.setTimeout(() => {
    splash.classList.add('is-leaving');
    window.setTimeout(() => window.location.replace('accueil.html'), 160);
  }, reducedMotion ? 1800 : 2500);
})();

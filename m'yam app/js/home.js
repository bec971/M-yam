(() => {
  'use strict';

  // L'accueil reste accessible aux visiteurs : on adapte simplement les liens
  // d'action quand une session M'YAM est déjà ouverte sur cet appareil.
  const backend = window.MYAM_BACKEND;
  if (!backend || !backend.configured) return;
  backend.init().catch(() => { /* l'accueil reste utilisable hors ligne */ });
})();

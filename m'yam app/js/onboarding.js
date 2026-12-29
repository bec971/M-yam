(() => {
  'use strict';

  const form = document.querySelector('#rules-form');
  const consent = document.querySelector('#rules-consent');
  const button = form?.querySelector('[type="submit"]');
  if (!form || !consent || !button) return;

  const backend = window.MYAM_BACKEND;
  let ready = false;

  consent.addEventListener('change', () => {
    button.disabled = !consent.checked || !ready;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!consent.checked || !ready) return;
    button.disabled = true;
    button.textContent = 'Enregistrement…';
    try {
      await backend.savePreferences({ privacyAccepted: true });
      window.location.href = 'centres-interet.html';
    } catch (error) {
      button.disabled = false;
      button.textContent = 'Accepter et continuer';
      const notice = document.createElement('p');
      notice.className = 'rule-save-error';
      notice.textContent = backend.friendlyError(error, 'Impossible d’enregistrer votre acceptation. Réessayez.');
      form.append(notice);
    }
  });

  const start = async () => {
    if (!backend || !backend.configured) {
      form.hidden = true;
      return;
    }
    ready = await backend.guardPage();
    if (!ready) return;
    try {
      const preferences = await backend.fetchPreferences();
      if (preferences?.privacyAcceptedAt) consent.checked = true;
    } catch (error) {
      consent.checked = false;
    }
    button.disabled = !consent.checked;
  };

  start();
})();

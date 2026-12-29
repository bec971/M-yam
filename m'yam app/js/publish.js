(() => {
  'use strict';

  const form = document.querySelector('#publish-form');
  if (!form) return;

  const status = document.querySelector('#publish-status');
  const textField = document.querySelector('#publish-text');
  const zone = document.querySelector('#upload-zone');
  const trigger = document.querySelector('#upload-trigger');
  const preview = document.querySelector('#upload-preview');
  const remove = document.querySelector('#upload-remove');
  const tipSwitch = document.querySelector('#student-tip');
  const submit = document.querySelector('#publish-submit');
  let hasPhoto = false;

  const showStatus = (message, isError) => {
    status.textContent = message;
    status.classList.toggle('is-error', Boolean(isError));
    status.hidden = false;
  };

  const clearInvalid = () => {
    textField.classList.remove('is-invalid');
    zone.classList.remove('is-invalid');
  };

  const setPhoto = (present) => {
    hasPhoto = present;
    trigger.hidden = present;
    preview.hidden = !present;
    if (present) zone.classList.remove('is-invalid');
  };

  trigger?.addEventListener('click', () => {
    setPhoto(true);
    clearInvalid();
  });
  remove?.addEventListener('click', () => {
    setPhoto(false);
    trigger?.focus();
  });

  textField?.addEventListener('input', () => {
    if (textField.value.trim()) textField.classList.remove('is-invalid');
  });

  tipSwitch?.addEventListener('click', () => {
    const next = tipSwitch.getAttribute('aria-checked') !== 'true';
    tipSwitch.setAttribute('aria-checked', String(next));
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearInvalid();
    if (textField.value.trim().length < 3) {
      textField.classList.add('is-invalid');
      showStatus('Ajoutez un texte culinaire pour présenter votre plat (obligatoire).', true);
      textField.focus();
      return;
    }
    if (!hasPhoto) {
      zone.classList.add('is-invalid');
      showStatus("Ajoutez une photo ou une courte vidéo à l'appui (obligatoire).", true);
      trigger?.focus();
      return;
    }
    const isStudentTip = tipSwitch?.getAttribute('aria-checked') === 'true';
    showStatus(
      isStudentTip
        ? 'Publication simulée : votre astuce étudiante est prête à rejoindre le fil (démo). Redirection en cours…'
        : 'Publication simulée : votre plat est prêt à rejoindre le fil (démo). Redirection en cours…',
      false
    );
    submit.disabled = true;
    submit.textContent = 'Publication en cours…';
    window.setTimeout(() => { window.location.href = 'fil.html?published=1'; }, 1100);
  });
})();

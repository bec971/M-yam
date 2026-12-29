(() => {
  'use strict';

  const form = document.querySelector('#account-form');
  if (!form) return;

  const tabs = [...document.querySelectorAll('[data-mode]')];
  const registerFields = [...document.querySelectorAll('[data-register-only]')];
  const title = document.querySelector('[data-auth-title]');
  const description = document.querySelector('[data-auth-description]');
  const notice = document.querySelector('#auth-notice');
  const submitButton = document.querySelector('[data-submit]');
  let mode = new URLSearchParams(window.location.search).get('mode') === 'register' ? 'register' : 'login';
  let onboardingReady = false;

  const setNotice = (message) => {
    notice.textContent = message;
    notice.hidden = false;
  };

  const setMode = (nextMode) => {
    mode = nextMode === 'register' ? 'register' : 'login';
    onboardingReady = false;
    submitButton.type = 'submit';
    const isRegister = mode === 'register';
    tabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    registerFields.forEach((field) => {
      field.hidden = !isRegister;
      field.querySelectorAll('input').forEach((input) => { input.required = isRegister; });
    });
    title.textContent = isRegister ? 'Rejoignez la communauté M’YAM' : 'Bon retour en cuisine';
    description.textContent = isRegister
      ? 'Créez votre compte pour enregistrer vos recettes et suivre vos créateurs préférés.'
      : 'Retrouvez vos recettes enregistrées, vos créateurs suivis et vos idées de repas.';
    submitButton.textContent = isRegister ? 'Créer mon compte' : 'Se connecter';
    notice.hidden = true;
    form.reset();
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => setMode(tab.dataset.mode)));
  setMode(mode);
  submitButton.addEventListener('click', () => {
    if (onboardingReady) window.location.href = 'regles.html';
  });

  const eyeIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>';
  const eyeOffIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 6.2A10.7 10.7 0 0 1 12 6c6.2 0 9.5 6 9.5 6a16 16 0 0 1-3.1 3.8M6.2 6.2C3.9 7.7 2.5 12 2.5 12s3.3 6 9.5 6c1 0 1.9-.2 2.7-.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = button.parentElement.querySelector('input[type="password"], input[type="text"]');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
      button.innerHTML = show ? eyeOffIcon : eyeIcon;
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const emailOrPhone = form.elements.email.value.trim();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailOrPhone);
    const looksLikePhone = /^\+?[\d\s().-]{7,20}$/.test(emailOrPhone) && (emailOrPhone.match(/\d/g) || []).length >= 7;
    if (!emailOrPhone || (!looksLikeEmail && !looksLikePhone)) {
      setNotice('Saisissez une adresse e-mail ou un numéro de téléphone valide.');
      form.elements.email.focus();
      return;
    }
    if (form.elements.password.value.length < 6) {
      setNotice('Le mot de passe doit contenir au moins 6 caractères.');
      form.elements.password.focus();
      return;
    }
    if (mode === 'register') {
      if (form.elements.name.value.trim().length < 2) {
        setNotice('Saisissez votre nom pour continuer.');
        form.elements.name.focus();
        return;
      }
      if (form.elements.confirm_password.value !== form.elements.password.value) {
        setNotice('Les deux mots de passe ne correspondent pas.');
        form.elements.confirm_password.focus();
        return;
      }
    }
    if (mode === 'register') {
      setNotice('Démo uniquement : aucun compte n’est créé et les informations ne sont ni envoyées ni enregistrées. Continue vers les règles de la communauté.');
      onboardingReady = true;
      submitButton.type = 'button';
      submitButton.textContent = 'Continuer vers les règles';
    } else {
      setNotice('La connexion n’est pas activée dans cette démo. Aucune information n’est envoyée ni enregistrée.');
    }
  });

  document.querySelector('[data-forgot]')?.addEventListener('click', (event) => {
    event.preventDefault();
    setNotice('La réinitialisation du mot de passe sera disponible avec l’activation du compte.');
  });
})();

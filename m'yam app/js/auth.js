(() => {
  'use strict';

  const form = document.querySelector('#account-form');
  if (!form) return;

  const backend = window.MYAM_BACKEND;
  const params = new URLSearchParams(window.location.search);
  const tabsWrap = document.querySelector('.auth-tabs');
  const tabs = [...document.querySelectorAll('[data-mode]')];
  const registerFields = [...document.querySelectorAll('[data-register-only]')];
  const emailField = document.querySelector('[data-account-email]');
  const passwordField = document.querySelector('[data-password-field]');
  const resetFields = [...document.querySelectorAll('[data-reset-only]')];
  const newpassFields = [...document.querySelectorAll('[data-newpass-only]')];
  const forgotLink = document.querySelector('[data-forgot]');
  const title = document.querySelector('[data-auth-title]');
  const description = document.querySelector('[data-auth-description]');
  const notice = document.querySelector('#auth-notice');
  const submitButton = document.querySelector('[data-submit]');
  const requestedNext = params.get('next');
  const initialMode = params.get('mode') === 'register' ? 'register' : 'login';
  const recoveryRequested = params.get('reset') === '1'
    || /(?:^|[#&?])type=recovery(?:&|$)/.test(`${window.location.hash}&${window.location.search}`);
  let mode = 'login';
  let busy = false;

  const COPY = {
    login: {
      title: 'Bon retour en cuisine',
      description: 'Retrouvez vos recettes enregistrées, vos créateurs suivis et vos idées de repas.',
      submit: 'Se connecter'
    },
    register: {
      title: 'Rejoignez la communauté M’YAM',
      description: 'Créez votre compte pour enregistrer vos recettes et suivre vos créateurs préférés.',
      submit: 'Créer mon compte'
    },
    forgot: {
      title: 'Mot de passe oublié',
      description: 'Saisissez l’adresse e-mail de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe.',
      submit: 'Envoyer le lien de réinitialisation'
    },
    recovery: {
      title: 'Choisissez un nouveau mot de passe',
      description: 'Votre lien de réinitialisation est actif. Définissez un nouveau mot de passe pour retrouver votre compte M’YAM.',
      submit: 'Mettre à jour le mot de passe'
    }
  };

  const setNotice = (message, tone = 'info') => {
    if (!notice) return;
    if (!message) {
      notice.hidden = true;
      notice.textContent = '';
      notice.className = 'form-status';
      return;
    }
    notice.textContent = message;
    notice.className = `form-status ${tone === 'error' ? 'is-error' : tone === 'success' ? 'is-success' : 'is-info'}`;
    notice.hidden = false;
  };

  const setFieldRequired = (field, required) => {
    if (!field) return;
    field.querySelectorAll('input').forEach((input) => {
      input.required = required;
      input.disabled = !required && input.hidden;
    });
  };

  const setBusy = (value, busyLabel) => {
    busy = value;
    if (!submitButton) return;
    submitButton.disabled = value;
    submitButton.textContent = value ? busyLabel : COPY[mode].submit;
  };

  const setMode = (nextMode, options = {}) => {
    mode = ['login', 'register', 'forgot', 'recovery'].includes(nextMode) ? nextMode : 'login';
    const isRegister = mode === 'register';
    const isLogin = mode === 'login';
    const isForgot = mode === 'forgot';
    const isRecovery = mode === 'recovery';
    const copy = COPY[mode];

    if (options.reset !== false) form.reset();
    if (options.email) {
      const target = isRegister || isLogin ? form.elements.email : (isForgot ? form.elements.reset_email : null);
      if (target) target.value = options.email;
    }
    if (options.keepNotice !== true) setNotice('');

    if (tabsWrap) tabsWrap.hidden = isRecovery;
    tabs.forEach((tab) => {
      const active = tab.dataset.mode === (nextMode === 'register' ? 'register' : 'login');
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    registerFields.forEach((field) => {
      field.hidden = !isRegister;
      setFieldRequired(field, isRegister);
    });
    if (emailField) {
      emailField.hidden = !(isLogin || isRegister);
      setFieldRequired(emailField, isLogin || isRegister);
    }
    if (passwordField) {
      passwordField.hidden = !(isLogin || isRegister);
      setFieldRequired(passwordField, isLogin || isRegister);
      const passwordInput = passwordField.querySelector('#password');
      if (passwordInput) passwordInput.autocomplete = isRegister ? 'new-password' : 'current-password';
    }
    resetFields.forEach((field) => {
      field.hidden = !isForgot;
      setFieldRequired(field, isForgot);
    });
    newpassFields.forEach((field) => {
      field.hidden = !isRecovery;
      setFieldRequired(field, isRecovery);
    });
    if (forgotLink) forgotLink.hidden = !isLogin;

    if (title) title.textContent = copy.title;
    if (description) description.textContent = copy.description;
    if (submitButton) {
      submitButton.type = 'submit';
      submitButton.disabled = busy;
      submitButton.textContent = copy.submit;
    }
  };

  const eyeIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>';
  const eyeOffIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 6.2A10.7 10.7 0 0 1 12 6c6.2 0 9.5 6 9.5 6a16 16 0 0 1-3.1 3.8M6.2 6.2C3.9 7.7 2.5 12 2.5 12s3.3 6 9.5 6c1 0 1.9-.2 2.7-.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = button.parentElement.querySelector('input');
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
      button.innerHTML = show ? eyeOffIcon : eyeIcon;
    });
  });

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    if (busy) return;
    setMode(tab.dataset.mode);
  }));

  forgotLink?.addEventListener('click', (event) => {
    event.preventDefault();
    if (busy) return;
    const currentEmail = form.elements.email?.value.trim() || '';
    form.reset();
    setMode('forgot', { reset: false, email: currentEmail });
    const resetEmail = form.elements.reset_email;
    if (resetEmail) resetEmail.focus();
  });

  const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const redirectAfterAuth = () => {
    const destination = backend && typeof backend.safeNext === 'function'
      ? backend.safeNext(requestedNext, 'fil.html')
      : 'fil.html';
    window.location.replace(destination);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!backend || !backend.configured) {
      setNotice("Le service de connexion est momentanément indisponible. Vérifiez votre connexion puis rechargez la page.", 'error');
      return;
    }

    if (mode === 'login') {
      const email = form.elements.email.value.trim().toLowerCase();
      const password = form.elements.password.value;
      if (!validEmail(email)) {
        setNotice('Saisissez une adresse e-mail valide.', 'error');
        form.elements.email.focus();
        return;
      }
      if (!password) {
        setNotice('Saisissez votre mot de passe.', 'error');
        form.elements.password.focus();
        return;
      }
      setNotice('');
      setBusy(true, 'Connexion en cours…');
      try {
        await backend.signIn(email, password);
        redirectAfterAuth();
      } catch (error) {
        setNotice(backend.friendlyError(error, 'Connexion impossible. Réessayez.'), 'error');
        setBusy(false);
      }
      return;
    }

    if (mode === 'register') {
      const name = form.elements.name.value.trim().replace(/\s+/g, ' ');
      const email = form.elements.email.value.trim().toLowerCase();
      const password = form.elements.password.value;
      const confirmation = form.elements.confirm_password.value;
      if (name.length < 2) {
        setNotice('Saisissez votre nom pour continuer.', 'error');
        form.elements.name.focus();
        return;
      }
      if (name.length > 60) {
        setNotice('Votre nom ne doit pas dépasser 60 caractères.', 'error');
        form.elements.name.focus();
        return;
      }
      if (!validEmail(email)) {
        setNotice('Saisissez une adresse e-mail valide.', 'error');
        form.elements.email.focus();
        return;
      }
      if (password.length < 6) {
        setNotice('Le mot de passe doit contenir au moins 6 caractères.', 'error');
        form.elements.password.focus();
        return;
      }
      if (password !== confirmation) {
        setNotice('Les deux mots de passe ne correspondent pas.', 'error');
        form.elements.confirm_password.focus();
        return;
      }
      setNotice('');
      setBusy(true, 'Création du compte…');
      try {
        const data = await backend.signUp(email, password, name);
        if (data && data.session) {
          window.location.replace('regles.html');
          return;
        }
        setBusy(false);
        if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setMode('login', { email, keepNotice: true });
          setNotice('Un compte existe déjà avec cette adresse. Connectez-vous.', 'info');
          form.elements.password?.focus();
          return;
        }
        setMode('login', { email, keepNotice: true });
        setNotice("Compte créé ! Vérifiez votre boîte mail : cliquez sur le lien de confirmation reçu, puis connectez-vous.", 'success');
        const resend = document.createElement('button');
        resend.type = 'button';
        resend.className = 'forgot-link resend-confirmation';
        resend.textContent = "Renvoyer l'e-mail de confirmation";
        resend.addEventListener('click', async () => {
          resend.disabled = true;
          resend.textContent = 'Envoi en cours…';
          try {
            await backend.resendConfirmation(email);
            setNotice('Un nouvel e-mail de confirmation a été envoyé. Vérifiez aussi vos courriers indésirables.', 'success');
          } catch (error) {
            setNotice(backend.describeAuthError
              ? backend.describeAuthError(error)
              : backend.friendlyError(error, 'Impossible de renvoyer l’e-mail. Réessayez.'), 'error');
            resend.disabled = false;
            resend.textContent = "Renvoyer l'e-mail de confirmation";
          }
        });
        notice.insertAdjacentElement('afterend', resend);
      } catch (error) {
        setNotice(backend.friendlyError(error, 'Création du compte impossible. Réessayez.'), 'error');
        setBusy(false);
      }
      return;
    }

    if (mode === 'forgot') {
      const email = form.elements.reset_email.value.trim().toLowerCase();
      if (!validEmail(email)) {
        setNotice('Saisissez une adresse e-mail valide.', 'error');
        form.elements.reset_email.focus();
        return;
      }
      setNotice('');
      setBusy(true, 'Envoi en cours…');
      try {
        await backend.resetPassword(email);
        setBusy(false);
        setNotice('Si un compte correspond à cette adresse, un e-mail de réinitialisation vient d’être envoyé. Pensez à vérifier vos courriers indésirables.', 'success');
      } catch (error) {
        setNotice(backend.friendlyError(error, 'Impossible d’envoyer l’e-mail de réinitialisation. Réessayez.'), 'error');
        setBusy(false);
      }
      return;
    }

    if (mode === 'recovery') {
      const nextPassword = form.elements.new_password.value;
      const confirmation = form.elements.confirm_new_password.value;
      if (nextPassword.length < 6) {
        setNotice('Le nouveau mot de passe doit contenir au moins 6 caractères.', 'error');
        form.elements.new_password.focus();
        return;
      }
      if (nextPassword !== confirmation) {
        setNotice('Les deux mots de passe ne correspondent pas.', 'error');
        form.elements.confirm_new_password.focus();
        return;
      }
      setNotice('');
      setBusy(true, 'Mise à jour en cours…');
      try {
        await backend.init();
        if (!backend.user) {
          throw Object.assign(new Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' });
        }
        await backend.updatePassword(nextPassword);
        setBusy(false);
        setNotice('Mot de passe mis à jour. Redirection vers votre fil…', 'success');
        window.setTimeout(() => window.location.replace('fil.html'), 650);
      } catch (error) {
        setBusy(false);
        setNotice(backend.friendlyError(error, 'Impossible de mettre à jour le mot de passe. Demandez un nouveau lien.'), 'error');
      }
    }
  });

  const waitForRecoverySession = async () => {
    const initResult = await backend.init();
    if (initResult?.session || backend.user) return true;
    const hasAuthParams = /(?:access_token|refresh_token|code)=/.test(`${window.location.hash}${window.location.search}`.replace(/^#/, '?'));
    if (!hasAuthParams) return false;
    return new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(value);
      };
      const timer = window.setTimeout(() => finish(Boolean(backend.user)), 2500);
      backend.onChange(() => {
        if (backend.user) finish(true);
      });
    });
  };

  const start = async () => {
    if (recoveryRequested) {
      setMode('recovery');
    } else {
      setMode(initialMode);
    }

    if (!backend || !backend.configured) {
      if (submitButton) submitButton.disabled = true;
      setNotice("Le service de connexion est momentanément indisponible. Vérifiez votre connexion puis rechargez la page.", 'error');
      return;
    }

    if (recoveryRequested) {
      const ready = await waitForRecoverySession();
      if (!ready) {
        setMode('forgot', { keepNotice: true });
        setNotice('Ce lien de réinitialisation est expiré ou invalide. Saisissez votre e-mail pour en recevoir un nouveau.', 'error');
      }
      return;
    }

    try {
      const result = await backend.init();
      if (result?.session || backend.user) {
        redirectAfterAuth();
        return;
      }
    } catch (error) {
      /* Le formulaire reste utilisable même si la vérification initiale échoue. */
    }
  };

  start();
})();

(() => {
  'use strict';

  const backend = window.MYAM_BACKEND;
  if (!backend) return;

  const REGION_OPTIONS = ['Littoral', 'Ouest', 'Centre', 'Sud-Ouest', 'Grand Nord', 'Est & Sud'];
  const DAY_OPTIONS = ['< 1 500 FCFA', '1 500 – 3 500 FCFA', '3 500+ FCFA'];
  const MONTH_OPTIONS = ['< 45 000 FCFA', '45 000 – 105 000 FCFA', '105 000+ FCFA'];
  const CHECK_SVG = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  const state = {
    city: '',
    region: '',
    regions: [],
    budgetPeriod: 'day',
    budgetIndex: 0,
    budgetFcfa: null,
    notifications: { comments: true, tips: true }
  };

  const placeValue = document.querySelector('#place-value');
  const budgetValue = document.querySelector('#budget-value');
  const switches = [...document.querySelectorAll('[data-switch]')];
  const toast = document.querySelector('#toast');
  const modal = document.querySelector('#settings-modal');
  const modalTitle = document.querySelector('#modal-title');
  const modalBody = document.querySelector('#modal-body');
  const modalActions = document.querySelector('#modal-actions');
  const modalClose = document.querySelector('#modal-close');
  let lastTrigger = null;
  let toastTimer = null;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 3200);
  };

  const render = () => {
    if (placeValue) {
      const regions = state.regions.length ? state.regions.join(', ') : 'Toutes les régions';
      placeValue.textContent = [state.city, regions].filter(Boolean).join(' · ');
    }
    if (budgetValue) {
      const options = state.budgetPeriod === 'month' ? MONTH_OPTIONS : DAY_OPTIONS;
      const suffix = state.budgetPeriod === 'month' ? 'mois' : 'jour';
      budgetValue.textContent = `${options[state.budgetIndex] || options[0]} / ${suffix}`;
    }
    switches.forEach((button) => {
      button.setAttribute('aria-checked', String(Boolean(state.notifications[button.dataset.switch])));
    });
  };

  switches.forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.switch;
      state.notifications[key] = !state.notifications[key];
      render();
      showToast(key === 'comments'
        ? `Alertes commentaires & j'aime ${state.notifications[key] ? 'activées' : 'désactivées'}.`
        : `Alertes astuces étudiants ${state.notifications[key] ? 'activées' : 'désactivées'}.`);
    });
  });

  const openModal = (trigger) => {
    lastTrigger = trigger;
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose?.focus();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (modalBody) modalBody.textContent = '';
    if (modalActions) modalActions.textContent = '';
    lastTrigger?.focus();
  };

  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  const setActions = (buttons) => {
    if (!modalActions) return;
    modalActions.textContent = '';
    buttons.forEach((config) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = config.className || 'btn-ghost';
      button.textContent = config.label;
      button.disabled = Boolean(config.disabled);
      button.addEventListener('click', config.onClick);
      modalActions.append(button);
    });
  };

  const openPlace = () => {
    if (!modalTitle || !modalBody) return;
    modalTitle.textContent = 'Ville & régions favorites';
    const selected = new Set(state.regions);
    modalBody.innerHTML = `
      <p class="modal-intro">Ces informations personnalisent les recettes et astuces proposées dans votre fil.</p>
      <label class="modal-field" for="modal-city"><span>Votre ville</span><input id="modal-city" type="text" maxlength="80" value="${(state.city || '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]))}" autocomplete="address-level2"></label>
      <p class="modal-subtitle">Régions dont vous aimez les mets</p>
      <div class="modal-chips" role="group" aria-label="Régions favorites">
        ${REGION_OPTIONS.map((region) => `<button type="button" class="modal-chip${selected.has(region) ? ' is-selected' : ''}" data-region="${region}" aria-pressed="${selected.has(region)}">${CHECK_SVG}${region}</button>`).join('')}
      </div>`;

    modalBody.querySelectorAll('.modal-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const region = chip.dataset.region;
        if (selected.has(region)) selected.delete(region); else selected.add(region);
        chip.classList.toggle('is-selected', selected.has(region));
        chip.setAttribute('aria-pressed', String(selected.has(region)));
      });
    });

    setActions([
      { label: 'Annuler', onClick: closeModal },
      {
        label: 'Enregistrer', className: 'btn-primary', onClick: async (event) => {
          const cityInput = modalBody.querySelector('#modal-city');
          const city = cityInput.value.trim();
          if (!city) {
            cityInput.focus();
            return;
          }
          const button = event.currentTarget;
          button.disabled = true;
          try {
            const regions = REGION_OPTIONS.filter((region) => selected.has(region));
            await backend.savePreferences({ city, favoriteRegions: regions });
            state.city = city;
            state.regions = regions;
            render();
            closeModal();
            showToast('Ville et régions favorites mises à jour.');
          } catch (error) {
            button.disabled = false;
            showToast(backend.friendlyError(error, 'Impossible d’enregistrer les préférences.'));
          }
        }
      }
    ]);
    openModal(document.querySelector('[data-open="place"]'));
  };

  const openBudget = () => {
    if (!modalTitle || !modalBody) return;
    modalTitle.textContent = 'Budget indicatif FCFA';
    let period = state.budgetPeriod;
    let index = state.budgetIndex;

    modalBody.innerHTML = `
      <p class="modal-intro">Indiquez une fourchette pour recevoir des idées de repas adaptées à votre budget.</p>
      <div class="modal-period" role="group" aria-label="Période du budget">
        <button type="button" data-period="day">Journalier</button>
        <button type="button" data-period="month">Mensuel</button>
      </div>
      <div class="modal-options" role="group" aria-label="Choisir un budget indicatif"></div>`;

    const periodButtons = [...modalBody.querySelectorAll('[data-period]')];
    const optionsWrap = modalBody.querySelector('.modal-options');
    const sync = () => {
      periodButtons.forEach((button) => button.classList.toggle('is-active', button.dataset.period === period));
      const options = period === 'month' ? MONTH_OPTIONS : DAY_OPTIONS;
      optionsWrap.textContent = '';
      options.forEach((label, optionIndex) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `modal-option${optionIndex === index ? ' is-selected' : ''}`;
        button.textContent = label;
        button.setAttribute('aria-pressed', String(optionIndex === index));
        button.addEventListener('click', () => {
          index = optionIndex;
          sync();
        });
        optionsWrap.append(button);
      });
    };
    periodButtons.forEach((button) => {
      button.addEventListener('click', () => { period = button.dataset.period; sync(); });
    });
    sync();

    setActions([
      { label: 'Annuler', onClick: closeModal },
      {
        label: 'Enregistrer', className: 'btn-primary', onClick: async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          const labels = period === 'month' ? MONTH_OPTIONS : DAY_OPTIONS;
          const budgetFcfa = backend.parseBudgetValue(labels[index]);
          try {
            await backend.savePreferences({
              mode: period === 'month' ? 'manuel' : 'journalier',
              budgetFcfa
            });
            state.budgetPeriod = period;
            state.budgetIndex = index;
            state.budgetFcfa = budgetFcfa;
            render();
            closeModal();
            showToast('Budget indicatif mis à jour.');
          } catch (error) {
            button.disabled = false;
            showToast(backend.friendlyError(error, 'Impossible d’enregistrer le budget.'));
          }
        }
      }
    ]);
    openModal(document.querySelector('[data-open="budget"]'));
  };

  const openRules = () => {
    if (!modalTitle || !modalBody) return;
    modalTitle.textContent = 'Confidentialité & règles';
    modalBody.innerHTML = `
      <p class="modal-intro">Vos préférences et publications sont enregistrées dans votre compte M'YAM.</p>
      <ul class="modal-info">
        <li><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg><span>Votre compte protège vos publications, favoris et préférences.</span></li>
        <li><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/></svg><span>Partagez uniquement des recettes et astuces bienveillantes, sans contenu abusif.</span></li>
        <li><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9 9.5-4.5L21.5 9 12 13.5 2.5 9Z"/><path d="M6.5 11.2V16c3 2.6 8 2.6 11 0v-4.8"/></svg><span>Vos médias sont publiés avec leur URL publique dans le bucket M'YAM.</span></li>
      </ul>`;
    setActions([{ label: "J'ai compris", className: 'btn-primary', onClick: closeModal }]);
    openModal(document.querySelector('[data-open="rules"]'));
  };

  const openPassword = () => {
    if (!modalTitle || !modalBody) return;
    modalTitle.textContent = 'Mot de passe & accès';
    modalBody.innerHTML = `
      <p class="modal-intro">Confirmez votre mot de passe actuel puis choisissez un nouveau mot de passe.</p>
      <label class="modal-field" for="current-password"><span>Mot de passe actuel</span><input id="current-password" type="password" autocomplete="current-password"></label>
      <label class="modal-field" for="new-password"><span>Nouveau mot de passe</span><input id="new-password" type="password" autocomplete="new-password" minlength="6"></label>
      <label class="modal-field" for="confirm-password"><span>Confirmer le nouveau mot de passe</span><input id="confirm-password" type="password" autocomplete="new-password" minlength="6"></label>
      <p class="modal-error" id="password-error" role="alert" hidden></p>`;

    const current = modalBody.querySelector('#current-password');
    const next = modalBody.querySelector('#new-password');
    const confirm = modalBody.querySelector('#confirm-password');
    const error = modalBody.querySelector('#password-error');

    setActions([
      { label: 'Annuler', onClick: closeModal },
      {
        label: 'Mettre à jour', className: 'btn-primary', onClick: async (event) => {
          error.hidden = true;
          [current, next, confirm].forEach((input) => input.classList.remove('is-invalid'));
          const fail = (message, field) => {
            error.textContent = message;
            error.hidden = false;
            field.classList.add('is-invalid');
            field.focus();
          };
          if (!current.value) { fail('Saisissez votre mot de passe actuel.', current); return; }
          if (next.value.length < 6) { fail('Le nouveau mot de passe doit contenir au moins 6 caractères.', next); return; }
          if (next.value !== confirm.value) { fail('Les deux mots de passe ne correspondent pas.', confirm); return; }

          const button = event.currentTarget;
          button.disabled = true;
          try {
            await backend.reauthenticate(current.value);
            await backend.updatePassword(next.value);
            closeModal();
            showToast('Mot de passe mis à jour.');
          } catch (changeError) {
            button.disabled = false;
            fail(backend.friendlyError(changeError, 'Impossible de mettre à jour le mot de passe.'), next);
          }
        }
      }
    ]);
    openModal(document.querySelector('[data-open="password"]'));
  };

  document.querySelectorAll('[data-open]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.open === 'place') openPlace();
      else if (button.dataset.open === 'budget') openBudget();
      else if (button.dataset.open === 'rules') openRules();
      else if (button.dataset.open === 'password') openPassword();
    });
  });

  document.querySelector('.setting-row--logout')?.addEventListener('click', async (event) => {
    event.preventDefault();
    const link = event.currentTarget;
    link.setAttribute('aria-disabled', 'true');
    try {
      await backend.signOut();
      window.location.replace('connexion.html');
    } catch (error) {
      link.removeAttribute('aria-disabled');
      showToast(backend.friendlyError(error, 'Impossible de fermer la session.'));
    }
  });

  const start = async () => {
    const allowed = await backend.guardPage();
    if (!allowed) return;
    try {
      const preferences = await backend.fetchPreferences();
      if (preferences) {
        state.city = preferences.city || '';
        state.region = preferences.region || '';
        state.regions = (preferences.regions || []).map((name) => backend.groupForRegionName(name));
        state.budgetPeriod = preferences.budgetMode === 'manuel' ? 'month' : 'day';
        state.budgetFcfa = preferences.budgetFcfa;
        if (state.budgetFcfa != null) {
          const options = state.budgetPeriod === 'month' ? MONTH_OPTIONS : DAY_OPTIONS;
          const exact = state.budgetFcfa;
          state.budgetIndex = exact < (state.budgetPeriod === 'month' ? 45000 : 1500)
            ? 0
            : exact < (state.budgetPeriod === 'month' ? 105000 : 3500) ? 1 : 2;
          state.budgetIndex = Math.min(state.budgetIndex, options.length - 1);
        }
      }
    } catch (error) {
      /* Les valeurs restent vides plutôt que fictives. */
    }
    render();
  };

  start();
})();

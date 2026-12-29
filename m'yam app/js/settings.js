(() => {
  'use strict';

  const STORAGE_KEY = 'myam:settings';
  const DAY_OPTIONS = ['< 1 500 FCFA', '1 500 – 3 500 FCFA', '3 500+ FCFA'];
  const MONTH_OPTIONS = ['< 45 000 FCFA', '45 000 – 105 000 FCFA', '105 000+ FCFA'];
  const REGION_OPTIONS = ['Littoral', 'Ouest', 'Centre', 'Sud-Ouest', 'Grand Nord', 'Est & Sud'];
  const CHECK_SVG = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  const read = (key, fallback) => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* Demo keeps working without persistent storage. */
    }
  };

  const defaults = {
    city: 'Douala',
    regions: ['Littoral', 'Ouest'],
    budgetPeriod: 'day',
    budgetIndex: 0,
    notifications: { comments: true, tips: true }
  };

  const stored = read(STORAGE_KEY, null) || {};
  const interests = read('myam:interests', null) || {};
  const state = {
    city: stored.city || interests.city || defaults.city,
    regions: Array.isArray(stored.regions) && stored.regions.length ? stored.regions : (Array.isArray(interests.regions) && interests.regions.length ? interests.regions : defaults.regions),
    budgetPeriod: stored.budgetPeriod || (interests.period === 'month' ? 'month' : 'day'),
    budgetIndex: Number.isInteger(stored.budgetIndex) ? stored.budgetIndex : 0,
    notifications: {
      comments: stored.notifications ? stored.notifications.comments !== false : true,
      tips: stored.notifications ? stored.notifications.tips !== false : true
    }
  };

  const save = () => write(STORAGE_KEY, state);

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
      placeValue.textContent = `${state.city} · ${regions}`;
    }
    if (budgetValue) {
      const options = state.budgetPeriod === 'month' ? MONTH_OPTIONS : DAY_OPTIONS;
      const suffix = state.budgetPeriod === 'month' ? 'mois' : 'jour';
      budgetValue.textContent = `${options[state.budgetIndex] || options[0]} / ${suffix}`;
    }
    switches.forEach((button) => {
      const key = button.dataset.switch;
      button.setAttribute('aria-checked', String(Boolean(state.notifications[key])));
    });
  };

  switches.forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.switch;
      state.notifications[key] = !state.notifications[key];
      save();
      render();
      showToast(
        key === 'comments'
          ? `Alertes commentaires & j'aime ${state.notifications[key] ? 'activées' : 'désactivées'} (démo).`
          : `Alertes astuces étudiants ${state.notifications[key] ? 'activées' : 'désactivées'} (démo).`
      );
    });
  });

  /* ---------- Modal helpers ---------- */
  const openModal = (trigger) => {
    lastTrigger = trigger;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose.focus();
  };
  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    modalBody.textContent = '';
    modalActions.textContent = '';
    lastTrigger?.focus();
  };
  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });

  const setActions = (buttons) => {
    modalActions.textContent = '';
    buttons.forEach((config) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = config.className || 'btn-ghost';
      button.textContent = config.label;
      button.addEventListener('click', config.onClick);
      modalActions.append(button);
    });
  };

  /* ---------- Place & regions ---------- */
  const openPlace = () => {
    modalTitle.textContent = 'Ville & régions favorites';
    const selected = new Set(state.regions);
    modalBody.innerHTML = `
      <p class="modal-intro">Ces informations personnalisent les recettes et astuces proposées dans votre fil.</p>
      <label class="modal-field" for="modal-city"><span>Votre ville</span><input id="modal-city" type="text" value="${state.city.replace(/"/g, '&quot;')}" autocomplete="address-level2"></label>
      <p class="modal-subtitle">Régions dont vous aimez les mets</p>
      <div class="modal-chips" role="group" aria-label="Régions favorites">
        ${REGION_OPTIONS.map((region) => `<button type="button" class="modal-chip${selected.has(region) ? ' is-selected' : ''}" data-region="${region}" aria-pressed="${selected.has(region)}">${CHECK_SVG}${region}</button>`).join('')}
      </div>
    `;
    modalBody.querySelectorAll('.modal-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const region = chip.dataset.region;
        if (selected.has(region)) selected.delete(region);
        else selected.add(region);
        chip.classList.toggle('is-selected', selected.has(region));
        chip.setAttribute('aria-pressed', String(selected.has(region)));
      });
    });
    setActions([
      { label: 'Annuler', onClick: closeModal },
      {
        label: 'Enregistrer',
        className: 'btn-primary',
        onClick: () => {
          const city = modalBody.querySelector('#modal-city').value.trim();
          if (!city) {
            modalBody.querySelector('#modal-city').focus();
            return;
          }
          if (!selected.size) {
            showToast('Choisissez au moins une région (démo).');
            return;
          }
          state.city = city;
          state.regions = REGION_OPTIONS.filter((region) => selected.has(region));
          save();
          render();
          closeModal();
          showToast('Ville et régions favorites mises à jour (démo).');
        }
      }
    ]);
    openModal(document.querySelector('[data-open="place"]'));
  };

  /* ---------- Budget ---------- */
  const openBudget = () => {
    modalTitle.textContent = 'Budget indicatif FCFA';
    let period = state.budgetPeriod;
    let index = state.budgetIndex;
    modalBody.innerHTML = `
      <p class="modal-intro">Indiquez une fourchette pour recevoir des idées de repas adaptées à votre budget.</p>
      <div class="modal-period" role="group" aria-label="Période du budget">
        <button type="button" data-period="day">Journalier</button>
        <button type="button" data-period="month">Mensuel</button>
      </div>
      <div class="modal-options" role="group" aria-label="Choisir un budget indicatif"></div>
    `;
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
      button.addEventListener('click', () => {
        period = button.dataset.period;
        sync();
      });
    });
    sync();
    setActions([
      { label: 'Annuler', onClick: closeModal },
      {
        label: 'Enregistrer',
        className: 'btn-primary',
        onClick: () => {
          state.budgetPeriod = period;
          state.budgetIndex = index;
          save();
          render();
          closeModal();
          showToast('Budget indicatif mis à jour (démo).');
        }
      }
    ]);
    openModal(document.querySelector('[data-open="budget"]'));
  };

  /* ---------- Privacy & rules ---------- */
  const openRules = () => {
    modalTitle.textContent = 'Confidentialité & règles';
    modalBody.innerHTML = `
      <p class="modal-intro">M'YAM est une démonstration : vos préférences restent stockées uniquement dans ce navigateur.</p>
      <ul class="modal-info">
        <li><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg><span>Aucune donnée n'est envoyée à un serveur ni partagée avec des tiers.</span></li>
        <li><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/></svg><span>Partagez des recettes et astuces bienveillantes, sans contenu haineux ni publicité trompeuse.</span></li>
        <li><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9 9.5-4.5L21.5 9 12 13.5 2.5 9Z"/><path d="M6.5 11.2V16c3 2.6 8 2.6 11 0v-4.8"/></svg><span>Créditez toujours l'auteur d'une recette lorsque vous la partagez.</span></li>
      </ul>
    `;
    setActions([{ label: "J'ai compris", className: 'btn-primary', onClick: closeModal }]);
    openModal(document.querySelector('[data-open="rules"]'));
  };

  /* ---------- Password ---------- */
  const openPassword = () => {
    modalTitle.textContent = 'Mot de passe & accès';
    modalBody.innerHTML = `
      <p class="modal-intro">Démonstration : aucun mot de passe n'est réellement enregistré.</p>
      <label class="modal-field" for="current-password"><span>Mot de passe actuel</span><input id="current-password" type="password" autocomplete="current-password"></label>
      <label class="modal-field" for="new-password"><span>Nouveau mot de passe</span><input id="new-password" type="password" autocomplete="new-password" minlength="6"></label>
      <label class="modal-field" for="confirm-password"><span>Confirmer le nouveau mot de passe</span><input id="confirm-password" type="password" autocomplete="new-password" minlength="6"></label>
      <p class="modal-error" id="password-error" role="alert" hidden></p>
    `;
    const current = modalBody.querySelector('#current-password');
    const next = modalBody.querySelector('#new-password');
    const confirm = modalBody.querySelector('#confirm-password');
    const error = modalBody.querySelector('#password-error');
    const submit = () => {
      const fail = (message, field) => {
        error.textContent = message;
        error.hidden = false;
        [current, next, confirm].forEach((input) => input.classList.remove('is-invalid'));
        field.classList.add('is-invalid');
        field.focus();
      };
      if (!current.value) { fail('Saisissez votre mot de passe actuel.', current); return; }
      if (next.value.length < 6) { fail('Le nouveau mot de passe doit contenir au moins 6 caractères.', next); return; }
      if (next.value !== confirm.value) { fail('Les deux mots de passe ne correspondent pas.', confirm); return; }
      closeModal();
      showToast('Mot de passe mis à jour (démo).');
    };
    setActions([
      { label: 'Annuler', onClick: closeModal },
      { label: 'Mettre à jour', className: 'btn-primary', onClick: submit }
    ]);
    openModal(document.querySelector('[data-open="password"]'));
  };

  document.querySelectorAll('[data-open]').forEach((button) => {
    button.addEventListener('click', () => {
      const type = button.dataset.open;
      if (type === 'place') openPlace();
      else if (type === 'budget') openBudget();
      else if (type === 'rules') openRules();
      else if (type === 'password') openPassword();
    });
  });

  render();
})();

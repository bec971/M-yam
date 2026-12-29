(() => {
  'use strict';

  const form = document.querySelector('#interests-form');
  if (!form) return;

  const backend = window.MYAM_BACKEND;
  const periodButtons = [...form.querySelectorAll('.period-btn')];
  const budgetChips = [...form.querySelectorAll('.budget-chip')];
  const submitButton = form.querySelector('.enter-button');
  let ready = false;

  form.querySelectorAll('.chip-group').forEach((group) => {
    group.addEventListener('click', (event) => {
      const chip = event.target.closest('.choice-chip');
      if (!chip || !group.contains(chip)) return;
      const selected = chip.getAttribute('aria-pressed') !== 'true';
      chip.setAttribute('aria-pressed', String(selected));
      chip.classList.toggle('is-selected', selected);
    });
  });

  const applyPeriod = (period) => {
    periodButtons.forEach((button) => {
      const active = button.dataset.period === period;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    budgetChips.forEach((chip) => {
      chip.textContent = period === 'month' ? chip.dataset.month : chip.dataset.day;
    });
  };

  periodButtons.forEach((button) => {
    button.addEventListener('click', () => applyPeriod(button.dataset.period));
  });

  budgetChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      budgetChips.forEach((item) => {
        const active = item === chip;
        item.classList.toggle('is-selected', active);
        item.setAttribute('aria-pressed', String(active));
      });
    });
  });

  const start = async () => {
    if (!backend || !backend.configured) {
      if (submitButton) submitButton.disabled = true;
      return;
    }
    ready = await backend.guardPage();
    if (!ready) return;

    try {
      const preferences = await backend.fetchPreferences();
      if (!preferences) return;
      if (preferences.city) {
        const city = form.querySelector('#city');
        if (city) city.value = preferences.city;
      }
      if (preferences.region) {
        const region = form.querySelector('#region');
        if (region) region.value = preferences.region;
      }
      if (preferences.budgetMode) {
        applyPeriod(preferences.budgetMode === 'manuel' ? 'month' : 'day');
      }
      if (Array.isArray(preferences.regions)) {
        form.querySelectorAll('.chip-group').forEach((group, index) => {
          if (index !== 0) return;
          group.querySelectorAll('.choice-chip').forEach((chip) => {
            const selected = preferences.regions.includes(chip.dataset.value)
              || preferences.regions.includes(backend.groupForRegionName(chip.dataset.value));
            chip.setAttribute('aria-pressed', String(selected));
            chip.classList.toggle('is-selected', selected);
          });
        });
      }
    } catch (error) {
      /* Les valeurs par défaut restent utilisables. */
    }
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!ready) return;

    const city = form.querySelector('#city')?.value.trim() || '';
    const region = form.querySelector('#region')?.value || '';
    const groups = [...form.querySelectorAll('.chip-group')];
    const favoriteRegions = groups[0]
      ? [...groups[0].querySelectorAll('.choice-chip.is-selected')].map((chip) => chip.dataset.value)
      : [];
    const period = form.querySelector('.period-btn.is-active')?.dataset.period || 'day';
    const selectedBudget = form.querySelector('.budget-chip.is-selected');

    let budgetFcfa = null;
    if (selectedBudget) {
      const source = period === 'month' ? selectedBudget.dataset.month : selectedBudget.dataset.day;
      budgetFcfa = backend.parseBudgetValue(source);
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Enregistrement…';
    }
    try {
      await backend.savePreferences({
        city,
        regionName: region,
        mode: period === 'month' ? 'manuel' : 'journalier',
        budgetFcfa,
        favoriteRegions,
        privacyAccepted: true
      });
      window.location.href = 'fil.html';
    } catch (error) {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Entrer dans M'YAM";
      }
      const notice = document.createElement('p');
      notice.className = 'rule-save-error';
      notice.textContent = backend.friendlyError(error, 'Impossible d’enregistrer vos préférences. Réessayez.');
      form.append(notice);
    }
  });

  start();
})();

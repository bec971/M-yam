(() => {
  'use strict';

  const form = document.querySelector('#interests-form');
  if (!form) return;

  // Multi-select chips (regions & themes)
  form.querySelectorAll('.chip-group').forEach((group) => {
    group.addEventListener('click', (event) => {
      const chip = event.target.closest('.choice-chip');
      if (!chip || !group.contains(chip)) return;
      const selected = chip.getAttribute('aria-pressed') !== 'true';
      chip.setAttribute('aria-pressed', String(selected));
      chip.classList.toggle('is-selected', selected);
    });
  });

  // Budget period toggle (Journalier / Mensuel)
  const periodButtons = [...form.querySelectorAll('.period-btn')];
  const budgetChips = [...form.querySelectorAll('.budget-chip')];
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

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = {
      city: form.querySelector('#city')?.value.trim() || '',
      region: form.querySelector('#region')?.value || '',
      regions: [...form.querySelectorAll('.chip-group')][0] ? [...[...form.querySelectorAll('.chip-group')][0].querySelectorAll('.choice-chip.is-selected')].map((chip) => chip.dataset.value) : [],
      themes: [...form.querySelectorAll('.chip-group')][1] ? [...[...form.querySelectorAll('.chip-group')][1].querySelectorAll('.choice-chip.is-selected')].map((chip) => chip.dataset.value) : [],
      period: form.querySelector('.period-btn.is-active')?.dataset.period || 'day',
      budget: form.querySelector('.budget-chip.is-selected')?.textContent.trim() || ''
    };
    try {
      window.localStorage.setItem('myam:interests', JSON.stringify(data));
    } catch (error) {
      /* Storage can be unavailable in private contexts: the demo still proceeds. */
    }
    window.location.href = 'fil.html';
  });
})();

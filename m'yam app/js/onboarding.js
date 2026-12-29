(() => {
  'use strict';
  const form = document.querySelector('#rules-form');
  const consent = document.querySelector('#rules-consent');
  const button = form?.querySelector('[type="submit"]');
  if (!form || !consent || !button) return;

  consent.addEventListener('change', () => {
    button.disabled = !consent.checked;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!consent.checked) return;
    window.location.href = 'centres-interet.html';
  });
})();

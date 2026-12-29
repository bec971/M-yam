(() => {
  'use strict';

  const tabs = [...document.querySelectorAll('[data-feed-tab]')];
  const cards = [...document.querySelectorAll('.post-card')];
  const empty = document.querySelector('#feed-empty');
  const toast = document.querySelector('#toast');
  let toastTimer = null;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 3200);
  };

  const applyFilter = (value) => {
    const active = ['all', 'cameroun', 'astuces', 'petitprix'].includes(value) ? value : 'all';
    tabs.forEach((tab) => {
      const selected = tab.dataset.feedTab === active;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
    let visible = 0;
    cards.forEach((card) => {
      const tags = (card.dataset.tags || '').split(/\s+/);
      const show = active === 'all' || tags.includes(active);
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (empty) empty.hidden = visible > 0;
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => applyFilter(tab.dataset.feedTab));
  });
  document.querySelectorAll('[data-feed-link]').forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.feedLink));
  });

  // Like buttons: keep counts in sync with the shared demo store.
  const store = window.MYAM;
  if (store) {
    document.querySelectorAll('[data-like]').forEach((button) => {
      const id = button.dataset.like;
      const count = button.querySelector('[data-like-count]');
      const sync = () => {
        const liked = store.likeState(id);
        button.classList.toggle('is-liked', liked);
        button.setAttribute('aria-pressed', String(liked));
        if (count) count.textContent = String(store.likeCount(id));
      };
      sync();
      button.addEventListener('click', () => {
        store.toggleLike(id);
        sync();
      });
    });
  }

  // Deep links: fil.html?cat=astuces / ?tab=petitprix
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('cat') || params.get('tab');
  if (requested) applyFilter(requested);

  if (params.get('published') === '1') {
    showToast('Votre publication a été ajoutée au fil (démo).');
    window.history.replaceState(null, '', window.location.pathname);
  }
})();

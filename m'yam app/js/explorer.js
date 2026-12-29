(() => {
  'use strict';

  const input = document.querySelector('#explore-query');
  const results = document.querySelector('#search-results');
  const list = document.querySelector('#result-list');
  const count = document.querySelector('#search-count');
  const empty = document.querySelector('#search-empty');
  const emptyText = document.querySelector('#search-empty-text');
  const catalog = document.querySelector('#explore-catalog');
  const clearButton = document.querySelector('#clear-search');
  const store = window.MYAM;
  const backend = window.MYAM_BACKEND;
  if (!input || !results || !list || !store) return;

  const chevron = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';

  const render = (items, message) => {
    list.textContent = '';
    results.hidden = false;
    if (catalog) catalog.hidden = true;
    count.textContent = items.length ? `${items.length} recette${items.length > 1 ? 's' : ''}` : '';
    empty.hidden = items.length > 0;
    if (emptyText) emptyText.textContent = message;

    items.forEach((recipe) => {
      const link = document.createElement('a');
      link.className = 'result-card';
      link.href = `recette.html?id=${encodeURIComponent(recipe.id)}`;

      let media;
      if (recipe.mediaType === 'video') {
        media = document.createElement('video');
        media.src = recipe.image;
        media.muted = true;
        media.playsInline = true;
        media.preload = 'metadata';
      } else {
        media = document.createElement('img');
        media.src = recipe.image;
        media.alt = '';
        media.loading = 'lazy';
      }

      const copy = document.createElement('span');
      copy.className = 'result-copy';
      const title = document.createElement('strong');
      title.textContent = recipe.title;
      const meta = document.createElement('small');
      meta.textContent = `${recipe.author} · ${recipe.place || 'Membre M’YAM'}`;
      const price = document.createElement('span');
      price.className = 'result-price';
      price.textContent = `${recipe.price} · ${recipe.time}`;
      copy.append(title, meta, price);

      link.append(media, copy);
      link.insertAdjacentHTML('beforeend', chevron);
      list.append(link);
    });
  };

  const reset = () => {
    results.hidden = true;
    list.textContent = '';
    if (catalog) catalog.hidden = false;
  };

  const searchText = (raw) => {
    const query = raw.trim();
    if (!query) { reset(); return; }
    const items = store.search(query);
    render(items, `Aucune recette ne correspond à « ${query} » pour le moment. Essayez « ndolé », « eru » ou « plantain ».`);
  };

  const searchRegion = (title, regions) => {
    const allowed = regions.split(',');
    const items = store.recipes.filter((recipe) => (recipe.regions || []).some((region) => allowed.includes(region)));
    render(items, `Aucune recette partagée pour la région « ${title} » pour le moment.`);
  };

  const searchBudget = () => {
    const items = store.recipes.filter((recipe) => recipe.priceValue != null && recipe.priceValue <= 1000);
    render(items, 'Aucun plat à moins de 1 000 FCFA pour le moment.');
  };

  input.addEventListener('input', () => searchText(input.value));

  document.querySelectorAll('[data-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (chip.dataset.chip === 'budget') {
        input.value = chip.textContent.trim();
        searchBudget();
      } else {
        input.value = chip.dataset.value;
        searchText(chip.dataset.value);
      }
    });
  });

  document.querySelectorAll('.region-card').forEach((card) => {
    card.addEventListener('click', () => {
      const title = card.dataset.regionTitle;
      input.value = title;
      searchRegion(title, card.dataset.regions);
      results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  clearButton?.addEventListener('click', () => {
    input.value = '';
    reset();
    input.focus();
  });

  const applyInitialQuery = () => {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get('q');
    const initialRegion = params.get('region');
    if (initialQuery) {
      input.value = initialQuery;
      searchText(initialQuery);
    } else if (initialRegion) {
      const card = [...document.querySelectorAll('.region-card')].find((item) => (item.dataset.regions || '').split(',').includes(initialRegion));
      if (card) {
        input.value = card.dataset.regionTitle;
        searchRegion(card.dataset.regionTitle, card.dataset.regions);
      } else {
        input.value = initialRegion;
        searchText(initialRegion);
      }
    }
  };

  const start = async () => {
    store.setRemoteRecipes([]);
    if (backend && backend.configured) {
      try {
        await backend.init();
        const remote = await backend.fetchRecipes({ limit: 60 });
        store.setRemoteRecipes(remote);
      } catch (error) {
        /* Les recettes de démonstration restent disponibles hors ligne. */
      }
    }
    applyInitialQuery();
  };

  start();
})();

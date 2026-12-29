(() => {
  'use strict';

  const store = window.MYAM;
  if (!store) return;

  const tabs = [...document.querySelectorAll('[data-profile-tab]')];
  const panels = {
    recipes: document.querySelector('#panel-recipes'),
    favorites: document.querySelector('#panel-favorites'),
    prefs: document.querySelector('#panel-prefs')
  };
  const recipesList = document.querySelector('#recipes-list');
  const recipesEmpty = document.querySelector('#recipes-empty');
  const favoritesList = document.querySelector('#favorites-list');
  const favoritesEmpty = document.querySelector('#favorites-empty');
  const desktopQuery = window.matchMedia('(min-width: 900px)');

  const createCard = (recipe) => {
    const article = document.createElement('article');
    article.className = 'profile-recipe';
    article.dataset.recipe = recipe.id;

    const link = `recette.html?id=${encodeURIComponent(recipe.id)}`;
    const thumbLink = document.createElement('a');
    thumbLink.className = 'recipe-thumb';
    thumbLink.href = link;
    thumbLink.setAttribute('aria-label', `Voir ${recipe.title}`);
    const img = document.createElement('img');
    img.src = recipe.image;
    img.alt = '';
    img.loading = 'lazy';
    thumbLink.append(img);

    const info = document.createElement('div');
    info.className = 'recipe-info';
    const heading = document.createElement('h3');
    const titleLink = document.createElement('a');
    titleLink.href = link;
    titleLink.textContent = recipe.title;
    heading.append(titleLink);

    const meta = document.createElement('p');
    meta.className = 'recipe-meta';
    meta.textContent = `${recipe.price} · ${recipe.time}`;

    const social = document.createElement('p');
    social.className = 'recipe-social';
    social.textContent = `${store.likeCount(recipe.id)} J'aime · ${recipe.commentsCount} commentaires`;

    info.append(heading, meta, social);
    article.append(thumbLink, info);
    return article;
  };

  const renderRecipes = () => {
    if (!recipesList) return;
    const mine = ['ndole', 'eru'].map((id) => store.recipes.find((recipe) => recipe.id === id)).filter(Boolean);
    recipesList.textContent = '';
    mine.forEach((recipe) => recipesList.append(createCard(recipe)));
    if (recipesEmpty) recipesEmpty.hidden = mine.length > 0;
  };

  const renderFavorites = () => {
    if (!favoritesList) return;
    const ids = store.savedIds();
    const saved = ids.map((id) => store.recipes.find((recipe) => recipe.id === id)).filter(Boolean);
    favoritesList.textContent = '';
    saved.forEach((recipe) => favoritesList.append(createCard(recipe)));
    if (favoritesEmpty) favoritesEmpty.hidden = saved.length > 0;
  };

  const renderPreferences = () => {
    let preferences = {};
    try {
      preferences = JSON.parse(window.localStorage.getItem('myam:interests') || '{}') || {};
    } catch (error) {
      preferences = {};
    }
    const location = document.querySelector('#pref-location');
    const budget = document.querySelector('#pref-budget');
    const regions = document.querySelector('#pref-regions');
    const themes = document.querySelector('#pref-themes');

    if (location) {
      location.textContent = `${preferences.city || 'Yaoundé'} · ${preferences.region || 'Centre'}`;
    }
    if (budget) {
      const period = preferences.period === 'month' ? 'mois' : 'jour';
      budget.textContent = `${preferences.budget || '< 1 500 FCFA'} / ${period}`;
    }
    const fillChips = (container, values, fallback) => {
      if (!container) return;
      container.textContent = '';
      const list = Array.isArray(values) && values.length ? values : fallback;
      list.forEach((value) => {
        const chip = document.createElement('span');
        chip.className = 'pref-chip';
        chip.textContent = value;
        container.append(chip);
      });
    };
    fillChips(regions, preferences.regions, ['Littoral', 'Ouest']);
    fillChips(themes, preferences.themes, ['Astuces étudiants']);
  };

  const selectTab = (name) => {
    const target = name === 'prefs' && desktopQuery.matches ? 'recipes' : name;
    tabs.forEach((tab) => {
      const selected = tab.dataset.profileTab === target;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    Object.entries(panels).forEach(([key, panel]) => {
      if (panel) panel.hidden = key !== target;
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => selectTab(tab.dataset.profileTab));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const visibleTabs = tabs.filter((item) => !desktopQuery.matches || item.dataset.profileTab !== 'prefs');
      const current = visibleTabs.indexOf(tab);
      if (current < 0) return;
      const nextIndex = (current + (event.key === 'ArrowRight' ? 1 : -1) + visibleTabs.length) % visibleTabs.length;
      visibleTabs[nextIndex].focus();
      selectTab(visibleTabs[nextIndex].dataset.profileTab);
    });
  });

  desktopQuery.addEventListener('change', () => {
    const active = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
    selectTab(active ? active.dataset.profileTab : 'recipes');
  });

  renderRecipes();
  renderFavorites();
  renderPreferences();
  selectTab('recipes');

  window.addEventListener('pageshow', () => {
    renderFavorites();
    renderRecipes();
  });
})();

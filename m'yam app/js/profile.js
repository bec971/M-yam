(() => {
  'use strict';

  const store = window.MYAM;
  const backend = window.MYAM_BACKEND;
  if (!store || !backend) return;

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
  let mine = [];
  let favorites = [];

  const createMedia = (recipe) => {
    if (recipe.mediaType === 'video') {
      const video = document.createElement('video');
      video.src = recipe.image;
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', recipe.imageAlt || recipe.title);
      return video;
    }
    const img = document.createElement('img');
    img.src = recipe.image;
    img.alt = '';
    img.loading = 'lazy';
    return img;
  };

  const createCard = (recipe) => {
    const article = document.createElement('article');
    article.className = 'profile-recipe';
    article.dataset.recipe = recipe.id;

    const link = `recette.html?id=${encodeURIComponent(recipe.id)}`;
    const thumbLink = document.createElement('a');
    thumbLink.className = 'recipe-thumb';
    thumbLink.href = link;
    thumbLink.setAttribute('aria-label', `Voir ${recipe.title}`);
    thumbLink.append(createMedia(recipe));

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
    social.textContent = `${recipe.likes || 0} J'aime · ${recipe.commentsCount || 0} commentaires`;

    info.append(heading, meta, social);
    article.append(thumbLink, info);
    return article;
  };

  const renderMine = () => {
    if (!recipesList) return;
    recipesList.textContent = '';
    mine.forEach((recipe) => recipesList.append(createCard(recipe)));
    if (recipesEmpty) recipesEmpty.hidden = mine.length > 0;
  };

  const renderFavorites = () => {
    if (!favoritesList) return;
    favoritesList.textContent = '';
    favorites.forEach((recipe) => favoritesList.append(createCard(recipe)));
    if (favoritesEmpty) favoritesEmpty.hidden = favorites.length > 0;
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

  const fillChips = (container, values) => {
    if (!container) return;
    container.textContent = '';
    (values || []).forEach((value) => {
      if (!value) return;
      const chip = document.createElement('span');
      chip.className = 'pref-chip';
      chip.textContent = value;
      container.append(chip);
    });
  };

  const renderProfile = async () => {
    const allowed = await backend.guardPage();
    if (!allowed) return;

    const displayName = backend.profile?.display_name
      || backend.user?.user_metadata?.display_name
      || (backend.user?.email ? backend.user.email.split('@')[0] : 'Membre M’YAM');
    const name = document.querySelector('#profile-name');
    if (name) name.textContent = displayName;
    document.querySelectorAll('.profile-avatar').forEach((avatar) => {
      avatar.textContent = backend.initials(displayName);
    });

    try {
      const preferences = await backend.fetchPreferences();
      const city = preferences?.city || '';
      const region = preferences?.region || '';
      const place = [city, region].filter(Boolean).join(' · ');
      const placeElement = document.querySelector('.profile-place');
      if (placeElement) placeElement.textContent = place || 'Profil M’YAM';
      const tagline = document.querySelector('.profile-tagline');
      if (tagline) tagline.textContent = place ? `${place} — membre de la communauté M’YAM.` : 'Membre de la communauté M’YAM.';

      const location = document.querySelector('#pref-location');
      if (location) location.textContent = place || 'Non renseigné';

      const budget = document.querySelector('#pref-budget');
      if (budget) {
        const period = preferences?.budgetMode === 'manuel' ? 'mois' : 'jour';
        const value = preferences?.budgetFcfa;
        budget.textContent = value != null
          ? `${backend.formatFcfa(value)} FCFA / ${period}`
          : 'Non renseigné';
      }
      fillChips(document.querySelector('#pref-regions'), preferences?.regions || []);

      const fallbackRegions = preferences?.regions && preferences.regions.length ? preferences.regions : [];
      if (!fallbackRegions.length) {
        fillChips(document.querySelector('#pref-regions'), ['À personnaliser']);
      }
      fillChips(document.querySelector('#pref-themes'), ['Astuces culinaires']);
    } catch (error) {
      /* Le profil reste utilisable si les préférences échouent. */
    }

    try {
      [mine, favorites] = await Promise.all([
        backend.fetchMyRecipes(),
        backend.fetchSavedRecipes()
      ]);
      renderMine();
      renderFavorites();

      const publications = document.querySelector('.profile-stat strong');
      if (publications) publications.textContent = String(mine.length);

      const likesReceived = [...document.querySelectorAll('.profile-stat strong')][1];
      if (likesReceived) {
        likesReceived.textContent = String(mine.reduce((total, recipe) => total + (Number(recipe.likes) || 0), 0));
      }

      const budgetStat = [...document.querySelectorAll('.profile-stat strong')][2];
      if (budgetStat) {
        const preferences = await backend.fetchPreferences().catch(() => null);
        budgetStat.textContent = preferences?.budgetFcfa != null
          ? `${backend.formatFcfa(preferences.budgetFcfa)} F`
          : '—';
      }
    } catch (error) {
      if (recipesEmpty) {
        recipesEmpty.hidden = false;
        recipesEmpty.textContent = 'Impossible de charger vos publications pour le moment.';
      }
    }

    selectTab('recipes');
  };

  renderProfile();
})();

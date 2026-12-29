(() => {
  'use strict';

  const store = window.MYAM;
  const backend = window.MYAM_BACKEND;
  const list = document.querySelector('#feed-list');
  const tabs = [...document.querySelectorAll('[data-feed-tab]')];
  const empty = document.querySelector('#feed-empty');
  const notice = document.querySelector('#feed-notice');
  const toast = document.querySelector('#toast');
  let toastTimer = null;
  let activeFilter = 'all';

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 3200);
  };

  const showNotice = (message, isError = false) => {
    if (!notice) return;
    notice.textContent = message;
    notice.hidden = !message;
    notice.classList.toggle('is-error', isError);
  };

  const escapeUrl = (value) => encodeURIComponent(String(value || ''));

  const recipeUrl = (recipe) => new URL(`recette.html?id=${escapeUrl(recipe.id)}`, window.location.href).href;

  const shareRecipe = async (recipe, button) => {
    const url = recipeUrl(recipe);
    const text = `${recipe.title} — ${recipe.price || "Plat M'YAM"}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: recipe.title, text, url });
        showToast('Recette partagée.');
        return;
      }
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      if (error?.name === 'AbortError') return;
      if (navigator.clipboard && url) {
        try {
          await navigator.clipboard.writeText(url);
          showToast('Lien de la recette copié.');
          return;
        } catch (_) { /* lien non copiable */ }
      }
      showToast('Impossible d’ouvrir le partage pour le moment.');
    }
  };

  const createMedia = (recipe) => {
    const wrap = document.createElement('span');
    wrap.className = 'post-media-wrap';
    const link = document.createElement('a');
    link.className = 'post-media';
    link.href = `recette.html?id=${escapeUrl(recipe.id)}`;

    if (recipe.mediaType === 'video') {
      const video = document.createElement('video');
      video.src = recipe.image;
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', recipe.imageAlt || recipe.title);
      link.append(video);
      const badge = document.createElement('span');
      badge.className = 'post-badge-video';
      badge.textContent = 'Vidéo';
      wrap.append(link, badge);
    } else {
      const img = document.createElement('img');
      img.src = recipe.image;
      img.alt = recipe.imageAlt || recipe.title;
      img.loading = 'lazy';
      link.append(img);
      wrap.append(link);
    }
    return wrap;
  };

  const likeCountFor = (recipe) => {
    if (recipe.isDemo) return store.likeCount(recipe.id);
    return Math.max(0, Number(recipe.likes) || 0);
  };

  const syncLike = (button, recipe) => {
    const count = button.querySelector('[data-like-count]');
    const liked = recipe.isDemo ? store.likeState(recipe.id) : Boolean(backend?.isLiked(recipe.id));
    button.classList.toggle('is-liked', liked);
    button.setAttribute('aria-pressed', String(liked));
    if (count) count.textContent = String(likeCountFor(recipe));
  };

  const createCard = (recipe) => {
    const article = document.createElement('article');
    article.className = 'post-card';
    article.dataset.recipe = recipe.id;
    article.dataset.tags = (recipe.tabs || []).join(' ');

    const head = document.createElement('header');
    head.className = 'post-head';
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.textContent = recipe.initials || 'MY';
    const author = document.createElement('div');
    author.className = 'post-author';
    const name = document.createElement('strong');
    name.textContent = recipe.author;
    const place = document.createElement('small');
    place.textContent = recipe.place || recipe.detailBadge || 'Membre M’YAM';
    author.append(name, place);
    const badge = document.createElement('span');
    badge.className = `badge ${recipe.badgeTone === 'orange' ? 'badge-orange' : 'badge-green'}`;
    badge.textContent = recipe.badge || recipe.category || 'Publication';
    head.append(avatar, author, badge);

    const body = document.createElement('div');
    body.className = 'post-body';
    const titleRow = document.createElement('div');
    titleRow.className = 'post-title-row';
    const title = document.createElement('h2');
    const titleLink = document.createElement('a');
    titleLink.href = `recette.html?id=${escapeUrl(recipe.id)}`;
    titleLink.textContent = recipe.title;
    title.append(titleLink);
    const price = document.createElement('span');
    price.className = 'post-price';
    price.textContent = recipe.price;
    titleRow.append(title, price);

    const desc = document.createElement('p');
    desc.className = 'post-desc';
    desc.textContent = recipe.description;

    const foot = document.createElement('footer');
    foot.className = 'post-foot';
    const actions = document.createElement('div');
    actions.className = 'post-actions';

    const like = document.createElement('button');
    like.type = 'button';
    like.className = 'like-button';
    like.dataset.like = recipe.id;
    like.setAttribute('aria-label', `J'aime ${recipe.title}`);
    like.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5-8.8 10-8.8 10s-8.8-5-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg><span data-like-count></span>';
    like.addEventListener('click', async () => {
      if (recipe.isDemo) {
        store.toggleLike(recipe.id);
        syncLike(like, recipe);
        return;
      }
      if (!backend?.ensureSignedIn(`recette.html?id=${escapeUrl(recipe.id)}`)) return;
      like.disabled = true;
      try {
        await backend.toggleLike(recipe.id);
        const fresh = await backend.fetchRecipe(recipe.id);
        if (fresh) {
          recipe.likes = fresh.likes;
          syncLike(like, recipe);
        } else {
          syncLike(like, recipe);
        }
      } catch (error) {
        showToast(backend.friendlyError(error, 'Impossible de mettre à jour votre j’aime.'));
        syncLike(like, recipe);
      } finally {
        like.disabled = false;
      }
    });

    const comment = document.createElement('a');
    comment.className = 'comment-link';
    comment.href = `recette.html?id=${escapeUrl(recipe.id)}#commentaires`;
    comment.setAttribute('aria-label', `Voir les commentaires de ${recipe.title}`);
    comment.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8 8.8 8.8 0 0 1-3.8-.9L4 20l1.3-3.7A8 8 0 1 1 20 11.5Z"/></svg>';
    const commentCount = document.createElement('span');
    commentCount.textContent = String(recipe.commentsCount || 0);
    comment.append(commentCount);

    const share = document.createElement('button');
    share.type = 'button';
    share.className = 'share-button';
    share.setAttribute('aria-label', `Partager ${recipe.title}`);
    share.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/></svg><span>Partager</span>';
    share.addEventListener('click', () => shareRecipe(recipe, share));

    actions.append(like, comment, share);
    const meta = document.createElement('span');
    meta.className = 'post-meta';
    meta.textContent = `${recipe.portions || 'Portions libres'} · ${recipe.time || 'Non précisé'}`;
    foot.append(actions, meta);

    body.append(titleRow, desc, foot);
    article.append(head, createMedia(recipe), body);
    syncLike(like, recipe);
    return article;
  };

  const applyFilter = (value) => {
    activeFilter = ['all', 'cameroun', 'astuces', 'petitprix'].includes(value) ? value : 'all';
    tabs.forEach((tab) => {
      const selected = tab.dataset.feedTab === activeFilter;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
    let visible = 0;
    [...list.children].forEach((card) => {
      const tags = (card.dataset.tags || '').split(/\s+/).filter(Boolean);
      const show = activeFilter === 'all' || tags.includes(activeFilter);
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (empty) empty.hidden = visible > 0;
  };

  const render = (recipes) => {
    if (!store || !list) return;
    store.setRemoteRecipes(recipes);
    list.textContent = '';
    store.recipes.forEach((recipe) => list.append(createCard(recipe)));
    applyFilter(activeFilter);
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => applyFilter(tab.dataset.feedTab)));
  document.querySelectorAll('[data-feed-link]').forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.feedLink));
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('published') === '1') {
    showToast('Votre publication a été ajoutée au fil.');
    window.history.replaceState(null, '', `${window.location.pathname}${params.get('cat') ? `?cat=${encodeURIComponent(params.get('cat'))}` : ''}`);
  }
  const requested = params.get('cat') || params.get('tab');
  if (requested) activeFilter = requested;

  const start = async () => {
    if (!backend) {
      showNotice("Le fil est affiché hors ligne. Certaines actions de connexion sont momentanément indisponibles.", true);
      render([]);
      return;
    }
    try {
      await backend.init();
      const remote = await backend.fetchRecipes({ limit: 60 });
      render(remote);
    } catch (error) {
      if (list) list.textContent = '';
      render([]);
      showNotice(backend.friendlyError(error, 'Impossible de charger les publications en ligne. Les recettes disponibles restent accessibles.'), true);
    }
  };

  if (store) start();
})();

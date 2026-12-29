(() => {
  'use strict';

  const store = window.MYAM;
  const backend = window.MYAM_BACKEND;
  if (!store) return;

  const params = new URLSearchParams(window.location.search);
  const recipeId = params.get('id') || 'ndole';
  const $ = (selector) => document.querySelector(selector);
  const setText = (selector, value) => { const el = $(selector); if (el) el.textContent = value || '—'; };

  const renderMedia = (recipe) => {
    const photo = $('#recipe-image');
    const container = photo?.closest('.recipe-photo');
    if (!container) return;
    container.textContent = '';
    if (recipe.mediaType === 'video') {
      const video = document.createElement('video');
      video.src = recipe.image;
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', recipe.imageAlt || recipe.title);
      container.append(video);
    } else {
      const image = document.createElement('img');
      image.id = 'recipe-image';
      image.src = recipe.image;
      image.alt = recipe.imageAlt || recipe.title;
      container.append(image);
    }
  };

  const renderSteps = (recipe) => {
    const stepsList = $('#steps-list');
    if (!stepsList) return;
    stepsList.textContent = '';
    const steps = Array.isArray(recipe.steps) ? recipe.steps : [];
    if (!steps.length) {
      const li = document.createElement('li');
      li.textContent = 'Les étapes détaillées n’ont pas encore été ajoutées.';
      stepsList.append(li);
      return;
    }
    steps.forEach((step, index) => {
      const li = document.createElement('li');
      const num = document.createElement('span');
      num.className = 'step-num';
      num.textContent = String(index + 1);
      const text = document.createElement('span');
      text.textContent = step;
      li.append(num, text);
      stepsList.append(li);
    });
  };

  const renderIngredients = (recipe) => {
    const ingredientList = $('#ingredient-list');
    if (!ingredientList) return;
    ingredientList.textContent = '';
    const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    if (!ingredients.length) {
      const empty = document.createElement('p');
      empty.className = 'ingredients-empty';
      empty.textText = 'Aucun ingrédient détaillé n’a été ajouté.';
      empty.textContent = 'Aucun ingrédient détaillé n’a été ajouté.';
      ingredientList.append(empty);
      return;
    }
    ingredients.forEach((ingredient) => {
      const label = document.createElement('label');
      label.className = 'ingredient-row';
      const input = document.createElement('input');
      input.type = 'checkbox';
      const check = document.createElement('span');
      check.className = 'ingredient-check';
      check.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
      const name = document.createElement('span');
      name.className = 'ingredient-name';
      name.textContent = typeof ingredient === 'string' ? ingredient : ingredient.label;
      const price = document.createElement('span');
      price.className = 'ingredient-price';
      price.textContent = typeof ingredient === 'object' ? (ingredient.price || '') : '';
      label.append(input, check, name, price);
      ingredientList.append(label);
    });
  };

  const recipeUrl = (recipe) => new URL(`recette.html?id=${encodeURIComponent(recipe.id)}`, window.location.href).href;

  const shareRecipe = async (recipe) => {
    const url = recipeUrl(recipe);
    const text = `${recipe.title} — ${recipe.price || "Plat M'YAM"}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: recipe.title, text, url });
        return;
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank', 'noopener,noreferrer');
    } catch (error) {
      if (error?.name === 'AbortError') return;
      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(url);
          const message = document.createElement('p');
          message.className = 'comment-error';
          message.textContent = 'Lien de la recette copié.';
          commentList?.append(message);
          return;
        } catch (_) { /* copie impossible */ }
      }
      const message = document.createElement('p');
      message.className = 'comment-error';
      message.textContent = 'Impossible d’ouvrir le partage pour le moment.';
      commentList?.append(message);
    }
  };

  document.querySelectorAll('[data-share]').forEach((button) => {
    button.addEventListener('click', () => {
      if (activeRecipe) shareRecipe(activeRecipe);
    });
  });

  const comments = [];
  const commentList = $('#comment-list');
  const commentsCount = $('#comments-count');
  const commentForm = $('#comment-form');
  const commentInput = $('#comment-input');

  const renderComments = () => {
    if (!commentList) return;
    commentList.textContent = '';
    if (!comments.length) {
      const empty = document.createElement('p');
      empty.className = 'comment-empty';
      empty.textContent = 'Aucun commentaire pour le moment.';
      commentList.append(empty);
    } else {
      comments.forEach((comment) => {
        const item = document.createElement('div');
        item.className = 'comment-item';
        const meta = document.createElement('div');
        meta.className = 'comment-meta';
        const author = document.createElement('strong');
        author.textContent = comment.author;
        const time = document.createElement('span');
        time.textContent = comment.time;
        meta.append(author, time);
        const text = document.createElement('p');
        text.textContent = comment.text;
        item.append(meta, text);
        commentList.append(item);
      });
    }
    if (commentsCount) commentsCount.textContent = String(comments.length);
  };

  let activeRecipe = null;

  const syncSave = () => {
    if (!activeRecipe) return;
    const saved = activeRecipe.isDemo
      ? store.savedState(activeRecipe.id)
      : Boolean(backend?.isSaved(activeRecipe.id));
    document.querySelectorAll('[data-save]').forEach((button) => {
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute('aria-label', saved ? 'Retirer des recettes enregistrées' : 'Enregistrer cette recette');
    });
    const saveLabel = $('[data-save-label]');
    if (saveLabel) saveLabel.textContent = saved ? 'Enregistré' : 'Enregistrer';
  };

  const syncLike = () => {
    if (!activeRecipe) return;
    const liked = activeRecipe.isDemo
      ? store.likeState(activeRecipe.id)
      : Boolean(backend?.isLiked(activeRecipe.id));
    const likeButton = $('[data-mobile-like]');
    if (likeButton) {
      likeButton.classList.toggle('is-liked', liked);
      likeButton.setAttribute('aria-pressed', String(liked));
    }
    const likeCount = $('#mobile-like-count');
    if (likeCount) {
      likeCount.textContent = String(activeRecipe.isDemo
        ? store.likeCount(activeRecipe.id)
        : Math.max(0, Number(activeRecipe.likes) || 0));
    }
  };

  const renderRecipe = (recipe) => {
    activeRecipe = recipe;
    document.title = `${recipe.title} — M'YAM`;
    renderMedia(recipe);
    setText('#recipe-badge', recipe.detailBadge || recipe.badge);
    setText('#recipe-price', recipe.price);
    setText('#recipe-title', recipe.title);
    setText('#recipe-desc', recipe.description);
    setText('#recipe-time', recipe.time);
    setText('#recipe-portions', recipe.portionsShort || recipe.portions);
    setText('#recipe-per', recipe.perPersonLong ? recipe.perPersonLong.replace('~ ', '').replace(' F / pers.', ' / pers.') : '—');
    setText('#recipe-initials', recipe.initials);
    setText('#recipe-author', recipe.author);
    setText('#author-initials', recipe.initials);
    setText('#author-name', recipe.author);
    setText('#author-place', recipe.place || recipe.detailBadge || 'Membre M’YAM');
    setText('#author-time', recipe.time);
    setText('#author-portions', recipe.portionsShort || recipe.portions);
    setText('#author-per', recipe.perPersonLong ? recipe.perPersonLong.replace(' / pers.', '') : '—');
    renderSteps(recipe);
    renderIngredients(recipe);

    comments.length = 0;
    (recipe.comments || []).forEach((comment) => comments.push(comment));
    renderComments();
    syncSave();
    syncLike();
  };

  document.querySelectorAll('[data-save]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!activeRecipe) return;
      if (activeRecipe.isDemo) {
        store.toggleSaved(activeRecipe.id);
        syncSave();
        return;
      }
      if (!backend?.ensureSignedIn(`recette.html?id=${encodeURIComponent(activeRecipe.id)}`)) return;
      try {
        await backend.toggleSaved(activeRecipe.id);
        syncSave();
      } catch (error) {
        if (commentList) {
          const message = document.createElement('p');
          message.className = 'comment-error';
          message.textContent = backend.friendlyError(error, 'Impossible d’enregistrer cette recette.');
          commentList.append(message);
        }
      }
    });
  });

  const likeButton = $('[data-mobile-like]');
  likeButton?.addEventListener('click', async () => {
    if (!activeRecipe) return;
    if (activeRecipe.isDemo) {
      store.toggleLike(activeRecipe.id);
      syncLike();
      return;
    }
    if (!backend?.ensureSignedIn(`recette.html?id=${encodeURIComponent(activeRecipe.id)}`)) return;
    try {
      await backend.toggleLike(activeRecipe.id);
      const fresh = await backend.fetchRecipe(activeRecipe.id);
      if (fresh) {
        activeRecipe.likes = fresh.likes;
        activeRecipe.liked = fresh.liked;
      }
      syncLike();
    } catch (error) {
      if (commentList) {
        const message = document.createElement('p');
        message.className = 'comment-error';
        message.textContent = backend.friendlyError(error, 'Impossible de mettre à jour votre j’aime.');
        commentList.append(message);
      }
    }
  });

  commentForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!activeRecipe) return;
    const value = (commentInput?.value || '').trim();
    if (!value) {
      commentInput?.focus();
      return;
    }
    if (activeRecipe.isDemo) {
      if (!backend?.ensureSignedIn(`recette.html?id=${encodeURIComponent(activeRecipe.id)}#commentaires`)) return;
    }
    if (!backend?.ensureSignedIn(`recette.html?id=${encodeURIComponent(activeRecipe.id)}#commentaires`)) return;
    try {
      commentForm.querySelector('button')?.setAttribute('disabled', 'true');
      const comment = await backend.addComment(activeRecipe.id, value);
      comments.push(comment);
      renderComments();
      commentInput.value = '';
      commentList?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) {
      const message = document.createElement('p');
      message.className = 'comment-error';
      message.textContent = backend.friendlyError(error, 'Impossible d’ajouter votre commentaire.');
      commentForm.insertAdjacentElement('beforebegin', message);
    } finally {
      commentForm.querySelector('button')?.removeAttribute('disabled');
    }
  });

  const start = async () => {
    const demo = store.byId(recipeId);
    if (demo) renderRecipe(demo);

    if (backend && backend.configured) {
      try {
        await backend.init();
        if (/^[0-9a-f-]{36}$/i.test(recipeId)) {
          const remote = await backend.fetchRecipe(recipeId);
          if (remote) {
            store.setRemoteRecipes([remote]);
            renderRecipe(remote);
          }
        }
      } catch (error) {
        /* La recette démo reste affichée si elle existe. */
      }
    }

    if (!activeRecipe) {
      const fallback = document.createElement('p');
      fallback.className = 'comment-empty';
      fallback.textContent = 'Cette publication est introuvable.';
      $('.recipe-layout')?.prepend(fallback);
    }
  };

  start();
})();

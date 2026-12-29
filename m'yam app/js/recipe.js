(() => {
  'use strict';

  const store = window.MYAM;
  if (!store) return;

  const params = new URLSearchParams(window.location.search);
  const recipe = store.byId(params.get('id') || 'ndole');
  const $ = (selector) => document.querySelector(selector);
  const setText = (selector, value) => { const el = $(selector); if (el) el.textContent = value; };

  document.title = `${recipe.title} — M'YAM`;

  const image = $('#recipe-image');
  if (image) { image.src = recipe.image; image.alt = recipe.imageAlt; }
  setText('#recipe-badge', recipe.detailBadge || recipe.badge);
  setText('#recipe-price', recipe.price);
  setText('#recipe-title', recipe.title);
  setText('#recipe-desc', recipe.description);
  setText('#recipe-time', recipe.time);
  setText('#recipe-portions', recipe.portionsShort);
  setText('#recipe-per', recipe.perPersonLong.replace('~ ', '').replace(' F / pers.', ' / pers.'));
  setText('#recipe-initials', recipe.initials);
  setText('#recipe-author', recipe.author);
  setText('#author-initials', recipe.initials);
  setText('#author-name', recipe.author);
  setText('#author-place', recipe.place);
  setText('#author-time', recipe.time);
  setText('#author-portions', recipe.portionsShort);
  setText('#author-per', recipe.perPersonLong.replace(' / pers.', ''));

  // Steps
  const stepsList = $('#steps-list');
  if (stepsList) {
    stepsList.textContent = '';
    recipe.steps.forEach((step, index) => {
      const li = document.createElement('li');
      const num = document.createElement('span');
      num.className = 'step-num';
      num.textContent = String(index + 1);
      const text = document.createElement('span');
      text.textContent = step;
      li.append(num, text);
      stepsList.append(li);
    });
  }

  // Ingredients with checkable market list
  const ingredientList = $('#ingredient-list');
  if (ingredientList) {
    ingredientList.textContent = '';
    const checkSvg = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
    recipe.ingredients.forEach((ingredient) => {
      const label = document.createElement('label');
      label.className = 'ingredient-row';
      const input = document.createElement('input');
      input.type = 'checkbox';
      const check = document.createElement('span');
      check.className = 'ingredient-check';
      check.innerHTML = checkSvg;
      const name = document.createElement('span');
      name.className = 'ingredient-name';
      name.textContent = ingredient.label;
      const price = document.createElement('span');
      price.className = 'ingredient-price';
      price.textContent = ingredient.price;
      label.append(input, check, name, price);
      ingredientList.append(label);
    });
  }

  // Comments
  const commentList = $('#comment-list');
  const commentsCount = $('#comments-count');
  const commentForm = $('#comment-form');
  const commentInput = $('#comment-input');
  const comments = recipe.comments.map((comment) => ({ ...comment }));

  const renderComments = () => {
    if (!commentList) return;
    commentList.textContent = '';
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
    if (commentsCount) commentsCount.textContent = String(comments.length);
  };
  renderComments();

  commentForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = (commentInput?.value || '').trim();
    if (!value) { commentInput?.focus(); return; }
    comments.push({ author: 'Amina Nkolo', time: "À l'instant", text: value });
    renderComments();
    commentInput.value = '';
    commentList?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  // Save / bookmark toggles (desktop pill + mobile header icon)
  const saveButtons = [...document.querySelectorAll('[data-save]')];
  const saveLabel = $('[data-save-label]');
  const syncSave = () => {
    const saved = store.savedState(recipe.id);
    saveButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute('aria-label', saved ? 'Retirer des recettes enregistrées' : 'Enregistrer cette recette');
    });
    if (saveLabel) saveLabel.textContent = saved ? 'Enregistré' : 'Enregistrer';
  };
  saveButtons.forEach((button) => {
    button.addEventListener('click', () => {
      store.toggleSaved(recipe.id);
      syncSave();
    });
  });
  syncSave();

  // Mobile like pill
  const likeButton = $('[data-mobile-like]');
  const likeCount = $('#mobile-like-count');
  const syncLike = () => {
    if (!likeButton) return;
    const liked = store.likeState(recipe.id);
    likeButton.classList.toggle('is-liked', liked);
    likeButton.setAttribute('aria-pressed', String(liked));
    if (likeCount) likeCount.textContent = String(store.likeCount(recipe.id));
  };
  likeButton?.addEventListener('click', () => {
    store.toggleLike(recipe.id);
    syncLike();
  });
  syncLike();
})();

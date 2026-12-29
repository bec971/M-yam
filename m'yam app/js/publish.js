(() => {
  'use strict';

  const form = document.querySelector('#publish-form');
  if (!form) return;

  const backend = window.MYAM_BACKEND;
  const status = document.querySelector('#publish-status');
  const textField = document.querySelector('#publish-text');
  const zone = document.querySelector('#upload-zone');
  const mediaInput = document.querySelector('#media-input');
  const trigger = document.querySelector('#upload-trigger');
  const preview = document.querySelector('#upload-preview');
  const previewImage = document.querySelector('#upload-image');
  const previewVideo = document.querySelector('#upload-video');
  const caption = document.querySelector('#upload-caption');
  const remove = document.querySelector('#upload-remove');
  const tipSwitch = document.querySelector('#student-tip');
  const categoryField = document.querySelector('#publish-category');
  const costField = document.querySelector('#publish-cost');
  const portionsField = document.querySelector('#publish-portions');
  const timeField = document.querySelector('#publish-time');
  const submit = document.querySelector('#publish-submit');
  const submitLabel = submit ? submit.textContent : 'Publier sur M’YAM';

  const MAX_SIZE = 20 * 1024 * 1024;
  const ALLOWED = {
    'image/jpeg': { ext: 'jpg', mediaType: 'photo' },
    'image/png': { ext: 'png', mediaType: 'photo' },
    'image/webp': { ext: 'webp', mediaType: 'photo' },
    'video/mp4': { ext: 'mp4', mediaType: 'video' }
  };
  const EXT_TYPES = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    mp4: 'video/mp4'
  };

  let selected = null;
  let busy = false;
  let ready = false;

  const showStatus = (message, isError) => {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('is-error', Boolean(isError));
    status.hidden = false;
  };
  const hideStatus = () => {
    if (!status) return;
    status.hidden = true;
    status.textContent = '';
    status.classList.remove('is-error');
  };

  const clearInvalid = () => {
    textField?.classList.remove('is-invalid');
    zone?.classList.remove('is-invalid');
    [categoryField, costField, portionsField, timeField].forEach((field) => field?.classList.remove('is-invalid'));
  };

  const formatFileSize = (bytes) => {
    if (!Number.isFinite(bytes)) return '';
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1).replace('.', ',')} Mo`;
    }
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  };

  const validateFile = (file) => {
    if (!file) return { ok: false, error: 'Choisissez une photo ou une vidéo.' };
    if (!file.size) return { ok: false, error: 'Le fichier sélectionné est vide. Choisissez un autre média.' };
    if (file.size > MAX_SIZE) return { ok: false, error: 'Ce fichier dépasse la limite de 20 Mo. Choisissez un fichier plus léger.' };

    const ext = String(file.name || '').split('.').pop().toLowerCase();
    const declared = file.type === 'image/jpg' ? 'image/jpeg' : String(file.type || '').toLowerCase();
    let contentType = ALLOWED[declared] ? declared : '';
    if (!contentType && (!declared || declared === 'application/octet-stream') && EXT_TYPES[ext]) {
      contentType = EXT_TYPES[ext];
    }
    if (!contentType) {
      return { ok: false, error: 'Format non pris en charge. Utilisez JPG, PNG, WebP ou MP4.' };
    }
    const info = ALLOWED[contentType];
    return {
      ok: true,
      file,
      contentType,
      mediaType: info.mediaType,
      ext: info.ext,
      name: file.name || `${info.mediaType}.${info.ext}`
    };
  };

  const clearSelected = () => {
    if (selected?.url) URL.revokeObjectURL(selected.url);
    selected = null;
    if (preview) preview.hidden = true;
    if (trigger) trigger.hidden = false;
    if (previewImage) {
      previewImage.hidden = true;
      previewImage.removeAttribute('src');
      previewImage.alt = '';
    }
    if (previewVideo) {
      previewVideo.hidden = true;
      previewVideo.pause?.();
      previewVideo.removeAttribute('src');
      previewVideo.load?.();
    }
    if (caption) caption.textContent = '';
    if (mediaInput) mediaInput.value = '';
    zone?.classList.remove('is-invalid');
  };

  const setSelected = (next) => {
    if (selected?.url) URL.revokeObjectURL(selected.url);
    selected = next;
    if (!next) {
      clearSelected();
      return;
    }
    if (trigger) trigger.hidden = true;
    if (preview) preview.hidden = false;
    if (next.mediaType === 'video') {
      if (previewImage) {
        previewImage.hidden = true;
        previewImage.removeAttribute('src');
      }
      if (previewVideo) {
        previewVideo.hidden = false;
        previewVideo.src = next.url;
        previewVideo.load?.();
      }
    } else {
      if (previewVideo) {
        previewVideo.hidden = true;
        previewVideo.removeAttribute('src');
      }
      if (previewImage) {
        previewImage.hidden = false;
        previewImage.src = next.url;
        previewImage.alt = `Aperçu de la photo sélectionnée : ${next.name}`;
      }
    }
    if (caption) caption.textContent = `${next.name} · ${formatFileSize(next.file.size)}`;
    zone?.classList.remove('is-invalid');
  };

  const handleFile = (file) => {
    if (busy) return;
    const result = validateFile(file);
    if (!result.ok) {
      if (selected) clearSelected();
      showStatus(result.error, true);
      zone?.classList.add('is-invalid');
      return;
    }
    const url = URL.createObjectURL(result.file);
    setSelected({ ...result, url });
    hideStatus();
  };

  const parseOptionalInt = (field, options) => {
    if (!field) return { ok: true, value: null };
    const raw = field.value.replace(/[\s\u00a0\u202f]/g, '');
    if (!raw) return { ok: true, value: null };
    if (!/^\d+$/.test(raw)) return { ok: false, error: options.error, field };
    const value = Number(raw);
    if (!Number.isFinite(value) || value < options.min || value > options.max) {
      return { ok: false, error: options.error, field };
    }
    return { ok: true, value };
  };

  trigger?.addEventListener('click', () => {
    if (busy) return;
    mediaInput?.click();
  });

  mediaInput?.addEventListener('change', () => {
    const file = mediaInput.files && mediaInput.files[0];
    mediaInput.value = '';
    if (file) handleFile(file);
  });

  remove?.addEventListener('click', () => {
    if (busy) return;
    clearSelected();
    hideStatus();
    trigger?.focus();
  });

  textField?.addEventListener('input', () => {
    if (textField.value.trim()) textField.classList.remove('is-invalid');
  });
  [categoryField, costField, portionsField, timeField].forEach((field) => {
    field?.addEventListener('input', () => field.classList.remove('is-invalid'));
    field?.addEventListener('change', () => field.classList.remove('is-invalid'));
  });

  tipSwitch?.addEventListener('click', () => {
    const next = tipSwitch.getAttribute('aria-checked') !== 'true';
    tipSwitch.setAttribute('aria-checked', String(next));
    tipSwitch.classList.toggle('is-on', next);
  });

  ['dragenter', 'dragover'].forEach((type) => {
    zone?.addEventListener(type, (event) => {
      event.preventDefault();
      if (busy) return;
      zone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'dragend'].forEach((type) => {
    zone?.addEventListener(type, (event) => {
      if (event.relatedTarget && zone.contains(event.relatedTarget)) return;
      zone.classList.remove('is-dragover');
    });
  });
  zone?.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('is-dragover');
    if (busy) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });

  window.addEventListener('pagehide', () => {
    if (selected?.url) URL.revokeObjectURL(selected.url);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !ready) return;
    if (!backend || !backend.configured) {
      showStatus("Le service M'YAM est momentanément indisponible. Vérifiez votre connexion puis rechargez la page.", true);
      return;
    }

    clearInvalid();
    hideStatus();
    const text = textField?.value.trim() || '';
    if (text.length < 3) {
      textField?.classList.add('is-invalid');
      showStatus('Ajoutez un texte culinaire pour présenter votre plat (obligatoire).', true);
      textField?.focus();
      return;
    }
    if (text.length > 3000) {
      textField?.classList.add('is-invalid');
      showStatus('Votre texte ne doit pas dépasser 3 000 caractères.', true);
      textField?.focus();
      return;
    }
    if (!selected) {
      zone?.classList.add('is-invalid');
      showStatus("Ajoutez une photo ou une courte vidéo à l'appui (obligatoire).", true);
      trigger?.focus();
      return;
    }

    const costResult = parseOptionalInt(costField, {
      min: 0,
      max: 100000000,
      error: 'Indiquez un coût valide en FCFA (0 à 100 000 000).'
    });
    const portionsResult = parseOptionalInt(portionsField, {
      min: 1,
      max: 50,
      error: 'Indiquez un nombre de portions entre 1 et 50.'
    });
    const timeResult = parseOptionalInt(timeField, {
      min: 1,
      max: 1440,
      error: 'Indiquez un temps de préparation entre 1 et 1 440 minutes.'
    });
    const firstInvalid = [costResult, portionsResult, timeResult].find((result) => !result.ok);
    if (firstInvalid) {
      firstInvalid.field.classList.add('is-invalid');
      showStatus(firstInvalid.error, true);
      firstInvalid.field.focus();
      return;
    }

    const isStudentTip = tipSwitch?.getAttribute('aria-checked') === 'true';
    busy = true;
    if (submit) {
      submit.disabled = true;
      submit.textContent = 'Publication en cours…';
    }
    let uploaded = null;
    try {
      showStatus('Téléversement de votre média en cours…', false);
      uploaded = await backend.uploadMedia(selected.file, {
        mediaType: selected.mediaType,
        ext: selected.ext,
        contentType: selected.contentType
      });
      showStatus('Enregistrement de votre publication…', false);
      const recipeId = await backend.createRecipe({
        text,
        cost: costResult.value,
        portions: portionsResult.value,
        time: timeResult.value,
        category: categoryField?.value || 'Cuisine camerounaise',
        isStudentTip,
        mediaPath: uploaded.path,
        mediaType: uploaded.mediaType
      });
      showStatus('Publication réussie ! Redirection vers le fil…', false);
      if (submit) submit.textContent = 'Publication réussie';
      const target = `recette.html?id=${encodeURIComponent(recipeId)}`;
      window.setTimeout(() => { window.location.assign(target); }, 450);
    } catch (error) {
      if (uploaded?.path) {
        try { await backend.deleteMedia(uploaded.path); } catch (cleanupError) { /* nettoyage best effort */ }
      }
      busy = false;
      if (submit) {
        submit.disabled = false;
        submit.textContent = submitLabel;
      }
      let message = backend.friendlyError(error, "La publication a échoué. Réessayez.");
      if (error?.message === 'TEXTE_TROP_LONG') message = 'Votre texte ne doit pas dépasser 3 000 caractères.';
      else if (error?.message === 'TEXTE_TROP_COURT') message = 'Ajoutez un texte culinaire pour présenter votre plat.';
      else if (error?.code === 'AUTH_REQUIRED') message = 'Votre session a expiré. Reconnectez-vous pour publier.';
      showStatus(message, true);
    }
  });

  if (!backend) {
    showStatus("Le service M'YAM est momentanément indisponible. Vérifiez votre connexion puis rechargez la page.", true);
    if (submit) submit.disabled = true;
    return;
  }

  backend.guardPage().then((allowed) => {
    if (!allowed) return;
    ready = true;
  }).catch(() => {
    showStatus("Impossible de vérifier votre session. Rechargez la page puis réessayez.", true);
  });
})();

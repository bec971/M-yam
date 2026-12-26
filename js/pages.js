(() => {
  'use strict';

  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#navigation');
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const translate = (text) => window.MyamI18n ? window.MyamI18n.t(text) : text;
  const setUiText = (element, text) => {
    if (window.MyamI18n) window.MyamI18n.setText(element, text);
    else element.textContent = text;
  };

  if (menuButton && navigation) {
    const closeMenu = () => {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', translate('Ouvrir le menu'));
      navigation.classList.remove('is-open');
    };
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      menuButton.setAttribute('aria-label', translate(open ? 'Ouvrir le menu' : 'Fermer le menu'));
      navigation.classList.toggle('is-open', !open);
    });
    navLinks.forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menuButton.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (menuButton.getAttribute('aria-expanded') === 'true' && !navigation.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
  }

  const whatsappUrl = typeof WHATSAPP_CHANNEL_URL === 'undefined' ? '' : WHATSAPP_CHANNEL_URL;
  let whatsappConfigured = false;
  try {
    const parsed = new URL(whatsappUrl);
    whatsappConfigured = whatsappUrl !== 'COLLER_LE_LIEN_ICI' && parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch (_) {
    whatsappConfigured = false;
  }
  const buildWhatsAppUrl = (lines) => {
    const number = typeof WHATSAPP_CONTACT_NUMBER === 'undefined' ? '' : String(WHATSAPP_CONTACT_NUMBER).replace(/\D/g, '');
    if (!/^\d{7,15}$/.test(number)) return '';
    const text = lines.filter(Boolean).join('\n');
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  };
  const openWhatsApp = (url) => {
    if (!url) return;
    try { window.open(url, '_blank', 'noopener'); } catch (_) { /* Le bouton du statut permet de réessayer. */ }
  };
  document.querySelectorAll('[data-whatsapp]').forEach((link) => {
    if (whatsappConfigured) {
      link.href = whatsappUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      setUiText(link.querySelector('.i18n-label') || link, link.dataset.whatsappLabel || 'Rejoindre la communauté');
      link.removeAttribute('aria-disabled');
      link.removeAttribute('role');
      link.removeAttribute('tabindex');
      link.classList.remove('is-unavailable');
    } else {
      link.removeAttribute('href');
      link.removeAttribute('target');
      link.removeAttribute('rel');
      link.setAttribute('aria-disabled', 'true');
      link.setAttribute('role', 'button');
      link.tabIndex = 0;
      link.classList.add('is-unavailable');
      setUiText(link.querySelector('.i18n-label') || link, 'Chaîne bientôt disponible');
      link.addEventListener('click', (event) => event.preventDefault());
      link.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
      });
    }
  });

  document.querySelectorAll('[data-current-year]').forEach((item) => { item.textContent = String(new Date().getFullYear()); });

  document.querySelectorAll('[data-accordion]').forEach((accordion) => {
    accordion.addEventListener('toggle', (event) => {
      if (event.target.open) {
        accordion.querySelectorAll('details').forEach((item) => { if (item !== event.target) item.open = false; });
      }
    }, true);
  });

  const roster = Array.isArray(window.MYAM_EQUIPE) ? window.MYAM_EQUIPE : [];
  const teamSection = document.querySelector('#equipe-section');
  const teamGrid = document.querySelector('#equipe-grid');
  if (teamSection && teamGrid && roster.length) {
    roster.forEach((member) => {
      if (!member || !String(member.nom || '').trim() || !String(member.role || '').trim()) return;
      const card = document.createElement('article');
      card.className = 'team-card';
      const avatar = document.createElement('span');
      avatar.className = 'team-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = String(member.nom).trim().charAt(0).toLocaleUpperCase('fr');
      const name = document.createElement('h3');
      name.textContent = String(member.nom).trim();
      const role = document.createElement('p');
      role.textContent = String(member.role).trim();
      card.append(avatar, name, role);
      teamGrid.append(card);
    });
    if (teamGrid.childElementCount) teamSection.hidden = false;
  }

  const surveyForm = document.querySelector('#enquete-form');
  if (surveyForm) {
    const progressTrack = surveyForm.querySelector('.progress-track');
    const progressValue = surveyForm.querySelector('.progress-value');
    const progressText = surveyForm.querySelector('.progress-text');
    const progressFields = ['situation', 'difficulty', 'recipe_source', 'ready_to_publish', 'ready_to_test', 'contact', 'consent'];
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^\+?[\d\s().-]{7,20}$/;
    const isContactValid = (value) => emailPattern.test(value) || (phonePattern.test(value) && (value.match(/\d/g) || []).length >= 7);
    const updateProgress = () => {
      const data = new FormData(surveyForm);
      let complete = 0;
      progressFields.forEach((field) => {
        const value = data.get(field);
        if (field === 'contact' ? isContactValid(String(value || '').trim()) : Boolean(value)) complete += 1;
      });
      const percent = Math.round((complete / progressFields.length) * 100);
      progressTrack.setAttribute('aria-valuenow', String(percent));
      progressValue.style.width = `${percent}%`;
      progressText.textContent = `${percent} %`;
    };
    surveyForm.addEventListener('input', updateProgress);
    surveyForm.addEventListener('change', updateProgress);
    updateProgress();
  }

  const pageForms = [...document.querySelectorAll('.page-form')];
  if (!pageForms.length) return;

  const supabaseUrl = typeof SUPABASE_URL === 'undefined' ? '' : SUPABASE_URL;
  const publishableKey = typeof SUPABASE_PUBLISHABLE_KEY === 'undefined' ? '' : SUPABASE_PUBLISHABLE_KEY;
  const supabaseReady = /^https:\/\//.test(supabaseUrl)
    && publishableKey.length > 20
    && !publishableKey.toLowerCase().includes('service_role')
    && window.supabase
    && typeof window.supabase.createClient === 'function';

  const setStatus = (form, message, type = 'info', showChannel = false, whatsappUrl = '') => {
    const box = form.querySelector('.form-status');
    box.replaceChildren();
    const copy = document.createElement('span');
    setUiText(copy, message);
    box.append(copy);
    box.dataset.type = type;
    box.hidden = false;
    if (whatsappUrl) {
      const whatsappButton = document.createElement('a');
      whatsappButton.className = 'button';
      whatsappButton.href = whatsappUrl;
      whatsappButton.target = '_blank';
      whatsappButton.rel = 'noopener noreferrer';
      setUiText(whatsappButton, 'Envoyer aussi sur WhatsApp');
      box.append(document.createElement('br'), whatsappButton);
    }
    if (showChannel) {
      const channel = document.createElement('a');
      channel.className = `button${whatsappConfigured ? '' : ' is-unavailable'}`;
      setUiText(channel, whatsappConfigured ? 'Rejoindre la communauté' : 'Chaîne bientôt disponible');
      if (whatsappConfigured) {
        channel.href = whatsappUrl;
        channel.target = '_blank';
        channel.rel = 'noopener noreferrer';
      } else {
        channel.setAttribute('role', 'button');
        channel.setAttribute('aria-disabled', 'true');
        channel.tabIndex = 0;
        channel.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
        });
      }
      box.append(document.createElement('br'), channel);
    }
  };

  if (!supabaseReady) {
    pageForms.forEach((form) => {
      setStatus(form, 'Formulaire bientôt disponible. La collecte n’est pas encore configurée ; aucune donnée n’a été envoyée.');
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      setUiText(submit, 'Formulaire bientôt disponible');
    });
    return;
  }

  const supabaseClient = window.supabase.createClient(supabaseUrl, publishableKey);
  pageForms.forEach((form) => {
    form.querySelector('.form-status').hidden = true;
    const submit = form.querySelector('[type="submit"]');
    const initialSubmitMarkup = submit.innerHTML;
    const initialSubmitLabel = form.dataset.formType === 'enquete' ? 'Envoyer mes réponses' : 'Envoyer le message';

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      if (String(data.get('website') || '').trim()) return;

      const contact = String(data.get('contact') || '').trim();
      if (!isValidContact(contact)) {
        setStatus(form, 'Saisis une adresse e-mail valide ou un numéro WhatsApp valide.', 'error');
        form.elements.contact.focus();
        return;
      }
      if (!form.checkValidity()) {
        form.reportValidity();
        setStatus(form, 'Vérifie les champs obligatoires avant l’envoi.', 'error');
        const invalid = form.querySelector(':invalid');
        if (invalid) invalid.focus();
        return;
      }

      const type = form.dataset.formType;
      const row = type === 'enquete' ? {
        situation: String(data.get('situation') || '').trim() || null,
        difficulty: String(data.get('difficulty') || '').trim() || null,
        budget_repas: String(data.get('budget_repas') || '').trim() || null,
        recipe_source: String(data.get('recipe_source') || '').trim() || null,
        ready_to_publish: data.get('ready_to_publish') === 'oui',
        ready_to_test: data.get('ready_to_test') === 'oui',
        name: String(data.get('name') || '').trim() || null,
        contact,
        consent: true
      } : {
        name: String(data.get('name') || '').trim() || null,
        contact,
        subject: String(data.get('subject') || '').trim(),
        message: String(data.get('message') || '').trim(),
        consent: true
      };
      const table = type === 'enquete' ? 'enquete_reponses' : 'messages_contact';
      const whatsappUrl = buildWhatsAppUrl(type === 'enquete' ? [
        'Nouvelle réponse à l’enquête M’yam',
        row.name ? `Nom : ${row.name}` : '',
        `Contact : ${row.contact}`,
        row.situation ? `Situation : ${row.situation}` : '',
        row.difficulty ? `Difficulté : ${row.difficulty}` : '',
        row.budget_repas ? `Budget repas : ${row.budget_repas}` : '',
        row.recipe_source ? `Source des recettes : ${row.recipe_source}` : '',
        `Prêt·e à publier : ${row.ready_to_publish ? 'Oui' : 'Non'}`,
        `Prêt·e à tester : ${row.ready_to_test ? 'Oui' : 'Non'}`
      ] : [
        'Nouveau message via le formulaire de contact M’yam',
        row.name ? `Nom : ${row.name}` : '',
        `Contact : ${row.contact}`,
        `Objet : ${row.subject}`,
        `Message : ${row.message}`
      ]);
      // Ouvre WhatsApp vers l'équipe pendant le geste d'envoi ; le bouton du statut sert de secours si l'onglet est bloqué.
      openWhatsApp(whatsappUrl);
      submit.disabled = true;
      setUiText(submit, 'Envoi en cours…');
      form.querySelector('.form-status').hidden = true;
      try {
        const { error } = await supabaseClient.from(table).insert(row);
        if (error) throw error;
        form.reset();
        if (form.id === 'enquete-form') {
          form.querySelector('.progress-track').setAttribute('aria-valuenow', '0');
          form.querySelector('.progress-value').style.width = '0%';
          form.querySelector('.progress-text').textContent = '0 %';
        }
        setStatus(form, type === 'enquete' ? 'Merci pour tes réponses ! Elles ont bien été envoyées.' : 'Merci pour ton message ! Il a bien été envoyé.', 'success', true, whatsappUrl);
      } catch (_) {
        setStatus(form, 'L’envoi n’a pas abouti. Vérifie ta connexion puis réessaie dans un instant.', 'error');
      } finally {
        submit.disabled = false;
        submit.innerHTML = initialSubmitMarkup;
        const label = submit.querySelector('.button-label');
        if (label) setUiText(label, initialSubmitLabel);
      }
    });
  });

  function isValidContact(value) {
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    const phone = /^\+?[\d\s().-]{7,20}$/.test(value) && (value.match(/\d/g) || []).length >= 7;
    return email || phone;
  }
})();

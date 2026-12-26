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
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Progressive enhancement : sans IntersectionObserver, le contenu reste visible.
  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-motion');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    document.querySelectorAll('.reveal').forEach((item) => revealObserver.observe(item));
  }

  if (menuButton && navigation) {
    const closeMenu = () => {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', translate('Ouvrir le menu'));
      navigation.classList.remove('is-open');
    };
    menuButton.addEventListener('click', () => {
      const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!isOpen));
      menuButton.setAttribute('aria-label', translate(isOpen ? 'Ouvrir le menu' : 'Fermer le menu'));
      navigation.classList.toggle('is-open', !isOpen);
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

  // Met en évidence la section actuellement visible dans la navigation.
  if ('IntersectionObserver' in window && navLinks.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((link) => {
            const active = link.hash === `#${entry.target.id}`;
            link.classList.toggle('active', active);
            if (active) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        }
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    navLinks.forEach((link) => {
      if (!link.hash) return;
      const section = document.querySelector(link.hash);
      if (section) sectionObserver.observe(section);
    });
  }

  const isWhatsAppConfigured = (value) => {
    if (!value || value === 'COLLER_LE_LIEN_ICI') return false;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' && parsed.hostname.length > 0;
    } catch (_) {
      return false;
    }
  };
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
  const whatsappConfigured = isWhatsAppConfigured(typeof WHATSAPP_CHANNEL_URL === 'undefined' ? '' : WHATSAPP_CHANNEL_URL);
  document.querySelectorAll('[data-whatsapp]').forEach((link) => {
    if (whatsappConfigured) {
      link.href = WHATSAPP_CHANNEL_URL;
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
      link.classList.add('is-unavailable');
      setUiText(link.querySelector('.i18n-label') || link, 'Chaîne bientôt disponible');
      link.addEventListener('click', (event) => event.preventDefault());
      link.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
      });
    }
  });

  const year = document.querySelector('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());

  const form = document.querySelector('#survey-form');
  if (!form) return;
  const statusBox = document.querySelector('#form-status');
  const submitButton = form.querySelector('[type="submit"]');
  const setStatus = (message, type = 'info', includeChannel = false, whatsappUrl = '') => {
    statusBox.replaceChildren();
    const text = document.createElement('span');
    setUiText(text, message);
    statusBox.append(text);
    statusBox.dataset.type = type;
    statusBox.hidden = false;
    if (whatsappUrl) {
      const whatsappButton = document.createElement('a');
      whatsappButton.className = 'button';
      whatsappButton.href = whatsappUrl;
      whatsappButton.target = '_blank';
      whatsappButton.rel = 'noopener noreferrer';
      setUiText(whatsappButton, 'Envoyer aussi sur WhatsApp');
      statusBox.append(document.createElement('br'), whatsappButton);
    }
    if (includeChannel) {
      const channelButton = document.createElement('a');
      channelButton.className = `button${whatsappConfigured ? '' : ' is-unavailable'}`;
      setUiText(channelButton, whatsappConfigured ? 'Rejoindre la communauté' : 'Chaîne bientôt disponible');
      if (whatsappConfigured) {
        channelButton.href = WHATSAPP_CHANNEL_URL;
        channelButton.target = '_blank';
        channelButton.rel = 'noopener noreferrer';
      } else {
        channelButton.setAttribute('aria-disabled', 'true');
        channelButton.setAttribute('role', 'button');
        channelButton.tabIndex = 0;
        channelButton.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
        });
      }
      statusBox.append(document.createElement('br'), channelButton);
    }
  };

  const supabaseConfigured = typeof SUPABASE_URL !== 'undefined'
    && typeof SUPABASE_PUBLISHABLE_KEY !== 'undefined'
    && /^https:\/\//.test(SUPABASE_URL)
    && SUPABASE_PUBLISHABLE_KEY.length > 20
    && !SUPABASE_PUBLISHABLE_KEY.toLowerCase().includes('service_role')
    && window.supabase
    && typeof window.supabase.createClient === 'function';

  if (!supabaseConfigured) {
    setStatus('Formulaire bientôt disponible. La configuration sécurisée de la collecte n’est pas encore terminée. Aucune réponse n’a été envoyée.', 'info');
    submitButton.disabled = true;
    setUiText(submitButton, 'Formulaire bientôt disponible');
    return;
  }

  statusBox.hidden = true;
  const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusBox.hidden = true;

    const data = new FormData(form);
    // Champ piège : ne pas traiter le formulaire comme une soumission valide.
    if (String(data.get('website') || '').trim()) return;

    const contact = String(data.get('contact') || '').trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const phoneLooksValid = /^\+?[\d\s().-]{7,20}$/.test(contact) && (contact.match(/\d/g) || []).length >= 7;
    if (!contact || (!emailLooksValid && !phoneLooksValid)) {
      setStatus('Saisis une adresse e-mail valide ou un numéro de téléphone/WhatsApp valide.', 'error');
      form.elements.contact.focus();
      return;
    }
    const readyToPublish = data.get('ready_to_publish');
    const readyToTest = data.get('ready_to_test');
    if (!readyToPublish || !readyToTest) {
      setStatus('Réponds aux deux questions sur la publication et le test avant de continuer.', 'error');
      form.querySelector(`input[name="${!readyToPublish ? 'ready_to_publish' : 'ready_to_test'}"]`).focus();
      return;
    }
    if (!form.elements.consent.checked) {
      setStatus('Ton consentement est nécessaire pour envoyer tes réponses.', 'error');
      form.elements.consent.focus();
      return;
    }

    const response = {
      situation: null,
      name: String(data.get('name') || '').trim() || null,
      contact,
      difficulty: String(data.get('difficulty') || '').trim() || null,
      budget_repas: null,
      recipe_source: String(data.get('recipe_source') || '').trim() || null,
      ready_to_publish: readyToPublish === 'oui',
      ready_to_test: readyToTest === 'oui',
      consent: true
    };

    const whatsappUrl = buildWhatsAppUrl([
      'Nouvelle réponse à l’enquête M’yam',
      response.name ? `Nom : ${response.name}` : '',
      `Contact : ${response.contact}`,
      response.difficulty ? `Difficulté : ${response.difficulty}` : '',
      response.recipe_source ? `Source des recettes : ${response.recipe_source}` : '',
      `Prêt·e à publier : ${response.ready_to_publish ? 'Oui' : 'Non'}`,
      `Prêt·e à tester : ${response.ready_to_test ? 'Oui' : 'Non'}`
    ]);
    // Ouvre WhatsApp vers l'équipe pendant le geste d'envoi ; le bouton du statut sert de secours si l'onglet est bloqué.
    openWhatsApp(whatsappUrl);

    submitButton.disabled = true;
    setUiText(submitButton, 'Envoi en cours…');
    try {
      const { error } = await supabaseClient.from('enquete_reponses').insert(response);
      if (error) throw error;
      form.reset();
      setStatus('Merci pour tes réponses ! Elles ont bien été envoyées. Tu peux aussi rejoindre la communauté M’yam.', 'success', true, whatsappUrl);
    } catch (_) {
      setStatus('L’envoi n’a pas abouti. Vérifie ta connexion puis réessaie dans un instant. Si le problème continue, réessaie plus tard.', 'error');
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = '<span class="button-label">Envoyer mes réponses</span> <span aria-hidden="true">→</span>';
      setUiText(submitButton.querySelector('.button-label'), 'Envoyer mes réponses');
    }
  });
})();

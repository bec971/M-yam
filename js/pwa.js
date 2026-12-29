(() => {
  'use strict';

  const DISMISS_KEY = 'myam-pwa-install-dismissed';
  const DISMISS_DELAY = 14 * 24 * 60 * 60 * 1000;

  const STRINGS = {
    fr: {
      region: 'Application M’yam',
      installTitle: 'Installer M’yam',
      installText: 'Ajoute M’yam à ton écran d’accueil pour y accéder plus vite, même hors ligne.',
      installIosText: 'Pour installer M’yam, touche Partager puis « Sur l’écran d’accueil ».',
      installButton: 'Installer',
      close: 'Fermer',
      updateTitle: 'Mise à jour disponible',
      updateText: 'Une nouvelle version de M’yam est prête.',
      reloadButton: 'Recharger'
    },
    en: {
      region: 'M’yam app',
      installTitle: 'Install M’yam',
      installText: 'Add M’yam to your home screen for quicker access, even offline.',
      installIosText: 'To install M’yam, tap Share then “Add to Home Screen”.',
      installButton: 'Install',
      close: 'Close',
      updateTitle: 'Update available',
      updateText: 'A new version of M’yam is ready.',
      reloadButton: 'Reload'
    }
  };

  const strings = () => STRINGS[(document.documentElement.lang || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr'];

  const whenBodyReady = (callback) => {
    if (document.body) callback();
    else document.addEventListener('DOMContentLoaded', callback, { once: true });
  };

  const isStandalone = () => {
    try {
      return window.matchMedia('(display-mode: standalone)').matches
        || window.matchMedia('(display-mode: minimal-ui)').matches
        || window.navigator.standalone === true;
    } catch (_) {
      return false;
    }
  };

  const wasDismissed = () => {
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_DELAY;
    } catch (_) {
      return false;
    }
  };

  const rememberDismissal = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (_) {
      /* Le masquage reste actif pour cette page. */
    }
  };

  const isIosSafari = () => {
    const ua = navigator.userAgent || '';
    const iosDevice = /iphone|ipad|ipod/i.test(ua)
      || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    if (!iosDevice) return false;
    if (/crios|fxios|edgios|opios|gsa\//i.test(ua)) return false;
    if (/fbav|fban|instagram|line\/|micromessenger|tiktok/i.test(ua)) return false;
    return true;
  };

  // --- Bannière (installation et mise à jour) ---
  let bannerEls = null;
  let bannerMode = null; // 'install' | 'update' | null
  let installMode = null; // 'prompt' | 'ios' | null
  let deferredPrompt = null;

  const ensureBanner = () => {
    if (bannerEls) return bannerEls;
    const banner = document.createElement('aside');
    banner.className = 'pwa-banner';
    banner.id = 'myam-pwa-banner';
    banner.setAttribute('role', 'region');
    banner.hidden = true;
    banner.innerHTML = ''
      + '<img class="pwa-banner-icon" src="assets/icons/icon-192.png" alt="" width="44" height="44">'
      + '<div class="pwa-banner-copy">'
      + '<strong class="pwa-banner-title"></strong>'
      + '<p class="pwa-banner-text"></p>'
      + '<div class="pwa-banner-actions"><button class="pwa-banner-action" type="button" hidden></button></div>'
      + '</div>'
      + '<button class="pwa-banner-close" type="button">×</button>';
    document.body.append(banner);

    const title = banner.querySelector('.pwa-banner-title');
    const text = banner.querySelector('.pwa-banner-text');
    const action = banner.querySelector('.pwa-banner-action');
    const close = banner.querySelector('.pwa-banner-close');

    close.addEventListener('click', () => {
      if (bannerMode === 'install') rememberDismissal();
      hideBanner();
    });

    action.addEventListener('click', () => {
      if (bannerMode === 'update') {
        window.location.reload();
        return;
      }
      if (bannerMode === 'install' && installMode === 'prompt') promptInstall();
    });

    bannerEls = { banner, title, text, action, close };
    return bannerEls;
  };

  const renderBanner = () => {
    if (!bannerEls || !bannerMode) return;
    const t = strings();
    const { banner, title, text, action, close } = bannerEls;
    banner.setAttribute('aria-label', t.region);
    close.setAttribute('aria-label', t.close);
    title.textContent = bannerMode === 'install' ? t.installTitle : t.updateTitle;
    text.textContent = bannerMode === 'install'
      ? (installMode === 'ios' ? t.installIosText : t.installText)
      : t.updateText;
    if (bannerMode === 'update') {
      action.hidden = false;
      action.textContent = t.reloadButton;
    } else if (installMode === 'prompt') {
      action.hidden = false;
      action.textContent = t.installButton;
    } else {
      action.hidden = true;
    }
  };

  const showInstall = (mode) => {
    if (isStandalone() || wasDismissed()) return;
    if (bannerMode === 'update') return;
    if (!document.body) {
      whenBodyReady(() => showInstall(mode));
      return;
    }
    installMode = mode;
    bannerMode = 'install';
    ensureBanner();
    renderBanner();
    bannerEls.banner.hidden = false;
  };

  const showUpdateNotice = () => {
    if (!document.body) {
      whenBodyReady(showUpdateNotice);
      return;
    }
    bannerMode = 'update';
    ensureBanner();
    renderBanner();
    bannerEls.banner.hidden = false;
  };

  const hideBanner = () => {
    bannerMode = null;
    installMode = null;
    if (bannerEls) bannerEls.banner.hidden = true;
  };

  const promptInstall = async () => {
    if (!deferredPrompt) return;
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    hideBanner();
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (!choice || choice.outcome !== 'accepted') rememberDismissal();
    } catch (_) {
      /* L'invite native n'est plus disponible : le navigateur propose l'installation dans son menu. */
    }
  };

  if (typeof MutationObserver === 'function') {
    new MutationObserver(renderBanner)
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    window.setTimeout(() => {
      if (deferredPrompt) showInstall('prompt');
    }, 1200);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideBanner();
  });

  if (isIosSafari() && !isStandalone() && !wasDismissed()) {
    window.setTimeout(() => showInstall('ios'), 1500);
  }

  // --- Service worker ---
  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) showUpdateNotice();
    });
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {
      /* Le site reste utilisable sans service worker. */
    });
  }
})();

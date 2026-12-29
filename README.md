# M'yam — Les saveurs du Cameroun

Site statique multipage en HTML, CSS et JavaScript natifs. Aucun outil de build requis.

Pages du site : `index.html`, `enquete.html`, `fonctionnalites.html`, `comment-ca-marche.html`, `a-propos.html`, `contact.html` et `confidentialite.html`. Le sélecteur EN/FR est disponible dans la navigation et son choix est conservé entre les pages.

L’application réelle se trouve dans `m'yam app/`. Elle est construite en HTML, CSS et JavaScript natifs à partir des références desktop et mobile de `stitch_m_yam_project_analysis/` et du design system M'YAM. Le bouton **Découvrir** du site ouvre l’écran de démarrage animé (`m'yam app/index.html`), puis mène automatiquement à l’accueil de l’application.

Écrans disponibles : démarrage, accueil, connexion et création de compte, confidentialité et règles, centres d’intérêt, fil d’actualité, explorer/recherche, détail d’une recette, publier une recette, profil et paramètres. Les parcours sont reliés : compte → règles → centres d’intérêt → fil, navigation entre le fil, l’explorer, les recettes, la publication et le profil, déconnexion vers la connexion.

L’application utilise Supabase pour l’inscription, la connexion, les profils, les recettes, les commentaires, les likes, les favoris et les préférences. `m'yam app/js/backend.js` est le module partagé entre les écrans. Les recettes de démonstration restent visibles en secours dans `m'yam app/js/data.js`; les recettes publiées sont stockées dans la table `public.recipes` et leurs photos/vidéos dans le bucket public `media`. Les fichiers sont sélectionnés depuis l’ordinateur ou le téléphone, avec aperçu, validation du format (JPG, PNG, WebP ou MP4) et limite de 20 Mo. Les pictogrammes sont réalisés en SVG.

## Ouvrir en local

Ouvre `index.html` dans un navigateur. Pour tester les écrans Supabase en local, utilise un serveur HTTP sur `localhost` : `python -m http.server 8080`, puis ouvre `http://localhost:8080/m'yam app/index.html`.

## Configurer Supabase

1. Les paramètres publics sont centralisés dans `js/config.js` : `SUPABASE_URL` et la clé publique **publishable**. Ne mets jamais une clé `service_role` ou secrète dans le code livré au navigateur.
2. Exécute `supabase/schema.sql` pour les formulaires publics du site.
3. Les migrations de `supabase/migrations/` créent et sécurisent les profils, recettes, commentaires, likes, favoris, préférences et le bucket Storage `media`.
4. Les formulaires publics insèrent uniquement dans `enquete_reponses` ou `messages_contact`. Les actions M'YAM utilisent le compte connecté et les politiques RLS Supabase.

## Renseigner l'équipe et la confidentialité

- Les cartes de l'équipe ne s'affichent que si le tableau `window.MYAM_EQUIPE` dans `js/equipe.js` contient des noms et des rôles renseignés.
- Complète les mentions `[À COMPLÉTER]` de `confidentialite.html` (contact pour les demandes de suppression et durée de conservation) avant d'activer la collecte.
- Le budget d'enquête est une réponse libre en FCFA, car aucun seuil de tranche n'est défini dans les documents de référence.

## Configurer la chaîne WhatsApp

Le lien officiel fourni pour la chaîne est configuré dans `WHATSAPP_CHANNEL_URL` du fichier `js/config.js`. Sans lien HTTPS valide, les boutons restent inactifs et indiquent « Chaîne bientôt disponible ».

## Images et logo

Le logo fourni `assets/logo officiel .jpeg` est utilisé tel quel, sans être redessiné ni déformé. Les fichiers `assets/placeholder-*.svg` sont des illustrations temporaires marquées « Photo à ajouter »; remplace-les par des photos autorisées avant une présentation publique.

## PWA et fonctionnement hors ligne

Le site est installable comme application (PWA) : `manifest.webmanifest` décrit l’application et ses icônes (`assets/icons/`), `offline.html` s’affiche quand une page n’est pas disponible hors ligne, et `sw.js` met en cache les pages, styles, scripts et images du site. `js/pwa.js` enregistre le service worker, propose l’installation (bannière native sur Android/Chrome, instructions sur iOS Safari) et signale les mises à jour. Les formulaires Supabase restent hors du cache et nécessitent une connexion.

Une fois installée sur un téléphone ou un ordinateur, l’application s’ouvre sur l’écran de lancement (`m'yam app/index.html`) puis rejoint l’accueil de l’application. Cet écran de lancement (`index.html`, `css/splash.css`, `js/app.js`) est précaché par `sw.js` pour rester disponible hors ligne.

- Après une modification du site, change `VERSION` dans `sw.js` pour renouveler le cache.
- La PWA nécessite HTTPS (ou `localhost` pour tester localement, par exemple avec `python -m http.server`).
- `vercel.json` force la revalidation de `sw.js` et le type MIME du manifest.

## Déployer sur Vercel

Importe le dossier ou le dépôt dans Vercel comme projet **Other / Static** (aucun build command, aucun output directory). Vercel servira `index.html` et les dossiers `css/`, `js/`, `assets/` et `supabase/` tels quels. Tu peux aussi glisser le dossier dans un déploiement Vercel compatible statique. Vérifie ensuite les URL Supabase et WhatsApp sur le domaine déployé.

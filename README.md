# M'yam — Les saveurs du Cameroun

Site statique multipage en HTML, CSS et JavaScript natifs. Aucun outil de build requis.

Pages : `index.html`, `enquete.html`, `fonctionnalites.html`, `comment-ca-marche.html`, `a-propos.html`, `contact.html` et `confidentialite.html`. Le sélecteur EN/FR est disponible dans la navigation et son choix est conservé entre les pages.

## Ouvrir en local

Ouvre `index.html` dans un navigateur. Les sections et les visuels restent visibles sans JavaScript; le formulaire Supabase nécessite une connexion et une configuration.

## Configurer le formulaire

1. Crée un projet Supabase et exécute `supabase/schema.sql` dans l'éditeur SQL.
2. Dans `js/config.js`, renseigne `SUPABASE_URL` et la clé publique **publishable** (ou la clé `anon` publique historique). Ne mets jamais une clé `service_role` ou secrète dans le code livré au navigateur.
3. Les formulaires insèrent uniquement dans `enquete_reponses` ou `messages_contact`. RLS et privilèges SQL interdisent au public la lecture, la modification ou la suppression.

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

- Après une modification du site, change `VERSION` dans `sw.js` pour renouveler le cache.
- La PWA nécessite HTTPS (ou `localhost` pour tester localement, par exemple avec `python -m http.server`).
- `vercel.json` force la revalidation de `sw.js` et le type MIME du manifest.

## Déployer sur Vercel

Importe le dossier ou le dépôt dans Vercel comme projet **Other / Static** (aucun build command, aucun output directory). Vercel servira `index.html` et les dossiers `css/`, `js/`, `assets/` et `supabase/` tels quels. Tu peux aussi glisser le dossier dans un déploiement Vercel compatible statique. Vérifie ensuite les URL Supabase et WhatsApp sur le domaine déployé.

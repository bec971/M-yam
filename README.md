# M'yam — Les saveurs du Cameroun

Landing page statique en HTML, CSS et JavaScript natifs. Aucun outil de build requis.

## Ouvrir en local

Ouvre `index.html` dans un navigateur. Les sections et les visuels restent visibles sans JavaScript; le formulaire Supabase nécessite une connexion et une configuration.

## Configurer le formulaire

1. Crée un projet Supabase et exécute `supabase/schema.sql` dans l'éditeur SQL.
2. Dans `js/config.js`, renseigne `SUPABASE_URL` et la clé publique **publishable** (ou la clé `anon` publique historique). Ne mets jamais une clé `service_role` ou secrète dans le code livré au navigateur.
3. Le formulaire ne fait que des insertions. La table n'accorde pas au public la lecture, la modification ou la suppression des réponses.

## Configurer la chaîne WhatsApp

Dans le même fichier `js/config.js`, remplace `COLLER_LE_LIEN_ICI` par le lien officiel communiqué pour la chaîne M'yam. Sans lien HTTPS, les boutons restent inactifs et indiquent « Chaîne bientôt disponible ».

## Images et logo

Le logo fourni `assets/logo officiel .jpeg` est utilisé tel quel, sans être redessiné ni déformé. Les fichiers `assets/placeholder-*.svg` sont des illustrations temporaires marquées « Photo à ajouter »; remplace-les par des photos autorisées avant une présentation publique.

## Déployer sur Vercel

Importe le dossier ou le dépôt dans Vercel comme projet **Other / Static** (aucun build command, aucun output directory). Vercel servira `index.html` et les dossiers `css/`, `js/`, `assets/` et `supabase/` tels quels. Tu peux aussi glisser le dossier dans un déploiement Vercel compatible statique. Vérifie ensuite les URL Supabase et WhatsApp sur le domaine déployé.

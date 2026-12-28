# Mon Agenda Tablette : installation sans IIS

## 1. Publier gratuitement sur GitHub Pages
1. Créer un dépôt GitHub (par exemple `agenda-tablette`). **Préférer un dépôt privé pour le code**, mais noter que GitHub Pages publie le site et ses fichiers publiquement, même si le dépôt est privé selon le plan et la configuration. Ne jamais y placer de secret ni de rendez-vous.
2. Ajouter à la racine du dépôt les fichiers de cette archive (pas le dossier parent).
3. Dans **Settings > Pages**, sélectionner **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis enregistrer.
4. Noter l'URL HTTPS affichée par GitHub Pages, par exemple `https://UTILISATEUR.github.io/agenda-tablette/`.

## 2. Activer Google Agenda privé
1. Dans Google Cloud Console, créer un projet.
2. Activer **Google Calendar API** dans **APIs & Services > Library**.
3. Configurer **Google Auth Platform / OAuth consent screen** : application externe si compte Gmail personnel, renseigner les informations demandées et ajouter son adresse Google comme utilisateur de test si l'application est en mode test.
4. Créer un identifiant OAuth **Application Web** dans **Clients / Credentials**.
5. Dans **Origines JavaScript autorisées**, ajouter uniquement l'origine du site, sans chemin final : `https://UTILISATEUR.github.io` (adapter).
6. Copier le **Client ID** (et non le secret) dans `config.js`, à la place de `REMPLACER_PAR_VOTRE_CLIENT_ID`.
7. Publier de nouveau `config.js` sur GitHub Pages. Patienter quelques instants, recharger la page. Si l'ancienne version persiste, modifier la version de CACHE dans `service-worker.js`, puis republier.
8. Sur la tablette, ouvrir le site HTTPS et cliquer sur **Connecter Google**, puis autoriser la lecture du calendrier.

## 3. Installer sur Android
Dans Chrome, ouvrir l'adresse HTTPS puis menu ⋮ > **Installer l'application** ou **Ajouter à l'écran d'accueil**. Lancer depuis l'icône créée et placer la tablette en paysage.

## Limites importantes
- Le calendrier affiché est le calendrier **principal** du compte Google autorisé, pas tous les calendriers secondaires.
- Les jetons Google sont conservés **en mémoire seulement** : après rechargement, fermeture ou expiration, une nouvelle autorisation peut être nécessaire. Une connexion silencieuse permanente n'est pas garantie sans backend.
- La synchronisation toutes les 5 minutes s'effectue **tant que la page est active**. Android peut suspendre les minuteries en arrière-plan.
- Les derniers événements synchronisés sont enregistrés localement dans le navigateur **en clair** : ils peuvent être consultés hors ligne, mais toute personne ayant accès à la tablette peut les voir. Utiliser un verrouillage d'écran et une tablette de confiance.
- Le bouton **Déconnecter** révoque le jeton en cours (si disponible) et efface le cache local des rendez-vous.
- L'horloge fonctionne hors connexion après installation ; la connexion Google requiert Internet.
- Si l'application OAuth reste en mode **Test**, Google peut imposer une nouvelle autorisation périodique. Respecter les exigences Google pour une publication durable.
- Les événements de démonstration n'apparaissent que tant qu'aucune synchronisation réelle n'a été effectuée et qu'aucun cache n'est présent.
- Ne pas ouvrir `index.html` en `file://` pour tester l'installation PWA : utiliser HTTPS ou `localhost`.

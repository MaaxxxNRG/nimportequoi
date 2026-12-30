# Les visuels pour les réseaux (depuis le 30 décembre 2026)
Deux carrousels par jour, déposés dans l'artefact privé « Réseaux sociaux ». Max poste lui-même. Le savoir du jour et Explained passent en vidéo, faites à part avec Claude Code. Ce fichier passe avant la section 16 du mode d'emploi.
- **Le matin, le chiffre Datactu** : `python3 reseaux.py AAAA-MM-JJ --seul datactu` (slides, story, PDF).
- **Vers 17 h, la revue des grosses actus** : `python3 revue.py revue.json` (couverture, une image par actu, sources). Le format de revue.json est en tête du script.
- `python3 deposer.py legendes.txt DOSSIER_DU_JOUR jours.json DEPOT` contrôle les légendes et prépare le dépôt. Il ajoute les posts du passage à ceux déjà déposés le même jour, sans les effacer.

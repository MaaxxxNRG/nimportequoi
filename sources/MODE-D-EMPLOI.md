# L'atelier de « N'importe quoi »

Tout le site se refabrique à partir d'`atelier.json` (sources, en base64) et des fichiers de données.

## 1. Préparer le dossier
`atelier/atelier.json` contient `construire.mjs`, `mini.mjs`, `textes.js`, `planche.html`, `style.css`, `site.js`, `couvertures.py`, `vignette.py`, `verifier.py`, `titre.ttf` et ce fichier. À déplier dans un dossier vide. À côté, il faut aussi `actus.json`, `data.js`, `podcast.js`, `podcast-infos.js`, `savoirs.json` et `empreintes.json` (= `atelier/empreintes.json`, l'état du site en ligne).

## 2. Commandes
- `python3 couvertures.py` : photos de Une et infographies (demande Pillow).
- `node construire.mjs` : fabrique `./site` et écrit `a-publier.json`, la liste exacte des fichiers changés (as + path).
- `python3 verifier.py --ecrans` : contrôle tout et fait des captures dans `./ecrans`. Zéro problème avant d'envoyer.
- `python3 vignette.py <id> <moment> <dossier explained>` : contrôle un objet 3D et dessine sa vignette (demande `npm install three@0.170.0`).

## 3. Un article d'actualité (premier de la liste `actus` dans actus.json, les plus récents d'abord)
- `date` AAAA-MM-JJ, `heure` HH:MM (heure de Paris réelle de mise en ligne), `maj` "AAAA-MM-JJ HH:MM" seulement après une vraie correction.
- `slug` : 5 à 9 mots, sans accents, avec les mots cherchés. Ne change jamais ensuite.
- `sujet`, un mot parmi : Économie, Travail, Logement, Politique, Monde, Société, Éducation, Transports, Santé, Technologie, Sciences→Physique, Environnement, Histoire, Culture, Cinéma, Musique, Sport, Gastronomie.
- `titre` (110 signes au plus), `seo` (62 au plus, mots cherchés au début), `desc` (160 au plus), `chapo` (2 à 4 phrases).
- `tendance` {recherche, volume, releve}. Si Google Trends n'a pas pu être ouvert : `volume` et `releve` à null, la note de bas d'article le dit d'elle-même.
- `photo` {auteur, licence, page, alt, legende}, et le fichier dans `photos/<slug>.jpg`.
- `infographie`, facultative, {type, haut, …, alt, avant}. `avant` = l'intertitre exact devant lequel elle se place. Types : `etiquette` (gros, haut, bas : un numéro barré), `points` (total, partie, haut, bas), `barres` (haut, lignes [[nom, avant en %, après en %]], 5 au plus), `mot` (gros, haut, bas : un chiffre fort).
- `essentiel` : 3 ou 4 phrases qui se suffisent.
- `corps` : liste de paragraphes (texte), d'intertitres ("## …", en forme de question cherchée), de {"table": [[en-têtes], [ligne]…], "legende"} et de {"liste": […], "ordre": true}. Un lien s'écrit [texte](https://…).
- `faq` : 3 ou 4 [question, réponse], sans répéter mot pour mot le corps.
- `sources` : [titre, adresse https, média et date], 3 au moins, toutes ouvertes ou vues dans une recherche.

## 4. L'adresse publique
Elle est écrite en haut de `construire.mjs` (`BASE`) : adresses canoniques, robots.txt, sitemap.xml, plan Google Actualités (sitemap-actus.xml, 48 heures) et flux RSS en dépendent. Le jour où le site change de domaine, changer cette seule ligne.

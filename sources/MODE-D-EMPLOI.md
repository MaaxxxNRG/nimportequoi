# L'atelier de « N'importe quoi »

Tout le site se refabrique à partir d'`atelier.json` (sources, en base64) et des fichiers de données.

## 1. Préparer le dossier
`atelier/atelier.json` contient `construire.mjs`, `mini.mjs`, `textes.js`, `planche.html`, `style.css`, `site.js`, `couvertures.py`, `vignette.py`, `verifier.py`, `partage.py`, `liens.json`, `titres.json`, `relire.py`, `titre.ttf` et ce fichier. À déplier dans un dossier vide. (depuis le 30 décembre 2026, il contient aussi `guides.json` et `outils.js`, la Toolbox). À côté, il faut aussi `actus.json`, `data.js`, `podcast.js`, `podcast-infos.js`, `savoirs.json` et `empreintes.json` (= `atelier/empreintes.json`, l'état du site en ligne).

## 2. Commandes
- `python3 couvertures.py` : photos de Une et infographies (demande Pillow).
- `node construire.mjs` : fabrique `./site` et écrit `a-publier.json`, la liste exacte des fichiers changés (as + path).
- `python3 verifier.py --ecrans` : contrôle tout et fait des captures dans `./ecrans`. Zéro problème avant d'envoyer.
- `python3 relire.py` : affiche tous les titres, intertitres et descriptions du jour, et passe l'audit SEO sur toutes les pages (section 12). Zéro BLOQUE avant d'envoyer. `--tout` pour tous les titres du site.
- `python3 vignette.py <id> <moment> <dossier explained>` : contrôle un objet 3D et dessine sa vignette (demande `npm install three@0.170.0`).

## 3. Un article d'actualité (premier de la liste `actus` dans actus.json, les plus récents d'abord)
- `date` AAAA-MM-JJ, `heure` HH:MM (heure de Paris réelle de mise en ligne), `maj` "AAAA-MM-JJ HH:MM" seulement après une vraie correction.
- `slug` : 5 à 9 mots, sans accents, avec les mots cherchés. Ne change jamais ensuite.
- `sujet`, un mot parmi : Économie, Emploi, Logement, Politique, Monde, Société, Éducation, Transports, Santé, Technologie, Sciences→Physique, Environnement, Histoire, Culture, Cinéma, Musique, Sport, Gastronomie.
- `titre` (110 signes au plus, une phrase complète), `seo` (62 au plus, mots cherchés au début), `desc` (70 à 160, une ou deux phrases entières), `chapo` (2 à 4 phrases).
- `tendance` {recherche, volume, releve}. Si Google Trends n'a pas pu être ouvert : `volume` et `releve` à null, la note de bas d'article le dit d'elle-même.
- `photo` {auteur, licence, page, alt, legende}, et le fichier dans `photos/<slug>.jpg`.
- `infographie`, facultative, {type, haut, …, alt, avant}. `avant` = l'intertitre exact devant lequel elle se place. Types : `etiquette` (gros, haut, bas : un numéro barré), `points` (total, partie, haut, bas), `barres` (haut, lignes [[nom, avant en %, après en %]], 5 au plus), `mot` (gros, haut, bas : un chiffre fort).
- `essentiel` : 3 ou 4 phrases qui se suffisent.
- `corps` : liste de paragraphes (texte), d'intertitres ("## …"), de {"table": [[en-têtes], [ligne]…], "legende"} et de {"liste": […], "ordre": true}. Lien externe : [texte](https://…). Lien interne : [texte](nq:savoirs/xxx.html).
- `sources` : [titre, adresse https, média et date], 3 au moins, toutes ouvertes. Elles ne s'affichent plus en bas de page : elles servent à contrôler l'article. Le texte, lui, nomme ses sources.
- `sans_lien` : seulement si aucun lien interne n'est pertinent, avec la raison en une phrase.
- Plus de `faq` ni de section « Ce qu'on ne sait pas encore » (demande de Max, 26 décembre 2026).

### Les rubriques Logement et Emploi (demande de Max, 29 décembre 2026)
Dix sujets : Économie, Logement, Emploi, Politique, Société, Santé, Sciences, Nature, Histoire, Culture. Une page n'en a qu'un.
- **Logement** : prix, loyers, DPE, chauffage du logement, propriétaires et locataires, équipement de la maison (serrure, chasse d'eau, robinet de radiateur…). **Emploi** : salaires, chômage, temps et droit du travail, recrutement, avantages des salariés. Un prix de l'énergie, une épargne ou un achat restent en Économie.
- Actu : `sujet` = Logement ou Emploi. Savoir : `domaine` peut être Logement ou Emploi si c'est vraiment le sujet.
- Chiffre Datactu, épisode, objet Explained, ou savoir dont le domaine est autre : ajoute la page dans `themes.json`, par exemple "objets/la-serrure.html": "logement". Pose-toi la question pour chaque nouvelle page. Valeurs : economie, logement, emploi, politique, societe, sante, sciences, nature, histoire, culture.

## 4. L'adresse publique
https://nimporte-quoi.fr (depuis le 31 décembre 2026 ; avant : maaxxxnrg.github.io/nimportequoi, qui redirige tout seul). Elle est écrite en haut de `construire.mjs` (`BASE`). Le fichier `CNAME`, à la racine du dépôt, relie le site au domaine : ne le supprime et ne le modifie jamais. datactu.fr n'est plus un site : chacune de ses pages renvoie vers la page correspondante ici. Ne publie plus rien dans le dépôt datactu.

## 5. Référencement : ce qu'il faut remplir chaque jour
- **Savoir** : ajouter `seo` juste après `titre`, le titre court pour Google (20 à 62 signes) avec les mots que les gens tapent, souvent une question : « Pourquoi les doigts se fripent dans l'eau ». Le `titre` affiché est une phrase complète. Si le chapô ne contient pas une ou deux phrases entières de 70 à 160 signes à son début, ajoute `desc`, la description pour Google.
- **Objet Explained** : ajouter `seo: "Comment marche un … ? Le mécanisme en 3D",` juste avant `question` dans la fiche de `textes.js`.
- **Chiffre Datactu** : section 15. Tu l'écris toi-même ; son titre pour Google va dans `titres.json`, sous `chiffres` et la date, champ `seo`.
- **Épisode** : `desc` (70 à 160 signes) dans `titres.json`, sous `podcast` et son numéro.
- Une adresse de page ne change jamais. `maj` ne sert qu'à une vraie correction.
- Dans le dépôt, `sources/` contient aussi `partage.py`, `liens.json`, `titres.json` et `relire.py` : copie-les avec les autres sources.
Tout le reste est automatique : descriptions, données structurées, fil d'Ariane, images de partage (`partage.py`, lancé par `construire.mjs`), plan du site, page 404, llms.txt.

## 6. Fichiers réservés à GitHub
`partage/`, `404.html` et `llms.txt` sont dans `site/` mais pas dans `a-publier.json` : c'est normal, ils partent seulement dans le dépôt, avec le reste de `site/`. Seules les nouvelles images de partage sont fabriquées ; ne supprime pas celles du dépôt.

## 7. Écrire un article de presse
Max est journaliste et signe ces articles : ils doivent se lire comme un papier de quotidien, pas comme une fiche pratique ni une page de questions-réponses. Prends pour modèles les articles du 24 au 29 décembre 2026 dans `actus.json`.
- **Angle** : un seul, qui se dit en une phrase. Tout ce qui n'y sert pas sort du papier.
- **Chapô** : l'info, le lieu, la date, l'enjeu, en 2 ou 3 phrases. Jamais « Voici ce qu'il faut savoir », « On fait le point » ni une annonce du plan.
- **Attaque** : le premier paragraphe entre dans le sujet par un fait, une scène, un chiffre ou un contraste. Il ne répète pas le chapô.
- **Pyramide inversée** : le plus important d'abord, puis les acteurs et leurs arguments, le contexte et les précédents, enfin les conséquences concrètes.
- **Intertitres en phrases complètes** (4 à 12 mots), avec un sujet et un verbe conjugué, qui racontent quelque chose : « Les maires avaient sept ans pour effacer ces cases », « La profession voulait commencer plus tard ». Jamais le style télégraphique (« Sept gares rayées de la carte », « Le système coupé, les ordinateurs épargnés »). Règles complètes : section 12. Une seule question au plus par article, et seulement si elle est vraiment ouverte. Le premier paragraphe ne commence pas par « Oui », « Non » ou « Parce que ».
- **Des gens et des voix** : qui décide, qui conteste, qui subit. Citations courtes (moins de 15 mots, une par source), attribuées, réelles. Les deux camps ont la parole.
- **Attribution dans la phrase** : « selon l'AFP », « d'après la fiche officielle ». Un ou deux liens externes seulement, vers les sources les plus utiles (la source officielle d'abord). Les autres sont nommées sans lien.
- **Ce qu'on ignore** se dit au fil du texte ou dans la chute, en prose. Ne pas inventer une cause, une intention ou un effet pour lier deux paragraphes.
- **Chute** : une échéance, une question en suspens, un détail qui reste. Ni résumé, ni morale.
- Les conseils pratiques tiennent en un paragraphe, à la fin, quand ils servent. En santé, ils restent complets et prudents.
- 700 à 1 100 mots. Verbes précis, phrases courtes et longues mêlées, présent et passé composé. Pas de tiret long, pas de « il est important de noter », pas de « ce n'est pas X, c'est Y ».
- Pour Google : les mots cherchés dans `seo`, le titre, le chapô et un intertitre, sans forcer. Titre exact, sans racolage.

## 8. Relier les pages entre elles
Le site doit se lire de page en page, d'un format à l'autre. `node construire.mjs` écrit `pages-du-site.txt` : toutes les pages, leur format, leur thème et leur nombre de liens. Lance-le une première fois avant d'écrire, et choisis dans cette liste.
- **Actualité** : un à trois liens internes dans le corps, vers une autre actu ou, mieux, un autre format (chiffre Datactu, savoir, objet, épisode). Le lien se pose sur des mots de la phrase qui annoncent ce qu'on va lire : « [tomates et courgettes ont pris 24 % en un an](nq:chiffres/…) ». Ouvre la page visée avant de la citer : le chiffre doit être exact, avec sa date.
- **Savoir** : un ou deux liens dans `detaille` ou `analyse`, même syntaxe. **Explained** : un lien dans `texte` si un sujet s'y prête.
- **Datactu et podcast** : pas de lien dans leur texte. Pour eux, ajoute des paires dans `liens.json` : ["chiffres/xxx.html", "savoirs/yyy.html"].
- `liens.json` sert aussi à toutes les autres pages : chaque jour, une à trois paires pour chaque nouvelle page, et une pour une ancienne page marquée « 0 lien(s) ». Un lien vaut dans les deux sens et passe en tête de « À lire aussi ».
- Pertinence d'abord : même sujet, même mécanisme, même idée reçue, ou une suite logique pour le lecteur. Un simple mot en commun ne suffit pas. Rien de pertinent ? Pas de lien. Jamais vers une page datée du futur, ni de clin d'œil léger dans un article grave.

### Les encarts au milieu des pages (demande de Max, 29 décembre 2026 : « les liens internes sont hyper importants »)
`encarts.json` place au milieu d'une page un bloc cliquable (image, format, titre, accroche) vers une autre page du site. Le générateur s'occupe de l'affichage et de la position.
- Format : `"actus/xxx.html": [["chiffres/yyy.html", "Une accroche."], ["savoirs/zzz.html", "Une autre."]]`. Une troisième valeur, facultative, donne les premiers mots du paragraphe après lequel poser l'encart, si l'endroit compte. Clés et adresses : celles de `pages-du-site.txt`.
- **Chaque nouvelle page en reçoit un ou deux**, tous formats confondus : actu, savoir, objet, chiffre, épisode. Deux au plus. Un article long en mérite souvent deux.
- **Dans les deux sens** : pour chaque nouvelle page, cherche aussi une à trois pages déjà en ligne qui devraient renvoyer vers elle, et ajoute ou remplace leur encart. Remplace d'abord un encart qui mène à une actu périmée.
- **Choix** : même sujet, ou la question que le lecteur se pose juste après. De préférence un autre format que la page, et une autre cible que les liens déjà posés dans le texte. Exemple de Max : au milieu de l'article sur « Avengers : Doomsday », le chiffre Datactu sur le cinéma.
- **Accroche** : une phrase complète de 6 à 18 mots qui dit le rapport entre les deux sujets. Elle ne répète pas le titre, n'annonce rien que la page visée ne contienne pas, et évite « découvrez », « à lire aussi », « cliquez ». Ouvre la page visée avant de l'écrire. Vers une actu, donne un repère de date si la phrase vieillit mal.
- **Rien de pertinent ?** Une liste vide, `"page": []`, dit que c'est voulu. Pas d'encart léger dans un article grave (rappel sanitaire, morts, violences).
- `pages-du-site.txt` signale les pages « SANS ENCART », et `verifier.py` bloque les pages du dernier jour qui n'en ont pas, les adresses inconnues et les accroches trop longues.

- **L'accueil** : toujours la racine (`./`, `../`), jamais `index.html`, sinon Google voit deux adresses pour la même page. `site.js` s'occupe du cas de l'aperçu Claude.
- **Adresses sans « .html »** (demande de Max, 30 décembre 2026) : les fichiers gardent leur nom en .html, mais toutes les adresses du site (liens, adresse canonique, plans du site, flux, llms.txt) s'écrivent sans. `construire.mjs` les raccourcit tout seul et `verifier.py` bloque les oublis. Dans les sources (`nq:savoirs/xxx.html`, encarts, liens, themes), on continue d'écrire .html. Pour partager une page : https://nimporte-quoi.fr/actus/xxx, sans .html.

## 9. Écrire un savoir
- Vulgariser la recherche : travaux publiés (revues à comité de lecture, thèses, méta-analyses, ouvrages universitaires, CNRS, Inserm, Muséum, NASA ; pour l'histoire, la langue ou les arts : Persée, Cairn, OpenEdition, HAL). La presse ne sert qu'en complément. Dire qui a cherché quoi, comment, ce qu'on a trouvé, les limites et les débats.
- Sujet concret et surprenant, jamais traité dans `savoirs.json` ni dans Explained, d'un domaine différent des 7 derniers. Rien de morbide ni d'anxiogène, pas de conseil médical, politique et religion factuelles. `domaine` en un ou deux mots, de préférence un déjà présent.
- 2 à 4 sources, dont au moins 2 publications scientifiques distinctes, placées en premier, trouvées pour de vrai et lues au moins en résumé. Chaque fait important confirmé deux fois. Dire quand les études se contredisent, ou qu'il s'agit d'une prépublication. Calculs en code.
- Longueurs, comptées avec len(texte.split()) : `court` un paragraphe de 160 à 200 mots ; `detaille` 5 à 8 paragraphes, 560 à 640 mots ; `analyse` 940 à 1 040 mots, 5 à 7 parties en "## …", la dernière étant « ## Ce qu'il faut retenir ».
- Champs : n, date, domaine, titre (6 à 16 mots), seo, chapo, chiffre {valeur, legende}, court, detaille, analyse, sources [{titre, media, url}]. Indentation 2 espaces, ensure_ascii=False.

## 10. Fabriquer un objet Explained
- Un objet du quotidien dont le mécanisme surprend, jamais fait (liste dans FICHES). Exemples : briquet, taille-crayon, robinet, parapluie, sablier, minuteur, agrafeuse, pompe à vélo, thermos, balance, montre, essuie-glace, interrupteur, siphon, vaporisateur, grille-pain. Jamais une arme ni un objet dangereux à reproduire. Mécanisme vérifié avec au moins deux sources, 3 à 5 dans la fiche.
- Lire kit.js, modeles/stylo.js (le modèle à suivre) et une fiche de textes.js. Écrire modeles/<id>.js : export default function qui renvoie {...atelier, dedans, ouvert, mur, taille, centre, vue, incline (facultatif), maj(t, tps, eclate, option)}. Vue en coupe avec tour(…, coupe) et capot(…), 5 à 10 pièces nommées, animation mécaniquement juste de t = 0 à 1, papier blanc, couleurs franches pour les pièces qui comptent. Rien de mal placé, rien qui se traverse.
- Fiche EN PREMIER dans FICHES, même structure que celle du stylo : id, date, nom (avec son article), couleur, duree, seo, question (une phrase complète qui nomme l'objet : « Comment un cadenas sait-il que tu as le bon code ? », jamais « Comment sait-il… »), court, etapes (4 ou 5, t croissants), texte (3 parties), pieces (mêmes identifiants que le modèle), sources. Tutoiement et ton malicieux, faits exacts.
- **Fluidité (demande de Max, 30 décembre 2026)** : `maj` tourne à chaque image et doit prendre moins de 4 ms. Déplace, tourne et étire des pièces toutes faites. Si une forme doit vraiment être refaite en route (sable, liquide), garde un profil de 30 points au plus et ne la refais que si elle change visiblement. Jamais de boucle qui recrée des dizaines de géométries. Le sablier l'a fait : 24 ms par image, il saccadait.
- `npm install three@0.170.0`, puis `python3 vignette.py <id> <meilleur moment> ~/explained`. Regarder controle-<id>.png : étapes, vue éclatée, extérieur, matières. Corriger jusqu'à ce que ce soit juste, lisible et beau, 5 essais au plus, aucune ligne ERREUR. Sinon, un objet plus simple, ou rien.

## 11. Trouver une photo de Une
Photo réelle, libre de droits, en paysage, 1 280 px de large au moins, qui montre le sujet. Jamais une personnalité, une victime, un mineur ou un visage reconnaissable, jamais une image d'IA ni une photo de presse.
- Unsplash sans clé : WebFetch de https://unsplash.com/s/photos/<mots-en-anglais>?orientation=landscape&license=free (photos gratuites seulement : ni iStock, ni Unsplash+), puis la page de la photo pour confirmer photographe et licence. Télécharger avec curl : https://images.unsplash.com/photo-XXXX?fm=jpg&q=82&w=1600&h=900&fit=crop
- Wikimedia Commons pour un lieu ou un modèle précis, avec le navigateur cloud : https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=6&gsrsearch=<mots>%20filetype:bitmap&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&iiextmetadatafilter=LicenseShortName|Artist|DateTimeOriginal . Licences CC0, domaine public, CC BY, CC BY-SA. Fenêtre à la taille de la vignette, ouvrir thumburl, capture avec save:true. Une image à la fois ; erreur 429 : attendre deux minutes.
- Pixabay en dernier recours, si la page s'ouvre normalement.
Enregistrer en photos/<slug>.jpg, la REGARDER (nette, cadrée, conforme à la légende), remplir `photo`. Si elle ne montre pas l'événement, écrire « Photo d'illustration ». Puis `python3 couvertures.py`.

## 12. Relire et auditer, avant chaque mise à jour (demande de Max, 29 décembre 2026)
Max a trouvé des titres et des intertitres où il manquait des mots. Rien ne part en ligne sans ces trois passages, dans cet ordre, sur chaque page nouvelle ou modifiée.

**A. Relecture de journaliste.** Relis chaque texte en entier, du titre à la dernière ligne, comme un secrétaire de rédaction qui ne l'a pas écrit.
- Titre et intertitres : lis-les seuls, à voix haute, sans le texte autour. Chacun est une phrase qu'on pourrait dire à quelqu'un : un sujet, un verbe conjugué, les articles, « ne » avec « pas ». Il se comprend sans avoir lu la suite et nomme ce dont il parle (jamais « il », « ça » ou « le mettre » sans antécédent).
- Refusé : participe seul (« 90 millions votés puis effacés »), nom et complément (« Le précédent Evian »), chiffre posé après une virgule (« Prix du gaz, +57 % »), question sans verbe (« Pourquoi impossible de… ? »), « Et ailleurs ? ». Seule exception : une étiquette fixe (« L'essentiel », « Sources ») ou un nom propre d'épisode du podcast.
- Un titre ne promet rien de plus que l'article : même chiffre, même date, conditionnel si le fait n'est pas acquis. Vérifie-le contre le texte après chaque réécriture.
- Texte : accords, conjugaison, mots oubliés ou répétés, ponctuation, majuscules, noms propres, chiffres et dates identiques du titre à la chute. Une phrase qu'il faut relire deux fois se réécrit.

**B. Audit SEO de chaque page.** Charge le skill `anthropic-skills:seo-audit` (outil Skill) s'il est disponible, et applique ses contrôles de titres, de descriptions, d'intertitres, de maillage et de contenu. Sinon, suis cette liste :
- `seo` : 50 à 60 signes, la recherche que les gens tapent au début, un vrai motif de cliquer, unique sur le site, français correct (« Stationnement près d'un passage piéton », pas « Stationnement passage piéton »).
- Titre de la page : même sujet et mêmes mots clés que `seo`, sans le recopier. `desc` : une ou deux phrases entières, le mot clé et l'information principale, jamais coupée.
- Le mot clé figure dans le chapô ou les 100 premiers mots, et dans un intertitre si c'est naturel. Aucune répétition forcée.
- Un seul h1, des h2 dans l'ordre, une image avec un texte alternatif qui la décrit, une légende exacte.
- Liens internes dont le texte annonce la page visée. Aucune autre page du site ne vise déjà la même recherche : sinon, change d'angle et relie les deux.
- L'adresse est courte et ne change jamais après la mise en ligne.
- Chaque matin, relis aussi 5 anciennes pages (`python3 relire.py --tout`, en commençant par les plus anciennes jamais reprises) et corrige un titre bancal, une description faible ou un lien manquant. Ne touche ni à l'adresse, ni à la date, ni à `maj`.

**C. Contrôle automatique.** `python3 relire.py` puis `python3 verifier.py`. Corrige tous les BLOQUE. Chaque ligne RELIRE se traite une par une : si la phrase a vraiment un verbe, elle reste ; sinon, réécris-la. Le script ne connaît pas tous les verbes : c'est ton oreille qui décide, pas lui. Refabrique, puis relance les deux jusqu'à zéro BLOQUE et zéro problème.

## 13. Le design de l'accueil (29 décembre 2026)
Tout est fabriqué par construire.mjs (fonction accueil) et style.css : il n'y a rien à faire à la main chaque matin, et rien à changer sans demande de Max.
- Ordre de la page : bandeau du dernier épisode, « L'actu du [date] » (les 3 articles les plus récents du jour), Datactu + Explained + Un savoir par jour, « L'actu des derniers jours » (les actus d'avant : 6, ou 9 quand la journée compte plus d'une édition ; 4 sur téléphone), « À rattraper » (3 jours), Le podcast, Explained, Choisir un sujet.
- Fond crème, une couleur par format. Max tient à la section « L'actu des derniers jours » et à ce nom. Pas de sous-texte ni de barre sous « À rattraper ».
- Datactu sur l'accueil : barres avec valeurs pour les types bars et parts, avec en rouge la ligne égale au grand chiffre (ig.big), sinon la plus haute ; pour les autres types, le grand chiffre et le petit graphique.
- Le choix Jour / Nuit / Système est dans le bas de page. Sous 900 px, le menu s'ouvre avec le bouton « Menu ».
- style.css et site.js sont aussi écrits sous un nom avec empreinte (style-xxxxxxxx.css), que les pages appellent. Envoyer ces fichiers avec les pages, et laisser les anciens en place : une page encore en cache en a besoin.

## 14. Trois éditions d'actualité par jour (demande de Max, 29 décembre 2026)
- Matin (tâche de 5 h 52, avec le savoir, Datactu et Explained), midi (vers 12 h) et fin d'après-midi (vers 17 h) : 3 articles par édition au plus, 9 par jour. Midi et 17 h ne font que de l'actualité.
- **3 est un plafond, pas un quota.** Max veut plus de contenu pour Google, et Google fait reculer ou retire les sites qui publient en volume sans rien apporter (https://developers.google.com/search/docs/essentials/spam-policies). Un sujet entre s'il y a une vraie information, deux sources fiables et quelque chose qu'on ne lit pas partout : la source officielle ouverte, un calcul, une mise en perspective, un lien avec un contenu du site. Sinon, l'édition sort avec 2 articles, 1 ou aucun, et Max est prévenu.
- Jamais deux articles sur la même recherche, le même jour ni la même semaine. Si un sujet du matin a évolué, on complète l'article en ligne et on remplit `maj` : on n'en écrit pas un deuxième.
- Varier : 3 thèmes différents par édition, et pas plus de 3 articles du même thème dans la journée.
- Les nouveaux articles vont en tête de actus.json, avec leur heure réelle. L'accueil met les 3 plus récents en avant, les autres passent dans « L'actu des derniers jours ».

## 15. Écrire le chiffre Datactu
Depuis le 31 décembre 2026, Datactu n'a plus son propre site : le chiffre du jour s'écrit ici, dans `data.js`, chaque matin, avant tout le reste (Max poste le carrousel avant 7 h).

**Ligne éditoriale.** Un chiffre tiré d'une base de données publique, sur la France ou le monde, proche du quotidien des gens et qui fait réagir : prix, salaires, logement, transports, travail, santé, école, argent, loisirs, sécurité, couple, comparaisons avec nos voisins. Il parle à tout le monde sans explication. Jamais un sujet déjà dans data.js ; un thème différent de la veille.
- **Un jour sur deux environ, l'actualité ou une recherche du moment** : actu des dernières 24 à 48 heures, Google Trends, calendrier (fêtes, soldes, impôts, hausses du 1er du mois). Cherche le chiffre officiel derrière l'info. Titre et premier intertitre reprennent les mots que les gens tapent. Pas de fait divers, pas de drame, rien qui pointe du doigt une personne ou un groupe. Si une actu du jour traite le même sujet, les deux pages ne visent pas la même recherche et se renvoient l'une à l'autre.
- **L'angle** : le chiffre qui surprend, contredit une idée reçue ou compare. Accrocheur oui, trompeur jamais : pas de « record » ni de « jamais vu » sans vérification, pas de raccourci qui change le sens.
- **Deux fois par semaine environ**, compare à l'année d'avant et à 5 ou 10 ans avant. Les écarts se calculent en code.
- **Varie les graphiques** : une répartition en `parts`, une évolution en `line` ou `duel`, des territoires en `map` (la grande majorité renseignés), un classement en `bars` ou `strip`, plusieurs dates en `panels`.
- **Politique** : une fois par semaine au plus hors actualité, strictement neutre, mêmes mots pour chaque camp ; pour un scrutin, date, intitulé exact, numéro et lien officiel.
- **Sources** : Insee, Dares, Drees, Santé publique France, SSMSI, ONISR, SNCF, RATP, Banque de France, data.gouv.fr, Ademe, RTE, CRE, CNC, Arcom, Ined, Cnaf, Unédic, Eurostat, OCDE, Banque mondiale, Our World in Data, ONU, Assemblée nationale, Cour des comptes… Chaque chiffre affiché est confirmé par deux sources fiables, dont la source officielle. Rien d'inventé ni d'estimé. Une valeur ne se confirme pas ? Change de sujet.
- **Vocabulaire** : jamais « métropole », « métropolitain » ni « France métropolitaine » pour la France, même si la source le dit. Écris « l'Hexagone » ou « France hexagonale ». Exceptions : une URL, le nom officiel d'une collectivité. Cherche « métropol » et « metropol » avant de publier.

**L'entrée**, EN PREMIER dans `window.DAYS`, même structure que les autres (mais pas le style des anciens titres, souvent télégraphiques) : date, slug, kind, theme, field, src [source, jeu de données], title, lede, card, ig, data, prose, sources (4 à 6 {t, u, d}), caveat (limites et méthode, une ou deux phrases).
- `slug` : l'adresse, 3 à 8 mots sans accents, avec les mots cherchés. Définitive. Pas déjà prise.
- `title` : une phrase complète, sujet et verbe conjugué, 48 signes au plus (au-delà, elle déborde de la première slide) : « Le prix du gaz a augmenté de 57 % en un an ». Refusés : « Prix du gaz, +57 % en un an », « Grippe : 43 % des seniors pas vaccinés ». Espace insécable (U+00A0) entre un nombre et son unité.
- `lede` : une phrase complète de 14 mots au plus, qui apporte autre chose que le titre. `card` : titre court pour les archives.
- `prose`, 450 à 650 mots : 3 intertitres {h: "…"}, chacun suivi de 2 ou 3 paragraphes, 8 paragraphes au total. Les intertitres sont de vraies questions complètes, 12 mots au plus, qui nomment leur sujet (« Pourquoi le prix du gaz a-t-il autant augmenté ? », jamais « Et ailleurs ? »). Dans l'ordre : le fait et ce qu'il représente au quotidien ; l'évolution ; ce qui l'explique d'après les sources ; une comparaison ; ce que le chiffre ne dit pas.
- `ig` = {ro: [[valeur, libellé] × 3], chartCaption, big (court et percutant), bigLabel, why (2 phrases, 40 mots environ)}. bigLabel est une phrase complète qui nomme son sujet et se comprend sans le chiffre. chartCaption ne décrit que ce que le graphique montre.
- `field` = [jour, nuit] : Société ["#ff6a3d","#8a2a12"], Transports ["#ffd23f","#6e5600"], Travail ["#8fd3ff","#14435f"], Environnement ["#7ee08a","#1d5b2a"], Économie ["#c9a7ff","#3d2470"], Santé ["#ff9ec4","#6d1d42"], Éducation ["#ffb547","#6b3a00"], Culture ["#5fe0d2","#0e5049"], Logement ["#ffa38f","#6e2418"], Sport ["#b8f25c","#3b5a0c"], Politique ["#a9b8ff","#232f6b"], Monde ["#ffe08a","#5e4a08"].
- Aucun chevron < ou > dans les textes. Liens en https.

**Les formats** (`kind`) :
- `duel`, deux séries annuelles continues : {start, a:[…], b:[…], aName, bName, diffName, note, prov?, break?, breakNote?}.
- `bars`, deux valeurs par ligne, 10 lignes au plus : {unit, unitShort, legend:[tête, autres], extra?:{v,l}, years:[l1, l2], rows:[[nom, val1, val2]…]}. val2 en plein, val1 en pointillé.
- `strip`, positions sur un axe : {unit, unitShort, years, min, max, focus:[4 noms], highlight, readout:[3 noms], avg:[v1, v2], avgLabel, othersLabel, rows:[[nom, v1|null, v2]…]}.
- `panels`, un graphique par date, 2 à 4 : {unit, unitShort, totalLabel?, panels:[{label, sub?, note?, rows:[[nom, valeur|null]…]}…]}. Mêmes lignes partout, 8 au plus, noms de 24 signes au plus. totalLabel seulement si la somme a un sens, sinon "Somme des lignes" et une phrase dans caveat.
- `parts`, un tout en 3 à 8 parts : {unit, unitShort, parts:[[nom, valeur]…], center?:{v (8 signes au plus), l}, note?}.
- `line`, 1 à 4 séries : {unit, unitShort, x:[…], series:[{name (20 signes au plus), v:[…|null]}…], zero?, note?}.
- `map` : {geo:"fr_reg"|"fr_dep"|"monde", unit, unitShort, values:{code: valeur}, scale?:"seq"|"div", mid?, highlight?, names?, high?, low?, note?}. Codes Insee (régions 11, 24, 27, 28, 32, 44, 52, 53, 75, 76, 84, 93, 94 ; départements "01"…"95", "2A", "2B") ou ISO à 3 lettres, présents dans geo.js. Les outre-mer ne sont pas dessinés : cite leurs valeurs dans le texte.
- `bilan`, le 30 et le 31 décembre seulement, à la place du chiffre ordinaire : le 30 les bonnes nouvelles de l'année, le 31 les mauvaises. Huit chiffres sur huit sujets, dont un ou deux sur le monde, chacun une évolution mesurée et confirmée par deux sources. « Bonne » ou « mauvaise » est un constat que tout le monde partage : écarte ce qui relève du débat politique. theme "Bilan AAAA", src ["Bilan AAAA", "8 chiffres de l'année"], field ["#7ee08a","#1d5b2a"] le 30 et ["#ff6a3d","#8a2a12"] le 31. data = {tone:"pos"|"neg", year:"AAAA", items:[8 × {v (10 signes au plus), dir:"up"|"down" (le sens du chiffre), w (40 signes au plus), d (une phrase de 15 à 30 mots avec les valeurs et la période), s (source courte), u (lien officiel)}]}. ig.ro : 3 des 8 chiffres ; ig.chartCaption "". prose : introduction de 2 paragraphes, puis pour chaque chiffre un intertitre en phrase complète et un paragraphe de 60 à 90 mots, puis une conclusion ; 750 à 1 000 mots. Au moins 8 sources. caveat : les années de référence diffèrent.

**Autour de l'entrée** : dans `titres.json`, sous `chiffres` et la date, `seo` (50 à 60 signes, la recherche au début : « Prix du passe Navigo 2027 : 93,40 € par mois ») et, si lede + le début du texte ne donnent pas une description de 70 à 160 signes en phrases entières, `desc`. Un ou deux encarts et des liens : section 8.

**Contrôle en code** : data.js se charge ; tous les champs sont là ; séries de même longueur ; codes présents dans geo.js ; title 48 au plus, mots et paragraphes de prose comptés ; slug libre. Puis `python3 reseaux/reseaux.py <date> --controle` : regarde avec Read la slide 1 et la slide du graphique. Rien de coupé, titre sur 4 lignes au plus. Sinon, corrige data.js maintenant : la tâche des réseaux n'y touchera pas.

## 16. Les visuels pour les réseaux
Une tâche à part les prépare chaque matin, après l'édition. Elle ne publie rien : Max poste lui-même, pour ajouter une musique. L'édition n'a rien à faire de plus.
- `python3 reseaux/reseaux.py AAAA-MM-JJ` lit data.js, savoirs.json, textes.js et objet3d/, et écrit dans `ig/AAAA-MM-JJ/` trois carrousels en 1080 × 1350 : Datactu (`slide-1.jpg`…, `story.jpg`, PDF), le savoir (`savoir-1.jpg` à `savoir-4.jpg` : le chiffre et le titre, `court` en deux slides, les sources) et Explained (`explained-1.jpg` à `explained-4.jpg` : la question, puis les étapes avec le modèle 3D rendu à chaque moment).
- `python3 reseaux/deposer.py legendes.txt ig/AAAA-MM-JJ jours.json depot` contrôle les six légendes (longueurs, accroches, hashtags, phrases coupées) et prépare le dépôt du jour dans l'artefact privé « Réseaux sociaux » (slug 7dca4bc5-7c40-45bc-8546-74adda96efde) : images, légendes à copier, cases « posté ». 30 jours y sont gardés. Sa page est `reseaux/artefact.html`.
- Pour que les slides restent lisibles : `court` d'un savoir commence par une phrase de 105 signes au plus quand c'est naturel ; un objet a 4 ou 5 étapes, titre de 40 signes au plus, texte de 200 signes au plus.
- Le dossier `reseaux/` vit seulement dans le dépôt GitHub (`sources/reseaux/`), pas dans l'artefact du site. Les images des posts ne vont ni dans le dépôt, ni sur le site.
- `reseaux/visuels.json`, facultatif, remplace un texte trop long sur les slides sans toucher au site : {"AAAA-MM-JJ": {"savoir": {"titre": "…", "legende": "…", "texte": ["slide 2", "slide 3"]}, "objet": {"question": "…", "etapes": [{"t": 0, "titre": "…", "txt": "…"}, …]}}}. `etapes` se donne en entier, avec les mêmes `t`.

## 17. La Toolbox : les guides pratiques (demande de Max, 30 décembre 2026)
Des guides très longs, faits pour être trouvés sur Google. Un guide = une recherche. Ils sont dans `guides.json` (liste `guides`, les plus récents d'abord), le style est le lilas, l'adresse `guides/<slug>.html`.
- **Avant d'écrire** : la recherche visée (`recherche`) n'est celle d'aucune autre page du site (`pages-du-site.txt`). Regarde les suggestions de Google sur le sujet et les premières pages de résultats : le guide doit apporter ce qu'elles n'ont pas (un calcul, un calculateur, un modèle à copier, une règle toute récente, un tableau qui tranche). Rien à apporter ? On change de sujet.
- **Approche journalistique (règle de Max)** : un guide est un article, pas une fiche. Il part d'une question, va aux sources, compare ce qu'elles disent et tranche ou avoue qu'on ne peut pas trancher. Quand deux sources se contredisent, le guide le dit, donne les deux chiffres et explique l'écart. Un chiffre répété partout sans origine se vérifie par un calcul ou s'écrit avec sa réserve. Ce qui vient de la rédaction (calcul, tableau, conseil de prudence) est présenté comme tel.
- **Triple vérification (règle de Max, sans exception)** : chaque règle, prix, délai, chiffre ou geste important est confirmé par trois sites indépendants, dont la source officielle quand elle existe (Service Public, Légifrance, ministères, Anses, Ademe). Trois pages qui recopient le même texte comptent pour une. On **ouvre** chaque page avant de la citer et on vérifie qu'elle dit bien ce qu'on lui fait dire : un extrait de moteur de recherche ne suffit pas pour un lien placé dans le texte. Une page qui ne s'ouvre pas n'est pas citée. Pas trois sources ? On l'écrit avec sa réserve ou on l'enlève. Le champ `verif` garde la trace : trois faits au moins, chacun avec trois adresses de trois sites différents (il n'apparaît pas sur le site).
- **Champs** : `slug`, `date`, `heure`, `maj` (seulement après une vraie mise à jour), `verifie` (jour du contrôle), `sujet`, `dossier` (louer, maison, travail, argent, papiers, cuisine, numerique, jardin), `recherche`, `titre` (110 signes au plus), `seo` (50 à 62), `desc` (70 à 160), `chapo`, `visuel` {gros, legende}, `reponse` (40 à 70 mots, complète à elle seule), `corps`, `faq` (4 à 6 vraies questions, sans répéter le corps), `note`, `photo` (section 11), `verif`. Les champs `retenir` et `sources` n'existent plus.
- **Sources dans le texte (règle de Max)** : comme dans les actus, chaque source est un lien dans la phrase qui s'en sert. Jamais de rubrique « Sources » en bas. Quatre liens au moins, vers trois sites différents.
- **Photo obligatoire (règle de Max)** : une vraie photo par guide, libre de droits, regardée avant d'être retenue, avec auteur, texte alternatif et légende. Mêmes règles que la section 11. Elle est fabriquée par `couvertures.py` dans `img/guide/<slug>.webp`.
- **Pas de listes d'IA (règle de Max)** : aucune liste à puces, aucun encadré « à retenir ». On écrit des paragraphes. Seules exceptions : les étapes numérotées d'une vraie manipulation et un tableau qui compare.
- **Blocs du corps** : paragraphe, "## …", "### …", {table, legende}, {etapes: [[titre, texte]…]}, {alerte, texte}, {lettre: titre, lignes: […]} (avec bouton Copier), {outil: "preavis", "fuite", "depot", "coloc", "essai", "demission", "frigo" ou "goutte"}. Un nouveau calculateur se déclare dans `OUTILS` (construire.mjs), se calcule dans `outils.js` et se teste avec des cas dont on connaît le résultat.
- **Longueur** : 1 400 mots au moins, davantage si le sujet le demande. Jamais de remplissage : une phrase qui n'aide pas à agir sort.
- **Sécurité** : électricité, gaz, produits ménagers, santé, droit : l'avertissement vient avant les étapes, et le guide dit quand appeler un professionnel.
- **Liens** : au moins un lien interne dans le texte, un ou deux encarts, et un à trois encarts posés sur d'anciennes pages vers le nouveau guide (section 8). Les guides d'un même dossier se citent entre eux.
- **Rythme** : Google sanctionne les pages produites en masse sans valeur ajoutée. Aucun quota ne justifie un guide faible.
- `verifier.py` contrôle la longueur, la réponse courte, les liens dans le texte, le champ `verif`, la photo, l'absence de listes à puces et les recherches en double. La relecture de la section 12 s'applique en entier.

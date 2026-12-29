# L'atelier de « N'importe quoi »

Tout le site se refabrique à partir d'`atelier.json` (sources, en base64) et des fichiers de données.

## 1. Préparer le dossier
`atelier/atelier.json` contient `construire.mjs`, `mini.mjs`, `textes.js`, `planche.html`, `style.css`, `site.js`, `couvertures.py`, `vignette.py`, `verifier.py`, `partage.py`, `chiffres-urls.json`, `liens.json`, `titres.json`, `relire.py`, `titre.ttf` et ce fichier. À déplier dans un dossier vide. À côté, il faut aussi `actus.json`, `data.js`, `podcast.js`, `podcast-infos.js`, `savoirs.json` et `empreintes.json` (= `atelier/empreintes.json`, l'état du site en ligne).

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
Elle est écrite en haut de `construire.mjs` (`BASE`) : adresses canoniques, robots.txt, sitemap.xml, plan Google Actualités (sitemap-actus.xml, 48 heures) et flux RSS en dépendent. Le jour où le site change de domaine, changer cette seule ligne.

Attention : hébergé dans un sous-dossier de github.io, `robots.txt` n'est pas lu par Google (il ne compte qu'à la racine d'un domaine). Les plans du site se déclarent dans la Search Console.

## 5. Référencement : ce qu'il faut remplir chaque jour
- **Savoir** : ajouter `seo` juste après `titre`, le titre court pour Google (20 à 62 signes) avec les mots que les gens tapent, souvent une question : « Pourquoi les doigts se fripent dans l'eau ». Le `titre` affiché est une phrase complète. Si le chapô ne contient pas une ou deux phrases entières de 70 à 160 signes à son début, ajoute `desc`, la description pour Google.
- **Objet Explained** : ajouter `seo: "Comment marche un … ? Le mécanisme en 3D",` juste avant `question` dans la fiche de `textes.js`.
- **Titre du chiffre** : les titres de Datactu sont souvent abrégés (« Grippe : 43 % des seniors pas vaccinés »). Chaque jour, ajoute dans `titres.json`, sous `chiffres` et la date, un `titre` en phrase complète qui garde le même chiffre et le même sens (« Grippe : 43 % des seniors n'étaient pas vaccinés l'hiver dernier », 65 signes au plus), et `inter` {"intertitre d'origine": "intertitre complet"} si un intertitre est bancal. Ne modifie jamais data.js. Même chose pour un épisode sous `podcast` et son numéro (`desc`, 70 à 160 signes).
- **Datactu** : copier `chiffre/urls.json` du dépôt datactu sous le nom `chiffres-urls.json`, en même temps que `podcast.js`. Les pages « chiffres » désignent ainsi leur original sur datactu.fr (canonical) et restent hors du plan du site, pour que les deux sites ne se concurrencent pas.
- Une adresse de page ne change jamais. `maj` ne sert qu'à une vraie correction.
- Dans le dépôt, `sources/` contient aussi `partage.py`, `chiffres-urls.json`, `liens.json`, `titres.json` et `relire.py` : copie-les avec les autres sources.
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
- **Datactu et podcast** : leurs textes viennent d'ailleurs et ne se modifient pas. Pour eux, ajoute des paires dans `liens.json` : ["chiffres/xxx.html", "savoirs/yyy.html"].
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

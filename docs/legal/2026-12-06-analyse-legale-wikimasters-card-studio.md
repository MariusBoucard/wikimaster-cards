# WikiMasters Card Studio — analyse de légalité avant lancement SaaS

Date : 6 décembre 2026
Périmètre : `wikimasters-card-studio` (builder de cartes + `wikimaster_sheets.py`)
Juridictions concernées : France / UE (utilisateur), Canada — Québec (éditeur de WikiMasters)

> **Ceci n'est pas un avis juridique.** C'est une synthèse de recherche destinée à préparer
> une consultation avec un avocat en propriété intellectuelle. Les faits cités sont sourcés ;
> les qualifications juridiques sont des hypothèses de travail.

---

## 1. Verdict en une page

**Le concept est légal. Le repo, en l'état, ne l'est pas.**

Un « card maker » (créateur de cartes personnalisées dans un style de jeu de cartes) est une
catégorie d'outil parfaitement licite : Wizards of the Coast en propose un officiel, et il en
existe des dizaines. Ce qui n'est pas licite, c'est **la manière dont celui-ci est réalisé** :
il importe les actifs protégés de wiki-masters.com au lieu de s'en inspirer.

| Question | Réponse |
| --- | --- |
| Avoir une idée de cartes « façon WikiMasters » | Légitime — les idées et les mécaniques ne sont pas protégées |
| Reprendre leurs fichiers (frames, logo, CSS) | Contrefaçon probable — reproduction à l'identique |
| Appeler le produit « WikiMasters Card Studio » | Risque de contrefaçon de marque + confusion |
| Le monétiser en SaaS | Aggrave tout : tue l'usage loyal, les politiques fan-content et la tolérance |
| Le lancer tel quel | **À ne pas faire.** Un redesign propre rend le projet défendable |

**Trois circonstances favorables** à ne pas gâcher :

1. `git remote -v` est vide : **rien n'est publié** (ni GitHub, ni production). Tout est corrigeable.
2. WikiMasters est édité par une très petite structure (2 personnes, société créée le
   09/09/2026) : le risque n°1 n'est pas un procès, c'est un **cease & desist** à 10 k€+ de
   préjudice négocié, et une destruction de réputation communautaire.
3. Une forte demande existe déjà (voir §6) : le marché attend cet outil.

---

## 2. Qui est en face

| Élément | Fait | Source |
| --- | --- | --- |
| Jeu | WikiMasters, JCC en ligne lancé en mars 2026 | [fr.wikipedia.org/wiki/WikiMasters](https://fr.wikipedia.org/wiki/WikiMasters), consulté le 06/12/2026, CC BY-SA 4.0 |
| Auteur | Naïm Ouellet, développeur québécois, 24 ans | id. (pressé : *Next*, *Le Monde*, *France Info*, *20 Minutes*, *Ouest-France*, *Presse-Citron*) |
| Société éditrice | « © 2026 Shoobidoo Labs inc. WikiMasters est exploité par Shoobidoo Labs inc. » | pied de page wiki-masters.com |
| Audience | ~215 000 DAU fin sept. 2026, 330 000 début oct., 95 % d'inscriptions françaises | fr.wikipedia.org (id.) |
| Modèle | Freemium, abonnement Pro 9,99 CAD/mois | id. |
| Équipe | « deux personnes travaillent au développement » | id. |

Conséquences pratiques :

- La **notoriété est acquise et récente**, en France, avec une presse nationale. En droit français
  c'est le carburant exact d'une action en concurrence déloyale / parasitisme (art. 1240 C. civ.),
  qui n'exige **aucun dépôt** de marque ni aucun enregistrement.
- Le public visé par le SaaS est **le même public** : 95 % de joueurs français, cherchant
  précisément à imprimer et partager leurs cartes. L'outil ne « complète » pas le jeu, il capte
  l'usage que l'éditeur a monétisé.
- La presse a **déjà documenté l'éditeur** (le média *Next* a audité sa conformité aux licences
  Creative Commons ; Wikimédia France a été interrogée le 25/09/2026). Un produit dérivé litigieux
  dans cet écosystème se retrouve donc dans le champ médiatique — le risque de visibilité est réel.

## 3. Le texte de l'éditeur ne laisse aucune ambiguïté

CGU de WikiMasters (màj 23 septembre 2026), §4 « Contenu et propriété intellectuelle » :

> « Les éléments propres au Service (**marque, interface, graphismes, mécaniques de jeu**)
> demeurent la propriété de l'éditeur ou de ses partenaires. »

Règles de la communauté (màj 20 juillet 2026), §3 :

> « Pas de modification, de **rétro-ingénierie** ou d'interception du trafic du Service pour
> obtenir un avantage. »

Points à lire avec précision, dans les deux sens :

- Il n'existe **aucune fan content policy** chez WikiMasters (ni page `/brand`, ni kit presse —
  le `sitemap.xml` ne liste que `/`, `/login`, `/signup`, `/verify-email`). Silence = **tous droits
  réservés**. Il n'y a pas d'autorisation implicite à invoquer.
- L'argument « ils interdisent la rétro-ingénierie » est **moyen** : ces règles ne lient
  contractuellement que les personnes qui créent un compte. Le `raw/signup.html` du repo a été
  récupéré sur une page publique, sans authentification, et `robots.txt` n'interdit que `/api/`.
  Le non-respect de `robots.txt` n'est pas en soi un délit de contrefaçon.
- **Mais l'inverse est aussi vrai** : un `robots.txt` ouvert n'accorde **aucun droit** de
  reproduction. L'absence d'interdiction technique n'est pas une licence.

## 4. Ce qui est copié, fichier par fichier

C'est le cœur du dossier.inventaire établi à partir du dépôt local.

### 4.1 Risque élevé — reproduction d'œuvres protégées

| Fichier | Nature | Analyse |
| --- | --- | --- |
| `public/assets/rarity/*.webp` (6 fichiers, 3,8–12,6 Ko) | Illustrations des cadres de rareté | Copies **bit-for-bit** des fichiers du site. Ce sont des « graphismes », explicitement réservés au §4 des CGU. C'est le fait le plus caractérisé du repo. |
| `public/assets/logo.webp` | Logo de WikiMasters | Double exposition : droit d'auteur **et** marque. Le logo est affiché dans l'en-tête de l'app (`src/App.vue:159`) à côté du mot « WikiMasters ». |
| `public/assets/cards/*.{jpg,png}` (8 fichiers) | Portraits des cartes d'exemple | Ce sont les visuels **tels que recadrés/retailles et publiés par WikiMasters**. Les photographies sous-jacentes ont leurs propres auteurs et licences (souvent Commons, parfois restrictive). |
| `raw/b.css` (233 Ko) | Feuille de style intégrale du site | Copie verbatim conservée dans le dépôt. |
| `raw/signup.html` (350 Ko) | HTML source de leur page d'inscription | Copie verbatim de leur code source, avec leurs meta, leurs URLs et leurs hashes de build. |
| `public/card.css` (24 Ko) | CSS « extrait » (dérivé) | Œuvre dérivée produite sans autorisation, générée par `build-css.mjs` depuis `raw/b.css`. |
| `Dos carte wikimaster.jpg` (hors repo, cité par le README, utilisé par `wikimaster_sheets.py --back`) | Dos des cartes physiques | Actif d'identité visuelle fort ; son usage aboutit à **imprimer des cartes physiques** quasi identiques. |
| `public/og-image.png` | Aperçu social | Affiche « **WikiMasters Card Studio** » comme marque principale, en position d'en-tête, sans mention de non-affiliation visible. |

### 4.2 Risque élevé — usage de la marque comme de sa propre marque

`WikiMasters` n'est nulle part utilisé pour *désigner* le jeu d'origine : il est utilisé comme
**le nom du produit**. C'est la distinction qui sépare l'usage de référence licite de la
contrefaçon.

| Emplacement | File:line |
| --- | --- |
| `<title>WikiMasters Card Maker — Free Online Card Studio</title>` | `index.html:9` |
| `application-name`, `og:site_name`, `og:title`, `twitter:title` = « WikiMasters Card Studio / Card Maker » | `index.html:18,47,48,65` |
| JSON-LD `"name": "WikiMasters Card Studio"`, `"alternateName": "WikiMasters Card Maker"` | `index.html:84,85,92` |
| `<h1>WikiMasters Card Maker</h1>` + repli sans JS | `index.html:202` |
| En-tête de l'app : logo + `WikiMasters` + `Card Studio` | `src/App.vue:158-163` |
| « Build your **WikiMasters card**. » | `src/App.vue:172` |
| Nom du paquet npm `wikimasters-card-studio` | `package.json:2` |
| Nom de fichier exporté `wikimasters-<rareté>-<nom>.png` | `src/card-utils.js:19` |
| Nom de domaine par défaut `wikimasters-card-studio.example` | `scripts/seo.mjs:1` |

Ajouté à cela : `index.html` a été travaillé pour le **SEO** (meta description, canonical, Open
Graph, JSON-LD `WebApplication`, `sitemap.xml`, `robots.txt`). Un dépôt de marque + un travail de
référencement sur la marque d'autrui, c'est exactement la configuration du **détournement de flux
au profit d'un produit concurrent** (en droit américain : *initial interest confusion*). Les
mentions « Unofficial fan tool · card styles from wiki-masters.com » (`src/App.vue:227`) et
`disambiguatingDescription` dans le JSON-LD (`index.html:100`) sont de bons réflexes, mais **elles
ne purgent pas le fait d'avoir pris le nom comme marque** : un avertissement en pied de page ne
neutralise pas un titre de page, un logo et un h1.

### 4.3 Un risque autonome, oublié par tout le monde : CC BY-SA

Le texte des cartes provient de Wikipédia. Vérification faite via l'API `rest_v1/page/summary` de
fr.wikipedia.org (6 décembre 2026) :

| Carte du repo | Texte de la carte | Début de l'article Wikipédia |
| --- | --- | --- |
| Albert Einstein | « physicien helvético-américain d'origine allemande » | « …est un physicien théoricien **helvético-américain d'origine allemande**. » |
| Frida Kahlo | « artiste peintre mexicaine (1907–1954) » | « …est une **artiste peintre mexicaine**, née le 6 juillet 1907… » |
| Grande Muraille | « Ensemble de fortifications militaires construites pour marquer et défendre la frontière nord de la Chine » | « …est un **ensemble de fortifications militaires** chinoises construites… » |

Il ne s'agit donc pas d'un risque théorique : des fragments **repris mot pour mot** à des articles
sous [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode.fr) circulent dans le
produit. Or le code juridique (art. 3(a)) impose à qui partage l'œuvre ou une œuvre dérivée de
conserver l'identification de l'auteur, la mention de licence et un lien, et **d'indiquer les
modifications**. L'art. 3(b) impose en outre de repartager une **œuvre dérivée** (définie à l'art. 1.1
comme l'œuvre « traduite, retouchée, arrangée, transformée, ou modifiée ») sous la même licence.

Constat aggravant : **WikiMasters, lui, fait l'attribution** — le média *Next* estime qu'il
« semble respecter les conditions de réutilisation » en mentionnant un extrait, un lien direct et
la licence (fr.wikipedia.org, § « Modèle économique et utilisation de Wikipédia »). L'outil du repo
supprime cette attribution : `src/components/CardPreview.vue` rend `card.description` (ligne 222)
sans lien, sans mention d'auteur ni de licence. **L'outil est donc moins conforme que le jeu dont
il s'inspire**, ce qui est le pire positionnement possible dans cette communauté.

Le partage à l'identique est un piège réel pour un SaaS propriétaire : si la description publiée
sur la carte est regardée comme une œuvre dérivée, elle doit rester sous CC BY-SA, et l'art. 3(b)(3)
interdit d'y appliquer des conditions plus restrictives ou des mesures techniques. Note utile :
l'art. 2(b)(2) de la même licence exclut explicitement les **marques** de son champ — la licence
CC BY-SA ne donne donc **jamais** le droit d'utiliser le nom « Wikipédia », ni a fortiori celui de
WikiMasters.

### 4.4 Ce qui, heureusement, ne pose pas de problème

- Les polices `Outfit` et `Inter` (`public/assets/fonts/*.woff2`) : Open Font License, réutilisation
  et redistribution commerciales permises.
- Les icônes épée / bouclier dans `CardPreview.vue` : jeu **Lucide**, licence ISC.
- La **mécanique** elle-même (rareté calculée sur la fréquentation d'un article, attaque/défense,
  duels, échanges) : une idée, un principe, une règle de jeu ne sont pas protégés par le droit
  d'auteur. Refaire un jeu qui fonctionne pareil est licite ; refaire la même carte, non.
- Le **fait** « tel article a tant de vues par mois » est une donnée. Attention néanmoins au droit
  sui generis du producteur de base de données (directive 96/9/CE, art. L341-1 CPI) si le SaaS
  réutilisait une extraction substantielle de **leur** catalogue de cartes — ce que fait par nature
  un `--back` + une planche de cartes, et ce qu'il vaudrait mieux éviter d'automatiser.

## 5. Les cinq fronts juridiques d'un SaaS de ce type

Un modèle « on met un disclaimer et on lance » échoue parce que les griefs sont indépendants :
gagner sur l'un ne fait pas tomber les autres.

1. **Droit d'auteur.** Reproduction et représentation d'œuvres graphiques et d'un code CSS
   sans autorisation. En France la contrefaçon est aussi un délit pénal, ce qui change la nature
   de la négociation (numéros d'articles et barèmes : section « textes officiels », en cours de
   vérification par recherche documentaire).
2. **Marque.** Usage d'un signe identique, en position de marque, pour des services identiques ou
   similaires, avec risque de confusion. Le fait d'être québécois n'y change rien : le public visé
   est français, et une marque de l'UE, une marque notoire, ou la seule action en concurrence
   déloyale suffisent.
3. **Concurrence déloyale et parasitisme** (art. 1240 C. civ.). Le parasitisme permet de sanctionner
   le profit tiré de la valeur créée par autrui sans effort, **même en l'absence de tout droit
   enregistré et même sans confusion**. C'est le recours le plus pénible à défendre, et celui qui
   survit à un redesign imparfait.
4. **Droit des personnes et des photographies.** Pour les cartes d'exemple : les droits moraux et
   le droit à l'image ne sont pas couverts par la licence CC (art. 2(b)(1) et 2(b)(2) du code
   juridique CC BY-SA). Nuance importante, à faire confirmer : la Cour de cassation juge que le
   droit à l'image **s'éteint au décès** de son titulaire et n'est pas transmissible aux héritiers
   (Cass. 1re civ., 31 janvier 2018, n° 16-23.591, « Henri Salvador ») — mais le **nom**, lui,
   reste protégé, et chaque **photographie** garde son auteur et sa licence. Le risque concret sur
   les portraits est donc d'abord un risque de droit d'auteur et de licence Commons, pas un risque
   de droit à l'image pour Einstein ou Kahlo. Pour les portraits **téléversés par les utilisateurs**
   (personnes vivantes, photographies tierces), le risque est maximal et devient la responsabilité
   de l'exploitant du SaaS.
5. **Réglementaire SaaS.** Dès lors que l'outil héberge des images téléversées : obligations
   de signalement et de retrait (DSA, reg. UE 2022/2065, art. 16 ; LCEN), RGPD sur les photos
   (base légale, information, durées), CGV/CGU, droit de la consommation pour un abonnement.
   Le régime d'hébergeur protège l'exploitant **à condition** qu'il retire promptement — il ne le
   protège jamais pour **ses propres contenus**, c'est-à-dire exactement les cartes d'exemple et les
   frames du repo.

Un sixième front, médiatique et communautaire, est spécifique à ce jeu : sa communauté est
massivement issue de la Wikipédia et de ses valeurs (partage, attribution). Un SaaS perçu comme
« aspirant l'identité visuelle du jeu et le texte de Wikipédia sans attribution » prend un risque
réputationnel difficile à rattraper, indépendamment du droit.

## 6. Ce qui ne sauve pas du risque (croyances à corriger)

| Croyance | Réalité |
| --- | --- |
| « On n'est pas affiliés, on l'a écrit » | Le disclaimer réduit la confusion, il ne purge ni la reproduction d'actifs, ni l'usage d'un signe comme marque. Il est d'ailleurs invisible sur l'Open Graph. |
| « C'est gratuit / outil pour la communauté » | La gratuité n'efface pas la contrefaçon ; le préjudice se calcule sur l'usage et la notoriété, pas sur le CA. Et ici l'objectif assumé est un **SaaS payant**. |
| « On n'a fait que copier du CSS, ce n'est pas une œuvre » | Défendable sur le plan de la fonctionnalité logicielle, intenable ici : le CSS est copié **pour reproduire l'apparence**, c'est-à-dire l'expression esthétique, pas une interopérabilité. |
| « Les cartes d'exemple, c'est juste pour la démo » | C'est la publication la plus caractérisée : ce sont leurs fichiers, servis par votre nom de domaine, sur votre page d'accueil. |
| « Le jeu recopie Wikipédia, donc tout le monde copie » | Deux choses fausses : WikiMasters fait l'attribution que l'outil ne fait pas, et une violation supposée d'un tiers n'est jamais une exception. |
| « Il existe déjà des clones, donc c'est toléré » | L'existence de clones prouve l'absence d'action en justice, pas la licéité. Voir §7 : les clones en ligne sont des extensions en lecture seule, qui **redessinent** les logos et **ne téléchargent rien** chez l'éditeur. |
| « Le fair use américain nous protège » | Inapplicable par défaut à un service visant la France, et de toute façon mal orienté : reproduction intégrale, but commercial, marché de substitution. |

## 7. Le comportement de référence : la communauté non officielle déjà en place

Trois projets non officiels sont publiquement accessibles et donnent la norme attendue :

- **Wikimasters Tools (non officiel)** — `github.com/maximus49000/wikimasters-tools` : extension
  « en lecture seule », « Elle n'est liée ni au jeu, ni à Wikipédia. »
- **Mattouriste/wikimasters-extended-firefox** : disclaimer le plus instructif — « Leurs noms et
  leurs logos ne servent qu'à désigner la destination d'un lien, et le logo Letterboxd comme le "W"
  **sont dessinés par l'extension : rien n'est téléchargé chez eux**. »
  → **Redessinés, pas copiés.** C'est précisément la ligne à suivre.
- **Chasseurs de cartes** (`chasseurs-de-cartes.com`) : guide « indépendant, non affilié au jeu »,
  gratuit. Le nom du site est le **sien**, pas celui du jeu.

Observations structurantes pour la décision produit :

- Ces projets sont **en lecture seule** et n'imitent pas l'identité visuelle : ils restent dans
  l'usage de référence descriptif.
- Le nom `wikimasters.fr` héberge **un jeu concurrent** reprenant le nom exact (« WikiMasters est un
  jeu de cartes virtuelles basé sur Wikipédia en français »). Ce cas est bien plus agressif que le
  vôtre et n'a apparemment pas été attaqué : indice d'une politique de non-recours **à ce jour** de
  la part d'une très jeune société — pas d'une autorisation.
- Il existe déjà une extension avec des « **outils de carte** » (`WikiMasters+`, Chrome Web Store) :
  la demande pour votre outil est validée, et la place n'est pas vide.

## 8. Quatre scénarios, du plus risqué au plus sûr

### Scénario A — Lancer tel quel en SaaS payant — **risque élevé, déconseillé**
Cumule : reproduction d'actifs graphiques + CSS, marque en position de marque, notoriété établie
et presse déjà publiée, monétisation, impression physique de cartes contrefaites via le `--back`.
Exposition : retrait immédiat (GitHub DMCA, hébergeur, registrariat, éventuellement UDRP sur un
domaine `wikimasters-*`), C&D avec demande d'indemnité, et en France un volet pénal possible. Le
tout avec une preuve constituée d'avance, littéralement stockée dans le dépôt (`raw/`).

### Scénario B — Redesign propre + nom propre — **risque maîtrisé, recommandé**
Le produit garde la mécanique de l'idée (un builder de cartes à la manière d'un JCC encyclopédique)
et perd tous les actifs d'autrui. C'est le scénario qui rend l'idée réellement exploitable et
défendable, et il élargit le marché : un outil générique de cartes « encyclopédiques » s'adresse à
tous les jeux du genre (`WikiGacha`, `WikiDeck`, `WikiTCG`, `Wiki-Pick` sont déjà recensés), pas
seulement aux joueurs de WikiMasters.
Coût : une à deux semaines de design. C'est le seul poste de dépense incompressible du projet.

### Scénario C — Licence / partenariat avec Shoobidoo Labs — **risque faible, le plus stratégique**
Un email à `support@wiki-masters.com` pour demander une autorisation d'usage (avec maquette,
modèle économique, proposition de lien retour et de partage de revenus) coûte zéro et change tout :
avec une licence écrite, les points §4.1 et §4.2 disparaissent. À tenter avant le redesign complet
— une petite équipe qui voit arriver un partenaire sérieux répond souvent, et l'absence de réponse
au bout de 2-3 semaines est déjà une information. Un accord écrit doit couvrir : périmètre des
actifs utilisables, interdiction de modification vs. adaptation autorisée, durée, territoire,
exclusivité, usage du nom, et le sort des cartes créées par les utilisateurs.

### Scénario D — Outil gratuit, sans marque et sans monétisation — **risque faible-moyen**
La non-monétisation améliore la posture (et c'est ce sur quoi s'appuient les politiques fan-content
de l'industrie), mais ne supprime **pas** le risque tant que les actifs graphiques et le nom sont
ceux de WikiMasters. Scénario intéressant en phase de test communautaire, à condition déjà de faire
le B.

**Recommandation** : engager **C** immédiatement (coût nul, en parallèle) et construire **B** sans
attendre la réponse. Les deux se conjuguent : une maquette propre est infiniment plus négociable
qu'une copie.

## 9. Plan d'action avant toute publication

Séquence suggérée, dans l'ordre. Les points 1 à 4 sont bloquants.

1. **Ne pas pousser le repo en public** et ne pas publier de page de démonstration (`demo.html`
   est prévu `noindex`, mais un fichier reste reproductible par son URL).
2. **Retirer du dépôt** `raw/b.css`, `raw/signup.html`, les 6 frames de rareté, `logo.webp`, les
   8 portraits et `og-image.png`. Les garder dans un dossier hors dépôt, hors historique git, si
   l'usage de référence (comparaison de fidélité) est souhaité.
3. **Rouvrir l'historique git** : les fichiers sont déjà dans les commits (`c3178c9`…). Une
   suppression dans un nouveau commit ne suffit pas si le repo est publié un jour.
4. **Renommer le produit** : nom propre, sans « Wiki », sans « WikiMasters », y compris dans
   `package.json`, l'URL du domaine, les noms de fichiers exportés (`card-utils.js:19`) et les
   données structurées. Le nom ne doit pas être davantage suggéré par le logo ou la palette.
5. **Recréer les actifs** : cadre de carte, cadres de rareté, badge, palette, ombres, dos de carte,
   image Open Graph — dessinés par vous, ou achetés / sous licence ouverte, avec provenance notée
   dans `THIRD_PARTY_NOTICES.md`. Pour les cartes d'exemple : portraits sous licence verifiée et
   compatible avec un usage commercial (domaine public ou CC BY / CC0, **pas** CC BY-NC), ou
   modèles générés.
6. **Utiliser la marque d'autrui uniquement en usage descriptif honnête**, c'est-à-dire au
   maximum une phrase du type « compatible avec les jeux de cartes basés sur Wikipédia, dont
   WikiMasters », en texte, sans logo, sans `og:site_name`, sans `title`, sans `h1`, sans nom de
   domaine. Et supprimer les termes de la marque du SEO (title, meta, JSON-LD `name`, sitemap).
7. **Conformer CC BY-SA** : sur chaque carte dont le texte vient de Wikipédia, afficher auteur +
   lien vers l'article + mention de licence + mention « texte modifié », ou bien supprimer
   complètement le texte de Wikipédia pour ne laisser que du texte saisi par l'utilisateur. Prévoir
   la page « crédits » et une notice pour les images téléversées.
8. **Cadrer le volet SaaS** : page de signalement / notice-and-action, CGU incluant une politique
   anti-abus, politique de confidentialité RGPD couvrant les images téléversées (qui restent
   locales aujourd'hui — le rester est un argument à la fois technique et juridique), et mention
   explicite que les cartes générées par l'utilisateur ne doivent pas être revendues comme officielles.
9. **Le module d'impression** (`wikimaster_sheets.py`) est le point qui transforme une copie
   d'écran en **distribution de marchandises**. Tant que le dos de carte est celui de WikiMasters,
   ce module doit rester privé.

## 10. Ce qu'il faut demander à l'avocat

Pour que la consultation soit efficace (compter 1 à 2 heures + recherche d'antériorités ;
à budgéter avant toute dépense de marque ou de nom de domaine), en France sur un cabinet en PI /
numérique, ou au Québec si la structure juridique est là-bas :

1. Un état des lieux des dépôts « WikiMasters » : OEB (Canada), INPI, EUIPO, et une recherche
   d'antériorités sur le nom que vous envisagez. Les bases TMview / Global Brand Database n'ont pas
   pu être interrogées de manière fiable depuis cet environnement : **ce point reste à vérifier**.
2. La qualification exacte du CSS extrait et d'une planche de cartes imprimée.
3. Le périmètre admissible d'un usage de référence : jusqu'où « compatible avec WikiMasters » peut
   aller (titre, comparaison, captures d'écran du jeu d'origine dans une page d'aide).
4. Le risque de **parasitisme** résiduel après un redesign : c'est la question à laquelle un
   redesign ne répond pas automatiquement.
5. L'exposition RGPD/DSA d'un outil qui laisse téléverser des portraits de personnes vivantes.
6. La rédaction de la demande de licence à Shoobidoo Labs, et les clauses à ne pas accepter.
7. Le régime applicable : si la structure éditrice est québécoise et le public français, quelles
   lois et quelles juridictions s'appliquent, et quelle structure (SAS, SA, inc.) porter le
   produit et son assurance RC pro / PI.

## 11. Sources consultées le 6 décembre 2026

Consultées directement :

- `https://www.wiki-masters.com` — page d'accueil, mentions et pied de page (Shoobidoo Labs inc.,
  non-affiliation Wikimedia, licence CC BY-SA du contenu).
- `https://www.wiki-masters.com/terms` — CGU du 23 septembre 2026, §4 en particulier.
- `https://www.wiki-masters.com/rules` — règles de la communauté du 20 juillet 2026, §3.
- `https://www.wiki-masters.com/privacy` — responsable de traitement, sous-traitants (Supabase,
  Stripe, Vercel), mention du RGPD et de la CNIL.
- `https://www.wiki-masters.com/robots.txt` et `/sitemap.xml` — accès autorisé hors `/api/`, aucune
  page de marque ou de kit presse.
- `https://fr.wikipedia.org/wiki/WikiMasters` (version du 3 décembre 2026) — historique, système de
  jeu, modèle économique, audit CC par *Next*, position de Wikimédia France. Texte sous CC BY-SA
  4.0 ; les citations ci-dessus en proviennent.
- Extraits d'articles récupérés via `https://fr.wikipedia.org/api/rest_v1/page/summary/...` pour
  Abeille, Albert Einstein, Canis lupus, Frida Kahlo, Grande Muraille, Stonehenge.
- `https://creativecommons.org/licenses/by-sa/4.0/legalcode.fr` — code juridique, art. 1.1, 2(a)(5),
  2(b)(1)-(2), 3(a), 3(b), 4.
- `https://foundation.wikimedia.org/wiki/Policy:Trademark_policy` — l'usage commercial de marque et
  l'affichage de marques Wikimedia dans des produits tiers nécessitent une licence ; sites imitant
  les sites Wikimedia interdits.
- Références à l'écosystème non officiel via recherche DuckDuckGo :
  `github.com/maximus49000/wikimasters-tools`, `github.com/Mattouriste/wikimasters-extended-firefox`,
  `chasseurs-de-cartes.com`, Chrome Web Store « WikiMasters+ », `wikimasters.fr`.
- Analyse sur le droit à l'image des personnes décédées (rapprochements de cabinets
  d'avocats, via recherche DuckDuckGo) — **à confirmer par l'avocat**, en particulier la
  référence à Cass. 1re civ., 31 janvier 2018, n° 16-23.591.

Inventaire technique établi depuis le dépôt local : tailles et listes de fichiers de
`public/assets/` et `raw/`, `src/App.vue`, `src/components/CardPreview.vue`, `index.html`,
`package.json`, `scripts/seo.mjs`, `src/card-utils.js`, `git remote -v`, `git log`.

### En attente de confirmation (complété par recherche documentaire en cours)

- Textes et barèmes exacts du CPI : L122-4, L122-5 (citation, parodie, text-and-data-mining),
  L335-2/L335-3, L713-2, L716-1, L341-1.
- Art. 14 du règlement (UE) 2017/1002 sur l'usage honnête d'une marque d'autrui pour indiquer la
  destination d'un produit, et publicité comparative.
- Éléments constitutifs du parasitisme économique (art. 1240 C. civ.) et précédents.
- CJEU : *Infopaq I* (C-5/08), *SAS Institute* (C-406/10). USA : *hiQ v. LinkedIn*,
  *Van Buren v. United States*, *Google LLC v. Oracle America*. Trade dress : *Two Pesos*,
  *Wal-Mart v. Samara*.
- Politiques fan-content de l'industrie du jeu (Wizards of the Coast et autres) : ce qu'elles
  autorisent et interdisent sur les outils de création de cartes et l'usage non commercial.
- Précédents documentés de retrait de projets de fans reproduisant l'apparence d'un jeu.
- DSA art. 16 : obligations opérationnelles précises de la page de signalement.

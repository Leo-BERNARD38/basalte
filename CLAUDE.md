# basalte

Socle technique pour landing pages éditables par leurs propriétaires.
Package npm `@leobernard/basalte`, installé depuis git par tag dans un dépôt
par site — dépôt public, jamais publié sur le registre npm.

**État :** les vingt phases sont faites — le socle rend, authentifie, édite,
publie, sert, se livre, s'outille, s'adapte à deux supports, encadre ses pages,
cadre ses images, joint son client, constate ce qu'un site contient, se publie
lui-même, porte les sections que la plupart des sites demandent, tient un
journal que le client alimente lui-même, laisse ses listes s'allonger sans
rendre son panel illisible, tient son panel au plancher qu'il exige de ses
blocs — vérifié, non plus annoncé —, porte une direction artistique qui lui
appartient sans bibliothèque d'interface, et habille enfin ses pages comme il
habille son panel : trois plans de couleur, un rythme et un axe communs à tous
ses blocs, et une landing complète pour le prouver — et son panel a la
sobriété d'un outil de développeur, des gris et un seul accent tiré d'une
graine, en clair et en sombre — et chacun règle, sur son appareil, le mode de
son panel — et son
aperçu n'est plus un témoin mais la surface de travail : on y clique la section
qu'on veut changer, tout le reste tient dans un volet qui ne montre qu'une
chose à la fois, et plus une phrase grise ne s'intercale sous un champ — et on
arrive dans le panel sur « Votre site », qui dit où en est le site et le geste
qui va avec, quatre destinations en tout. Un site
se crée, se met en
production et se monte de version en une commande chacune ; une version du
socle se publie à la fusion dans `main`, sur la note que la pull request porte. **Pourquoi** chaque choix a été fait est
dans `docs/decisions.md`, qui est la mémoire du projet ; ce que le socle garantit
et comment on le prouve est dans `docs/implementation.md`.

**À faire : tout le suivi vit dans les issues du dépôt**, et nulle part
ailleurs (D224). Roadmap au préfixe `L1 ·`, `annexe` pour ce qui est
indépendant, `bloque` pour ce qui attend une condition écrite en tête de corps.
La règle qui dit laquelle prendre — et le rappel de confronter l'issue au code
avant de commencer — est dans `docs/conventions.md`, et exécutable sous la skill
« suivant ». Un bloc écrit pour un client ne circule pas vers un autre : il se
recopie, et ce qui sert à plusieurs entre dans le socle (D147, D148).

**Sur un clone neuf :** `npm install && npm run setup`, puis `npm run verify` —
qui compile, typecheck, construit le site *et son panel*, teste, et vérifie
formatage et lockfile. Une session sur le web n'a rien à faire : le hook de
`.claude/` pose Node 24 et installe (D125).
**Pour voir le panel :** `npm run demo:dev` — construit `dist/` une fois, crée
le compte de démonstration s'il manque, et sert le site et son panel sur
`localhost:4321`. Sans clé d'email, le code à six chiffres s'affiche dans le
terminal. Tout se recharge ensuite à chaud depuis `src/` : blocs, panel,
feuilles et contenus (D190, D191). Seuls `site.config.ts` et l'intégration
elle-même demandent de relancer.

## Où lire quoi

`docs/README.md` est l'index. En résumé :

| Tu travailles sur… | Lis |
|---|---|
| n'importe quoi dans ce dépôt | `docs/conventions.md` |
| l'outillage, les versions, la CI | `docs/environnement.md` |
| un bloc, un schéma, du contenu | `docs/modele-contenu.md` |
| le panel, l'auth, les médias | `docs/panel.md` + `docs/securite.md` |
| le build, la mise en ligne | `docs/publication.md` |
| une montée de version | `docs/mise-a-jour.md` |
| ce qui reste à faire, et ce qui le ferait revenir | les issues du dépôt |
| ce que le socle garantit, et ce qui reste dehors | `docs/implementation.md` |
| ce que contient un dépôt client | `docs/depot-client.md` |
| les tokens, une maquette à implémenter | `docs/design.md` |
| le référencement, le cadrage des images | `docs/seo-performances.md` |
| la mise en ligne d'un site | `docs/mise-en-prod.md` |
| la publication d'une version du socle | `docs/mise-a-jour.md` |
| email, contact, analytics | `docs/services.md` |
| Docker, Caddy, sauvegardes | `docs/deploiement.md` |
| comprendre un choix passé | `docs/decisions.md` |

## Trois niveaux d'engagement

Tout ce qui est écrit dans `docs/` n'engage pas au même degré :

- **Invariant** — les douze règles absolues ci-dessous. Jamais contourné.
- **Décidé** — une décision numérotée de `docs/decisions.md`. On ne s'en écarte
  qu'en actant la décision inverse, avec sa raison.
- **Hypothèse** — signalée *en italique*. Un point de départ, pas une consigne :
  la phase concernée la confirme ou la remplace, et consigne ce qu'elle retient.

Le *comment* d'une phase se décide dans la phase, pas d'avance : une issue dit
**quoi**, jamais comment. Le format d'un cahier de phase est dans la skill
« phase ».

## Stack

| Usage | Techno |
|---|---|
| Tout le code | TypeScript |
| Rendu du site public | Astro, statique |
| Schémas de contenu | Zod, sous un DSL `f.*` |
| Panel d'édition | React 19 + compilateur React, dnd-kit ; composants maison, dans une direction sobre d'outil de développeur (D226) |
| Styles | CSS natif + custom properties |
| Auth, sessions, leads | SQLite, par `node:sqlite` |
| Traitement d'images | sharp |
| Audience | analyse des logs d'accès de Caddy, aucun script |
| Déploiement | Docker Compose + Caddy |
| Mots de passe | Argon2id, par `@node-rs/argon2` |
| Email | Brevo, derrière une interface agnostique |

Pas de Tailwind. Pas de framework CSS. Pas de bibliothèque de composants.
Pas d'ORM.

Versions épinglées à l'exact, et les deux qui ne sont volontairement pas les
dernières : `docs/environnement.md`. Le compilateur React est actif dès le
départ — pas de mémoïsation écrite à la main.

## Structure

```
src/
├── site/           site.config.ts : chargement, langues, tokens → CSS,
│                   polices, capacités déclarées
├── fields/         DSL f.* → schéma Zod + description d'interface
├── content/        format de page, lecture, validation, messages français
├── media/          ingestion sharp, manifeste, résolution, emplois ;
│                   documents PDF, seule exception à l'invariant 3
├── blocks/         blocs de référence
│   └── <nom>/      schema.ts + <Nom>.astro, plus <Nom>.desktop.astro
│                   quand le bloc porte une variante bureau
├── chrome/         en-tête et pied de page : deux emplacements bâtis comme
│   └── <nom>/      des blocs, qu'un dépôt client remplace dossier pour dossier
├── astro/          intégration : routes du site, du panel, aperçu, API ;
│                   base.css, le plancher commun et le bouton, tenus par lint
├── admin/          panel : island React unique
│   ├── tokens.ts   les valeurs du système, dans un module sans import
│   ├── scheme.ts   l'accent tiré d'une graine, clair et sombre
│   ├── appearance.ts le mode choisi par appareil (D208)
│   ├── panel.css   les mêmes en variables --panel-*, et l'ordre des feuilles
│   ├── styles/     le dessin, une feuille par domaine (D226)
│   ├── standing.ts où en est le site : une phrase, un geste (D231)
│   ├── bridge.ts   ce que le panel et son aperçu se disent (D219)
│   ├── ui/         les composants du panel, et ses icônes au trait
│   ├── fonts/      Inter, auto-hébergée (D226)
│   ├── Help.tsx    ce que chaque écran explique, sous son « ? »
│   └── fields/     un composant par type de champ, une table d'aiguillage
├── server/         auth, sessions, journal, email, contenu, médias, git ;
│                   webhook.ts, le second canal qui prévient d'un message
│   └── email/      interface EmailProvider, brevo · console · memory ;
│                   dns.ts, ce qu'il faut publier pour qu'un email arrive
├── render/         les deux supports : la règle d'aiguillage, le préfixe du
│                   rendu bureau, et le contrat que les deux rendus tiennent
├── publish/        mise en ligne d'un site : versions, bascule, build, distant, file ;
│                   pending.ts, ce qui attend d’y partir, lu dans git (D236)
├── release/        publication du socle lui-même : le tag est la publication
├── client/         ce que contient un dépôt client : fichiers générés,
│                   paquet Claude Code, dépôt distant, montée de version
├── deploy/         la machine : runner SSH, provisionnement, sondes de doctor
├── journal/        les billets : ce qu'ils portent, leur lecture, leur
│                   compilation en page, leur flux ; post/, le gabarit qu'un
│                   dépôt client remplace comme il remplace un chrome
├── migrations/     transformations de format de contenu, en liste ordonnée
├── seo/            carte de partage, JSON-LD, sitemap, robots, redirections ;
│                   les faits de l'entreprise et leurs champs ; findable.ts,
│                   ce qui fait qu'une page est trouvée et que rien ne se répète
└── cli/            init, check, inventory, content, lint, update, deploy,
                    doctor, migrate, admin:login, update-all
notes/              une note de version par tag, livrée dans le paquet
examples/demo/      la landing de Basalte : démonstration et banc de test
scripts/            outillage du dépôt — jamais livré, jamais importé
.githooks/          pré-commit et pré-push
.github/            les formulaires d’issue, le gabarit de pull request, la CI,
                    la synchronisation des labels et le contrôle « une PR
                    référence son issue » (D224)
.claude/            l'amorçage d'une session sur le web (D125), et les skills
    skills/         de ce dépôt : « suivant » choisit la prochaine issue et la
                    confronte au code, « phase » écrit ou clôt le cahier d'une
                    phase dans son issue, « consigner » range ce qui vient
                    d'être fait et retire ce qui n'apprend plus rien,
                    « reutiliser » relit une diff pour y trouver ce qui
                    existait déjà. Rien à voir avec le paquet d'un dépôt
                    client, que src/client/ génère
docs/
```

Un `*.fixture.ts` est un banc d'essai : `tsconfig.build.json` l'écarte du
paquet au même titre qu'un test.

## Conventions

Détail dans `docs/conventions.md`. L'essentiel :

- **Chercher avant d'écrire.** `basalte inventory` liste tout ce qui est
  réutilisable, généré depuis le code. Écrire une variante locale d'une
  fonction existante est un défaut, même si elle marche.
- **Pas de `utils.ts`, pas de `helpers/`.** Un helper vit dans le dossier de
  son domaine. Un fourre-tout est là où la duplication s'accumule.
- **Un bloc ne valide rien à la main.** Une vérification manquante s'ajoute à
  `f.*`.
- **Ce qu'un site fait se lit, jamais ne bifurque.** Un réglage vit dans
  `capabilities` de `site.config.ts` et se lit au moment où le comportement se
  joue (D98). Un `--profile` ne change que ce qui est *écrit* au premier jour —
  jamais ce que le socle exécute.
- **Aucune valeur de style en dur dans un bloc.** Couleurs, espacements et
  typographies passent par un token — `docs/design.md`. Un besoin non couvert
  est un token à ajouter, jamais un `padding: 27px` isolé. `basalte lint` le
  refuse, à l'endroit fautif : la règle n'est plus une phrase à retenir. Une
  valeur qui varie avec l'écran se compose de **deux tokens dans un `clamp`**,
  jamais d'une media query par bloc (D184) ; le plan d'une section — fond,
  retrait, ou inversé — vient de son **type**, jamais d'un champ (D185) ; et le
  bouton vit une seule fois, dans `src/astro/base.css`, que `lint` contrôle
  comme un bloc (D186) ; le caractère d'un titre — graisse, approche,
  interlignage, alignement — est un token lui aussi (D228), un site ajoute
  ses propres noms dans les familles du socle et `lint` refuse un token cité
  que personne ne déclare (D229), et il sert ses polices lui-même depuis
  `public/fonts/` (D230). Le panel a sa propre couche de tokens,
  `src/admin/tokens.ts` (D95), contrôlée par le même `lint` (D164), et elle
  a la sobriété d'un outil de développeur (D226) : des gris neutres, un filet
  d'un pixel sur chaque plan et l'ombre pour ce qui flotte, l'encre pleine
  pour l'action qui fait, et un seul accent, rare, tiré de la graine d'un site
  (D195), dans les deux modes (D197) ; le libellé d'un champ se tient
  au-dessus du contrôle, jamais dedans (D203), et le mode qu'un client choisit
  sur son appareil se pose sur `<html>` avant toute feuille (D208). Ce qui s'affiche devant un client vouvoie (D165), et ce
  qui explique attend qu'on le demande, sous le « ? » de la barre (D169).
- **Un commentaire décrit ce qui existe, jamais comment on y est arrivé.**
  Pas de `// fix :`, pas de `// on utilise X plutôt que Y`, pas de
  `// amélioration :`, pas de `TODO`. Le pourquoi d'un choix va dans
  `docs/decisions.md`.
- **Anglais dans le code**, français dès qu'une chaîne s'affiche.
- **Un `.tsx` s'importe avec le suffixe `.js`**, jamais `.jsx` : c'est le nom du
  fichier compilé, et c'est lui que le paquet installé résout.
- **Apostrophe typographique** dans les chaînes et commentaires français : les
  chaînes sont délimitées par des apostrophes droites, la variante
  typographique n'a jamais à être échappée.

## Règles absolues

Ces invariants portent la sécurité et les performances. Les enfreindre donne un
projet qui fonctionne et une garantie détruite — c'est ce qui les rend
dangereuses. Raisons détaillées dans `docs/securite.md`.

1. **Jamais de HTML libre dans le contenu.** Texte échappé au rendu. Pour du
   gras et des liens : Markdown restreint assaini au build.
2. **SVG refusé au téléversement.**
3. **L'image stockée n'est jamais celle reçue** — ré-encodage sharp
   systématique, EXIF supprimé, nom dérivé de l'empreinte, type vérifié sur les
   octets réels.
4. **Aucun `^` dans les dépendances.** `npm ci` au déploiement.
5. **Le site public n'embarque aucun JavaScript par défaut.** Interactivité
   opt-in, bloc par bloc.
6. **Le panel est une island React unique**, montée en `client:only="react"`.
7. **Un bloc = un dossier, deux fichiers** — plus, au choix, sa variante
   bureau. Aucun registre central à éditer. Le chrome suit la même forme, à la
   règle de doublon près (D109).
8. **Aucun code du socle copié dans un dépôt client.**
9. **Les langues sont imbriquées dans les champs**, jamais un fichier par langue.
10. **`id` de bloc stable**, jamais l'index de position.
11. **Le build ne remplace jamais le site en place.**
12. **Le mot de passe initial ne transite jamais par email** — l'email porte
    déjà le second facteur.

## Commandes

| Commande | Effet |
|---|---|
| `basalte init <nom> [--profile <nom>]` | génère un dépôt client complet |
| `basalte check [--build]` | valide contenus contre schémas, construit sous `--build` |
| `basalte lint` | vérifie les conventions du code : blocs, styles, schémas |
| `basalte inventory [--json\|--agent]` | liste blocs et champs, ou régénère `.claude/basalte.md` |
| `basalte content [--json]` | relève ce qu'un site contient : pages, sections, langues, médias |
| `basalte update [--dry-run] [--json]` | monte un site de version, ou annule tout |
| `basalte deploy --host <ip> [--dry-run]` | provisionne le VPS, ou le met à jour |
| `basalte doctor [--host <ip>] [--no-email]` | prouve que la configuration fonctionne |
| `basalte migrate [--dry-run]` | applique les migrations de format |
| `basalte admin:login --user <email> [--create] [--origin <url>]` | lien de connexion de secours (SSH), et création du compte |
| `basalte update-all <liste>` | monte de version une liste de sites |
| `basalte release <rang\|X.Y.Z>` | publie une version du socle, ou n'a rien publié |
| `basalte release --pending` | publie la version que la note en attente annonce : la CI la joue à chaque arrivée dans `main` (D240) ; `--check` le dit sans publier |

`basalte check` s'exécute à l'enregistrement dans le panel, avant chaque build
et en pré-commit d'un dépôt client ; les hooks de ce dépôt-ci sont ceux de
`docs/environnement.md`. Il valide des contenus contre des schémas — ce n'est
pas un test d'intégration : l'auth, les images et la bascule ont leurs propres
tests (`docs/implementation.md`). Il regarde aussi le site comme un tout, et la
ligne entre ce qu'il refuse et ce dont il avertit est dans
`docs/seo-performances.md` : refuse ce que le client peut corriger à l'instant
où il le crée, avertit de ce qui demande de regarder les autres pages.

`basalte inventory` dit ce qui est **disponible** pour écrire, `basalte content`
ce qui est **écrit**. Ni l'un ni l'autre ne se lance depuis la racine du socle :
`dist/blocks` et `src/blocks` y donnent deux fois chaque bloc, et le scan
refuse. C'est depuis `examples/demo` ou un dépôt client qu'ils tournent.

## Pièges connus

- Astro n'optimise que les images **importées** dans le code, pas celles
  désignées par une chaîne venue d'un JSON. Le socle ne s'y branche pas : il
  produit les largeurs à l'ingestion et le build recopie `public/` (D40).
- **La collecte des styles d'Astro ne traverse pas un module virtuel.** Un bloc
  importé depuis un module purement virtuel perd son CSS, sans erreur ni
  avertissement. Le module que le rendu consomme est donc un vrai fichier,
  écrit dans le dossier de génération (D45).
- Le code email d'authentification doit être lié à la tentative de connexion en
  cours, pas au seul compte, sinon il est rejouable ailleurs.
- Les emails d'auth empruntent un canal distinct de ceux du formulaire de
  contact.
- **Un `const enum` ambiant est inaccessible sous `verbatimModuleSyntax`.** Les
  liaisons napi en déclarent (`@node-rs/argon2` expose `Algorithm` ainsi) :
  lire un de leurs membres échoue au typecheck. La valeur numérique passe, sous
  une constante nommée.
- Installer depuis git installe du TypeScript non compilé : le package porte un
  script `prepare` qui le compile. Node refuse d'effacer les types sous
  `node_modules`, donc rien de ce que Node charge ne peut rester en `.ts`.
- Installer une dépendance git déclenche un `npm install` complet dans le clone
  temporaire, **chez le client**, dès qu'une clé parmi `prepare`, `postinstall`,
  `preinstall`, `install`, `prepack`, `build` ou le champ `workspaces` existe.
  `--omit=dev` n'y change rien, `--ignore-scripts` casse l'installation en
  silence. Détail et vérification dans `docs/environnement.md`.
- **git répond pour le dépôt le plus proche au-dessus.** Commiter, rebaser ou
  pousser depuis un dossier logé dans un autre dépôt agit sur ce dépôt-là. Toute
  opération git du panel est donc gardée par `isRepositoryRoot` (D62, D74).
- **Le build d'une mise en ligne n'écrit jamais dans `dist/`** : le panel
  construit y vit, et c'est lui que le processus exécute. Sa sortie va
  directement dans le dossier de la version (D68).
- **Le panel range ses fichiers dans `_panel/`, le site public dans `_astro/`**
  (D85). Le proxy sert le site depuis le disque et le panel depuis
  l'application : un dossier commun fait chercher l'island du panel parmi les
  fichiers du site — une page vide, sans la moindre erreur côté serveur.
- **Un `default` de Zod 4 n’est pas retraversé, un `prefault` l’est.** Le
  premier rend sa valeur telle quelle : une clé absente échappait donc à sa
  propre borne, et `required` ne valait que pour une clé présente ; un groupe
  absent rendait `{}` plutôt que ses champs remplis, et le composant du bloc
  plantait sur `props.labels.name`. Tout `src/fields/schema.ts` est en
  `prefault`.
- **`Number(null)` vaut zéro, pas `NaN`.** Un en-tête absent lu par
  `headers.get` puis converti passe donc toutes les bornes hautes : une garde
  de taille écrite ainsi ne garde rien. L'absence se teste pour elle-même
  (`withinLength`, dans `src/server/http.ts`).
- **Le bloc `contact` n'importe rien de `src/server/`.** Les trois identifiants
  de réponse y sont écrits en clair et un test les compare à `MARKERS` :
  importer le module du serveur entraînerait `node:sqlite` dans le build du site
  public, qui n'en a que faire.
- **Une valeur lue seulement dans un `return` de frontmatter `.astro` est vue
  comme inutilisée** par `astro check`. La lire aussi dans la condition qui
  précède le `return` suffit — ce qui pousse la logique hors du template, où
  elle se teste (`src/astro/preview.ts`).
- **`import.meta.url` ne désigne plus le fichier d'origine une fois le serveur
  du panel groupé.** Rien qui doive localiser un dossier du paquet à
  l'exécution ne peut s'y fier : le registre de blocs est embarqué dans le
  module généré (D56).
- **`@vitejs/plugin-react` exclut `node_modules` de Babel par défaut**, et le
  panel y vit une fois installé. Sans réglage, le compilateur React ne verrait
  jamais le seul React du projet.
- Le panel écrit dans `content/` et `public/media/`, et **ne commite que si la
  racine du site est la racine d'un dépôt git** : le site de démonstration, logé
  dans le dépôt du socle, ne doit pas y écrire d'historique.
- **Le contexte du panel ne s'ouvre qu'à la première requête**, et c'est là que
  démarrent la purge et la publication au démarrage. Une middleware l'ouvre pour
  toute requête : sans elle, seules quelques routes le faisaient, et une machine
  fraîchement démarrée servait `/admin` sans rien lancer (D88). La publication,
  elle, ne part pas sous `astro dev` — aucune version n'y est jamais servie, et
  la règle y lancerait un build de production à chaque page ouverte. Le module
  généré porte le drapeau `dev` qui le dit.
- **Un chemin Caddy est exact tant qu'il ne porte pas d'étoile.** `/admin/*` ne
  couvre pas `/admin` : le Caddyfile généré achemine les deux, faute de quoi
  l'adresse que le client tape tombe sur le serveur de fichiers, sans la moindre
  trace côté application. Le tri des directives est du même ordre — Caddy place
  `reverse_proxy` avant `file_server`, et seul un bloc `route` rend leur ordre
  écrit.
- **Une migration de format doit vivre sous `src/`.** `tsconfig.build.json` ne
  compile que `src/`, et Node refuse d'effacer les types sous `node_modules` :
  ailleurs, elle n'arriverait jamais exécutable chez le client (D87).
- **`commit` est un mot réservé de SQLite** : la colonne qui porte le commit
  d'une mise en ligne s'appelle `commit_sha`.
- **Un manifeste de `content/` n'est pas une page.** `media.json` et
  `documents.json` y vivent parce qu'ils sont versionnés et fusionnés comme les
  pages, mais `readContent` les écarte : en oublier un le rend page, et
  `basalte check` échoue sur un `$format` absent.
- **Un PDF n'est jamais ré-encodé.** C'est la seule exception à l'invariant 3,
  et elle ne tient qu'à ses six conditions (`docs/securite.md`) : capacité
  déclarée, octets réels vérifiés, nom d'empreinte, servi en pièce jointe,
  jamais incrusté, rangé hors du chemin des images.
- **Le rendu mobile est le composant du bloc, le bureau une variante.** Un
  `<Nom>.desktop.astro` reçoit les mêmes props et ne doit rien montrer que le
  mobile ne montre pas : Google indexe au robot smartphone, et `checkRenders`
  compare les deux HTML après chaque build. Il avertit, il ne bloque pas (D108).
- **Les deux rendus sortent d'un seul build**, rangés dans la même version : le
  bureau sous `_desktop/`, à côté de `_astro/` et de `_panel/` (D85). Le préfixe
  ne sort jamais du disque — les pages y portent les URL publiques, et Caddy y
  achemine par réécriture interne.
- **Une directive `handle` de Caddy n'accepte qu'un seul motif**, et aucun bloc
  ne s'ouvre en fin de ligne. Deux chemins passent par un matcher nommé. Se
  tromper fait échouer l'adaptation du fichier *entier* : Caddy ne sert alors
  plus une seule requête, et rien dans le dépôt ne le dit. `caddy validate` le
  dit, et un test de forme en tient la trace.
- **Une middleware Astro ne reçoit pas les en-têtes d'une route pré-rendue.**
  Aiguiller les deux rendus sous `astro dev` par là aurait servi le bureau à
  tout le monde, en silence. En développement, `/_desktop/` s'atteint en direct.
- **Une page du panel annonce sa propre CSP, et chaque script intégré y est
  nommé par son empreinte** (`src/astro/policy.ts`, D237). Le `?` devant deux
  en-têtes du `Caddyfile` est ce qui la laisse passer : sans lui, `/admin` est
  une page blanche, et rien ne le montre en développement, où aucun proxy ne
  pose d'en-tête.
- **Astro ne croit un nom d'hôte que s'il est déclaré** (`allowedDomains`,
  D238). Sans le domaine du site, `request.url` dit `localhost` derrière Caddy,
  et `guardOrigin` refuse toute écriture — en production seulement.
- **Le chrome se remplace, un bloc jamais.** Deux blocs de même nom sont une
  erreur ; deux chromes de même nom sont un remplacement, le site l'emportant
  sur le socle (D109). C'est le seul endroit du dépôt où `findBlocks` s'emploie
  en mode `replace`.
- **`content/chrome.json` est un manifeste, pas une page** (D110). L'oublier
  dans `MANIFESTS` de `src/content/read.ts` en ferait une route, et l'erreur
  qui suit parle d'un « type de section inconnu » — jamais du fichier fautif.
- **Un `<details>` déplié par media query demande deux règles.** Les moteurs
  anciens masquent le contenu replié par `display`, les récents par
  `content-visibility` sur `::details-content`, que `display` ne défait plus.
  N'écrire que la première donne un menu qui s'ouvre dans un navigateur et
  reste vide dans l'autre, sans la moindre erreur.
- **Une fenêtre du panel ne se démonte pas.** `MediaPicker` et `DocumentPicker`
  sont rendus en permanence, seul leur `opened` change : l’initialisation d’un
  `useState` n’y rejoue donc jamais, et le sélecteur ouvert depuis un second
  champ proposait l’image choisie pour le premier. La remise à zéro se fait au
  rendu, sur le passage de `opened`.
- **`pageOfPost` reporte le masque du billet sur sa section.** Une page compilée
  n’a qu’un emplacement : masqué, il ne reste rien de visible. L’aperçu doit
  donc démasquer (D168), faute de quoi relire un brouillon montre un en-tête et
  un pied séparés par du vide.
- **Le panel vit dans un navigateur.** Un module de `src/server/` importé pour
  une valeur — fût-ce une constante — y entraîne `node:path` et `node:fs`, et
  le build du panel échoue loin de la cause : le message nomme un paquet
  WebAssembly, à quatre sauts du fichier fautif. Ce que les deux côtés partagent
  vit dans un module pur : `src/chrome/define.ts`, `src/content/naming.ts`,
  `src/render/supports.ts`. `src/admin/island.test.ts` tient la règle, et nomme
  la chaîne quand elle casse.
- **Une fonction ne survit pas au JSON du registre.** Les descripteurs de blocs
  sont sérialisés dans le module généré (D56) : ce qu'un bloc déclare de
  *comportement* — le `structured` du JSON-LD — y arrive par un import du
  `schema`, à côté de celui du composant, jamais par le registre.
- **Astro n'écrit pas la page 404 au même endroit selon la route.** `/404` sort
  en `404.html`, à plat ; `/_desktop/404` suit la règle des dossiers. Le
  `Caddyfile` nomme donc deux chemins de formes différentes.
- **Une page de redirection n'est pas une page** : ni titre principal, ni
  contenu. Les contrôles qui parcourent le HTML produit l'écartent sur sa balise
  de rafraîchissement, faute de quoi `checkHeadings` la signale comme une page
  sans `h1`.
- **Ce n'est pas SPF qui authentifie un email de Brevo, c'est DKIM.** Brevo
  expédie sous son propre domaine d'enveloppe : le SPF du client n'est jamais
  aligné, et sa documentation dit de ne pas ajouter d'`include` pour lui. Une
  sonde qui refuserait un domaine sans SPF bloquerait donc des sites corrects.
  C'est la signature qui refuse, SPF et DMARC qui avertissent (D129). Le
  sélecteur DKIM dépend du compte : il se déclare, il ne se devine pas.
- **Les deux canaux de notification sont indépendants, et la ligne dit leur
  somme.** `delivery` vaut `sent` dès qu'un canal a confirmé, `failed` quand
  tous ceux qui ont été tentés ont échoué, `skipped` quand il n'y avait personne
  à prévenir. Confondre les deux derniers fait afficher « non transmis » sur
  chaque message d'un site qui a choisi le silence.
- **Un média peut en avoir un autre pour origine.** Le panel ne recadre plus
  (D178), mais un site monté de version porte peut-être des recadrages faits
  avant : `withLineage` continue de compter l'emploi d'un dérivé au crédit de
  son originale, et c'est ce qui empêche d'effacer celle dont un dérivé est en
  ligne.
- **La configuration d'Astro ne peut pas importer les sources du socle.** Elle
  est lue par un chargeur de modules que Vite referme avant que les hooks ne
  s'exécutent : tout `import()` fait ensuite depuis un module chargé par lui
  échoue sur « module runner has been closed ». C'est pourquoi la démo importe
  l'intégration compilée, et que c'est elle qui, sous `astro dev`, s'efface
  devant `src/astro/index.ts` chargé nativement par Node — avec un hook de
  résolution qui prend `x.ts` quand `x.js` n'existe pas (D190).
- **Sous `astro dev`, Vite réévalue `src/astro/server.ts` à chaque bloc ou
  contenu modifié**, parce que le module généré est dans son graphe. Ce qui
  n'a de sens qu'une fois par processus — la base, le minuteur de purge, la
  file de mise en ligne — vit sur `globalThis`, par dépôt ; sans cela chaque
  rechargement rouvrait la base et posait un minuteur de plus.
- **Un emploi de média se compte sur un périmètre, jamais sur les seules pages.**
  Le logo de l'en-tête, la fiche de l'entreprise et la couverture d'un billet
  citent des images que `content/*.json` ne porte pas : compter depuis les
  pages seules laissait le panel supprimer un logo en ligne, et le build
  suivant échouait. Le panel et la CLI composent leur périmètre par
  `usageScope` (`src/media/usage.ts`), qui sait ce que chacun peut oublier.
- **Un billet n'est pas une page, et il ne faut surtout pas lui en faire une.**
  `pageOfPost` le compile en `Page` juste avant le rendu : c'est ce qui lui donne
  gratuitement le sitemap, les `hreflang`, la carte de partage, le plan de titres,
  l'aperçu et les deux rendus. Écrire une route ou un gabarit d'enveloppe à part
  redoublerait neuf mécaniques, qui divergeraient une par une (D152).
- **Le gabarit du billet ne doit jamais entrer dans `payload.library`.** C'est
  pourquoi il est parcouru comme le chrome, en mode `replace`, et non comme un
  bloc : un bloc de la bibliothèque s'ajoute à une page, et « billet » n'a aucun
  sens au milieu d'un accueil.
- **`journal` veut dire deux choses dans ce dépôt.** `src/server/journal.ts` est
  le journal de **connexion** ; les billets sont dans `src/journal/` et leur côté
  serveur dans `src/server/posts.ts`, à côté de `pages.ts`.
- **Un billet masqué n'a d'adresse dans aucune langue**, là où une page masquée
  garde la sienne : `getStaticPaths` filtre les billets par `visibleIn`. Sans ce
  filtre, un brouillon serait servi publiquement, en page vide.
- **Un brouillon se valide sans ses bornes basses** (`withoutMinimums`). L'oublier
  rend impossible la création d'un billet : ses champs requis sont vides à la
  seconde où il naît.
- **Une couleur du panel s'écrit une fois, en `light-dark()`, et la graine d'un
  site passe par `:root[data-seed]`.** C'est `color-scheme` qui choisit le
  mode : forcer le sombre, c'est poser `color-scheme: dark` sur `<html>`, et
  une couleur écrite hors de `light-dark()` ne suivrait pas. La feuille
  inline qu'`admin.astro` émet pour une graine porte
  l'attribut exprès : l'ordre des feuilles dans `<head>` diffère entre `astro
  dev` et le build, et une spécificité plus haute gagne dans les deux (D199).
- **Une media query ne lit pas un token.** Les trois classes de fenêtre du
  panel — 600, 840, 1 200 et 1 320 pixels — sont écrites en clair dans ses
  feuilles,
  et `lint` les tolère parce qu'elles sont dans une condition, pas dans une
  règle.
- **Un composant nommé `Symbol` casse React.** Le runtime JSX lit
  `Symbol.for` dans la portée du module : un export du même nom le masque, et
  l'erreur nomme le premier écran rendu, jamais le module fautif.
- **Le shell distant reçoit un script entier en un seul mot.** `deploy` le
  passe en argument de `sh -c`, échappé, et garde l'entrée standard libre : c'est
  par elle que le `.env` traverse, sans jamais devenir un fichier temporaire.
- **Un menu qui défile tasse ses lignes.** `.basalte-menu` est une colonne
  flex à `overflow-y: auto` : ses enfants gardent `flex-shrink: 1`, et une
  ligne dont la hauteur minimale est écrite se tasse sur la suivante, sans la
  moindre erreur. `.basalte-menu > * { flex-shrink: 0 }` le tient.
- **L'aperçu bureau est réduit par `transform: scale`, pas redimensionné**
  (D213). Le cadre se pose à `--panel-width-desktop`, et sa hauteur vaut
  `100cqh / échelle` : c'est ce qui fait qu'une fois réduit il remplit
  exactement sa fenêtre. Toucher la largeur sans la hauteur laisse un vide en
  bas du cadre, sans erreur ; et la fenêtre qui le porte doit garder
  `container-type: size`, faute de quoi `cqh` vaut zéro et le cadre disparaît.
- **La barre d'application passe au-dessus du volet.** Le menu des pages s'ouvre
  depuis elle et retombe sur l'écran : sous le `z-index` du volet devenu tiroir,
  il s'ouvrait derrière lui, sans erreur.
- **La démonstration n'est pas la racine d'un dépôt**, donc `pending` y vaut
  toujours `unknown` : « à jour » et « en attente » ne s'y voient jamais. Pour
  regarder ces états, il faut une copie du site dans son propre dépôt git,
  servie par `BASALTE_MODE=panel astro build`.
- **Une ligne de liste posée à côté d'un bouton a besoin de `min-width: 0`.**
  `.basalte-row` porte `width: 100%` : sans cette borne, elle refuse de
  descendre sous la largeur de son texte et pousse le bouton hors de la
  colonne — c'est ce qui coupait « Retirer » dans un volet de 400 pixels.
- **Le volet d'édition ne se démonte pas quand il devient une couche.** Sous
  1 320 pixels, `.basalte-inspector` devient un tiroir au bord de fin de son
  écran — `position: absolute; inset: 0 0 0 auto; width: min(100%,
  var(--panel-width-aside))` —, jamais en `position: fixed` : une couche posée sur la fenêtre
  couvrirait la barre d'application, où l'action de l'écran vit à la même place
  partout (D214, D232). C'est aussi pourquoi ce n'est pas une
  `Modal` — elle démonte ce qu'elle contient, ce qui imposerait deux arbres
  React et une lecture de la largeur en état.

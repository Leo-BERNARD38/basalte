# Conventions de code

Ces règles ont une raison précise. Ce dépôt est écrit en grande partie avec
Claude Code, et le défaut le plus coûteux d'un agent n'est pas l'erreur — elle
se voit — mais la **duplication discrète** : une variante locale d'une fonction
qui existe déjà, qui marche, et que personne ne remarquera avant six mois.

Tout ce qui suit sert à rendre la réutilisation plus facile que la réécriture.

## Ce qui est vérifié, et ce qui ne l'est pas

`basalte lint` refuse ce que les règles ci-dessous interdisent, à l'endroit
fautif. Il tourne dans `npm run verify`, et en pré-commit d'un dépôt client à
côté de `check` — jamais à l'enregistrement d'un client dans le panel, qui
commite en `--no-verify` (D17) : un défaut de style ne doit pas empêcher
quelqu'un de corriger un texte.

| Règle | Ce qui est refusé |
|---|---|
| aucune valeur de style en dur | une couleur, un espacement, une taille, une police ou un rayon écrits en clair dans le `<style>` d'un bloc — ou dans une feuille du panel (`src/admin/panel.css` et `src/admin/styles/`), sur sa couche de tokens (D164) |
| un token cité existe | un `var(--…)` que ni le socle ni `site.config.ts` ne déclare, et que le fichier ne pose pas lui-même (D229) ; une police déclarée dont le fichier manque (D230) |
| un bloc ne valide rien à la main | un `.refine()`, un `throw`, un import de Zod dans un `schema.ts` de bloc |
| pas de fourre-tout | un fichier ou un dossier nommé `utils`, `helpers`, `common`, `misc`, `shared`, `divers` |
| le plancher du design | une paire de tokens dont le contraste tombe sous 4,5:1 — côté site, et côté panel sur les paires qu'il superpose vraiment |

Les deux systèmes de tokens sont contrôlés par le même code, sur des périmètres
différents : celui du site vit dans le `<style>` d'un bloc et nomme ses familles
sans préfixe, celui du panel occupe une feuille entière et préfixe les siennes
(D65). Un système ne porte pas forcément toutes les familles — le panel ne
contrôle pas la police, qu'un `@font-face` nomme forcément en clair —, et une
propriété d'une famille absente échappe au contrôle. Le contraste du panel se
mesure sur ses deux schémas, clair et sombre, et sur l'accent que la graine
d'un site lui donne (D195, D226).

Deux choses sont **signalées sans être refusées**, pour la même raison :
aucune machine ne peut décider à la place de l'auteur si elles sont méritées.

- Un `<script>` dans un bloc : l'interactivité est opt-in bloc par bloc
  (invariant 5).
- Une **borne haute sur un `f.list`** qu'aucun commentaire ne justifie : elle ne
  se pose que si la mise en page casse sans elle (D160), et la phrase qui le dit
  s'écrit au-dessus de la borne. Une borne sur un texte n'est pas concernée.

Ce qui n'est **pas** vérifié reste à la relecture : qu'un bloc soit lisible à
375 px, que le focus clavier soit visible, que le texte alternatif dise quelque
chose, que le panel tienne sur un portable. Une règle qu'un contrôle ne sait pas juger n'est pas affaiblie par son
absence ici — elle est simplement encore à la charge de celui qui écrit.

Trois exceptions sont dans le contrôle lui-même, parce qu'aucun token ne les
porte : une condition de `@media`, qu'aucune variable CSS ne sait lire ; une
largeur qui n'est pas une largeur de contenu — un chevron dessiné, le piège
d'un pot de miel ; et zéro, les pourcentages et les proportions.

## Chercher avant d'écrire

```bash
basalte inventory
```

Sort la liste de ce qu'un dépôt client réutilise — les types de champs `f.*` et
les blocs disponibles, avec leur signature, **générée depuis le code**. Un
inventaire écrit à la main est faux en deux semaines ; celui-ci ne peut pas
l'être.

Les composants du panel n'y figurent pas, et n'y figureront pas : aucun dépôt
client n'en écrit (invariant 8), et la seule extension qui compte — un type de
champ — se déclare déjà dans `f.*`. La liste sert celui qui écrit un bloc, pas
celui qui écrit le socle.

La règle est stricte :

> Avant d'écrire une fonction, la chercher dans l'inventaire. Si une fonction
> proche existe, l'étendre. Écrire une variante locale est un défaut, même
> lorsqu'elle fonctionne.

## Pas de fourre-tout

Pas de `utils.ts`, pas de dossier `helpers/`, pas de `common/`. Un helper vit
dans le dossier de son domaine : `src/fields/`, `src/server/`, `src/seo/`.

Un fourre-tout est un endroit que personne ne lit et où tout le monde ajoute.
C'est mécaniquement là que la duplication s'accumule.

`scripts/`, à la racine, n'est pas une exception : il ne contient pas de code
partagé mais des exécutables autonomes appelés par un script npm, qui ne
s'appellent pas entre eux et que rien de `src/` n'importe.

## Formatage

Prettier s'en charge — `npm run format`, vérifié en pré-commit et en CI. Ne
discute pas d'une mise en forme : lance la commande. La documentation en est
exclue, elle est calibrée à la main (`environnement.md`).

## Un bloc ne valide rien à la main

Toute contrainte sur un contenu passe par `f.*`. Si une vérification manque, on
l'ajoute au DSL — on ne l'écrit pas dans le bloc.

C'est le DSL qui empêche la dispersion, à la seule condition qu'il reste plus
court de l'étendre que de le contourner.

## Commentaires

> Un commentaire décrit **ce qui existe**. Jamais comment on y est arrivé.

Interdits — ils parlent du passé :

```ts
// fix : corrige le bug de la langue par défaut
// on utilise X plutôt que Y, c'était trop lent
// amélioration : gère maintenant aussi les groupes
```

Attendus — ils parlent du présent, et seulement là où le code ne se suffit
pas :

```ts
// Table des médias pour l'optimisation Astro.
// Astro n'optimise que les images importées ; d'où le glob.
```

Le test, six mois plus tard, sans souvenir du contexte : *est-ce que cette
ligne m'apprend quelque chose sur le code tel qu'il est ?* Sinon, elle saute.

Le « pourquoi » d'un choix a un endroit à lui : `decisions.md`. La règle des
commentaires n'est tenable que grâce à ce fichier.

Pas de `TODO` dans le code : ce qui reste à faire va **dans une issue**, pas
dans un fichier source où il vieillira sans être vu — ni dans un fichier de
suivi, où il vieillira sans que personne le sache (D224).

## Le suivi vit dans les issues

Rien de ce qui reste à faire n'est écrit dans un fichier de ce dépôt. Un fichier
de suivi n'a pas d'état : rien ne force à le tenir, rien ne signale qu'il est
périmé, il diverge en silence — et il l'a fait ici en un jour (D224).

Trois familles, et rien d'autre :

| Famille | On la reconnaît à | Ce que c'est |
|---|---|---|
| **Roadmap** | préfixe de titre `L1 ·`, `L2 ·`… (et `L1.1 ·` pour les étapes) + un label de chantier | ordonnée, séquencée par pré-requis |
| **Annexe** | label `annexe` | indépendant, faisable n'importe quand |
| **Bloqué** | label `bloque` | une condition n'est pas remplie — elle est écrite en tête de corps |

Un défaut courant ne porte **aucune** des trois : il se traite tout de suite. Un
label `decision-porteur` se superpose : l'arbitrage n'appartient qu'au porteur.

Une condition de `bloque` passe trois épreuves — **observable**, **pas encore
vraie**, **sans réponse déjà écrite dans une décision** (D225). Une seule ratée
et l'issue n'est pas différée : elle est enterrée, ou elle est un doublon. Les
exemples sont sous la skill « consigner ».

Le préfixe de titre est obligatoire pour la roadmap, parce que le numéro d'issue
ne peut pas porter l'ordre : il est attribué à l'arrivée, et **partagé avec les
pull requests**.

**« En cours » = issue assignée.** C'est le seul signal d'état nécessaire.

### Choisir la prochaine

Dans cet ordre, on s'arrête au premier qui rend quelque chose :

1. un défaut non bloqué ;
2. le plus petit `L<n>` dont les pré-requis sont fermés ;
3. une annexe, si le temps est court ;
4. **jamais** un `bloque` tant que sa condition n'est pas tombée.

Puis, avant d'écrire une ligne : **confronte l'issue au code.** Elle est datée du
jour où elle a été écrite, et rien ne l'immunise contre ce qui a tué le fichier
qu'elle remplace. Un constat démenti ne devient rien — pas de contournement, pas
de ligne : son démenti va dans le corps de la pull request.

La même règle est exécutable, sous la skill « suivant ».

## Signaux de taille

Aucun n'est un refus. Chacun déclenche une question. *Hypothèse — les seuils se
calibrent sur le vrai code, pas avant.*

| Seuil | Question |
|---|---|
| fichier > 200 lignes | est-ce qu'il fait deux choses ? |
| fonction > 40 lignes | est-ce qu'elle fait deux choses ? |
| troisième paramètre booléen | est-ce que ce sont deux fonctions ? |

## Nommage

Code, noms de fichiers et identifiants en anglais. Libellés d'interface,
messages destinés au client et documentation en français. La frontière est
nette : dès qu'une chaîne s'affiche à l'écran, elle est en français.

Deux suffixes ont un sens pour l'outillage : `*.test.ts` est une suite Vitest,
`*.fixture.ts` un banc d'essai partagé entre plusieurs suites. Les deux sont
écartés du paquet par `tsconfig.build.json` — un banc d'essai ne part jamais
chez un client.

Un composant React porte l'extension `.tsx` et son nom en PascalCase, comme le
composant `.astro` d'un bloc. Il s'importe avec le suffixe `.js`, jamais
`.jsx` : `tsc` compile le JSX et produit un `.js`, et c'est ce nom-là que
l'import doit porter pour que le paquet installé se résolve.

## Messages de commit

Elle existait dans l'historique et nulle part ailleurs. La voici.

Un préfixe en minuscules, sans portée entre parenthèses, suivi de `: ` :
`feat`, `fix`, `docs`, `test`, `refactor`, et `release` que `basalte release`
écrit lui-même — le seul message que personne ne rédige.

Le sujet est en français, autour de soixante-dix caractères, et **dit l'effet,
pas l'acte** :

- oui — « init refuse une version non publiée, au lieu d'échouer après coup »
- oui — « basalte lint — les conventions deviennent des refus, pas des rappels »
- non — « ajoute une garde dans init », « corrige le linter »

La construction « X, au lieu de Y » revient souvent, et c'est voulu : elle
nomme l'alternative écartée là où on la cherchera en premier, dans `git log`.

Un commit de fond porte un **corps**, en prose française, sans puces : ce qui
manquait, ce que le changement fait, pourquoi celle-là et pas une autre. C'est
ce corps qui rend `decisions.md` tenable — il porte le détail dont la décision
ne garde que la ligne.

## La voix

Tout ce qui s'affiche devant un client **vouvoie** (D165) : le panel, ses
messages d'erreur, les phrases du serveur qu'il relaie. Six chaînes tutoyaient,
dont « Réessaie dans un instant » — la plus vue de toutes —, et une voix qui
change d'un écran à l'autre se lit comme deux personnes qui parlent.

Le tutoiement reste ce qu'il était : la voix des messages de la ligne de
commande et des skills, adressés à qui écrit le site, pas à qui l'habite.

## Apostrophes

Les chaînes et les commentaires français prennent l'apostrophe typographique
(`’`), jamais l'apostrophe droite. Ce n'est pas une coquetterie : les chaînes
de ce dépôt sont délimitées par des apostrophes droites, et la variante
typographique n'a donc jamais besoin d'être échappée. La documentation, elle,
garde l'apostrophe droite — elle n'est pas du code.

## Côté dépôt client

La discipline ci-dessus vaut pour le socle. Un dépôt client, lui, ne contient
aucune logique (`depot-client.md`) : les seules règles qui s'y appliquent sont
de ne jamais y copier de code du socle, et de ne jamais y écrire une valeur de
style en dur (`design.md`). Un besoin non couvert se traite en ajoutant un
point d'extension ici.

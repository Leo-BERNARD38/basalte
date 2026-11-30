// Le plancher de contraste du panel, vérifié plutôt qu’affirmé (D164).
//
// C’est la même règle que `contrast.ts` applique aux tokens d’un site, sur
// l’autre système de tokens : le calcul est partagé, seules les paires
// diffèrent. Elles ne sont pas le produit de toutes les couleurs par tous les
// fonds — ce sont celles que la feuille superpose vraiment : chaque encre sur
// chaque plan où elle se pose, chaque « on » sur sa couleur pleine, et ce qui
// se dessine en portant une valeur. Une paire inventée rendrait une erreur
// que personne ne peut corriger, puisque personne ne l’écrit.
//
// Les mêmes paires se mesurent trois fois : sur l’accent par défaut en clair
// et en sombre — les littéraux de `tokens.ts` —, et sur la graine qu’un site
// déclare, au lint de son dépôt. Le générateur garantit le plancher par
// construction (D196) ; la mesure est ce qui le prouve.
//
// Le seuil du dessin ne vaut que pour ce qui **porte une information** : la
// barre d’un histogramme, l’anneau de focus, le contour d’une case, le point
// qui dit « en ligne ». Ce qui sépare ou décore en est tenu dehors, et
// nommément — le filet entre deux plans (`border`), le contour d’un champ
// (`borderStrong`), dont le libellé dit déjà ce qu’il est (D203), et le fond
// d’un survol. Les y inclure obligerait à les assombrir jusqu’à ce qu’ils se
// lisent comme du contenu.

import { scheme, type Role, type Scheme } from '../admin/scheme.js'
import { tokens } from '../admin/tokens.js'
import { contrast, MINIMUM_RATIO } from './contrast.js'
import { finding, type Finding } from './finding.js'

/** Le seuil de l’AA sur ce qui est dessiné plutôt que lu. */
export const GRAPHIC_RATIO = 3

export type Pair = {
  readonly front: string
  readonly frontValue: string
  readonly back: string
  readonly backValue: string
  readonly what: string
  readonly ratio: number
}

/** Les plans sur lesquels une encre se pose : le fond, la carte, le contrôle. */
const PLANES: readonly Role[] = ['canvas', 'surface', 'fill', 'fillHover']

/** Chaque « on » sur ce qu’il recouvre. */
const CONTAINED: readonly [Role, Role, string][] = [
  ['onSolid', 'solid', 'le texte du bouton plein'],
  ['onSolid', 'solidHover', 'le texte du bouton plein survolé'],
  ['onAccent', 'accent', 'le texte sur l’accent'],
  ['onAccent', 'accentHover', 'le texte sur l’accent survolé'],
  ['accentText', 'accentSubtle', 'ce qui est choisi'],
  ['onDanger', 'dangerSolid', 'le texte du bouton qui détruit'],
  ['onDanger', 'dangerSolidHover', 'le texte du bouton qui détruit, survolé'],
  ['danger', 'dangerSubtle', 'le texte d’un bandeau de refus'],
  ['success', 'successSubtle', 'le texte d’une marque « en ligne »'],
  ['warning', 'warningSubtle', 'le texte d’un bandeau à regarder'],
  ['text', 'accentSubtle', 'le texte courant sur ce qui est choisi'],
  ['text', 'dangerSubtle', 'le texte courant d’un bandeau de refus'],
  ['text', 'warningSubtle', 'le texte courant d’un bandeau à regarder'],
]

/**
 * Les paires d’un schéma. `label` nomme le schéma dans le rapport — « light »,
 * « dark », ou la graine d’un site.
 */
export function schemePairs(colours: Scheme, label: string): readonly Pair[] {
  const pairs: Pair[] = []
  const pair = (
    front: Role,
    back: Role,
    what: string,
    ratio: number = MINIMUM_RATIO,
  ): void => {
    pairs.push({
      front: `${label}.${front}`,
      frontValue: colours[front],
      back: `${label}.${back}`,
      backValue: colours[back],
      what,
      ratio,
    })
  }

  for (const plane of PLANES) {
    pair('text', plane, 'le texte courant')
    pair('textMuted', plane, 'le texte secondaire')
  }

  // Le texte coloré à même un plan : un lien, l’aide d’un champ refusé, ce
  // qui demande un regard, ce qui est en ligne.
  for (const plane of ['canvas', 'surface'] as const) {
    pair('accentText', plane, 'un lien')
    pair('danger', plane, 'l’aide d’un champ refusé')
    pair('warning', plane, 'ce qui demande un regard')
    pair('success', plane, 'ce qui est en ligne')
  }

  for (const [front, back, what] of CONTAINED) pair(front, back, what)

  // Ce qui se dessine en portant une valeur : la barre d’un histogramme,
  // l’anneau de focus, le contour d’une case, le point « en ligne ».
  for (const plane of ['canvas', 'surface', 'fill'] as const) {
    pair('accent', plane, 'l’anneau de focus', GRAPHIC_RATIO)
    pair('solid', plane, 'la barre d’un histogramme', GRAPHIC_RATIO)
    pair('control', plane, 'le contour d’une case', GRAPHIC_RATIO)
    pair('success', plane, 'la marque « en ligne »', GRAPHIC_RATIO)
  }

  return pairs
}

/** Les paires du schéma par défaut, en clair puis en sombre. */
export function panelPairs(): readonly Pair[] {
  return [
    ...schemePairs(tokens.color.light, 'light'),
    ...schemePairs(tokens.color.dark, 'dark'),
  ]
}

function measure(
  file: string,
  pairs: readonly Pair[],
  rule: string,
): readonly Finding[] {
  const findings: Finding[] = []

  for (const pair of pairs) {
    const measured = contrast(pair.frontValue, pair.backValue)

    if (measured === undefined || measured >= pair.ratio) continue

    findings.push(
      finding({
        file,
        line: 1,
        rule,
        message: `${pair.what} — « ${pair.front} » sur « ${pair.back} » ne donne que ${measured.toFixed(1)}:1, il en faut ${pair.ratio}.`,
        severity: 'error',
      }),
    )
  }

  return findings
}

export function panelContrast(file: string): readonly Finding[] {
  return measure(file, panelPairs(), 'design/panel-contrast')
}

/** Le même plancher, sur le schéma qu’un site tire de sa graine. */
export function seedContrast(file: string, seed: string): readonly Finding[] {
  return measure(
    file,
    [
      ...schemePairs(scheme(seed, 'light'), `${seed} light`),
      ...schemePairs(scheme(seed, 'dark'), `${seed} dark`),
    ],
    'design/panel-contrast',
  )
}

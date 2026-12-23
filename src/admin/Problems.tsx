// Ce qui empêche la mise en ligne, en tête du volet d’édition.
//
// Ce n’est pas le refus d’un champ — celui-là atteint le champ qu’il vise
// (D166) — mais ce que le site a de bancal dans son ensemble. Seul ce qui bloque
// se montre : ce qui n’est qu’à regarder — une traduction en retard, deux titres
// identiques — se lit avec `basalte check`, et n’attend rien du client (D235).

import type { PanelPayload } from '../server/panel.js'
import { Banner } from './ui/Surface.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Eyebrow, Text } from './ui/Text.js'

type Points = PanelPayload['problems']

/**
 * Les points, rangés sous la page qu’ils visent. L’ordre d’arrivée est gardé — c’est celui du contrôle.
 */
function groupProblems(problems: Points): readonly {
  readonly page: string
  readonly points: Points
}[] {
  const pages: string[] = []
  const under = new Map<string, Points[number][]>()

  for (const problem of problems) {
    const found = under.get(problem.page)

    if (found === undefined) {
      pages.push(problem.page)
      under.set(problem.page, [problem])
    } else found.push(problem)
  }

  return pages.map((page) => ({ page, points: under.get(page) ?? [] }))
}

export function Problems({
  points,
  nameOf,
}: {
  readonly points: Points
  /** Le nom que le client lit d’une page, ou d’une entrée qui n’en est pas. */
  readonly nameOf: (entry: string) => string
}) {
  const blocking = points.filter((point) => point.severity === 'error')

  if (blocking.length === 0) return null

  return (
    <Banner tone="refused">
      <Stack gap="sm">
        <strong>À corriger avant la mise en ligne</strong>
        <Stack gap="md">
          {groupProblems(blocking).map((group) => (
            <Stack key={group.page} gap="xs" className="basalte-points">
              <Group gap="md" align="baseline">
                <Eyebrow>{nameOf(group.page)}</Eyebrow>
                <Spacer />
                {/* Un compte de un ne dit rien que la ligne en dessous ne
                      dise déjà. */}
                {group.points.length > 1 && (
                  <Eyebrow>{group.points.length}</Eyebrow>
                )}
              </Group>
              {group.points.map((point, rank) => (
                <Text
                  key={`${rank}-${point.message}`}
                  tone="muted"
                  role="label"
                >
                  {point.place === '' ? '' : `${point.place} — `}
                  {point.message}
                </Text>
              ))}
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Banner>
  )
}

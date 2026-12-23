// Les visites, en une carte : combien, plus ou moins qu’avant, et où.
//
// C’est un ordre de grandeur tiré des logs d’accès, et le « ? » le dit. La
// comparaison ne paraît que lorsque le log remonte assez loin pour qu’elle soit
// vraie.
//
// Les barres sont des `div` dont la hauteur est un pourcentage : une
// bibliothèque de graphiques pèserait plus que tout le panel réuni (D57).

import type { AudienceReport, Counted } from '../analytics/report.js'
import type { PanelPayload } from '../server/panel.js'
import { orderedPages, pageTitle } from './pages.js'
import { Waiting } from './Waiting.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Card } from './ui/Surface.js'
import { Mono, Text, Title } from './ui/Text.js'

export type VisitsState =
  | { readonly kind: 'read'; readonly audience: AudienceReport }
  | { readonly kind: 'unreadable' }

const DAY_MS = 86_400_000
const DAYS = 30
const PAGES = 3

const NUMBER = new Intl.NumberFormat('fr-FR')

const DAY = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

export function Visits({
  state,
  payload,
}: {
  readonly state: VisitsState | undefined
  readonly payload: PanelPayload
}) {
  return (
    <Card className="basalte-home__card">
      <Stack gap="md">
        <Group gap="md">
          <Title role="title">Visites</Title>
          <Spacer />
          <Text tone="muted" role="label">
            {DAYS} derniers jours
          </Text>
        </Group>

        {state === undefined ? (
          <Waiting what="Lecture des visites…" />
        ) : state.kind === 'unreadable' ? (
          <Text tone="muted">
            Les visites ne peuvent pas être comptées pour l’instant. Votre site
            fonctionne normalement.
          </Text>
        ) : (
          <Measured audience={state.audience} payload={payload} />
        )}
      </Stack>
    </Card>
  )
}

function Measured({
  audience,
  payload,
}: {
  readonly audience: AudienceReport
  readonly payload: PanelPayload
}) {
  const change = changeOf(audience)
  const days = everyDay(audience)
  const peak = Math.max(1, ...days.map((day) => day.visits))
  const pages = named(audience.pages, payload)

  return (
    <>
      <div>
        <div className="basalte-figure">{NUMBER.format(audience.visits)}</div>
        {change !== undefined && (
          <Text tone="muted" role="label">
            {change}
          </Text>
        )}
      </div>

      <div className="basalte-bars" aria-hidden="true">
        {days.map((day, rank) => (
          <span
            key={day.key}
            className="basalte-bars__bar"
            data-today={rank === days.length - 1 ? 'true' : undefined}
            title={`${DAY.format(day.at)} : ${NUMBER.format(day.visits)}`}
            style={{ height: `${(day.visits / peak) * 100}%` }}
          />
        ))}
      </div>

      {pages.length > 0 && (
        <Stack gap="sm">
          {pages.map((page) => (
            <Group key={page.key} gap="md">
              <Text className="basalte-row__text">{page.key}</Text>
              <Mono className="basalte-row__note">
                {NUMBER.format(page.visits)}
              </Mono>
            </Group>
          ))}
        </Stack>
      )}
    </>
  )
}

function changeOf(audience: AudienceReport): string | undefined {
  const { before, visits } = audience

  if (before === undefined || before === 0) return undefined

  const ratio = Math.round(((visits - before) / before) * 100)

  if (ratio === 0) return 'Autant que les 30 jours d’avant'

  return `${NUMBER.format(Math.abs(ratio))} % de ${ratio > 0 ? 'plus' : 'moins'} que les 30 jours d’avant`
}

/**
 * Les trente jours, un par barre. Le rapport ne porte que les jours où
 * quelqu’un est venu : les autres valent zéro, et leur place se garde — sans
 * elle, une semaine creuse disparaîtrait du dessin.
 */
function everyDay(audience: AudienceReport) {
  const measured = new Map(audience.days.map((day) => [day.day, day.visits]))

  return Array.from({ length: DAYS }, (_, rank) => {
    const at = audience.to - (DAYS - 1 - rank) * DAY_MS
    const key = new Date(at).toISOString().slice(0, 10)

    return { key, at, visits: measured.get(key) ?? 0 }
  })
}

/** Les pages les plus vues, sous leur nom plutôt que sous leur adresse. */
function named(
  rows: readonly Counted[],
  payload: PanelPayload,
): readonly Counted[] {
  const names = new Map<string, string>([
    ...orderedPages(payload.pages).map(
      (page) => [page.route, pageTitle(page, payload.site.name)] as const,
    ),
    ...(payload.journal?.posts ?? []).map(
      (post) => [post.route, post.title] as const,
    ),
  ])
  const total = new Map<string, number>()

  for (const row of rows) {
    const name = names.get(row.key.replace(/(.)\/$/, '$1')) ?? row.key

    total.set(name, (total.get(name) ?? 0) + row.visits)
  }

  return [...total]
    .map(([key, visits]) => ({ key, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, PAGES)
}

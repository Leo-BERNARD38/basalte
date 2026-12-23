// « Votre site » : l’écran où le panel s’ouvre.
//
// Il répond aux trois questions de quelqu’un qui revient après dix jours : mon
// site est-il à jour, m’a-t-on écrit, est-ce qu’on vient me voir — et il porte
// les deux gestes pour lesquels on vient. Une seule chose y est dite en grand,
// avec un seul bouton plein ; le reste mène ailleurs.
//
// Ce qu’il a lu la dernière fois reste affiché pendant qu’il relit : revenir ici
// ne fait pas attendre, et rien ne saute.

import { useEffect, useState, type ReactNode } from 'react'

import type { PublishState } from '../publish/publish.js'
import type { LeadSummary, PanelPayload } from '../server/panel.js'
import { readAudience, readLeads } from './api.js'
import { LeadRow } from './LeadRow.js'
import { standingOf } from './standing.js'
import { Visits, type VisitsState } from './Visits.js'
import { Waiting } from './Waiting.js'
import { Button } from './ui/Button.js'
import { Add, ChevronRight, Edit, OpenInNew } from './ui/icons.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Card } from './ui/Surface.js'
import { plural, Text, Title } from './ui/Text.js'

/** Ce que l’écran montre d’une boîte : de quoi reconnaître, pas de quoi lire. */
const RECENT = 3

/** Ce que l’écran a lu, gardé d’une visite à l’autre. */
export type Glance = {
  readonly leads?: readonly LeadSummary[] | undefined
  readonly visits?: VisitsState | undefined
}

export function Home({
  payload,
  publication,
  glance,
  unsaved,
  busy,
  preview,
  onGlance,
  onPublish,
  onResume,
  onFix,
  onPages,
  onCompose,
  onMessages,
  onSignedOut,
}: {
  readonly payload: PanelPayload
  readonly publication: PublishState
  readonly glance: Glance
  /** Une page ou un billet porte un travail qui n’est pas enregistré. */
  readonly unsaved: boolean
  readonly busy: boolean
  /** L’adresse de l’accueil tel qu’il est enregistré. */
  readonly preview: string
  readonly onGlance: (glance: Glance) => void
  readonly onPublish: () => void
  readonly onResume: () => void
  readonly onFix: () => void
  readonly onPages: () => void
  /** Absent sur un site sans journal. */
  readonly onCompose?: (() => void) | undefined
  /** Ouvrir la boîte, sur un message quand il y en a un. */
  readonly onMessages: (id?: number) => void
  readonly onSignedOut: (message: string) => void
}) {
  const measured = payload.site.capabilities.analytics
  /** La vignette ne se montre qu’une fois peinte. */
  const [painted, setPainted] = useState(false)

  useEffect(() => {
    const read = async () => {
      const [leads, audience] = await Promise.all([
        readLeads(),
        measured ? readAudience() : undefined,
      ])

      if (!leads.ok && leads.signedOut) {
        onSignedOut(leads.message)
        return
      }

      onGlance({
        leads: leads.ok ? leads.data.leads : (glance.leads ?? []),
        visits:
          audience === undefined
            ? undefined
            : audience.ok && audience.data.audience.readable
              ? { kind: 'read', audience: audience.data.audience }
              : { kind: 'unreadable' },
      })
    }

    void read()
  }, [])

  const standing = standingOf(payload, publication, unsaved)
  const { leads } = glance
  const unread = payload.unread

  const act = {
    publish: onPublish,
    resume: onResume,
    fix: onFix,
  }

  return (
    <div className="basalte-home">
      <Card className="basalte-hero">
        <div className="basalte-hero__text" aria-live="polite">
          <div key={standing.title} className="basalte-hero__state">
            <span className="basalte-hero__mark" data-tone={standing.tone}>
              {standing.mark}
            </span>
            <Title className="basalte-hero__title">{standing.title}</Title>
            <Text tone="muted">{standing.note}</Text>
          </div>

          <Group className="basalte-hero__action">
            {standing.gesture === 'visit' ? (
              <a
                className="basalte-button"
                data-variant="secondary"
                data-size="lg"
                href="/"
                target="_blank"
                rel="noopener"
              >
                <OpenInNew />
                {standing.label}
              </a>
            ) : (
              <Button
                variant="primary"
                size="lg"
                busy={busy || standing.gesture === 'wait'}
                onClick={
                  standing.gesture === 'wait'
                    ? undefined
                    : act[standing.gesture]
                }
              >
                {standing.label}
              </Button>
            )}
          </Group>
        </div>

        {/* La vignette fait reconnaître le site ; elle n’est pas une page de
            plus à parcourir. Ni le pointeur, ni le clavier n’y entrent. */}
        <div className="basalte-hero__shot" aria-hidden="true">
          <div className="basalte-hero__window">
            <iframe
              key={`${publication.last?.at ?? 0}`}
              src={preview}
              title="Votre site"
              tabIndex={-1}
              loading="lazy"
              data-pending={painted ? undefined : 'true'}
              onLoad={() => setPainted(true)}
              inert
            />
          </div>
        </div>
      </Card>

      <div className="basalte-home__pair">
        <Shortcut
          icon={<Edit size={20} />}
          title="Modifier une page"
          note="Textes, photos, sections"
          onClick={onPages}
        />
        {onCompose !== undefined && (
          <Shortcut
            icon={<Add size={20} />}
            title="Écrire une actualité"
            note="Un titre, un texte, une photo"
            onClick={onCompose}
          />
        )}
      </div>

      <div className="basalte-home__pair">
        <Card className="basalte-home__card">
          <Stack gap="md">
            <Group gap="md">
              <Title role="title">
                {unread > 0
                  ? `${unread} ${plural(unread, 'nouveau message', 'nouveaux messages')}`
                  : 'Messages'}
              </Title>
              <Spacer />
              {leads !== undefined && leads.length > 0 && (
                <button
                  type="button"
                  className="basalte-link"
                  onClick={() => onMessages()}
                >
                  Tout voir
                </button>
              )}
            </Group>

            {leads === undefined ? (
              <Waiting what="Lecture des messages…" />
            ) : leads.length === 0 ? (
              <Text tone="muted">
                {payload.notified
                  ? 'Aucun message pour l’instant. Vous serez prévenu dès qu’il en arrive un.'
                  : 'Aucun message pour l’instant. C’est ici qu’ils arriveront.'}
              </Text>
            ) : (
              <Stack gap="hair" className="basalte-home__rows">
                {leads.slice(0, RECENT).map((lead) => (
                  <LeadRow
                    key={lead.id}
                    lead={lead}
                    onOpen={() => onMessages(lead.id)}
                  />
                ))}
              </Stack>
            )}
          </Stack>
        </Card>

        {measured && <Visits state={glance.visits} payload={payload} />}
      </div>
    </div>
  )
}

function Shortcut({
  icon,
  title,
  note,
  onClick,
}: {
  readonly icon: ReactNode
  readonly title: string
  readonly note: string
  readonly onClick: () => void
}) {
  return (
    <button type="button" className="basalte-shortcut" onClick={onClick}>
      {icon}
      <span className="basalte-shortcut__text">
        <strong>{title}</strong>
        <Text tone="muted" role="label">
          {note}
        </Text>
      </span>
      <ChevronRight />
    </button>
  )
}

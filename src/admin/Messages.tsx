// L’écran « Messages » : ce que le formulaire de contact a reçu.
//
// C’est le filet du client. Un message est là même quand rien n’est parti, et
// l’écran le dit plutôt que de le taire — sans quoi le client croirait sa boîte
// à jour. Il ne le signale que d’une notification réellement manquée : sur un
// site qui ne prévient personne, l’écrire sur chaque message serait une alarme
// qui ne veut rien dire.
//
// La liste et le message vivent côte à côte : une boîte se parcourt du regard,
// et l’un après l’autre demandait de replier ce qu’on venait de lire.
//
// Sur un écran étroit, le message prend la place de la liste, et l’on en
// revient : posé dessous, il s’ouvrait hors de la vue.
//
// Un message ouvert est marqué lu : le client ne coche rien, la pastille
// descend d’elle-même.

import { useEffect, useState } from 'react'

import type { LeadSummary } from '../server/panel.js'
import { deleteLead, markLeadRead, readLeads } from './api.js'
import { LeadRow } from './LeadRow.js'
import { Waiting } from './Waiting.js'
import { Badge } from './ui/Badge.js'
import { Button } from './ui/Button.js'
import { ArrowBack, Mail } from './ui/icons.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Modal } from './ui/Overlay.js'
import { Banner, Card, CardBody, Empty } from './ui/Surface.js'
import { Eyebrow, Text, Title } from './ui/Text.js'

const MOMENT = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeStyle: 'short',
})

export function Messages({
  notified,
  known,
  first,
  onChanged,
  onSignedOut,
}: {
  readonly notified: boolean
  /** Ce que le panel a déjà lu de la boîte : la liste paraît sans attendre. */
  readonly known: readonly LeadSummary[] | undefined
  /** Le message que « Votre site » a désigné. */
  readonly first: number | undefined
  readonly onChanged: (leads: readonly LeadSummary[]) => void
  readonly onSignedOut: (message: string) => void
}) {
  const [leads, setLeads] = useState(known)
  const [problem, setProblem] = useState('')
  const [chosen, setChosen] = useState(first)
  const [asked, setAsked] = useState<LeadSummary | undefined>(undefined)

  const refresh = async () => {
    const answer = await readLeads()

    if (answer.ok) {
      setLeads(answer.data.leads)
      onChanged(answer.data.leads)
      return
    }

    if (answer.signedOut) onSignedOut(answer.message)
    else setProblem(answer.message)
  }

  useEffect(() => {
    const start = async () => {
      if (first !== undefined) await markLeadRead(first)

      await refresh()
    }

    void start()
  }, [])

  const open = async (lead: LeadSummary) => {
    setChosen(lead.id)

    if (lead.readAt !== undefined) return

    await markLeadRead(lead.id)
    await refresh()
  }

  const remove = async (lead: LeadSummary) => {
    setAsked(undefined)

    if (lead.id === chosen) setChosen(undefined)

    const answer = await deleteLead(lead.id)

    if (answer.ok) await refresh()
    else setProblem(answer.message)
  }

  const current = leads?.find((lead) => lead.id === chosen)

  return (
    <Stack gap="xl" className="basalte-inbox">
      {problem !== '' && (
        <Banner tone="refused">
          <Stack gap="xs">
            <strong>Les messages n’ont pas pu être lus</strong>
            <Text tone="muted">{problem}</Text>
          </Stack>
        </Banner>
      )}

      {leads === undefined && problem === '' && (
        <Waiting what="Lecture des messages…" />
      )}

      {leads !== undefined && leads.length === 0 && (
        <Empty
          title="Aucun message pour l’instant"
          note={
            notified
              ? 'Vous serez prévenu dès qu’il en arrive un, et vous le retrouverez ici.'
              : 'Rien ne vous préviendra : c’est ici qu’ils arrivent.'
          }
        />
      )}

      {leads !== undefined && leads.length > 0 && (
        <div
          className="basalte-messages"
          data-reading={current === undefined ? undefined : 'true'}
        >
          <Card fill pad="sm">
            <CardBody>
              <Stack gap="hair">
                {leads.map((lead) => (
                  <LeadRow
                    key={lead.id}
                    lead={lead}
                    current={lead.id === chosen}
                    onOpen={() => void open(lead)}
                  />
                ))}
              </Stack>
            </CardBody>
          </Card>

          {current === undefined ? (
            <Empty
              title="Aucun message ouvert"
              note="Choisissez un message dans la liste : il s’ouvre ici."
            />
          ) : (
            <Card fill>
              <CardBody>
                <Stack gap="xl">
                  <span className="basalte-messages__back">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<ArrowBack />}
                      onClick={() => setChosen(undefined)}
                    >
                      Tous les messages
                    </Button>
                  </span>

                  <Stack gap="xs">
                    <Title role="title">{current.name}</Title>
                    <Text tone="muted">{current.email}</Text>
                    <Eyebrow>
                      {MOMENT.format(current.at)} · reçu depuis {current.page}
                    </Eyebrow>
                  </Stack>

                  {current.delivery === 'failed' && (
                    <Badge tone="refused">
                      La notification n’a pas été transmise
                    </Badge>
                  )}

                  <Card tone="raised" className="basalte-messages__body">
                    {current.message}
                  </Card>

                  <Group gap="md">
                    <a
                      className="basalte-button"
                      data-variant="primary"
                      href={`mailto:${current.email}`}
                    >
                      <Mail />
                      Répondre par email
                    </a>
                    <Spacer />
                    <Button
                      variant="ghost"
                      tone="danger"
                      size="sm"
                      onClick={() => setAsked(current)}
                    >
                      Supprimer
                    </Button>
                  </Group>
                </Stack>
              </CardBody>
            </Card>
          )}
        </div>
      )}

      <Modal
        opened={asked !== undefined}
        title="Supprimer ce message"
        onClose={() => setAsked(undefined)}
        foot={
          <>
            <Spacer />
            <Button onClick={() => setAsked(undefined)}>Annuler</Button>
            <Button
              variant="primary"
              tone="danger"
              onClick={() => asked !== undefined && void remove(asked)}
            >
              Supprimer
            </Button>
          </>
        }
      >
        <Text tone="muted">
          Le message de {asked?.name} sera effacé définitivement. Il n’est gardé
          nulle part ailleurs.
        </Text>
      </Modal>
    </Stack>
  )
}

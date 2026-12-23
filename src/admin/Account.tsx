// L’écran « Compte » : le mot de passe, les appareils reconnus, l’apparence du
// panel, le journal des connexions — et la porte de sortie.
//
// Ce qu’on vient y faire — changer un mot de passe, oublier un appareil —
// tient en deux cartes, côte à côte. L’apparence tient en une ligne, sous
// elles. Le journal est replié au pied : il montre au client ce qui se passe sur
// son site, et vaut en cela plus qu’un verrouillage, mais personne ne vient ici
// pour le lire.
//
// L’apparence est le seul réglage qui ne parte pas au serveur : le mode est
// celui de cet appareil, comme la taille d’une police (D208, D226).

import { useEffect, useState } from 'react'

import { describeAgent } from './agent.js'
import {
  changePassword,
  forgetDevices,
  readSession,
  type SessionInfo,
} from './api.js'
import { PREFERENCES, type Appearance } from './appearance.js'
import { Waiting } from './Waiting.js'
import { Button, IconButton } from './ui/Button.js'
import { Field, TextField } from './ui/Field.js'
import { Close, Logout } from './ui/icons.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Modal } from './ui/Overlay.js'
import { Banner, Card } from './ui/Surface.js'
import { Eyebrow, Mono, Text, Title } from './ui/Text.js'
import { Segmented } from './ui/Toggle.js'

/** La borne du serveur, redite ici pour qu’un refus n’ait pas à faire l’aller. */
const MINIMUM = 12

/** Ce que le journal montre avant qu’on lui demande le reste. */
const RECENT = 8

const MOMENT = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

// Chaque rangée est sa propre grille : les colonnes se déclarent donc en
// largeurs fixes, faute de quoi l’en-tête se mesure sur ses libellés et les
// rangées sur leurs données, et les deux ne tombent plus l’une sous l’autre.
// Ces deux largeurs tiennent un horodatage entier à la taille du texte.
const DEVICE_COLUMNS = 'minmax(0, 1fr) 148px'
const JOURNAL_COLUMNS = '148px minmax(0, 1fr) minmax(0, 1fr) 116px'

export function Account({
  account,
  appearance,
  onAppearance,
  onLeave,
  onSignedOut,
}: {
  /** L’adresse sous laquelle on est connecté. */
  readonly account: string
  readonly appearance: Appearance
  readonly onAppearance: (appearance: Appearance) => void
  /** Se déconnecter. */
  readonly onLeave: () => void
  readonly onSignedOut: (message: string) => void
}) {
  const [session, setSession] = useState<SessionInfo | undefined>(undefined)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [notice, setNotice] = useState('')
  const [problem, setProblem] = useState('')
  const [changing, setChanging] = useState(false)
  const [forgetting, setForgetting] = useState(false)
  const [asked, setAsked] = useState(false)
  const [unfolded, setUnfolded] = useState(false)
  const [whole, setWhole] = useState(false)

  const refresh = async () => {
    const answer = await readSession()

    if (answer.ok) setSession(answer.data)
    else if (answer.signedOut) onSignedOut(answer.message)
  }

  useEffect(() => {
    void refresh()
  }, [])

  // Les champs ne se vident qu’une fois le mot de passe accepté : les effacer
  // d’abord faisait retaper les deux sur un refus qui ne portait que sur l’un.
  const change = async () => {
    setChanging(true)

    const answer = await changePassword(current, next)

    setChanging(false)

    if (!answer.ok) {
      setProblem(answer.message)
      setNotice('')

      return
    }

    setCurrent('')
    setNext('')
    setProblem('')
    setNotice(
      answer.data.closed > 0
        ? `Mot de passe changé. ${answer.data.closed} autre(s) session(s) ont été fermées.`
        : 'Mot de passe changé.',
    )
  }

  const forget = async () => {
    setAsked(false)
    setForgetting(true)

    const answer = await forgetDevices()

    setForgetting(false)

    if (answer.ok) {
      onSignedOut(
        'Les appareils reconnus ont été oubliés. Le code vous sera redemandé.',
      )

      return
    }

    setProblem(answer.message)
  }

  // La borne se vérifie ici aussi : la connaître et laisser quand même partir
  // une demande vouée au refus fait payer un aller-retour pour rien.
  const tooShort = next !== '' && next.length < MINIMUM
  const ready = current !== '' && next.length >= MINIMUM

  const journal = session?.journal ?? []
  const shown = whole ? journal : journal.slice(0, RECENT)
  const hiddenCount = journal.length - shown.length

  return (
    <Stack gap="xl">
      {notice !== '' && (
        <Banner>
          <Group gap="md">
            <Stack gap="xs">
              <strong>C’est fait</strong>
              <Text tone="muted">{notice}</Text>
            </Stack>
            <Spacer />
            <IconButton label="Fermer" onClick={() => setNotice('')}>
              <Close />
            </IconButton>
          </Group>
        </Banner>
      )}

      {problem !== '' && (
        <Banner tone="refused">
          <Group gap="md">
            <Stack gap="xs">
              <strong>La demande a été refusée</strong>
              <Text tone="muted">{problem}</Text>
            </Stack>
            <Spacer />
            <IconButton label="Fermer" onClick={() => setProblem('')}>
              <Close />
            </IconButton>
          </Group>
        </Banner>
      )}

      <Group gap="md" wrap>
        <Text tone="muted">
          Vous êtes connecté avec <strong>{account}</strong>
        </Text>
        <Spacer />
        <Button icon={<Logout />} onClick={onLeave}>
          Se déconnecter
        </Button>
      </Group>

      <div className="basalte-account">
        <Card>
          {/* Aucun bouton du panel n’est de type « submit » : la touche
              entrée vaut le bouton, et ne relance pas ce qui est parti. */}
          <form
            onSubmit={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return

              event.preventDefault()

              if (ready && !changing) void change()
            }}
          >
            <Stack gap="lg">
              <Title role="title">Mot de passe</Title>

              <Field label="Mot de passe actuel">
                {(bound) => (
                  <TextField
                    {...bound}
                    type="password"
                    autoComplete="current-password"
                    value={current}
                    onChange={(event) => setCurrent(event.currentTarget.value)}
                  />
                )}
              </Field>

              <Field
                label="Nouveau mot de passe"
                error={
                  tooShort ? `${MINIMUM} caractères au minimum.` : undefined
                }
              >
                {(bound) => (
                  <TextField
                    {...bound}
                    type="password"
                    autoComplete="new-password"
                    value={next}
                    onChange={(event) => setNext(event.currentTarget.value)}
                  />
                )}
              </Field>

              <Group gap="md">
                <Spacer />
                <Button
                  variant="primary"
                  busy={changing}
                  disabled={!ready}
                  onClick={() => void change()}
                >
                  Changer le mot de passe
                </Button>
              </Group>
            </Stack>
          </form>
        </Card>

        <Card>
          <Stack gap="lg">
            <Stack gap="xs">
              <Title role="title">Appareils reconnus</Title>
              <Text tone="meta" role="label">
                Sur un appareil reconnu, le code par email n’est plus demandé
                pendant trente jours.
              </Text>
            </Stack>

            {session === undefined ? (
              <Waiting what="Lecture de la session…" />
            ) : session.devices.length === 0 ? (
              <Text tone="meta" role="label">
                Aucun appareil retenu : le code est demandé à chaque connexion.
              </Text>
            ) : (
              <div className="basalte-table">
                <div
                  className="basalte-table__row"
                  data-head="true"
                  style={{ gridTemplateColumns: DEVICE_COLUMNS }}
                >
                  <Eyebrow>Appareil</Eyebrow>
                  <Eyebrow>Reconnu jusqu’au</Eyebrow>
                </div>

                {session.devices.map((device) => (
                  <div
                    key={`${device.createdAt}-${device.ip}`}
                    className="basalte-table__row"
                    style={{ gridTemplateColumns: DEVICE_COLUMNS }}
                  >
                    <Stack gap="hair">
                      <Text className="basalte-row__text" title={device.agent}>
                        {describeAgent(device.agent)}
                      </Text>
                      {device.ip !== '' && <Eyebrow>{device.ip}</Eyebrow>}
                    </Stack>
                    <Mono>{MOMENT.format(device.expiresAt)}</Mono>
                  </div>
                ))}
              </div>
            )}

            <Group gap="md">
              <Spacer />
              <Button busy={forgetting} onClick={() => setAsked(true)}>
                Oublier tous les appareils
              </Button>
            </Group>
          </Stack>
        </Card>

        <Card className="basalte-account__wide">
          <div className="basalte-account__setting">
            <Stack gap="xs">
              <Title role="title">Apparence</Title>
              <Text tone="meta" role="label">
                Réglée pour ce navigateur seulement.
              </Text>
            </Stack>

            <div className="basalte-account__mode">
              <Segmented
                block
                label="Le mode du panel"
                value={appearance.mode}
                items={PREFERENCES}
                onChange={(mode) => onAppearance({ ...appearance, mode })}
              />
            </div>
          </div>
        </Card>

        <Card className="basalte-account__wide">
          <Stack gap="lg">
            <Stack gap="xs">
              <Title role="title">Journal de connexion</Title>
              <Text tone="meta" role="label">
                Chaque connexion à ce panel, réussie ou non. Une entrée que vous
                ne reconnaissez pas mérite un changement de mot de passe.
              </Text>
            </Stack>

            {!unfolded ? (
              <Group>
                <button
                  type="button"
                  className="basalte-link"
                  onClick={() => setUnfolded(true)}
                >
                  Voir les dernières connexions
                </button>
              </Group>
            ) : session === undefined ? (
              <Waiting what="Lecture du journal…" />
            ) : journal.length === 0 ? (
              <Text tone="meta" role="label">
                Rien à afficher pour l’instant.
              </Text>
            ) : (
              <div className="basalte-table">
                <div
                  className="basalte-table__row"
                  data-head="true"
                  style={{ gridTemplateColumns: JOURNAL_COLUMNS }}
                >
                  <Eyebrow>Quand</Eyebrow>
                  <Eyebrow>Quoi</Eyebrow>
                  <Eyebrow>Appareil</Eyebrow>
                  <Eyebrow>Adresse</Eyebrow>
                </div>

                {shown.map((entry) => (
                  <div
                    key={`${entry.at}-${entry.label}`}
                    className="basalte-table__row"
                    style={{ gridTemplateColumns: JOURNAL_COLUMNS }}
                  >
                    <Mono>{MOMENT.format(entry.at)}</Mono>
                    <Text className="basalte-row__text">{entry.label}</Text>
                    <Text
                      className="basalte-row__text"
                      tone="muted"
                      title={entry.agent}
                    >
                      {describeAgent(entry.agent)}
                    </Text>
                    {/* La chasse fixe aligne une colonne d’adresses ; son
                        absence se tait — sur un poste local, elle est
                        inconnue à chaque ligne. */}
                    {entry.ip ? <Mono>{entry.ip}</Mono> : <span />}
                  </div>
                ))}
              </div>
            )}

            {unfolded && hiddenCount > 0 && (
              <Group>
                <Button size="sm" onClick={() => setWhole(true)}>
                  Voir les {hiddenCount} précédentes
                </Button>
              </Group>
            )}
          </Stack>
        </Card>
      </div>

      {/* Oublier les appareils déconnecte : c’est la seule action de cet écran
          dont on ne revient pas, et elle se demandait sans rien dire. */}
      <Modal
        opened={asked}
        title="Oublier tous les appareils"
        onClose={() => setAsked(false)}
        foot={
          <>
            <Spacer />
            <Button onClick={() => setAsked(false)}>Annuler</Button>
            <Button
              variant="primary"
              tone="danger"
              onClick={() => void forget()}
            >
              Oublier
            </Button>
          </>
        }
      >
        <Text tone="muted">
          Le code par email sera redemandé à chaque connexion, sur chaque
          appareil. Vous serez déconnecté d’ici.
        </Text>
      </Modal>
    </Stack>
  )
}

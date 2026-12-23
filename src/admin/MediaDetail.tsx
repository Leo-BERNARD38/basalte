// Ce que dit une image choisie : son texte alternatif, son sujet, les pages où
// elle sert, et sa suppression. Il se tient à côté de la grille, dans la fenêtre
// qui s’ouvre depuis un champ photo : c’est là qu’on tient l’image, et un écran
// de rangement à part demandait de la retrouver (D233).
//
// Le sujet se désigne plutôt qu’il ne se découpe : le rendu cadre l’image
// autour de ce point, ce qui résout les visages coupés sans qu’aucune image
// dérivée n’existe.
//
// Rien ne s’y enregistre à la main : une description quittée et un point posé
// partent aussitôt.

import { useId, useState } from 'react'

import type { MediaSummary } from '../server/library.js'
import { deleteMedia, updateMedia } from './api.js'
import { preview } from './Media.js'
import { Places, type Place } from './places.js'
import { Button } from './ui/Button.js'
import { Field, TextField } from './ui/Field.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Modal } from './ui/Overlay.js'
import { Text, Title } from './ui/Text.js'

const CENTRE = 50

/** Le pas d’une flèche, en pourcentage de l’image. */
const STEP = 2

type Focal = { readonly x: number; readonly y: number }

function clamp(value: number): number {
  return Math.min(Math.max(value, 0), 100)
}

export function MediaDetail({
  entry,
  languages,
  places,
  held,
  onChanged,
  onDeleted,
  onError,
}: {
  readonly entry: MediaSummary
  readonly languages: readonly {
    readonly code: string
    readonly label: string
  }[]
  readonly places: readonly Place[]
  /** Le champ ouvert la porte déjà : la supprimer viderait ce champ. */
  readonly held: boolean
  readonly onChanged: () => void
  readonly onDeleted: () => void
  readonly onError: (message: string) => void
}) {
  const name = useId()
  const [alt, setAlt] = useState<Record<string, string>>({ ...entry.alt })
  const [focal, setFocal] = useState<Focal>(
    entry.focal ?? { x: CENTRE, y: CENTRE },
  )
  const [changed, setChanged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [asked, setAsked] = useState(false)
  const [saved, setSaved] = useState(false)

  const send = async (next: {
    readonly alt: Record<string, string>
    readonly focal: Focal
  }) => {
    setBusy(true)

    const answer = await updateMedia(entry.key, next)

    setBusy(false)

    if (answer.ok) {
      setSaved(true)
      onChanged()

      return
    }

    onError(answer.message)
  }

  /** Ce qui part en quittant un champ : la frappe ne fait pas une requête. */
  const keep = () => {
    if (!changed) return

    setChanged(false)
    void send({ alt, focal })
  }

  const drop = async () => {
    setAsked(false)
    setBusy(true)

    const answer = await deleteMedia(entry.key)

    setBusy(false)

    if (answer.ok) onDeleted()
    else onError(answer.message)
  }

  // Entrée et Espace sur un bouton produisent un clic dont les coordonnées
  // valent zéro : le poser tel quel enverrait le point dans le coin haut
  // gauche. Le clavier a les flèches ; seul un vrai pointeur vise ici.
  const aim = (event: React.MouseEvent<HTMLElement>) => {
    if (event.detail === 0) return

    const box = event.currentTarget.getBoundingClientRect()
    const next = {
      x: clamp(Math.round(((event.clientX - box.left) / box.width) * 100)),
      y: clamp(Math.round(((event.clientY - box.top) / box.height) * 100)),
    }

    setChanged(false)
    setFocal(next)
    void send({ alt, focal: next })
  }

  // Le point se déplace aussi aux flèches : une image qu’on ne cadre qu’à la
  // souris laisse dehors qui ne s’en sert pas. Ce qu’elles posent part en
  // quittant l’image, comme une description quittée.
  const nudge = (event: React.KeyboardEvent) => {
    const moves: Readonly<Record<string, Focal>> = {
      ArrowLeft: { x: focal.x - STEP, y: focal.y },
      ArrowRight: { x: focal.x + STEP, y: focal.y },
      ArrowUp: { x: focal.x, y: focal.y - STEP },
      ArrowDown: { x: focal.x, y: focal.y + STEP },
    }

    const next = moves[event.key]

    if (next === undefined) return

    event.preventDefault()
    setSaved(false)
    setChanged(true)
    setFocal({ x: clamp(next.x), y: clamp(next.y) })
  }

  return (
    <>
      <Stack>
        <Group gap="md">
          <Title role="title">Cette image</Title>
          <Spacer />
          {saved && !busy && (
            <Text tone="meta" role="label">
              Enregistré
            </Text>
          )}
        </Group>

        <button
          type="button"
          className="basalte-focal"
          aria-label="Point de l’image que le cadrage garde visible"
          aria-describedby={`${name}-focal`}
          onClick={aim}
          onKeyDown={nudge}
          onBlur={keep}
        >
          <img src={preview(entry)} alt="" draggable={false} />
          <span
            className="basalte-focal__dot"
            style={{ left: `${focal.x}%`, top: `${focal.y}%` }}
          />
        </button>

        <Text id={`${name}-focal`} tone="muted" role="label">
          Cliquez le sujet de la photo : il restera visible quel que soit le
          cadrage.
        </Text>

        {languages.map((language) => (
          <Field
            key={language.code}
            label={
              languages.length > 1
                ? `Description (${language.label})`
                : 'Description'
            }
          >
            {(bound) => (
              <TextField
                {...bound}
                value={alt[language.code] ?? ''}
                onChange={(event) => {
                  setSaved(false)
                  setChanged(true)
                  setAlt({ ...alt, [language.code]: event.target.value })
                }}
                onBlur={keep}
              />
            )}
          </Field>
        ))}

        <Places
          places={places}
          none="Aucune page ne l’emploie pour l’instant."
        />

        <Stack gap="xs">
          <Group>
            <Button
              tone="danger"
              busy={busy}
              disabled={entry.usage > 0 || held}
              onClick={() => setAsked(true)}
            >
              Supprimer cette image
            </Button>
          </Group>
          {(entry.usage > 0 || held) && (
            <Text tone="meta" role="label">
              Elle est utilisée : retirez-la d’abord de la page.
            </Text>
          )}
        </Stack>
      </Stack>

      <Modal
        opened={asked}
        title="Supprimer cette image"
        onClose={() => setAsked(false)}
        foot={
          <>
            <Spacer />
            <Button onClick={() => setAsked(false)}>La garder</Button>
            <Button variant="primary" tone="danger" onClick={() => void drop()}>
              Supprimer
            </Button>
          </>
        }
      >
        <Text tone="muted">
          L’image sera effacée définitivement. Elle n’est gardée nulle part
          ailleurs.
        </Text>
      </Modal>
    </>
  )
}

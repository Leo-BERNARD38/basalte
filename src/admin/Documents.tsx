// La liste des documents, leur téléversement, et ce que dit celui qu’on a
// choisi : la fenêtre qui s’ouvre depuis un champ les réunit (D233).
//
// Un document n’a rien à décrire : il n’est jamais affiché, seulement
// téléchargé. Le nom du fichier est donc tout ce que le client voit, et c’est
// aussi tout ce que le manifeste retient.

import { useRef, useState, type ReactNode } from 'react'

import { documentUrl, documentWeight, DOCUMENT_TYPE } from '../media/resolve.js'
import type { DocumentSummary } from '../server/documents.js'
import { deleteDocument, uploadDocument } from './api.js'
import { Places, type Place } from './places.js'
import { Mark } from './ui/Badge.js'
import { Button } from './ui/Button.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Modal } from './ui/Overlay.js'
import { Row, RowText } from './ui/Row.js'
import { Card } from './ui/Surface.js'
import { Text } from './ui/Text.js'

export function DocumentList({
  documents,
  selected,
  empty,
  onSelect,
}: {
  readonly documents: readonly DocumentSummary[]
  readonly selected: string
  readonly empty: ReactNode
  readonly onSelect: (key: string) => void
}) {
  if (documents.length === 0) return <>{empty}</>

  return (
    <Stack gap="xs">
      {documents.map((entry) => (
        <Row
          key={entry.key}
          current={entry.key === selected}
          onClick={() => onSelect(entry.key)}
        >
          <RowText>{entry.name}</RowText>
          {entry.usage === 0 && <Mark>jamais utilisé</Mark>}
          <Text tone="meta" role="label">
            {documentWeight(entry.bytes)}
          </Text>
        </Row>
      ))}
    </Stack>
  )
}

export function DocumentUploadButton({
  label = 'Ajouter un document',
  variant = 'primary',
  onDone,
  onError,
}: {
  readonly label?: string | undefined
  readonly variant?: 'primary' | 'secondary' | undefined
  readonly onDone: (document: DocumentSummary) => void
  readonly onError: (message: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const send = async (file: File | undefined) => {
    if (file === undefined) return

    setBusy(true)

    const answer = await uploadDocument(file)

    setBusy(false)

    if (answer.ok) onDone(answer.data.document)
    else onError(answer.message)
  }

  return (
    <>
      {/* Le champ de fichier reste caché : c’est le bouton qui porte l’allure
          du panel, et un champ de fichier ne s’habille pas. */}
      <input
        ref={input}
        type="file"
        accept={DOCUMENT_TYPE}
        hidden
        onChange={(event) => {
          void send(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <Button
        variant={variant}
        busy={busy}
        onClick={() => input.current?.click()}
      >
        {label}
      </Button>
    </>
  )
}

/** Le document choisi : l’ouvrir, voir où il sert, le supprimer. */
export function DocumentDetail({
  entry,
  places,
  held,
  onDeleted,
  onError,
}: {
  readonly entry: DocumentSummary
  readonly places: readonly Place[]
  /** Le champ ouvert y mène déjà : le supprimer viderait ce champ. */
  readonly held: boolean
  readonly onDeleted: () => void
  readonly onError: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [asked, setAsked] = useState(false)
  const used = entry.usage > 0 || held

  const drop = async () => {
    setAsked(false)
    setBusy(true)

    const answer = await deleteDocument(entry.key)

    setBusy(false)

    if (answer.ok) onDeleted()
    else onError(answer.message)
  }

  return (
    <Card nested>
      <Stack gap="lg">
        <Places
          title="Utilisé dans"
          places={places}
          none="Aucune page n’y mène pour l’instant."
        />

        <Group gap="md" wrap>
          <a
            className="basalte-link"
            href={documentUrl(entry.key)}
            download={entry.name}
          >
            Télécharger
          </a>
          <Spacer />
          <Button
            variant="ghost"
            tone="danger"
            size="sm"
            busy={busy}
            disabled={used}
            onClick={() => setAsked(true)}
          >
            Supprimer
          </Button>
        </Group>
        {used && (
          <Text tone="meta" role="label">
            Il est utilisé : retirez-le d’abord de la page pour le supprimer.
          </Text>
        )}
      </Stack>

      <Modal
        opened={asked}
        title="Supprimer ce document"
        onClose={() => setAsked(false)}
        foot={
          <>
            <Spacer />
            <Button onClick={() => setAsked(false)}>Le garder</Button>
            <Button variant="primary" tone="danger" onClick={() => void drop()}>
              Supprimer
            </Button>
          </>
        }
      >
        <Text tone="muted">
          « {entry.name} » sera effacé définitivement. Il n’est gardé nulle part
          ailleurs.
        </Text>
      </Modal>
    </Card>
  )
}

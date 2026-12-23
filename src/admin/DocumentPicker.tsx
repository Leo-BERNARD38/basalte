// Le choix d’un document depuis un champ, et le seul endroit où vivent les
// documents du site : un document se sert, il ne s’affiche jamais.

import { useState } from 'react'

import type { PanelPayload } from '../server/panel.js'
import {
  DocumentDetail,
  DocumentList,
  DocumentUploadButton,
} from './Documents.js'
import { placesOf } from './places.js'
import { Button } from './ui/Button.js'
import { Spacer, Stack } from './ui/Layout.js'
import { Modal } from './ui/Overlay.js'
import { Banner, Empty } from './ui/Surface.js'
import { Text } from './ui/Text.js'

export function DocumentPicker({
  opened,
  payload,
  current,
  onChanged,
  onClose,
  onChoose,
}: {
  readonly opened: boolean
  readonly payload: PanelPayload
  readonly current: string
  readonly onChanged: () => void
  readonly onClose: () => void
  readonly onChoose: (key: string) => void
}) {
  const [selected, setSelected] = useState(current)
  const [problem, setProblem] = useState('')
  const [shown, setShown] = useState(opened)

  // La fenêtre reste montée, seule sa visibilité change : sans cette remise à
  // zéro, l’état initial ne se rejouait jamais et le sélecteur ouvert depuis un
  // second champ proposait le document choisi pour le premier.
  if (shown !== opened) {
    setShown(opened)

    if (opened) {
      setSelected(current)
      setProblem('')
    }
  }

  const { documents } = payload
  const entry = documents.find((item) => item.key === selected)

  return (
    <Modal
      opened={opened}
      title="Choisir un document"
      onClose={onClose}
      foot={
        <>
          <DocumentUploadButton
            variant="secondary"
            label="Importer"
            onDone={(added) => {
              setSelected(added.key)
              onChanged()
            }}
            onError={setProblem}
          />
          <Spacer />
          <Button onClick={onClose}>Annuler</Button>
          <Button
            variant="primary"
            disabled={selected === ''}
            onClick={() => onChoose(selected)}
          >
            Utiliser ce document
          </Button>
        </>
      }
    >
      <Stack>
        {problem !== '' && (
          <Banner tone="refused">
            <Stack gap="sm">
              <strong>La demande a été refusée</strong>
              <Text tone="muted">{problem}</Text>
            </Stack>
          </Banner>
        )}

        <DocumentList
          documents={documents}
          selected={selected}
          empty={
            <Empty
              title="Aucun document"
              note="Importez votre premier document."
            />
          }
          onSelect={setSelected}
        />

        {entry !== undefined && (
          <DocumentDetail
            key={entry.key}
            entry={entry}
            places={placesOf(payload, entry.key, 'document')}
            held={entry.key === current}
            onDeleted={() => {
              setSelected('')
              onChanged()
            }}
            onError={setProblem}
          />
        )}
      </Stack>
    </Modal>
  )
}

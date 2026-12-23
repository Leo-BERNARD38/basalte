// L’écran « Actualités » : les billets du journal.
//
// Il a son propre écran parce que qui poste tous les jours vient ici plus
// souvent que partout ailleurs, et que le menu des pages devient inutilisable à
// trente entrées.
//
// L’écran a **deux niveaux**. Le premier est la liste : une ligne par billet, sa
// couverture, son titre, sa date, et où il en est. Le second est le billet, qui
// remplace la liste — l’aperçu et le volet, exactement la forme de « Pages ». La
// barre d’application suit : « Écrire » sur la liste, « Enregistrer » dans un
// billet, et le chemin du retour devant son titre.
//
// Supprimer se fait dans le billet ouvert, et nulle part ailleurs : un bouton
// rouge sur chaque ligne d’une liste qu’on parcourt était le plus voyant de
// l’écran, pour le geste le plus rare.

import { useState } from 'react'

import type { ContentIssue } from '../content/report.js'
import { formatDate, today } from '../fields/date.js'
import { POST_SECTION } from '../journal/page.js'
import type { PanelPayload } from '../server/panel.js'
import type { DraftPost } from '../server/posts.js'
import type { Values } from './draft.js'
import { useEditing } from './editing.js'
import { FieldSet, issuesOf } from './fields/Field.js'
import { Inspector } from './Inspector.js'
import { Language } from './Language.js'
import { PostRow } from './PostRow.js'
import { Stage, type Viewport } from './Stage.js'
import { postStanding } from './standing.js'
import { Button } from './ui/Button.js'
import { Field, TextField } from './ui/Field.js'
import { Edit } from './ui/icons.js'
import { Group, Spacer, Stack } from './ui/Layout.js'
import { Modal } from './ui/Overlay.js'
import { Empty } from './ui/Surface.js'
import { Text, Title } from './ui/Text.js'
import { SwitchRow } from './ui/Toggle.js'

export type PostValues = {
  readonly hidden: Readonly<Record<string, boolean>>
  readonly fields: Values
}

export function Journal({
  payload,
  selected,
  draft,
  savedAt,
  dirty,
  busy,
  issues,
  opened,
  writing,
  href,
  viewport,
  onWriting,
  onSelect,
  onDraft,
  onCreate,
  onDelete,
}: {
  readonly payload: PanelPayload
  readonly selected: string
  readonly draft: PostValues
  readonly savedAt: number | undefined
  readonly dirty: boolean
  readonly busy: boolean
  readonly issues: readonly ContentIssue[]
  /** Un billet est ouvert ; sinon, c’est la liste. */
  readonly opened: boolean
  /** La fenêtre où un billet naît est ouverte. */
  readonly writing: boolean
  readonly href: string
  readonly viewport: Viewport
  readonly onWriting: (writing: boolean) => void
  readonly onSelect: (slug: string) => void
  readonly onDraft: (draft: PostValues) => void
  /** Vrai quand le billet existe. */
  readonly onCreate: (title: string) => Promise<boolean>
  readonly onDelete: (slug: string) => void
}) {
  const editing = useEditing()
  const [title, setTitle] = useState('')
  const [removing, setRemoving] = useState<DraftPost | undefined>(undefined)
  /** Le volet du billet : déployé, et refermable quand il vient en couche. */
  const [panel, setPanel] = useState(true)

  const journal = payload.journal

  if (journal === undefined) {
    return <Text tone="muted">Ce site n’a pas de journal.</Text>
  }

  const posts = journal.posts
  const open = posts.find((post) => post.slug === selected)
  const hidden = draft.hidden[editing.language] === true

  const compose = async () => {
    const wanted = title.trim()

    if (wanted === '' || busy) return

    const born = await onCreate(wanted)

    // Refusée, la fenêtre se ferme aussi : le motif s’affiche derrière elle, et
    // le titre saisi l’attend à la prochaine ouverture.
    onWriting(false)

    if (!born) return

    setTitle('')
    setPanel(true)
  }

  return (
    <>
      {!opened && (
        <div className="basalte-posts">
          {posts.length === 0 ? (
            <Empty
              title="Aucune actualité pour l’instant"
              note="Écrivez la première : elle restera un brouillon tant que vous ne la faites pas paraître."
            />
          ) : (
            posts.map((post) => (
              <PostRow
                key={post.slug}
                post={post}
                media={editing.media}
                standing={postStanding(
                  post,
                  editing.language,
                  payload.pending,
                  journal.route,
                )}
                language={editing.language}
                onOpen={() => {
                  setPanel(true)
                  onSelect(post.slug)
                }}
              />
            ))
          )}
        </div>
      )}

      {opened && (
        <div className="basalte-edit" data-focus="block">
          <Stage
            href={open === undefined ? undefined : href}
            viewport={viewport}
            // Un billet compilé n’a qu’une section : la viser amène le corps
            // en vue, plutôt que d’ouvrir sur l’en-tête et la couverture.
            selection={POST_SECTION}
            stale={open !== undefined && dirty}
            frameKey={`${savedAt ?? 0}-${href}`}
            title="Aperçu du billet"
            empty={
              <Empty
                title="Aucun billet ouvert"
                note="Revenez à la liste pour en choisir un."
              />
            }
          />

          <Button
            className="basalte-inspector__open"
            icon={<Edit />}
            onClick={() => setPanel(true)}
          >
            Modifier
          </Button>

          <Inspector
            opened={panel}
            onClose={() => setPanel(false)}
            head={
              <>
                <Title role="title">L’actualité</Title>
                <Spacer />
                <Language form="bar" />
              </>
            }
          >
            {open === undefined ? (
              <Empty
                title="Rien à modifier"
                note="Revenez à la liste pour choisir une actualité."
              />
            ) : (
              <Stack gap="xl">
                <Stack gap="sm">
                  <SwitchRow
                    on={!hidden}
                    label="Paraît sur le site"
                    onChange={() =>
                      onDraft({
                        ...draft,
                        hidden: {
                          ...draft.hidden,
                          [editing.language]: !hidden,
                        },
                      })
                    }
                  />
                  <Text tone="meta" role="label">
                    {hidden
                      ? 'Brouillon : vous seul la voyez, même après une mise en ligne.'
                      : 'Tout le monde la voit, une fois votre site mis en ligne.'}
                  </Text>
                </Stack>

                <FieldSet
                  descriptions={journal.fields}
                  values={draft.fields}
                  issues={issuesOf(issues, undefined)}
                  onChange={(fields) => onDraft({ ...draft, fields })}
                />

                <Group>
                  <Button
                    variant="ghost"
                    tone="danger"
                    disabled={busy}
                    onClick={() => setRemoving(open)}
                  >
                    Supprimer cette actualité
                  </Button>
                </Group>
              </Stack>
            )}
          </Inspector>
        </div>
      )}

      <Modal
        opened={writing}
        title="Écrire une actualité"
        onClose={() => onWriting(false)}
        foot={
          <>
            <Spacer />
            <Button onClick={() => onWriting(false)}>Annuler</Button>
            <Button
              variant="primary"
              busy={busy}
              disabled={title.trim() === ''}
              onClick={() => void compose()}
            >
              Commencer
            </Button>
          </>
        }
      >
        <Stack gap="lg">
          <Field label="Titre">
            {(bound) => (
              <TextField
                {...bound}
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.currentTarget.value)}
                onKeyDown={(event) => event.key === 'Enter' && void compose()}
              />
            )}
          </Field>
          <Text tone="muted">
            Elle naît en brouillon, datée du {formatDate(today(), 'fr')}. Vous
            la faites paraître quand elle est prête.
          </Text>
        </Stack>
      </Modal>

      <Modal
        opened={removing !== undefined}
        title="Supprimer cette actualité"
        onClose={() => setRemoving(undefined)}
        foot={
          <>
            <Spacer />
            <Button onClick={() => setRemoving(undefined)}>La garder</Button>
            <Button
              variant="primary"
              tone="danger"
              onClick={() => {
                const slug = removing?.slug

                setRemoving(undefined)

                if (slug !== undefined) onDelete(slug)
              }}
            >
              Supprimer
            </Button>
          </>
        }
      >
        <Text>
          « {removing?.title} » sera effacée, et son adresse ne mènera plus
          nulle part.
        </Text>
      </Modal>
    </>
  )
}

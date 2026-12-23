// L’aperçu : la page telle que le dépôt la contient, dans un cadre qui dit le
// support regardé. Il est le même objet pour une page et pour un billet —
// deux écrans le portaient chacun, avec la même barre, et divergeaient.
//
// C’est aussi la surface de travail : on y désigne une section en cliquant
// dessus, et on y demande une section de plus entre deux autres. Le dialogue
// avec le cadre passe par `bridge.ts`, dans les deux sens.
//
// Le cadre montre le dernier enregistrement (D96). Il ne redimensionne pas la
// page pour la faire tenir : le rendu bureau est demandé à sa largeur
// d’écran, puis le cadre entier est réduit à l’échelle de la place qu’il a.
// Un aperçu « Bureau » posé dans une colonne de six cents pixels montrait
// sinon la mise en page tablette du site, et disait bureau. La réduction est
// une règle de la feuille, sur la largeur du conteneur, sans mesure en
// JavaScript. Le rendu mobile, lui, tient à sa taille.
//
// La bascule ne fait pas que redimensionner le cadre : elle demande le rendu
// du support à l’aperçu, qui les sert tous les deux (D25). Elle se tient dans la
// barre d’application, à côté de l’action : le cadre ne porte que la page.

import { useEffect, useRef, type ReactNode } from 'react'

import { fromPreview, toPreview } from './bridge.js'
import { Computer, OpenInNew, Smartphone } from './ui/icons.js'
import { Text } from './ui/Text.js'
import { Segmented } from './ui/Toggle.js'

export type Viewport = 'desktop' | 'mobile'

/** Le support d’un appareil : sur un téléphone, on relit la page d’un téléphone. */
export function initialViewport(): Viewport {
  return window.matchMedia('(max-width: 599px)').matches ? 'mobile' : 'desktop'
}

const SUPPORTS = [
  { value: 'desktop' as const, label: <Computer label="Sur ordinateur" /> },
  { value: 'mobile' as const, label: <Smartphone label="Sur téléphone" /> },
]

/** Le support regardé, et la page seule dans un onglet. */
export function StageTools({
  viewport,
  href,
  onViewport,
}: {
  readonly viewport: Viewport
  readonly href: string
  readonly onViewport: (viewport: Viewport) => void
}) {
  return (
    <>
      <a
        className="basalte-icon-button"
        href={href}
        target="_blank"
        rel="noopener"
        aria-label="Voir l’aperçu dans un onglet"
        title="Voir l’aperçu dans un onglet"
      >
        <OpenInNew />
      </a>
      <span className="basalte-support">
        <Segmented
          label="Le support regardé"
          value={viewport}
          items={SUPPORTS}
          onChange={onViewport}
        />
      </span>
    </>
  )
}

export function Stage({
  href,
  viewport,
  selection = '',
  onPick,
  onInsert,
  stale,
  frameKey,
  title,
  empty,
}: {
  /** L’adresse à montrer. Absente, il n’y a rien à montrer. */
  readonly href: string | undefined
  readonly viewport: Viewport
  /** La section choisie, que le cadre souligne. Vide : aucune. */
  readonly selection?: string | undefined
  /** Ce que le clic sur une section dans l’aperçu remonte. */
  readonly onPick?: ((id: string) => void) | undefined
  /** L’identifiant de la section avant laquelle une section est demandée. */
  readonly onInsert?: ((before: string) => void) | undefined
  /** Vrai quand ce qu’on écrit n’est pas encore ce que le cadre montre. */
  readonly stale: boolean
  /** Ce qui, en changeant, recharge le cadre : le dernier enregistrement. */
  readonly frameKey: string
  readonly title: string
  /** Ce que le cadre porte quand il n’a rien à montrer. */
  readonly empty?: ReactNode | undefined
}) {
  const frame = useRef<HTMLIFrameElement>(null)
  /** La dernière section venue de l’aperçu : elle y est déjà sous les yeux. */
  const picked = useRef('')
  /**
   * L’aperçu répond au clic tant que quelqu’un écoute. Sur une entrée fixe —
   * l’en-tête et le pied — il montre l’accueil, dont les sections
   * appartiennent à une autre entrée : personne n’écoute, et le cadre cesse
   * alors de se proposer.
   */
  const live = onPick !== undefined || onInsert !== undefined
  /** Ce que le rendu courant sait, pour n’écouter le canal qu’une fois. */
  const answer = useRef({ onPick, onInsert, selection, live })

  useEffect(() => {
    answer.current = { onPick, onInsert, selection, live }
  })

  useEffect(() => {
    function heard(event: MessageEvent): void {
      const mine = frame.current?.contentWindow

      if (event.origin !== window.location.origin) return
      if (mine === null || mine === undefined || event.source !== mine) return

      const message = fromPreview(event.data)

      if (message === undefined) return

      if (message.kind === 'ready') {
        // Le cadre est remonté — un enregistrement, un changement de page :
        // c’est lui qui redemande la marque, plutôt que le panel qui devine
        // quand la poser. Elle vient en vue, sauf sur la section qu’on venait
        // de désigner dans l’aperçu.
        mine.postMessage(
          toPreview(
            answer.current.selection,
            answer.current.selection !== picked.current,
            answer.current.live,
          ),
          event.origin,
        )
        return
      }

      if (message.kind === 'insert') {
        answer.current.onInsert?.(message.before)
        return
      }

      picked.current = message.id
      answer.current.onPick?.(message.id)
    }

    window.addEventListener('message', heard)

    return () => window.removeEventListener('message', heard)
  }, [])

  useEffect(() => {
    // Choisie depuis le panel, la section vient en vue ; désignée dans
    // l’aperçu, elle y est déjà, et l’y amener ferait sauter la page.
    frame.current?.contentWindow?.postMessage(
      toPreview(selection, selection !== picked.current, live),
      window.location.origin,
    )
  }, [selection, live])

  return (
    <div className="basalte-stage">
      <div className="basalte-stage__screen" data-viewport={viewport}>
        {href !== undefined && stale && (
          <Text className="basalte-stage__note" tone="meta" role="label">
            L’aperçu montre le dernier enregistrement. Enregistrez pour le voir
            se mettre à jour.
          </Text>
        )}

        {href === undefined ? (
          empty
        ) : (
          <div className="basalte-stage__viewport">
            <iframe
              ref={frame}
              key={`${frameKey}-${viewport}`}
              className="basalte-stage__frame"
              title={title}
              src={href}
            />
          </div>
        )}
      </div>
    </div>
  )
}

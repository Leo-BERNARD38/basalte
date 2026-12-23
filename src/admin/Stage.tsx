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
//
// Un enregistrement ne fait pas clignoter l’aperçu : la page neuve se charge
// sous celle qu’on regarde, reprend sa hauteur de défilement, et ne prend sa
// place qu’une fois prête.

import { useEffect, useRef, useState, type ReactNode } from 'react'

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

type StageProps = {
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
}

export function Stage({ href, empty, ...rest }: StageProps) {
  return (
    <div className="basalte-stage">
      {href === undefined ? (
        <div className="basalte-stage__screen">{empty}</div>
      ) : (
        <Sheet href={href} {...rest} />
      )}
    </div>
  )
}

/** Une page chargée dans un cadre. */
type Leaf = {
  readonly key: string
  readonly href: string
  readonly viewport: Viewport
}

function Sheet({
  href,
  viewport,
  selection = '',
  onPick,
  onInsert,
  stale,
  frameKey,
  title,
}: Omit<StageProps, 'href' | 'empty'> & { readonly href: string }) {
  const wanted: Leaf = { key: `${frameKey} ${href}`, href, viewport }
  const [shown, setShown] = useState(wanted)
  /** La première page se découvre en fondu ; les suivantes se substituent. */
  const [first] = useState(wanted.key)
  /** Faux jusqu’à la première page : avant elle, il n’y a rien à garder. */
  const [painted, setPainted] = useState(false)
  const leaves = shown.key === wanted.key ? [shown] : [shown, wanted]

  const holder = useRef<HTMLDivElement>(null)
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
  const answer = useRef({ onPick, onInsert, selection, live, shown })

  useEffect(() => {
    answer.current = { onPick, onInsert, selection, live, shown }
  })

  useEffect(() => {
    function heard(event: MessageEvent): void {
      if (event.origin !== window.location.origin) return

      const from = framesOf(holder.current).find(
        (frame) => frame.contentWindow === event.source,
      )

      if (from === undefined) return

      const message = fromPreview(event.data)

      if (message === undefined) return

      if (message.kind === 'ready') {
        // Le cadre est remonté — un enregistrement, un changement de page :
        // c’est lui qui redemande la marque, plutôt que le panel qui devine
        // quand la poser. Elle vient en vue, sauf sur la section qu’on venait
        // de désigner dans l’aperçu, et sauf si la page est la même : elle
        // reprend alors la hauteur où on la lisait.
        const again =
          painted && from.getAttribute('src') === answer.current.shown.href

        from.contentWindow?.postMessage(
          toPreview(
            answer.current.selection,
            !again && answer.current.selection !== picked.current,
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
  }, [painted])

  useEffect(() => {
    // Choisie depuis le panel, la section vient en vue ; désignée dans
    // l’aperçu, elle y est déjà, et l’y amener ferait sauter la page.
    for (const frame of framesOf(holder.current)) {
      frame.contentWindow?.postMessage(
        toPreview(selection, selection !== picked.current, live),
        window.location.origin,
      )
    }
  }, [selection, live])

  const settle = (leaf: Leaf, frame: HTMLIFrameElement) => {
    setPainted(true)

    if (leaf.key === shown.key) return

    const [before] = framesOf(holder.current)

    if (leaf.href === shown.href && before !== undefined) {
      frame.contentWindow?.scrollTo({
        top: before.contentWindow?.scrollY ?? 0,
        behavior: 'instant',
      })
    }

    setShown(leaf)
  }

  return (
    <div className="basalte-stage__screen" data-viewport={shown.viewport}>
      <div ref={holder} className="basalte-stage__viewport">
        {leaves.map((leaf) => (
          <iframe
            key={leaf.key}
            className="basalte-stage__frame"
            data-first={leaf.key === first ? 'true' : undefined}
            data-pending={
              !painted || leaf.key !== shown.key ? 'true' : undefined
            }
            inert={leaf.key !== shown.key}
            title={title}
            src={leaf.href}
            onLoad={(event) => settle(leaf, event.currentTarget)}
          />
        ))}
      </div>

      {stale && (
        <Text className="basalte-stage__note" tone="meta" role="label">
          Enregistrez pour voir vos changements ici.
        </Text>
      )}
    </div>
  )
}

function framesOf(holder: HTMLElement | null): readonly HTMLIFrameElement[] {
  return holder === null ? [] : [...holder.querySelectorAll('iframe')]
}

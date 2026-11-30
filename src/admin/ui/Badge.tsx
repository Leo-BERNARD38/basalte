// Les marques (D226). Une marque est une pilule basse sur un aplat gris, et
// le point de six pixels qui la précède dit l’état : vert pour ce qui est en
// ligne, l’encre pour ce qui est en cours. Seul un refus prend la couleur de
// sa famille, fond et texte — trois marques colorées côte à côte se
// disputeraient l’attention.

import type { ReactNode } from 'react'

type BadgeProps = {
  readonly tone?: 'muted' | 'refused' | undefined
  readonly dot?: 'ink' | 'online' | undefined
  readonly children: ReactNode
}

export function Badge({ tone, dot, children }: BadgeProps) {
  return (
    <span className="basalte-badge" data-tone={tone}>
      {dot !== undefined && (
        <span
          className="basalte-badge__dot"
          data-tone={dot === 'online' ? 'online' : undefined}
        />
      )}
      {children}
    </span>
  )
}

type MarkProps = {
  /** Les hachures : ce qui n’existe pas encore sur le site. */
  readonly hatched?: boolean | undefined
  readonly children: ReactNode
}

/**
 * La micro-marque de seize pixels : elle tient dans la hauteur d’une ligne de
 * liste, et qualifie celle-ci sans qu’on la quitte du regard.
 */
export function Mark({ hatched, children }: MarkProps) {
  return (
    <span
      className="basalte-mark"
      data-hatched={hatched === true ? 'true' : undefined}
    >
      {children}
    </span>
  )
}

/** Le seul compteur du panel : ce qui attend, à l’encre pleine. */
export function Count({ children }: { readonly children: ReactNode }) {
  return <span className="basalte-count">{children}</span>
}

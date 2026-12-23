// La navigation du panel, et la barre d’application qu’elle encadre (D226).
//
// Les mêmes destinations prennent trois formes, que la feuille choisit selon la
// largeur — un état React qui lirait la largeur redessinerait tout le panel à
// chaque redimensionnement. À partir de 1 200 pixels, une barre latérale : la
// marque du site en tête, une ligne par destination, l’icône et le mot, et le
// compte au pied. Entre 600 et 1 200, la même colonne réduite à ses icônes : le
// mot s’y montre au survol et au focus, en bulle, et reste le nom du bouton.
// Sous 600, une barre en bas, l’icône au-dessus du mot. La forme latérale et la
// barre du bas sont deux éléments, rendus tous les deux.
//
// La barre d’application nomme ce qui est ouvert et porte l’action de l’écran.

import type { ReactNode } from 'react'

import { Count } from './Badge.js'
import { joined } from './Layout.js'

export type Destination<T extends string> = {
  readonly value: T
  readonly label: string
  readonly icon: ReactNode
  /** Ce qui attend derrière la destination : des messages non lus. */
  readonly pending?: number | undefined
}

type NavigationProps<T extends string> = {
  /** `side` : la colonne de gauche, large ou réduite ; `bottom` : la barre du bas. */
  readonly form: 'side' | 'bottom'
  readonly items: readonly Destination<T>[]
  readonly current: T
  readonly onChange: (value: T) => void
  /** Ce que la colonne porte en tête : la marque du site. */
  readonly head?: ReactNode | undefined
  /** La destination que la colonne tient à part, à son pied : le compte. */
  readonly foot?: Destination<T> | undefined
}

export function Navigation<T extends string>({
  form,
  items,
  current,
  onChange,
  head,
  foot,
}: NavigationProps<T>) {
  const entry = (item: Destination<T>) => (
    <button
      type="button"
      className="basalte-nav__item"
      data-on={item.value === current ? 'true' : undefined}
      aria-current={item.value === current ? 'page' : undefined}
      onClick={() => onChange(item.value)}
    >
      <span className="basalte-nav__icon">{item.icon}</span>
      <span className="basalte-nav__label">{item.label}</span>
      {item.pending !== undefined && item.pending > 0 && (
        <Count>{item.pending}</Count>
      )}
    </button>
  )

  return (
    <nav
      className="basalte-nav"
      data-form={form}
      aria-label="Les écrans du panel"
    >
      {form === 'side' && head !== undefined && (
        <div className="basalte-nav__head">{head}</div>
      )}
      <ul className="basalte-nav__list">
        {items.map((item) => (
          <li key={item.value}>{entry(item)}</li>
        ))}
      </ul>
      {form === 'side' && foot !== undefined && (
        <div className="basalte-nav__foot">{entry(foot)}</div>
      )}
    </nav>
  )
}

/**
 * La marque du site : un carré à son initiale, et son nom. La colonne réduite
 * et la barre du bas n’en gardent que le carré.
 */
export function Brand({ name }: { readonly name: string }) {
  return (
    <span className="basalte-brand">
      <span className="basalte-brand__mark" aria-hidden="true">
        {initial(name)}
      </span>
      <span className="basalte-brand__name">{name}</span>
    </span>
  )
}

function initial(text: string): string {
  return (text.trim().charAt(0) || '?').toUpperCase()
}

type TopAppBarProps = {
  /** Le titre de l’écran, et ce qui l’accompagne sur sa ligne. */
  readonly title: ReactNode
  /** L’action de l’écran, et une seule : écrire, enregistrer, mettre en ligne. */
  readonly actions?: ReactNode | undefined
  /**
   * Ce qui n’agit sur rien : l’aide, le compte. Sur un écran étroit, ils
   * restent sur la ligne du titre quand les actions passent dessous.
   */
  readonly tools?: ReactNode | undefined
  readonly className?: string | undefined
}

export function TopAppBar({
  title,
  actions,
  tools,
  className,
}: TopAppBarProps) {
  return (
    <header className={joined('basalte-appbar', className)}>
      <div className="basalte-appbar__heading">{title}</div>
      {actions !== undefined && (
        <div className="basalte-appbar__actions">{actions}</div>
      )}
      {tools !== undefined && (
        <div className="basalte-appbar__tools">{tools}</div>
      )}
    </header>
  )
}

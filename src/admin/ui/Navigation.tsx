// La navigation du panel, et la barre d’application qu’elle encadre (D226).
//
// Les mêmes destinations prennent trois formes, que la feuille choisit selon la
// largeur — un état React qui lirait la largeur redessinerait tout le panel à
// chaque redimensionnement. À partir de 1 200 pixels, une barre latérale : la
// marque du site en tête, une ligne par destination, l’icône et le mot, et la
// roue des réglages au pied. Entre 600 et 1 200, la même colonne réduite à ses
// icônes : le mot s’y montre au survol et au focus, en bulle, et reste le nom
// du bouton. Sous 600, une barre en bas, l’icône au-dessus du mot. La forme
// latérale et la barre du bas sont deux éléments, rendus tous les deux.
//
// La barre d’application tient l’écran ouvert, en fil — l’écran, puis ce qui
// y est ouvert — et le seul endroit où l’on agit sur l’état du site. Le compte
// se tient derrière la roue : au pied de la colonne, ou au bout de la barre
// d’application quand la colonne n’est pas là.

import { useState, type ReactNode } from 'react'

import { Count } from './Badge.js'
import { IconButton } from './Button.js'
import { Settings } from './icons.js'
import { joined } from './Layout.js'
import { Anchor, Menu } from './Overlay.js'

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
  /** Ce que la colonne porte au pied : les réglages. */
  readonly foot?: ReactNode | undefined
}

export function Navigation<T extends string>({
  form,
  items,
  current,
  onChange,
  head,
  foot,
}: NavigationProps<T>) {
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
          <li key={item.value}>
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
          </li>
        ))}
      </ul>
      {form === 'side' && foot !== undefined && (
        <div className="basalte-nav__foot">{foot}</div>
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

/**
 * Les réglages, et le menu qu’ils ouvrent : le compte, et la déconnexion. La
 * roue est une destination de plus au pied de la colonne (`nav`), un bouton
 * d’icône au bout de la barre d’application sinon (D222).
 */
export function AccountMenu({
  label,
  form,
  current,
  children,
}: {
  readonly label: string
  readonly form?: 'nav' | undefined
  /** L’écran du compte est ouvert : la roue porte la marque de l’écran ouvert. */
  readonly current?: boolean | undefined
  readonly children: ReactNode
}) {
  const [opened, setOpened] = useState(false)

  return (
    <Anchor>
      {/* `aria-expanded` et `aria-haspopup`, jamais `toggled` : ce bouton
          déplie un menu, il ne reste pas enfoncé, et `aria-pressed` en même
          temps l’annoncerait comme les deux à la fois. */}
      {form === 'nav' ? (
        <button
          type="button"
          className="basalte-nav__item"
          data-on={current === true ? 'true' : undefined}
          aria-haspopup="true"
          aria-expanded={opened}
          onClick={() => setOpened((state) => !state)}
        >
          <span className="basalte-nav__icon">
            <Settings />
          </span>
          <span className="basalte-nav__label">{label}</span>
        </button>
      ) : (
        <IconButton
          label={label}
          aria-haspopup="true"
          aria-expanded={opened}
          onClick={() => setOpened((state) => !state)}
        >
          <Settings />
        </IconButton>
      )}
      <Menu opened={opened} onClose={() => setOpened(false)} label={label}>
        {children}
      </Menu>
    </Anchor>
  )
}

function initial(text: string): string {
  return (text.trim().charAt(0) || '?').toUpperCase()
}

type TopAppBarProps = {
  /** Le titre de l’écran, et ce qui l’accompagne sur sa ligne. */
  readonly title: ReactNode
  /** L’écran, en tête du fil, quand le titre nomme ce qui y est ouvert. */
  readonly context?: ReactNode | undefined
  /** Ce qui agit sur l’état du site : enregistrer, mettre en ligne. */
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
  context,
  actions,
  tools,
  className,
}: TopAppBarProps) {
  return (
    <header className={joined('basalte-appbar', className)}>
      <div className="basalte-appbar__heading">
        {context !== undefined && (
          <>
            <span className="basalte-appbar__context">{context}</span>
            <span className="basalte-appbar__slash" aria-hidden="true">
              /
            </span>
          </>
        )}
        {title}
      </div>
      {actions !== undefined && (
        <div className="basalte-appbar__actions">{actions}</div>
      )}
      {tools !== undefined && (
        <div className="basalte-appbar__tools">{tools}</div>
      )}
    </header>
  )
}

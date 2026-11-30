// Les boutons du panel (D226). Trois formes, et l’ordre est celui de
// l’engagement : le plein, à l’encre, fait ; le cerné propose ; le nu annule
// ou accompagne. Le ton de danger se pose sur n’importe laquelle et dit qu’on
// détruit. Le bouton-icône est nu jusqu’au survol, et le bouton posé sur
// l’aperçu est le seul à porter une ombre.

import type { ComponentProps, ReactNode } from 'react'

import { joined } from './Layout.js'

export type Variant = 'primary' | 'secondary' | 'ghost'

type ButtonProps = Omit<ComponentProps<'button'>, 'type'> & {
  /** Seul un formulaire en demande un autre : il soumet, et le navigateur
      vérifie alors ce que les champs exigent. */
  readonly type?: 'button' | 'submit' | undefined
  readonly variant?: Variant | undefined
  readonly tone?: 'danger' | undefined
  readonly size?: 'xs' | 'sm' | undefined
  readonly block?: boolean | undefined
  readonly busy?: boolean | undefined
  /** L’icône qui précède le libellé. */
  readonly icon?: ReactNode | undefined
  readonly children: ReactNode
}

export function Button({
  type = 'button',
  variant = 'secondary',
  tone,
  size,
  block,
  busy,
  icon,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={joined('basalte-button', className)}
      data-variant={variant}
      data-tone={tone}
      data-size={size}
      data-block={block === true ? 'true' : undefined}
      disabled={disabled === true || busy === true}
      {...rest}
    >
      {busy === true ? <Spinner /> : icon}
      {children}
    </button>
  )
}

type IconButtonProps = Omit<ComponentProps<'button'>, 'type'> & {
  /** Ce qu’un lecteur d’écran annonce : une icône seule ne se lit pas. */
  readonly label: string
  readonly variant?: 'primary' | 'secondary' | undefined
  readonly size?: 'sm' | undefined
  /** Un bouton-icône qui tient un état : choisi, il garde le fond du survol. */
  readonly toggled?: boolean | undefined
  readonly children: ReactNode
}

export function IconButton({
  label,
  variant,
  size,
  toggled,
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={joined('basalte-icon-button', className)}
      data-variant={variant}
      data-size={size}
      data-toggled={toggled === true ? 'true' : undefined}
      aria-label={label}
      aria-pressed={toggled}
      title={label}
      {...rest}
    >
      {children}
    </button>
  )
}

type FabProps = Omit<ComponentProps<'button'>, 'type'> & {
  readonly label: string
  readonly icon: ReactNode
  /** Le libellé écrit à côté de l’icône, quand la place le permet. */
  readonly extended?: boolean | undefined
}

/**
 * Le bouton posé sur l’aperçu : l’action première d’un écran quand le volet
 * est replié, un plein à l’encre en pilule, qui flotte et porte donc une ombre.
 */
export function Fab({ label, icon, extended, className, ...rest }: FabProps) {
  return (
    <button
      type="button"
      className={joined('basalte-fab', className)}
      data-extended={extended === true ? 'true' : undefined}
      aria-label={label}
      title={extended === true ? undefined : label}
      {...rest}
    >
      {icon}
      {extended === true && label}
    </button>
  )
}

/** L’attente circulaire, à la couleur de ce qui l’entoure. */
export function Spinner() {
  return <span className="basalte-spinner" />
}

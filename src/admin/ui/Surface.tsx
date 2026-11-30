// Les surfaces (D226). Une carte est un plan blanc posé sur le fond gris : un
// filet d’un pixel, le grand rayon, et aucune ombre — l’ombre est à ce qui
// flotte. Ce qui est en retrait dans une carte — un groupe de champs, une
// citation, un état vide — prend le fond de la page sous le même filet.
//
// Une carte `fill` tient la hauteur qu’on lui laisse et confie le défilement à
// son corps : son en-tête reste lisible pendant qu’on parcourt ce qu’elle
// contient. C’est la carte qui tient, pas la colonne autour d’elle.

import type { ComponentProps, ReactNode } from 'react'

import { ErrorMark } from './icons.js'
import { joined } from './Layout.js'
import { Text } from './Text.js'

type CardProps = ComponentProps<'div'> & {
  /** En retrait : le fond de la page sous le filet, pour ce qu’on cite. */
  readonly tone?: 'raised' | undefined
  readonly nested?: boolean | undefined
  readonly pad?: 'sm' | 'lg' | undefined
  /** La carte prend la hauteur offerte ; son corps porte le défilement. */
  readonly fill?: boolean | undefined
  readonly children: ReactNode
}

export function Card({
  tone,
  nested,
  pad,
  fill,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={joined('basalte-card', className)}
      data-tone={tone}
      data-nested={nested === true ? 'true' : undefined}
      data-pad={pad}
      data-fill={fill === true ? 'true' : undefined}
      {...rest}
    >
      {children}
    </div>
  )
}

/** L’en-tête d’une carte `fill` : il ne défile pas et ne rétrécit pas. */
export function CardHead({
  className,
  children,
  ...rest
}: ComponentProps<'div'>) {
  return (
    <div className={joined('basalte-card__head', className)} {...rest}>
      {children}
    </div>
  )
}

/** Le corps d’une carte `fill` : c’est lui, et lui seul, qui défile. */
export function CardBody({
  className,
  children,
  ...rest
}: ComponentProps<'div'>) {
  return (
    <div className={joined('basalte-card__body', className)} {...rest}>
      {children}
    </div>
  )
}

type BannerProps = ComponentProps<'div'> & {
  readonly tone?: 'refused' | 'watch' | 'raised' | undefined
  readonly hatched?: boolean | undefined
  readonly children: ReactNode
}

export function Banner({
  tone,
  hatched,
  className,
  children,
  ...rest
}: BannerProps) {
  return (
    <div
      className={joined('basalte-banner', className)}
      data-tone={tone}
      data-hatched={hatched === true ? 'true' : undefined}
      role={tone === 'refused' ? 'alert' : undefined}
      aria-live={tone === 'watch' ? 'polite' : undefined}
      {...rest}
    >
      {children}
    </div>
  )
}

/**
 * Ce qui a échoué au niveau du site, et qui n’est attaché à aucun champ : une
 * mise en ligne qui n’a pas abouti, un enregistrement que le serveur a refusé
 * en bloc. Le bandeau traverse la fenêtre sous la barre d’application, sur le
 * fond du refus — il n’appartient à aucun écran, il ne défile pas, et il reste
 * jusqu’à ce que la cause disparaisse.
 *
 * C’est la forme réservée à l’**annonce** : une icône, un titre, une
 * précision, rien à cliquer. Ce qui se corrige champ par champ reste dans la
 * page, où le clic mène à l’endroit fautif (D166).
 */
export function Alert({
  title,
  children,
}: {
  readonly title: string
  readonly children?: ReactNode | undefined
}) {
  return (
    <div className="basalte-alert" role="alert">
      <ErrorMark />
      <span className="basalte-alert__text">
        <strong>{title}</strong>
        {children !== undefined && (
          <span className="basalte-alert__note">{children}</span>
        )}
      </span>
    </div>
  )
}

type EmptyProps = {
  readonly title: string
  readonly note?: string | undefined
  readonly children?: ReactNode | undefined
}

/** L’état vide : ce qui dit ce qui arrivera là, et jamais une erreur. */
export function Empty({ title, note, children }: EmptyProps) {
  return (
    <div className="basalte-empty">
      <strong>{title}</strong>
      {note !== undefined && <Text tone="meta">{note}</Text>}
      {children}
    </div>
  )
}

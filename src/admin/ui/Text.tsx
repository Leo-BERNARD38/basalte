// La typographie du panel (D226) : six tailles, trois graisses, deux encres.
// Un titre est d’écran, de carte ou de partie ; un texte est de corps,
// d’étiquette ou de légende, et le contraste vient de la graisse et de
// l’encre avant la taille. Le chiffre passe en chasse fixe pour qu’une
// colonne s’aligne.

import type { ComponentProps, ReactNode } from 'react'

import { joined } from './Layout.js'

export type TextRole = 'body' | 'label' | 'caption'

export type TitleRole = 'headline' | 'title' | 'subtitle'

type TextProps = ComponentProps<'span'> & {
  readonly tone?: 'muted' | 'meta' | 'refused' | 'strong' | undefined
  /** Le corps par défaut ; l’étiquette pour la méta, la légende en dessous. */
  readonly role?: TextRole | undefined
  readonly children: ReactNode
}

type TitleProps = ComponentProps<'h2'> & {
  /** Le titre de carte par défaut ; le titre d’écran au rang 1. */
  readonly role?: TitleRole | undefined
  /** Le rang dans le plan de la page. Un écran en porte un et un seul. */
  readonly level?: 1 | undefined
  readonly children: ReactNode
}

export function Text({ tone, role, className, children, ...rest }: TextProps) {
  return (
    <span
      className={joined('basalte-text', className)}
      data-tone={tone}
      data-role={role}
      {...rest}
    >
      {children}
    </span>
  )
}

export function Title({
  role,
  level,
  className,
  children,
  ...rest
}: TitleProps) {
  const Tag = level === 1 ? 'h1' : 'h2'

  return (
    <Tag
      className={joined('basalte-title', className)}
      data-role={role ?? (level === 1 ? 'headline' : undefined)}
      {...rest}
    >
      {children}
    </Tag>
  )
}

/** La ligne de contexte : ce qu’on lit sans le chercher, et jamais une phrase. */
export function Eyebrow({
  className,
  children,
  ...rest
}: ComponentProps<'span'>) {
  return (
    <span className={joined('basalte-eyebrow', className)} {...rest}>
      {children}
    </span>
  )
}

/**
 * Le pluriel français : zéro et un restent au singulier. Écrit à la main, il
 * s’oublie — « 1 sections » se lisait dans le menu des pages.
 */
export function plural(count: number, one: string, many = `${one}s`): string {
  return count > 1 ? many : one
}

/** Un chiffre, une empreinte, un horodatage. */
export function Mono({ className, children, ...rest }: ComponentProps<'span'>) {
  return (
    <span className={joined('basalte-mono', className)} {...rest}>
      {children}
    </span>
  )
}

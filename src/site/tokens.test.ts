import { describe, expect, it } from 'vitest'

import { resolveTokens, tokenNames, tokensToCss } from './tokens.js'

describe('resolveTokens', () => {
  it('sans réglage, rend le jeu complet du socle', () => {
    const tokens = resolveTokens()

    expect(tokens.color.bg).toMatch(/^#/)
    expect(Object.keys(tokens.space)).toHaveLength(10)
    expect(Object.keys(tokens.text)).toEqual([
      'xs',
      'sm',
      'base',
      'lg',
      'xl',
      '2xl',
      '3xl',
      '4xl',
      '5xl',
    ])
  })

  it('ne remplace que ce que le site déclare', () => {
    const base = resolveTokens()
    const tokens = resolveTokens({ color: { accent: '#c81e5a' } })

    expect(tokens.color.accent).toBe('#c81e5a')
    expect(tokens.color.bg).toBe(base.color.bg)
  })

  it('refuse une famille que le socle ne porte pas', () => {
    expect(() => resolveTokens({ glow: { md: '0 0 1px' } } as never)).toThrow(
      /« glow »/,
    )
  })

  it('accepte un nom que le site ajoute dans une famille du socle', () => {
    const tokens = resolveTokens({
      color: { accentSoft: '#dfe7ff' },
      shadow: { card: '0 1px 2px rgb(0 0 0 / 0.08)' },
    })

    expect(tokens.color['accentSoft']).toBe('#dfe7ff')
    expect(tokenNames(tokens)).toContain('--color-accent-soft')
    expect(tokenNames(tokens)).toContain('--shadow-card')
    expect(tokensToCss(tokens)).toContain('--color-accent-soft:#dfe7ff')
  })

  it('refuse un nom qui ne donnerait pas une variable CSS', () => {
    expect(() => resolveTokens({ color: { 'accent-soft': '#000' } })).toThrow(
      /« color.accent-soft »/,
    )
  })

  it('refuse une valeur qui sortirait de sa feuille', () => {
    expect(() =>
      resolveTokens({ color: { accent: 'red}</style><script>' } }),
    ).toThrow(/« color.accent »/)
    expect(() => resolveTokens({ color: { accent: ' ' } })).toThrow(
      /« color.accent »/,
    )
  })

  it('porte le caractère des titres', () => {
    const tokens = resolveTokens({ align: { heading: 'start' } })

    expect(tokens.align.heading).toBe('start')
    expect(tokens.weight.title).toBe('600')
    expect(tokens.tracking.title).toBe('-0.02em')
    expect(tokens.leading.title).toBe('1.15')
  })
})

describe('tokensToCss', () => {
  it('nomme les variables comme design.md les décrit', () => {
    const css = tokensToCss(resolveTokens())

    expect(css).toContain('--color-accent-fg:')
    expect(css).toContain('--color-contrast-fg:')
    expect(css).toContain('--color-surface:')
    expect(css).toContain('--text-5xl:')
    expect(css).toContain('--space-10:')
    expect(css).toContain('--radius-xl:')
    expect(css).toContain('--space-1:')
    expect(css).toContain('--width-content:')
    expect(css).toContain('--font-title:')
    expect(css).toContain('--radius-sm:')
  })

  it('porte les variables sur :root', () => {
    const css = tokensToCss(resolveTokens({ color: { fg: '#101010' } }))

    expect(css.startsWith(':root{')).toBe(true)
    expect(css.endsWith('}')).toBe(true)
    expect(css).toContain('--color-fg:#101010')
  })
})

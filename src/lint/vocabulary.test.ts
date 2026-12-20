import { describe, expect, it } from 'vitest'
import { resolveTokens, tokenNames } from '../site/tokens.js'
import { unknownTokens } from './vocabulary.js'

const known = tokenNames(resolveTokens({ color: { accentSoft: '#dfe7ff' } }))

function block(style: string, template = '<section></section>'): string {
  return ['---', '---', template, '<style>', style, '</style>'].join('\n')
}

describe('unknownTokens', () => {
  it('laisse passer un token du socle et un token du site', () => {
    const source = block(
      '  .a { color: var(--color-accent); background: var(--color-accent-soft); }',
    )

    expect(unknownTokens('A.astro', source, known)).toEqual([])
  })

  it('refuse un token que personne ne déclare, à sa ligne', () => {
    const source = block('  .a { color: var(--color-acent); }')
    const [found] = unknownTokens('A.astro', source, known)

    expect(found?.rule).toBe('style/token')
    expect(found?.line).toBe(5)
    expect(found?.message).toContain('--color-acent')
  })

  it('laisse passer une variable que le fichier pose lui-même', () => {
    const source = block(
      '  .a { --columns: 3; grid-template-columns: repeat(var(--columns), 1fr); width: var(--ratio); }',
      '<section style="--ratio: 40%"></section>',
    )

    expect(unknownTokens('A.astro', source, known)).toEqual([])
  })

  it('ne lit que la feuille d’un composant, et toute une feuille commune', () => {
    const source = '.a { color: var(--nope); }'

    expect(unknownTokens('A.astro', source, known)).toEqual([])
    expect(unknownTokens('base.css', source, known, true)).toHaveLength(1)
  })
})

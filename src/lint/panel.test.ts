import { describe, expect, it } from 'vitest'

import { tokens } from '../admin/tokens.js'
import { contrast, MINIMUM_RATIO } from './contrast.js'
import {
  GRAPHIC_RATIO,
  panelContrast,
  panelPairs,
  seedContrast,
} from './panel.js'

const PLANES = ['canvas', 'surface', 'fill', 'fillHover']

describe('le plancher de contraste du panel', () => {
  it('tient sur chaque paire que le panel superpose vraiment', () => {
    const failing = panelPairs()
      .map((pair) => ({
        pair,
        measured: contrast(pair.frontValue, pair.backValue) ?? 0,
      }))
      .filter((entry) => entry.measured < entry.pair.ratio)
      .map(
        (entry) =>
          `${entry.pair.front} sur ${entry.pair.back} : ${entry.measured.toFixed(2)} < ${entry.pair.ratio}`,
      )

    expect(failing).toEqual([])
  })

  it('ne rend aucune remarque tant que les tokens tiennent', () => {
    expect(panelContrast('src/admin/tokens.ts')).toEqual([])
  })

  it('couvre les deux encres sur chaque plan, dans les deux modes', () => {
    const pairs = panelPairs()

    for (const mode of ['light', 'dark']) {
      for (const ink of ['text', 'textMuted']) {
        const backs = new Set(
          pairs
            .filter((pair) => pair.front === `${mode}.${ink}`)
            .map((pair) => pair.back),
        )

        for (const plane of PLANES) {
          expect(
            backs.has(`${mode}.${plane}`),
            `${mode}.${ink} sur ${plane}`,
          ).toBe(true)
        }
      }
    }
  })

  it('lit le bouton plein : son encre sur l’encre pleine, au repos et survolé', () => {
    const backs = new Set(
      panelPairs()
        .filter((pair) => pair.front === 'light.onSolid')
        .map((pair) => pair.back),
    )

    expect(backs).toEqual(new Set(['light.solid', 'light.solidHover']))
  })

  it('lit ce qui porte une valeur au seuil du graphique, le texte au sien', () => {
    const pairs = panelPairs()
    const ring = pairs.find(
      (pair) => pair.front === 'light.accent' && pair.ratio === GRAPHIC_RATIO,
    )
    const ink = pairs.find((pair) => pair.front === 'light.text')

    expect(ring).toBeDefined()
    expect(ink?.ratio).toBe(MINIMUM_RATIO)
  })

  it('tient dehors ce qui sépare ou décore, et le tient nommément', () => {
    const fronts = new Set(panelPairs().map((pair) => pair.front))

    // Le filet entre deux plans ne porte aucune information : le mesurer
    // obligerait à l’assombrir jusqu’à ce qu’il se lise comme du contenu.
    expect(fronts.has('light.border')).toBe(false)
    expect(fronts.has('dark.border')).toBe(false)
    expect(fronts.has('light.borderStrong')).toBe(false)
  })

  it('mesure la graine d’un site, et n’a rien à redire à une couleur franche', () => {
    expect(seedContrast('site.config.ts', '#2f5bea')).toEqual([])
  })

  it('refuserait une encre trop claire — la règle mord', () => {
    expect(contrast('#9ea3af', tokens.color.light.surface)).toBeLessThan(
      MINIMUM_RATIO,
    )
    expect(contrast('#7d7d7d', tokens.color.light.surface)).toBeLessThan(
      MINIMUM_RATIO,
    )
  })
})

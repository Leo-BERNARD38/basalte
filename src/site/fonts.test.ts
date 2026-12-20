import { describe, expect, it } from 'vitest'
import { fontsToCss, preloadedFonts, resolveFonts } from './fonts.js'

describe('resolveFonts', () => {
  it('ne rend rien pour un site qui ne déclare aucune police', () => {
    expect(resolveFonts()).toEqual([])
  })

  it('remplit ce qu’une déclaration laisse au socle', () => {
    expect(
      resolveFonts([{ family: 'Fraunces', src: '/fonts/fraunces.woff2' }]),
    ).toEqual([
      {
        family: 'Fraunces',
        src: '/fonts/fraunces.woff2',
        weight: '400',
        style: 'normal',
        display: 'swap',
        preload: false,
      },
    ])
  })

  it('refuse un fichier servi par un tiers, ou hors du dossier des polices', () => {
    for (const src of [
      'https://fonts.gstatic.com/s/x.woff2',
      '/media/x.woff2',
      '/fonts/../x.woff2',
      '/fonts/x.ttf',
    ]) {
      expect(() => resolveFonts([{ family: 'X', src }])).toThrow(
        /public\/fonts/,
      )
    }
  })

  it('refuse un nom, une graisse ou un affichage qui sortiraient de la feuille', () => {
    const src = '/fonts/x.woff2'

    expect(() => resolveFonts([{ family: 'X"}', src }])).toThrow(
      /nom de police/,
    )
    expect(() => resolveFonts([{ family: 'X', src, weight: 'bold' }])).toThrow(
      /graisse/,
    )
    expect(() =>
      resolveFonts([{ family: 'X', src, display: 'auto' as never }]),
    ).toThrow(/affichage/)
    expect(() =>
      resolveFonts([{ family: 'X', src, style: 'oblique' as never }]),
    ).toThrow(/style/)
  })
})

describe('fontsToCss', () => {
  it('écrit un @font-face par fichier', () => {
    const fonts = resolveFonts([
      { family: 'Fraunces', src: '/fonts/fraunces.woff2', weight: '100 900' },
      {
        family: 'Fraunces',
        src: '/fonts/fraunces-italic.woff2',
        style: 'italic',
        display: 'optional',
      },
    ])

    expect(fontsToCss(fonts)).toBe(
      '@font-face{font-family:"Fraunces";src:url("/fonts/fraunces.woff2") format("woff2");font-weight:100 900;font-style:normal;font-display:swap}' +
        '@font-face{font-family:"Fraunces";src:url("/fonts/fraunces-italic.woff2") format("woff2");font-weight:400;font-style:italic;font-display:optional}',
    )
  })
})

describe('preloadedFonts', () => {
  it('ne rend que les fichiers demandés d’avance, une fois chacun', () => {
    const fonts = resolveFonts([
      { family: 'A', src: '/fonts/a.woff2', preload: true },
      { family: 'A', src: '/fonts/a.woff2', preload: true, style: 'italic' },
      { family: 'B', src: '/fonts/b.woff2' },
    ])

    expect(preloadedFonts(fonts)).toEqual(['/fonts/a.woff2'])
  })
})

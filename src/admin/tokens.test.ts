// Les valeurs vivent dans `tokens.ts`, et `panel.css` les pose en variables.
// Écrites deux fois, elles divergeraient : ce test les compare, si bien que la
// feuille n’a pas à être générée pour rester juste.
//
// La feuille pose un seul bloc `:root`, où chaque couleur dit ses deux modes
// en `light-dark()`. Le test le lit, et il doit dire exactement ce que le
// module dit.

import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { tokens } from './tokens.js'

const PREFIX = '--panel-'

const sheet = readFileSync(new URL('./panel.css', import.meta.url), 'utf8')

/** Le `:root` de la feuille, fermé par une accolade en début de ligne. */
function rootBlock(): string {
  const opened = sheet.indexOf(':root {')
  const closed = sheet.indexOf('\n}', opened)

  return sheet.slice(opened, closed)
}

/**
 * Une valeur CSS réduite à ce qu’elle dit. Prettier replie les longues sur
 * plusieurs lignes et aligne leurs parenthèses : sans cette mise à plat, une
 * dégradé identique se lirait comme deux valeurs différentes.
 */
function plain(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s*,\s*/g, ',')
    .trim()
}

function declared(block: string): Map<string, string> {
  const found = new Map<string, string>()

  for (const [, name, value] of block.matchAll(
    /(--panel-[a-z0-9-]+)\s*:\s*([^;]+);/g,
  )) {
    if (name !== undefined && value !== undefined) found.set(name, plain(value))
  }

  return found
}

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

/** Tout ce que le bloc doit poser : les couleurs dans leurs deux modes, et le reste. */
function expected(): Map<string, string> {
  const flat = new Map<string, string>()

  for (const [role, light] of Object.entries(tokens.color.light)) {
    const dark = tokens.color.dark[role as keyof typeof tokens.color.dark]

    flat.set(`${PREFIX}color-${kebab(role)}`, `light-dark(${light},${dark})`)
  }

  for (const [family, value] of Object.entries(tokens)) {
    if (family === 'color') continue

    if (typeof value === 'string') {
      flat.set(`${PREFIX}${kebab(family)}`, plain(value))
      continue
    }

    for (const [name, nested] of Object.entries(value)) {
      flat.set(`${PREFIX}${kebab(family)}-${kebab(name)}`, plain(nested))
    }
  }

  return flat
}

describe('les tokens du panel', () => {
  it('sont tous posés par la feuille, à la même valeur', () => {
    const posed = declared(rootBlock())

    for (const [name, value] of expected()) {
      expect(posed.get(name), `« ${name} » manque à panel.css`).toBe(value)
    }
  })

  it('n’en laissent aucun orphelin dans la feuille', () => {
    const known = expected()
    const orphans = [...declared(rootBlock()).keys()].filter(
      (name) => !known.has(name),
    )

    expect(orphans).toEqual([])
  })

  it('donnent aux deux modes les mêmes rôles', () => {
    expect(Object.keys(tokens.color.dark)).toEqual(
      Object.keys(tokens.color.light),
    )
  })

  it('portent une police, une largeur et les hachures', () => {
    const posed = declared(rootBlock())

    expect(posed.get('--panel-font-sans')).toContain('Inter')
    expect(posed.get('--panel-width-phone')).toBe('414px')
    expect(posed.get('--panel-hatch')).toContain('repeating-linear-gradient')
  })
})

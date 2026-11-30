import { describe, expect, it } from 'vitest'

import {
  applyAppearance,
  BOOT,
  DEFAULT_APPEARANCE,
  readAppearance,
  STORAGE_KEY,
  writeAppearance,
} from './appearance.js'

function memory(): Map<string, string> & {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
} {
  const map = new Map<string, string>()

  return Object.assign(map, {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  })
}

describe('l’apparence choisie par appareil', () => {
  it('vaut le défaut quand rien n’est rangé, ou n’importe quoi', () => {
    const storage = memory()

    expect(readAppearance(storage)).toEqual(DEFAULT_APPEARANCE)

    storage.setItem(STORAGE_KEY, '{')
    expect(readAppearance(storage)).toEqual(DEFAULT_APPEARANCE)

    storage.setItem(STORAGE_KEY, JSON.stringify({ mode: 'sepia', seed: 'red' }))
    expect(readAppearance(storage)).toEqual(DEFAULT_APPEARANCE)
  })

  it('se range, et se relit', () => {
    const storage = memory()

    writeAppearance(storage, { mode: 'dark' })

    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')).toEqual({
      mode: 'dark',
    })
    expect(readAppearance(storage)).toEqual({ mode: 'dark' })
  })

  it('garde le mode d’une entrée qui portait aussi une graine', () => {
    const storage = memory()

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: 'light', seed: '#2f5bea', light: {}, dark: {} }),
    )

    expect(readAppearance(storage)).toEqual({ mode: 'light' })
  })

  it('efface ce qu’il avait rangé quand on revient au défaut', () => {
    const storage = memory()

    writeAppearance(storage, { mode: 'dark' })
    writeAppearance(storage, DEFAULT_APPEARANCE)

    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('pose le mode forcé sur la racine, et le retire au défaut', () => {
    const page = { style: { colorScheme: '' } }

    applyAppearance({ mode: 'dark' }, page)
    expect(page.style.colorScheme).toBe('dark')

    applyAppearance(DEFAULT_APPEARANCE, page)
    expect(page.style.colorScheme).toBe('')
  })

  it('amorce depuis la clé rangée, en ne posant que le mode', () => {
    expect(BOOT).toContain(STORAGE_KEY)
    expect(BOOT).toContain('colorScheme')
    expect(BOOT).not.toContain('setProperty')
    expect(BOOT.startsWith('(function(){try{')).toBe(true)
  })
})

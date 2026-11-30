// L’apparence du panel, choisie par appareil : le mode (D208, D226).
//
// Le panel suit le système par défaut (D197). Ce module tient ce qu’un client
// règle par-dessus, dans « Compte » : un mode forcé — clair ou sombre quel que
// soit l’écran. La couleur, elle, n’est plus un réglage d’appareil : c’est
// l’accent du site, et lui seul (D226).
//
// Le réglage vit dans le navigateur, pas sur le serveur : c’est un confort
// d’appareil, comme la taille d’une police, et il doit s’appliquer avant que
// l’island monte, faute de quoi le panel clignote du clair au sombre à chaque
// ouverture. La feuille pose chaque couleur en `light-dark()` : forcer un mode
// revient à poser `color-scheme` sur `<html>`, et rien d’autre.
//
// Un module pur : l’island l’importe, `admin.astro` aussi, et rien de
// `src/server/` n’y entre (`island.test.ts`).

export type Mode = 'light' | 'dark'

export type Preference = 'system' | Mode

export type Appearance = {
  readonly mode: Preference
}

export const STORAGE_KEY = 'basalte-panel-appearance'

export const DEFAULT_APPEARANCE: Appearance = { mode: 'system' }

export const PREFERENCES: readonly {
  readonly value: Preference
  readonly label: string
}[] = [
  { value: 'system', label: 'Système' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
]

type Storage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function isPreference(value: unknown): value is Preference {
  return value === 'system' || value === 'light' || value === 'dark'
}

/**
 * Ce que le navigateur a retenu. Une valeur absente ou abîmée vaut le
 * défaut : rien ici ne doit empêcher le panel de s’ouvrir. Une entrée d’une
 * version antérieure, qui portait aussi une graine, garde son mode.
 */
export function readAppearance(storage: Storage): Appearance {
  try {
    const raw = storage.getItem(STORAGE_KEY)

    if (raw === null) return DEFAULT_APPEARANCE

    const parsed: unknown = JSON.parse(raw)

    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_APPEARANCE
    }

    const mode = (parsed as Record<string, unknown>)['mode']

    return isPreference(mode) ? { mode } : DEFAULT_APPEARANCE
  } catch {
    return DEFAULT_APPEARANCE
  }
}

/**
 * Ce que le navigateur retient. Le défaut n’est pas rangé — il s’efface, et
 * le panel repart du système.
 */
export function writeAppearance(
  storage: Storage,
  appearance: Appearance,
): void {
  if (appearance.mode === 'system') {
    storage.removeItem(STORAGE_KEY)

    return
  }

  storage.setItem(STORAGE_KEY, JSON.stringify({ mode: appearance.mode }))
}

type Root = {
  readonly style: { colorScheme: string }
}

/** Pose le mode sur `<html>`. Le système rend la main à la feuille. */
export function applyAppearance(appearance: Appearance, root: Root): void {
  root.style.colorScheme = appearance.mode === 'system' ? '' : appearance.mode
}

/**
 * Le script d’amorçage, inline dans `<head>` avant toute feuille : il lit ce
 * que `writeAppearance` a rangé et pose le mode. Il se tait sur tout ce qui
 * manque — un navigateur sans stockage, une valeur abîmée — parce qu’une
 * erreur ici est une page blanche.
 */
export const BOOT = [
  '(function(){try{',
  `var a=JSON.parse(localStorage.getItem('${STORAGE_KEY}'));`,
  "if(a&&(a.mode==='light'||a.mode==='dark'))",
  'document.documentElement.style.colorScheme=a.mode',
  '}catch(e){}})()',
].join('')

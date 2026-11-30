// L’accent du panel, tiré d’une seule graine (D195, D226).
//
// Le panel est gris : ses neutres et ses trois tons d’état sont fixes, écrits
// dans `tokens.ts`. Un seul rôle change d’un site à l’autre — l’accent, qui
// dit ce qui se clique et ce qui a le focus —, et il se tire de la graine que
// le site déclare par `panel: { seed }`. Sans graine, c’est le bleu du panel.
//
// La teinte et le chroma se lisent en OKLCH ; le ton, lui, est la clarté L*
// de CIELAB (D196). C’est elle qui porte la garantie : à 47, un blanc posé
// dessus se lit à 4,5:1 ; à 45, l’accent se lit sur le fond ; à 72, sur le
// fond sombre — quelle que soit la teinte. `basalte lint` le mesure ensuite.
//
// Le module n’importe que `tokens.ts`, qui n’importe rien : `admin.astro` le
// lit côté serveur, les tests et le lint depuis Node, et rien du panel ne le
// charge — la feuille pose l’accent par défaut, celui d’un site arrive en
// `<style>` inline.

import { tokens } from './tokens.js'

export type Mode = 'light' | 'dark'

/** La graine du panel quand le site n’en déclare pas : un bleu franc. */
export const DEFAULT_SEED = '#0070f3'

export const ACCENT_ROLES = [
  'accent',
  'accentHover',
  'onAccent',
  'accentText',
  'accentSubtle',
] as const

export type AccentRole = (typeof ACCENT_ROLES)[number]

export type Accent = Readonly<Record<AccentRole, string>>

export type Role = keyof typeof tokens.color.light

/** Tous les rôles d’un mode : les neutres fixes, et l’accent d’une graine. */
export type Scheme = Readonly<Record<Role, string>>

/** Sous ce chroma, une graine est grise, et son accent le reste. */
const NEUTRAL_CHROMA = 0.02

/**
 * Le ton de chaque rôle de l’accent, en clair puis en sombre, et la part du
 * chroma de la graine qu’il garde. Le survol fonce dans les deux modes : un
 * survol plus clair, en sombre, ne porterait plus le blanc à 4,5:1.
 */
const TONES: Readonly<Record<AccentRole, readonly [number, number, number]>> = {
  accent: [47, 47, 1],
  accentHover: [41, 42, 1],
  onAccent: [100, 100, 0],
  accentText: [45, 72, 1],
  accentSubtle: [95, 14, 0.25],
}

/** L’accent d’une graine, dans un mode. */
export function accent(seed: string, mode: Mode): Accent {
  const [, seedChroma, hue] = toLch(seed)
  const chroma =
    seedChroma < NEUTRAL_CHROMA ? seedChroma : clamp(seedChroma, 0.1, 0.2)
  const result: Partial<Record<AccentRole, string>> = {}

  for (const role of ACCENT_ROLES) {
    const [light, dark, share] = TONES[role]

    result[role] = tone(hue, chroma * share, mode === 'light' ? light : dark)
  }

  return result as Accent
}

/** Le schéma complet d’une graine : les neutres du panel, et son accent. */
export function scheme(seed: string, mode: Mode): Scheme {
  return { ...tokens.color[mode], ...accent(seed, mode) }
}

/**
 * La feuille qui pose l’accent d’une graine par-dessus celui de
 * `panel.css`, dans les deux modes à la fois. Le sélecteur porte l’attribut
 * exprès : l’ordre des feuilles dans `<head>` diffère entre le développement
 * et le build, et une spécificité plus haute gagne dans les deux (D199).
 */
export function schemeCss(seed: string): string {
  const light = accent(seed, 'light')
  const dark = accent(seed, 'dark')
  const declarations = ACCENT_ROLES.map(
    (role) =>
      `--panel-color-${kebab(role)}:light-dark(${light[role]},${dark[role]})`,
  )

  return `:root[data-seed]{${declarations.join(';')}}`
}

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

/**
 * La couleur d’un ton, pour une teinte et un chroma. Le ton est L* : la
 * luminance qu’il désigne est cherchée sur la clarté OKLab, et le chroma
 * descend juste assez pour que la couleur tienne dans sRGB.
 */
export function tone(hue: number, chroma: number, value: number): string {
  if (value <= 0) return '#000000'
  if (value >= 100) return '#ffffff'

  const target = luminanceOf(value)
  let low = 0
  let high = 1

  for (let step = 0; step < 24; step += 1) {
    const middle = (low + high) / 2
    const [, , , luminance] = fit(middle, chroma, hue)

    if (luminance < target) low = middle
    else high = middle
  }

  const [red, green, blue] = fit((low + high) / 2, chroma, hue)

  return `#${channel(red)}${channel(green)}${channel(blue)}`
}

/** La luminance relative d’une clarté L*. */
function luminanceOf(lightness: number): number {
  return lightness <= 8 ? lightness / 903.2963 : ((lightness + 16) / 116) ** 3
}

/**
 * Les trois canaux linéaires d’une couleur OKLCH ramenée dans sRGB, et leur
 * luminance. Le chroma est réduit par dichotomie jusqu’à ce que la couleur
 * tienne : la clarté ne bouge pas, donc le ton non plus.
 */
function fit(
  lightness: number,
  chroma: number,
  hue: number,
): readonly [number, number, number, number] {
  let inside = toLinear(lightness, 0, hue)
  let low = 0
  let high = chroma

  if (within(toLinear(lightness, chroma, hue))) {
    inside = toLinear(lightness, chroma, hue)
  } else {
    for (let step = 0; step < 16; step += 1) {
      const middle = (low + high) / 2
      const candidate = toLinear(lightness, middle, hue)

      if (within(candidate)) {
        low = middle
        inside = candidate
      } else {
        high = middle
      }
    }
  }

  const [red, green, blue] = inside.map((part) => clamp(part, 0, 1))

  return [
    red ?? 0,
    green ?? 0,
    blue ?? 0,
    0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0),
  ]
}

function within(channels: readonly number[]): boolean {
  return channels.every((part) => part >= -0.0005 && part <= 1.0005)
}

/** OKLCH vers sRGB linéaire, sans rien borner. */
function toLinear(
  lightness: number,
  chroma: number,
  hue: number,
): readonly number[] {
  const radians = (hue * Math.PI) / 180
  const a = chroma * Math.cos(radians)
  const b = chroma * Math.sin(radians)

  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

/** La clarté, le chroma et la teinte OKLCH d’un « #rrggbb ». */
function toLch(hex: string): readonly [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  const [red, green, blue] = [16, 8, 0].map((shift) =>
    expand(((value >> shift) & 0xff) / 255),
  )

  const l = Math.cbrt(
    0.4122214708 * (red ?? 0) +
      0.5363325363 * (green ?? 0) +
      0.0514459929 * (blue ?? 0),
  )
  const m = Math.cbrt(
    0.2119034982 * (red ?? 0) +
      0.6806995451 * (green ?? 0) +
      0.1073969566 * (blue ?? 0),
  )
  const s = Math.cbrt(
    0.0883024619 * (red ?? 0) +
      0.2817188376 * (green ?? 0) +
      0.6299787005 * (blue ?? 0),
  )

  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const chroma = Math.hypot(a, b)
  const hue =
    chroma < 1e-6 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360

  return [lightness, chroma, hue]
}

function expand(channel: number): number {
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4
}

function compress(channel: number): number {
  return channel <= 0.0031308
    ? channel * 12.92
    : 1.055 * channel ** (1 / 2.4) - 0.055
}

function channel(linear: number): string {
  return Math.round(compress(linear) * 255)
    .toString(16)
    .padStart(2, '0')
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high)
}

// Les polices qu’un site charge. Elles sont servies par le site lui-même,
// depuis `public/fonts/` : aucun tiers n’apprend qu’une page a été ouverte, et
// le premier rendu ne dépend d’aucun autre domaine (D230).
//
// Une police déclarée ici devient un `@font-face` ; c’est le token `font` qui
// décide où elle sert. Les deux se déclarent à part, parce qu’une famille peut
// tenir en plusieurs fichiers — un romain et un italique — sous un seul nom.

export type FontDisplay = 'swap' | 'optional' | 'fallback' | 'block'

export type FontDeclaration = {
  /** Le nom que les tokens `font` citent. */
  readonly family: string
  /** Le fichier, sous `public/` : « /fonts/nom.woff2 ». */
  readonly src: string
  /** Une graisse, ou les deux bornes d’une fonte variable : « 400 », « 100 900 ». */
  readonly weight?: string
  readonly style?: 'normal' | 'italic'
  /**
   * « swap » montre le texte tout de suite et change de police à l’arrivée du
   * fichier ; « optional » ne change jamais une page déjà affichée.
   */
  readonly display?: FontDisplay
  /** Vrai pour la police que le haut de la page emploie. */
  readonly preload?: boolean
}

export type Font = {
  readonly family: string
  readonly src: string
  readonly weight: string
  readonly style: 'normal' | 'italic'
  readonly display: FontDisplay
  readonly preload: boolean
}

/** Le dossier de `public/` où vivent les polices d’un site. */
export const FONTS_DIR = 'fonts'

const FAMILY = /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u
const SOURCE = /^\/fonts\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.woff2$/
const WEIGHT = /^[1-9]\d{0,2}( [1-9]\d{0,2})?$/
const DISPLAYS: readonly string[] = ['swap', 'optional', 'fallback', 'block']

export function resolveFonts(
  declarations: readonly FontDeclaration[] = [],
): readonly Font[] {
  return declarations.map((declaration) => {
    const { family, src } = declaration
    const weight = declaration.weight ?? '400'
    const style = declaration.style ?? 'normal'
    const display = declaration.display ?? 'swap'

    if (!FAMILY.test(family)) {
      throw new Error(
        `« ${family} » n’est pas un nom de police : des lettres, des chiffres et des espaces, sans guillemet.`,
      )
    }

    if (!SOURCE.test(src)) {
      throw new Error(
        `La police « ${family} » désigne « ${src} » : attendu un fichier de « public/${FONTS_DIR}/ », écrit « /${FONTS_DIR}/nom.woff2 ».`,
      )
    }

    if (!WEIGHT.test(weight)) {
      throw new Error(
        `La police « ${family} » porte la graisse « ${weight} » : attendu « 400 », ou « 100 900 » pour une fonte variable.`,
      )
    }

    if (style !== 'normal' && style !== 'italic') {
      throw new Error(
        `La police « ${family} » porte le style « ${String(style)} » : attendu « normal » ou « italic ».`,
      )
    }

    if (!DISPLAYS.includes(display)) {
      throw new Error(
        `La police « ${family} » porte l’affichage « ${String(display)} » : attendu ${DISPLAYS.map((name) => `« ${name} »`).join(', ')}.`,
      )
    }

    return {
      family,
      src,
      weight,
      style,
      display,
      preload: declaration.preload ?? false,
    }
  })
}

export function fontsToCss(fonts: readonly Font[]): string {
  return fonts
    .map(
      (font) =>
        `@font-face{font-family:"${font.family}";src:url("${font.src}") format("woff2");font-weight:${font.weight};font-style:${font.style};font-display:${font.display}}`,
    )
    .join('')
}

/** Les fichiers à demander avant que la feuille ne les réclame. */
export function preloadedFonts(fonts: readonly Font[]): readonly string[] {
  return [
    ...new Set(fonts.filter((font) => font.preload).map((font) => font.src)),
  ]
}

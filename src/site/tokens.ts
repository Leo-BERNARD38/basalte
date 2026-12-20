// Les tokens de direction artistique, et leur passage en variables CSS. Les
// familles sont fermées, les noms ne le sont pas : un site ajoute les siens
// dans une famille du socle, et un bloc sur mesure les cite comme il cite ceux
// du socle (D229). C’est ce qui rend tenable l’interdiction des valeurs de
// style en dur dans un bloc (docs/design.md) sans borner une direction
// artistique à ce que le socle a prévu.
//
// Le caractère d’un titre — sa graisse, son approche, son interlignage, son
// alignement — est un token au même titre que sa police (D228) : écrit dans
// les blocs, il donnait la même voix à tous les sites.
//
// Les couleurs portent trois plans, et c’est ce qui donne son rythme à une page
// : « bg » le fond, « surface » le retrait qui sépare deux sections sans un
// trait, « contrast » le plan sombre. Le troisième existe pour lui-même, sans
// quoi un bandeau inversé détourne l’accent — et un site qui veut ce bandeau
// noir n’a plus d’accent nulle part.

const DEFAULTS = {
  color: {
    bg: '#ffffff',
    fg: '#16181d',
    muted: '#5c6270',
    accent: '#1f57ff',
    accentFg: '#ffffff',
    border: '#e2e5ea',
    danger: '#b42318',
    surface: '#f4f4f6',
    contrast: '#101014',
    contrastFg: '#ffffff',
  },
  font: {
    title: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    body: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  },
  text: {
    xs: '0.8125rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.375rem',
    '2xl': '1.875rem',
    '3xl': '2.5rem',
    '4xl': '3.25rem',
    '5xl': '4rem',
  },
  space: {
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.5rem',
    6: '2rem',
    7: '3rem',
    8: '4.5rem',
    9: '6rem',
    10: '8rem',
  },
  radius: {
    sm: '0.25rem',
    md: '0.5rem',
    lg: '1rem',
    xl: '1.75rem',
  },
  width: {
    content: '42rem',
    wide: '72rem',
  },
  weight: {
    body: '400',
    medium: '500',
    strong: '600',
    title: '600',
  },
  tracking: {
    title: '-0.02em',
    display: '-0.03em',
    tight: '-0.01em',
    caps: '0.06em',
  },
  leading: {
    title: '1.15',
    body: '1.55',
  },
  // « center » ou « start » : la valeur sert à la fois à `text-align` et à
  // `align-self`, qui acceptent les deux mots.
  align: {
    heading: 'center',
  },
  // Aucune ombre n’est fournie : les blocs du socle séparent deux plans par
  // un filet (D183). La famille existe pour qu’un site déclare les siennes.
  shadow: {},
} satisfies Record<string, Record<string, string>>

export type Tokens = {
  readonly [Family in keyof typeof DEFAULTS]: {
    readonly [Name in keyof (typeof DEFAULTS)[Family]]: string
  } & Readonly<Record<string, string>>
}

export type TokenOverrides = {
  readonly [Family in keyof Tokens]?: Readonly<Record<string, string>>
}

/** Un nom de token : il devient une variable CSS, en kebab-case. */
const NAME = /^[a-z0-9][a-zA-Z0-9]*$/

/**
 * Ce qu’une valeur ne peut pas porter : elle est écrite telle quelle dans une
 * feuille, et l’un de ces caractères en sortirait.
 */
const UNSAFE = /[<>{};]/

export function resolveTokens(overrides: TokenOverrides = {}): Tokens {
  const resolved = structuredClone(DEFAULTS) as Record<
    string,
    Record<string, string>
  >

  for (const [family, values] of Object.entries(overrides)) {
    const target = resolved[family]

    if (target === undefined) {
      throw new Error(
        `« ${family} » n’est pas une famille de tokens — les familles sont ${Object.keys(DEFAULTS).join(', ')}.`,
      )
    }

    for (const [name, value] of Object.entries(values ?? {})) {
      if (!NAME.test(name)) {
        throw new Error(
          `« ${family}.${name} » n’est pas un nom de token : des lettres et des chiffres, sans tiret ni espace — « accentSoft » devient « --${family}-accent-soft ».`,
        )
      }

      if (value.trim() === '' || UNSAFE.test(value)) {
        throw new Error(
          `« ${family}.${name} » ne peut pas valoir « ${value} » : une valeur de token est une valeur CSS, sans accolade, chevron ni point-virgule.`,
        )
      }

      target[name] = value
    }
  }

  return resolved as Tokens
}

export function tokensToCss(tokens: Tokens): string {
  const declarations: string[] = []

  for (const [family, values] of Object.entries(tokens)) {
    for (const [name, value] of Object.entries(values)) {
      declarations.push(`--${family}-${kebab(name)}:${value}`)
    }
  }

  return `:root{${declarations.join(';')}}`
}

/** Les variables CSS que ces tokens posent, telles qu’un bloc les cite. */
export function tokenNames(tokens: Tokens): ReadonlySet<string> {
  const names = new Set<string>()

  for (const [family, values] of Object.entries(tokens)) {
    for (const name of Object.keys(values)) {
      names.add(`--${family}-${kebab(name)}`)
    }
  }

  return names
}

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

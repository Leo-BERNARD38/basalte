// `basalte lint` : ce que les conventions interdisent, refusé plutôt
// qu’espéré.
//
// Elles étaient jusqu’ici de la prose — un agent les lit, ou ne les lit pas, et
// rien ne le dit avant la relecture. Chacune des règles rassemblées ici garde
// une phrase de `docs/design.md` ou de `docs/conventions.md`, et rend le même
// verdict que cette phrase, à l’endroit fautif.
//
// Le contrôle ne regarde que ce que ce dépôt contient : un bloc installé sous
// `node_modules` vient du socle, il a passé les mêmes règles chez lui, et le
// signaler ici donnerait un rapport que personne ne peut corriger.

import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

import { findBlocks, type BlockSource } from '../blocks/scan.js'
import { CHROME_DIR } from '../chrome/define.js'
import { JOURNAL_DIR } from '../journal/scan.js'
import { FONTS_DIR, type Font } from '../site/fonts.js'
import { loadSite } from '../site/load.js'
import { resolveTokens, tokenNames } from '../site/tokens.js'
import { listBounds } from './bounds.js'
import { contrastFindings } from './contrast.js'
import { finding, ordered, relative, type Finding } from './finding.js'
import { deadReferences } from './references.js'
import { panelContrast, seedContrast } from './panel.js'
import { hardcodedStyle, PANEL, SITE } from './style.js'
import { manualValidation } from './validation.js'
import { unknownTokens } from './vocabulary.js'
import { catchAll, inlineScripts } from './structure.js'

export async function lintProject(root: string): Promise<readonly Finding[]> {
  const sources = [
    ...(await own(root, 'blocks')),
    ...(await own(root, CHROME_DIR)),
    ...(await own(root, JOURNAL_DIR)),
  ]

  const site = await declared(root)
  const known = tokenNames(site?.tokens ?? resolveTokens())
  const findings: Finding[] = [
    ...(await catchAll(root)),
    ...(await deadReferences(root)),
    ...(site === undefined ? [] : await tokens(root, site)),
    ...(await base(root, known)),
    ...(await panel(root)),
  ]

  for (const source of sources) {
    for (const file of components(source)) {
      const contents = await readFile(file, 'utf8')
      const named = relative(root, file)

      findings.push(
        ...hardcodedStyle(named, contents),
        ...unknownTokens(named, contents, known),
        ...inlineScripts(named, contents),
      )
    }

    const schema = relative(root, source.schema)
    const declared = await readFile(source.schema, 'utf8')

    findings.push(
      ...manualValidation(schema, declared),
      ...listBounds(schema, declared),
    )
  }

  return ordered(findings)
}

/**
 * Les blocs que ce dépôt porte, par opposition à ceux qu’il installe. La
 * racine du site est la seule parcourue : celle du socle porte les mêmes noms,
 * et dans le dépôt du socle lui-même les deux désignent les mêmes blocs — sous
 * deux formes, la source et le compilé.
 */
async function own(
  root: string,
  directory: string,
): Promise<readonly BlockSource[]> {
  return findBlocks([
    { dir: path.join(root, 'src', directory), origin: 'site' },
  ])
}

function components(source: BlockSource): readonly string[] {
  return source.desktop === undefined
    ? [source.component]
    : [source.component, source.desktop]
}

/**
 * La feuille commune aux pages, quand ce dépôt la porte. Elle définit les
 * primitives que les blocs emploient — le bouton, en premier — et elle porte
 * donc les mêmes valeurs qu’eux : la tenir hors du contrôle ouvrirait la seule
 * porte par laquelle une couleur en dur peut entrer dans une page.
 */
async function base(
  root: string,
  known: ReadonlySet<string>,
): Promise<readonly Finding[]> {
  const sheet = path.join(root, 'src', 'astro', 'base.css')

  if (!(await exists(sheet))) return []

  const named = relative(root, sheet)
  const contents = await readFile(sheet, 'utf8')

  return [
    ...hardcodedStyle(named, contents, { ...SITE, whole: true }),
    ...unknownTokens(named, contents, known, true),
  ]
}

/**
 * La feuille et les tokens du panel, quand ce dépôt les porte (D164). Un dépôt
 * client installe le panel, il ne l’écrit pas : lui signaler une valeur de la
 * feuille du socle lui donnerait un rapport qu’il ne peut pas corriger.
 */
async function panel(root: string): Promise<readonly Finding[]> {
  const folder = path.join(root, 'src', 'admin')
  const sheets = [
    path.join(folder, 'panel.css'),
    ...(await sheetsIn(path.join(folder, 'styles'))),
  ]

  if (!(await exists(sheets[0] ?? ''))) return []

  const findings: Finding[] = []

  for (const sheet of sheets) {
    findings.push(
      ...hardcodedStyle(
        relative(root, sheet),
        await readFile(sheet, 'utf8'),
        PANEL,
      ),
    )
  }

  return [...findings, ...panelContrast('src/admin/tokens.ts')]
}

/** Les feuilles d’un dossier, dans l’ordre du nom : le rapport reste stable. */
async function sheetsIn(folder: string): Promise<readonly string[]> {
  try {
    const names = await readdir(folder)

    return names
      .filter((name) => name.endsWith('.css'))
      .sort()
      .map((name) => path.join(folder, name))
  } catch {
    return []
  }
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file)

    return true
  } catch {
    return false
  }
}

type Declared = Awaited<ReturnType<typeof loadSite>>

/**
 * Le site que ce dépôt déclare, s’il en est un. Le socle n’en est pas un : ses
 * tokens par défaut se contrôlent dans leurs propres tests, et ses blocs se
 * lisent contre eux.
 */
async function declared(root: string): Promise<Declared | undefined> {
  try {
    return await loadSite(root)
  } catch {
    return undefined
  }
}

/** Ce que `site.config.ts` déclare et qu’une machine sait juger seule. */
async function tokens(
  root: string,
  site: Declared,
): Promise<readonly Finding[]> {
  return [
    ...contrastFindings('site.config.ts', site.tokens),
    ...(site.panel === undefined
      ? []
      : seedContrast('site.config.ts', site.panel.seed)),
    ...(await missingFonts(root, site.fonts)),
  ]
}

/**
 * Une police déclarée dont le fichier manque : le build passerait, et la page
 * s’afficherait dans la police de repli sans qu’aucune erreur ne le dise.
 */
async function missingFonts(
  root: string,
  fonts: readonly Font[],
): Promise<readonly Finding[]> {
  const findings: Finding[] = []

  for (const font of fonts) {
    if (await exists(path.join(root, 'public', font.src))) continue

    findings.push(
      finding({
        file: 'site.config.ts',
        line: 1,
        rule: 'design/font',
        message: `la police « ${font.family} » désigne « ${font.src} », qui n’existe pas — dépose le fichier dans « public/${FONTS_DIR}/ ».`,
        severity: 'error',
      }),
    )
  }

  return findings
}

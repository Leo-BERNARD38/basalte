// Le contrôle joué sur ce dépôt, qui est lui-même un site : ses blocs de
// référence sont ce que les règles décrivent, et les voir passer est la seule
// preuve qu’elles ne réclament pas l’impossible.

import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { describe, expect, it } from 'vitest'

import { lintProject } from './run.js'
import { catchAll, inlineScripts } from './structure.js'

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
)

describe('lintProject', () => {
  it('ne reproche rien aux blocs et au chrome du socle', async () => {
    expect(await lintProject(ROOT)).toEqual([])
  })

  it('rend un rapport vide sur un dépôt sans le moindre bloc', async () => {
    expect(await lintProject(path.join(ROOT, 'notes'))).toEqual([])
  })
})

describe('lintProject, sur un site', () => {
  async function site(fonts: string): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'basalte-lint-'))
    const entry = pathToFileURL(path.join(ROOT, 'src', 'index.ts')).href

    await mkdir(path.join(root, 'src', 'blocks', 'band'), { recursive: true })
    await mkdir(path.join(root, 'public', 'fonts'), { recursive: true })
    await writeFile(path.join(root, 'public', 'fonts', 'here.woff2'), '')
    await writeFile(
      path.join(root, 'site.config.ts'),
      [
        `import { defineSite } from '${entry}'`,
        'export default defineSite({',
        "  name: 'essai',",
        "  domain: 'essai.fr',",
        '  languages: { fr: { default: true } },',
        "  tokens: { color: { accentSoft: '#dfe7ff' } },",
        `  fonts: [${fonts}],`,
        '})',
      ].join('\n'),
    )
    await writeFile(
      path.join(root, 'src', 'blocks', 'band', 'schema.ts'),
      [
        `import { block, f } from '${entry}'`,
        "export default block({ name: 'band', label: 'Bandeau', help: 'Une phrase.',",
        "  fields: { text: f.text({ label: 'Phrase', i18n: true }) } })",
      ].join('\n'),
    )
    await writeFile(
      path.join(root, 'src', 'blocks', 'band', 'Band.astro'),
      [
        '<section class="band"></section>',
        '<style>',
        '  .band { background: var(--color-accent-soft); }',
        '  .band { color: var(--color-acent); }',
        '</style>',
      ].join('\n'),
    )

    return root
  }

  it('reconnaît un token du site, et refuse celui que personne ne déclare', async () => {
    const root = await site("{ family: 'Ici', src: '/fonts/here.woff2' }")
    const found = await lintProject(root)

    expect(found.map((one) => one.rule)).toEqual(['style/token'])
    expect(found[0]?.message).toContain('--color-acent')
  })

  it('refuse une police dont le fichier manque', async () => {
    const root = await site("{ family: 'Ailleurs', src: '/fonts/gone.woff2' }")
    const rules = (await lintProject(root)).map((one) => one.rule)

    expect(rules).toContain('design/font')
  })
})

describe('catchAll', () => {
  it('ne trouve aucun fourre-tout dans le socle', async () => {
    expect(await catchAll(ROOT)).toEqual([])
  })
})

describe('inlineScripts', () => {
  it('avertit sans refuser', () => {
    const found = inlineScripts('B.astro', '<script>\n  const a = 1\n</script>')

    expect(found).toHaveLength(1)
    expect(found[0]?.severity).toBe('warning')
  })

  it('se tait sur un bloc sans script', () => {
    expect(inlineScripts('B.astro', '<p>bonjour</p>')).toEqual([])
  })
})

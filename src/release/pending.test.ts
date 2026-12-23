import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import type { Socle } from '../client/socle.js'
import { tryGit } from '../server/git.js'
import { findPending } from './pending.js'

const WORK = fileURLToPath(new URL('../../.tmp/', import.meta.url))

const SOCLE: Socle = {
  name: '@leobernard/basalte',
  version: '0.1.0',
  astro: '7.5.3',
  repository: 'Leo-BERNARD38/basalte',
}

const roots: string[] = []

afterEach(async () => {
  for (const root of roots.splice(0)) {
    await rm(root, { recursive: true, force: true })
  }
})

const published = () => Promise.resolve(['v0.1.0'])

/** Le socle au lendemain de sa v0.1.0, plus les fichiers qu’une fusion apporte. */
async function merged(files: Readonly<Record<string, string>>) {
  await mkdir(WORK, { recursive: true })

  const root = await mkdtemp(path.join(WORK, 'pending-'))

  roots.push(root)

  await write(root, { 'package.json': '{}', 'notes/v0.1.0.md': note('aucune') })
  await tryGit(root, ['init', '--quiet', '--initial-branch=main'])
  await tryGit(root, ['config', 'user.name', 'banc'])
  await tryGit(root, ['config', 'user.email', 'banc@exemple.fr'])
  await commit(root)
  await tryGit(root, ['tag', 'v0.1.0'])
  await write(root, files)
  await commit(root)

  return await findPending(root, SOCLE, published)
}

async function write(root: string, files: Readonly<Record<string, string>>) {
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true })
    await writeFile(path.join(root, file), text, 'utf8')
  }
}

async function commit(root: string) {
  await tryGit(root, ['add', '--all'])
  await tryGit(root, ['commit', '--quiet', '--message', 'fusion'])
}

function note(action: string): string {
  return `**Action requise :** ${action}\n`
}

describe('la version qu’une fusion publie', () => {
  it('est celle dont la note n’a pas encore de tag', async () => {
    expect(
      await merged({ 'src/a.ts': '1', 'notes/v0.2.0.md': note('aucune') }),
    ).toEqual({ kind: 'version', version: '0.2.0' })
  })

  it('n’existe pas quand rien de livré ne change', async () => {
    expect(await merged({ 'docs/a.md': '1', 'src/a.test.ts': '1' })).toEqual({
      kind: 'nothing',
      last: '0.1.0',
    })
  })

  it('manque quand du code livré change sans note', async () => {
    expect(await merged({ 'src/a.ts': '1' })).toMatchObject({
      kind: 'blocked',
      reason: expect.stringContaining('src/a.ts') as string,
    })
  })

  it('est refusée quand sa note ne se lit pas, ou que son rang ment', async () => {
    expect(
      await merged({ 'notes/v0.2.0.md': note('à remplir') }),
    ).toMatchObject({ kind: 'blocked' })
    expect(await merged({ 'notes/v0.2.0.md': note('manuelle') })).toMatchObject(
      { kind: 'blocked' },
    )
    expect(await merged({ 'notes/v1.0.0.md': note('manuelle') })).toEqual({
      kind: 'version',
      version: '1.0.0',
    })
  })

  it('est unique : deux notes en attente se réunissent', async () => {
    expect(
      await merged({
        'notes/v0.2.0.md': note('aucune'),
        'notes/v0.3.0.md': note('aucune'),
      }),
    ).toMatchObject({ kind: 'blocked' })
  })
})

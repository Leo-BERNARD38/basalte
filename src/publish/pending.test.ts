import { execFile } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

import { describe, expect, it } from 'vitest'

import { EMAIL } from '../server/auth.fixture.js'
import { bench, type Bench } from '../server/panel.fixture.js'
import { pendingOf } from './pending.js'
import { recordPublication } from './record.js'

const run = promisify(execFile)

async function git(site: Bench, ...args: string[]): Promise<void> {
  await run('git', [
    '-C',
    site.root,
    '-c',
    'user.name=Banc',
    '-c',
    'user.email=banc@exemple.fr',
    ...args,
  ])
}

/** Un site dans son propre dépôt, tel qu’une machine le porte. */
async function repository(): Promise<Bench> {
  const site = await bench()

  await git(site, 'init', '--quiet')
  await writeFile(path.join(site.root, '.gitignore'), '.basalte/\n', 'utf8')
  await git(site, 'add', '.')
  await git(site, 'commit', '--quiet', '--no-verify', '-m', 'départ')

  return site
}

const ask = (site: Bench) => pendingOf(site.root, site.harness.server.database)

async function publish(site: Bench): Promise<void> {
  site.publisher.request({ email: EMAIL })
  await site.publisher.settled()
}

async function save(site: Bench, title: string): Promise<void> {
  const page = await site.page()
  const answer = await site.call('PUT', '/api/pages/index', {
    meta: { ...(page['meta'] as object), title: { fr: title } },
    blocks: page['blocks'],
  })

  expect(answer.status).toBe(200)
}

describe('ce qui attend d’être mis en ligne', () => {
  it('dit qu’un site n’a jamais été mis en ligne', async () => {
    const site = await repository()

    expect(await ask(site)).toEqual({ state: 'never', entries: [] })

    await site.close()
  })

  it('suit un enregistrement, puis la mise en ligne qui l’efface', async () => {
    const site = await repository()

    await publish(site)
    expect(await ask(site)).toEqual({ state: 'none', entries: [] })

    await save(site, 'Un autre titre')
    expect(await ask(site)).toEqual({ state: 'waiting', entries: ['index'] })

    await publish(site)
    expect(await ask(site)).toEqual({ state: 'none', entries: [] })

    await site.close()
  })

  it('compte un enregistrement que git n’a pas pu commiter', async () => {
    const site = await repository()

    await publish(site)
    await writeFile(path.join(site.root, 'content', 'index.json'), '{}', 'utf8')

    expect((await ask(site)).state).toBe('waiting')

    await site.close()
  })

  it('ne compte pas un changement du code du site', async () => {
    const site = await repository()

    await publish(site)
    await writeFile(path.join(site.root, 'site.config.ts'), '// x', 'utf8')
    await git(site, 'add', '.')
    await git(site, 'commit', '--quiet', '--no-verify', '-m', 'du code')

    expect((await ask(site)).state).toBe('none')

    await site.close()
  })

  it('avoue ne pas savoir hors d’un dépôt', async () => {
    const site = await bench()

    await publish(site)

    expect((await ask(site)).state).toBe('unknown')

    await site.close()
  })

  it('avoue ne pas savoir quand le commit en ligne est inconnu', async () => {
    const site = await repository()

    recordPublication(site.harness.server.database, {
      email: EMAIL,
      at: site.harness.server.now(),
      outcome: 'published',
      release: 'ancienne',
      remote: 'absent',
      detail: '',
      duration: 0,
      commit: '0000000000000000000000000000000000000001',
    })

    expect((await ask(site)).state).toBe('unknown')

    await site.close()
  })
})

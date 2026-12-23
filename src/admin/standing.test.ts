import { describe, expect, it } from 'vitest'

import type { PublishState } from '../publish/publish.js'
import type { PanelPayload } from '../server/panel.js'
import { postStanding, standingOf } from './standing.js'

const AT = Date.UTC(2026, 7, 29, 12, 0, 0)
const IDLE: PublishState = { running: false, queued: false }

function payload(over: Partial<PanelPayload> = {}): PanelPayload {
  return {
    site: { name: 'Banc' },
    pages: [],
    problems: [],
    pending: { state: 'none', entries: [] },
    ...over,
  } as unknown as PanelPayload
}

function last(outcome: 'published' | 'failed'): PublishState {
  return {
    ...IDLE,
    last: { outcome, at: AT, message: 'Le build a échoué.' },
  } as unknown as PublishState
}

const blocking = [
  { page: 'accueil', place: 'Titre', message: 'requis', severity: 'error' },
] as unknown as PanelPayload['problems']

describe('où en est le site', () => {
  it('invite à le regarder quand tout est en ligne', () => {
    expect(standingOf(payload(), last('published'), false).gesture).toBe(
      'visit',
    )
  })

  it('propose de mettre en ligne ce qui attend', () => {
    const standing = standingOf(
      payload({ pending: { state: 'waiting', entries: [] } }),
      last('published'),
      false,
    )

    expect(standing).toMatchObject({ tone: 'waiting', gesture: 'publish' })
  })

  it('n’affirme pas qu’il est à jour quand il l’ignore', () => {
    const standing = standingOf(
      payload({ pending: { state: 'unknown', entries: [] } }),
      last('published'),
      false,
    )

    expect(standing.gesture).toBe('publish')
    expect(standing.title).not.toContain('à jour')
  })

  it('fait passer un travail non enregistré avant ce qui bloque', () => {
    const broken = payload({ problems: blocking })

    expect(standingOf(broken, IDLE, true).gesture).toBe('resume')
    expect(standingOf(broken, IDLE, false).gesture).toBe('fix')
  })

  it('ne propose rien pendant une mise en ligne', () => {
    const standing = standingOf(payload(), { ...IDLE, running: true }, true)

    expect(standing.gesture).toBe('wait')
  })

  it('dit pourquoi la dernière mise en ligne a échoué', () => {
    const standing = standingOf(payload(), last('failed'), false)

    expect(standing).toMatchObject({
      tone: 'refused',
      note: 'Le build a échoué.',
    })
  })
})

describe('où en est une actualité', () => {
  const post = { slug: 'neuve', hidden: {} }
  const route = '/actualites'

  it('ne dit « en ligne » que de ce que les visiteurs voient', () => {
    const waiting = {
      state: 'waiting',
      entries: ['actualites/neuve'],
    } as const

    expect(postStanding(post, 'fr', waiting, route)).toBe('waiting')
    expect(postStanding({ ...post, slug: 'autre' }, 'fr', waiting, route)).toBe(
      'online',
    )
    expect(
      postStanding(post, 'fr', { state: 'never', entries: [] }, route),
    ).toBe('waiting')
  })

  it('reste un brouillon dans la langue où elle est masquée', () => {
    const none = { state: 'none', entries: [] } as const
    const draft = { ...post, hidden: { fr: true } }

    expect(postStanding(draft, 'fr', none, route)).toBe('draft')
    expect(postStanding(draft, 'en', none, route)).toBe('online')
  })

  it('se tait sur un site dont l’historique est inconnu', () => {
    expect(
      postStanding(post, 'fr', { state: 'unknown', entries: [] }, route),
    ).toBe('unknown')
  })
})

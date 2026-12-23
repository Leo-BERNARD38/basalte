import { createHash } from 'node:crypto'
import type { IncomingMessage } from 'node:http'

import { createRequest } from 'astro/app/node'
import { describe, expect, it } from 'vitest'

import { BRIDGE } from '../admin/bridge.js'
import { guardOrigin } from '../server/http.js'
import { policyOf, trustedHosts } from './policy.js'

const hash = (script: string) =>
  `'sha256-${createHash('sha256').update(script).digest('base64')}'`

function read(pathname: string, html: string) {
  const headers = policyOf(pathname, html)
  const policy = headers['content-security-policy'] ?? ''
  const scripts = policy
    .split('; ')
    .find((directive) => directive.startsWith('script-src'))

  return { policy, scripts, frame: headers['x-frame-options'] }
}

describe('la politique des pages du panel', () => {
  it('nomme chaque script intégré à l’écran, sans jamais ouvrir en bloc', () => {
    const { scripts } = read(
      '/admin',
      '<script>a()</script><script type="module" src="/_panel/x.js"></script><script type="module">b()</script>',
    )

    expect(scripts).toBe(`script-src 'self' ${hash('a()')} ${hash('b()')}`)
  })

  it('ne connaît dans l’aperçu que le script du socle', () => {
    const { scripts } = read(
      '/admin/preview/contact',
      `<script>intrus()</script><script>${BRIDGE}</script>`,
    )

    expect(scripts).toBe(`script-src 'self' ${hash(BRIDGE)}`)
  })

  it('ne laisse encadrer que l’aperçu, et par le panel seul', () => {
    expect(read('/admin/preview/', '')).toMatchObject({ frame: 'SAMEORIGIN' })
    expect(read('/admin/preview/', '').policy).toContain(
      "frame-ancestors 'self'",
    )
    expect(read('/admin', '')).toMatchObject({ frame: 'DENY' })
    expect(read('/admin/previews', '').policy).toContain(
      "frame-ancestors 'none'",
    )
  })
})

describe('l’hôte que le panel croit derrière le proxy', () => {
  // Ce que Caddy transmet à l’application : le nom demandé, en `https`.
  const received = (host: string, origin: string) =>
    createRequest(
      {
        method: 'GET',
        url: '/api/panel',
        headers: {
          host,
          origin,
          'x-forwarded-host': host,
          'x-forwarded-proto': 'https',
        },
        socket: {},
      } as unknown as IncomingMessage,
      { allowedDomains: [...trustedHosts('atelier.fr')], port: 3000 },
    )

  it('laisse passer le site chez lui', () => {
    expect(
      guardOrigin(received('atelier.fr', 'https://atelier.fr')),
    ).toBeUndefined()
  })

  it('refuse une autre origine, et un hôte que personne n’a déclaré', () => {
    expect(
      guardOrigin(received('atelier.fr', 'https://intrus.test'))?.status,
    ).toBe(403)
    expect(
      guardOrigin(received('intrus.test', 'https://intrus.test'))?.status,
    ).toBe(403)
  })
})

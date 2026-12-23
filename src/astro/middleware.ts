// Ce par quoi passe toute requête du panel.
//
// Le contexte ne s’ouvre qu’à la demande, et seules quelques routes en ont
// besoin : une machine qui vient de démarrer pourrait donc servir sa page
// d’édition sans jamais lancer la purge ni la publication au démarrage. Ce
// passage obligé enlève la question.
//
// C’est aussi ici que les pages du panel reçoivent leur politique de sécurité
// (`policy.ts`). Sous `astro dev` elles n’en ont pas : Vite y pose ses propres
// scripts, qui changent à chaque rechargement.

import type { MiddlewareHandler } from 'astro'
import { dev } from 'virtual:basalte'

import { policyOf } from './policy.js'
import { panelContext } from './server.js'

export const onRequest: MiddlewareHandler = async ({ url }, next) => {
  panelContext()

  const response = await next()
  const page =
    url.pathname.startsWith('/admin') &&
    (response.headers.get('content-type') ?? '').startsWith('text/html')

  if (dev || !page) return response

  const html = await response.text()
  const headers = new Headers(response.headers)

  for (const [name, value] of Object.entries(policyOf(url.pathname, html))) {
    headers.set(name, value)
  }

  return new Response(html, { status: response.status, headers })
}

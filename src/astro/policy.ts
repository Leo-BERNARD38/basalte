// Ce que les pages du panel ont le droit d’exécuter, et qui peut les encadrer.
//
// Le proxy pose sur tout le domaine une politique qui n’admet aucun script
// intégré à la page et aucun cadre. C’est la bonne pour le site public. Le
// panel, lui, porte trois scripts intégrés — l’apparence posée avant la
// première image, et les deux d’Astro qui montent l’island — et son aperçu vit
// dans un cadre. Il annonce donc la sienne, et le proxy la respecte (D237).
//
// Chaque script y est nommé par son empreinte, jamais autorisé en bloc :
// `unsafe-inline` rendrait la politique muette le jour où elle servirait.
//
// Les empreintes de l’écran du panel se lisent dans la page rendue : elle ne
// porte rien que le client ait écrit. Celle de l’aperçu, faite de contenu, ne
// connaît que le script que le socle y pose.

import { createHash } from 'node:crypto'

import { BRIDGE } from '../admin/bridge.js'

export const PREVIEW = '/admin/preview'

/**
 * Les noms d’hôte qu’Astro peut croire derrière le proxy : le domaine du site,
 * et lui seul. Sans lui, toute requête paraît adressée à `localhost`, et la
 * garde d’origine refuse la connexion, l’enregistrement et le formulaire de
 * contact (D238).
 */
export function trustedHosts(
  domain: string,
): readonly { readonly hostname: string }[] {
  return [{ hostname: domain }]
}

const INLINE = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g

/** Les en-têtes d’une page du panel, ou rien pour ce qui n’en est pas une. */
export function policyOf(
  pathname: string,
  html: string,
): Readonly<Record<string, string>> {
  const framed = pathname === PREVIEW || pathname.startsWith(`${PREVIEW}/`)
  const scripts = framed
    ? [BRIDGE]
    : [...html.matchAll(INLINE)].map((match) => match[1] ?? '')

  return {
    'content-security-policy': [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "style-src 'self' 'unsafe-inline'",
      `script-src ${["'self'", ...scripts.map(fingerprint)].join(' ')}`,
      "font-src 'self'",
      "connect-src 'self'",
      `frame-ancestors ${framed ? "'self'" : "'none'"}`,
      "base-uri 'none'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; '),
    // L’aperçu montre ce qui n’est pas publié : aucun cache ne le garde.
    'cache-control': 'no-store',
    'x-frame-options': framed ? 'SAMEORIGIN' : 'DENY',
  }
}

function fingerprint(script: string): string {
  return `'sha256-${createHash('sha256').update(script).digest('base64')}'`
}

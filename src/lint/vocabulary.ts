// Un token cité doit exister. Un site ajoute les siens (D229), et c’est ce qui
// rend ce contrôle nécessaire : une variable CSS inconnue ne produit aucune
// erreur, la déclaration tombe en silence, et une faute de frappe dans un nom
// donne un bloc sans couleur que personne ne remarque avant la mise en ligne.
//
// Une variable que le fichier pose lui-même n’est pas un token : un bloc s’en
// sert pour passer une valeur de son gabarit à sa feuille, et elle est connue
// dès qu’elle est écrite quelque part dans le fichier.

import { finding, type Finding } from './finding.js'
import { styleLines } from './style.js'

const REFERENCE = /var\(\s*(--[a-z0-9-]+)/gi
const DEFINITION = /(--[a-z0-9-]+)\s*:/gi

export function unknownTokens(
  file: string,
  source: string,
  known: ReadonlySet<string>,
  whole = false,
): readonly Finding[] {
  const local = new Set(
    [...source.matchAll(DEFINITION)].map((match) => match[1]?.toLowerCase()),
  )
  const findings: Finding[] = []

  for (const [index, text] of styleLines(source, whole).entries()) {
    for (const match of text.matchAll(REFERENCE)) {
      const name = match[1]?.toLowerCase()

      if (name === undefined || known.has(name) || local.has(name)) continue

      findings.push(
        finding({
          file,
          line: index + 1,
          rule: 'style/token',
          message: `« ${name} » n’est un token ni du socle ni de ce site — corrige le nom, ou déclare-le sous « tokens » dans site.config.ts.`,
          severity: 'error',
        }),
      )
    }
  }

  return findings
}

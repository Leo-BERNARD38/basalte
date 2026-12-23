// Quelle version une fusion dans `main` doit publier.
//
// La note en décide : un `notes/vX.Y.Z.md` que nul tag ne porte encore est une
// version qui attend. Le rang et l’effet sur un site existant restent donc un
// jugement écrit par quelqu’un, dans la pull request qui le motive (D143) — la
// CI ne fait que jouer le geste (D240).
//
// Une fusion qui ne touche à rien de livré n’a rien à publier. Une fusion qui
// y touche sans note est un oubli, et se dit : c’est du code que `main` porte
// et qu’aucun site ne recevra.

import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { NOTES_DIR, noteFile } from '../client/notes.js'
import {
  compareVersions,
  lines,
  remoteTags,
  versionsOf,
  type Socle,
} from '../client/socle.js'
import { tryGit } from '../server/git.js'
import { refusedNote, type Tags } from './release.js'

export type Pending =
  | { readonly kind: 'version'; readonly version: string }
  | { readonly kind: 'nothing'; readonly last: string }
  | { readonly kind: 'blocked'; readonly reason: string }

const MANIFEST = 'package.json'
const NOTE = /^v\d+\.\d+\.\d+\.md$/
const BENCH = /\.(test|fixture)\.tsx?$/

export async function findPending(
  cwd: string,
  socle: Socle,
  tagsOf: Tags = remoteTags,
): Promise<Pending> {
  const last = versionsOf(await tagsOf(cwd, socle)).at(-1) ?? '0.0.0'
  const waiting = versionsOf(
    (await readdir(path.join(cwd, NOTES_DIR)))
      .filter((file) => NOTE.test(file))
      .map((file) => file.slice(0, -'.md'.length)),
  ).filter((version) => compareVersions(version, last) > 0)

  const [version, ...others] = waiting

  if (version === undefined) return await unannounced(cwd, last)

  if (others.length > 0) {
    return {
      kind: 'blocked',
      reason: `plusieurs notes attendent leur version — ${waiting.map((entry) => `v${entry}`).join(', ')} : une fusion n’en publie qu’une, réunis-les.`,
    }
  }

  const text = await readFile(path.join(cwd, noteFile(version)), 'utf8')
  const refused = refusedNote(last, version, text)

  return refused === undefined
    ? { kind: 'version', version }
    : { kind: 'blocked', reason: refused }
}

/** Sans note : rien à publier, ou un changement livré que personne n’annonce. */
async function unannounced(cwd: string, last: string): Promise<Pending> {
  const changed = await tryGit(cwd, [
    'diff',
    '--name-only',
    `v${last}`,
    'HEAD',
    '--',
    'src',
    MANIFEST,
  ])

  if (changed.kind === 'failed') {
    return {
      kind: 'blocked',
      reason: `le tag v${last} n’est pas dans ce clone : « git fetch --tags », puis relance.`,
    }
  }

  const delivered = lines(changed.stdout).filter(
    (file) => file.trim() !== '' && !BENCH.test(file),
  )

  return delivered.length === 0
    ? { kind: 'nothing', last }
    : {
        kind: 'blocked',
        reason: `${delivered.length} fichier(s) livré(s) ont changé depuis v${last} — ${delivered[0]}${delivered.length > 1 ? '…' : ''} — et aucune note n’annonce la version : écris « ${NOTES_DIR}/vX.Y.Z.md », au rang de « docs/mise-a-jour.md ».`,
      }
}

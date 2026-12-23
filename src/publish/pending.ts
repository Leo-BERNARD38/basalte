// Ce qui est enregistré et que les visiteurs ne voient pas encore.
//
// La réponse se tire de git, pas d’un drapeau tenu à côté : la base retient le
// commit de la dernière mise en ligne, et l’écart entre ce commit et les
// fichiers du site **est** ce qui attend. Un drapeau aurait menti au premier
// enregistrement fait pendant un build, ou venu d’ailleurs que du panel.
//
// La comparaison se fait avec le disque et non avec le dernier commit : c’est
// le disque qu’un build lit, et un enregistrement dont le commit a échoué
// (D66) est quand même un enregistrement qui attend.
//
// Un état faux est pire que pas d’état. Hors d’un dépôt, ou quand le commit en
// ligne n’est plus connu, la réponse est « inconnu », et le panel n’affirme
// alors ni que le site est à jour, ni que quelque chose attend.

import type { DatabaseSync } from 'node:sqlite'
import path from 'node:path'

import { isRepositoryRoot, tryGit } from '../server/git.js'
import { lastRelease } from './record.js'

/** Les dossiers que le client change : le code du site n’est pas son affaire. */
const EDITED = ['content', 'public']

export type Pending = {
  /**
   * `never` : le site n’a jamais été mis en ligne. `waiting` : quelque chose
   * attend. `none` : ce qui est en ligne est ce qui est enregistré. `unknown` :
   * on ne sait pas.
   */
  readonly state: 'never' | 'waiting' | 'none' | 'unknown'
  /** Les entrées de `content/` qui attendent, sans extension : `index`, `actualites/un-billet`. */
  readonly entries: readonly string[]
}

export async function pendingOf(
  root: string,
  database: DatabaseSync,
): Promise<Pending> {
  const online = lastRelease(database)

  if (online === undefined) return { state: 'never', entries: [] }

  if (online.commit === '' || !(await isRepositoryRoot(root))) {
    return { state: 'unknown', entries: [] }
  }

  const found = await tryGit(root, [
    'diff',
    '--name-only',
    '-z',
    online.commit,
    '--',
    ...EDITED,
  ])

  if (found.kind === 'failed') return { state: 'unknown', entries: [] }

  const files = found.stdout.split('\0').filter((file) => file !== '')

  return {
    state: files.length === 0 ? 'none' : 'waiting',
    entries: files.flatMap(entryOf),
  }
}

/** Le nom d’une entrée de contenu, ou rien pour un fichier d’image. */
function entryOf(file: string): readonly string[] {
  const { dir, name, ext } = path.posix.parse(file)

  if (ext !== '.json' || !/^content(\/|$)/.test(dir)) return []

  return [path.posix.join(dir.slice('content/'.length), name)]
}

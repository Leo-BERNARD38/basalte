// Où en est le site, en une phrase et un geste : ce que l’écran « Votre site »
// dit en grand.
//
// Il n’y a jamais qu’une chose à dire. L’ordre des cas est celui de ce qui
// presse : ce qui tourne, ce qu’on risque de perdre, ce qui a échoué, ce qui
// bloque, ce qui attend — puis, quand rien de tout cela n’est vrai, que tout va
// bien.

import type { Pending } from '../publish/pending.js'
import type { PublishState } from '../publish/publish.js'
import type { PanelPayload } from '../server/panel.js'
import type { DraftPost } from '../server/posts.js'
import { asideOf } from './asides.js'
import { pageTitle } from './pages.js'
import { plural } from './ui/Text.js'

/** Ce que le bouton de l’écran fait. */
export type Gesture = 'publish' | 'resume' | 'fix' | 'visit' | 'wait'

export type Standing = {
  readonly tone: 'online' | 'waiting' | 'refused' | 'never'
  /** L’état, en deux mots. */
  readonly mark: string
  readonly title: string
  readonly note: string
  readonly gesture: Gesture
  readonly label: string
}

const MOMENT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

/** Au-delà, une énumération ne se lit plus : on compte. */
const NAMED = 3

export function standingOf(
  payload: PanelPayload,
  publication: PublishState,
  unsaved: boolean,
): Standing {
  const { last } = publication
  const online = payload.pending.state !== 'never'
  const mark = online ? 'En ligne' : 'Pas encore en ligne'

  if (publication.running || publication.queued) {
    return {
      tone: 'waiting',
      mark: 'Mise en ligne en cours',
      title: 'Votre site se met à jour',
      note: 'Vos visiteurs verront la nouvelle version dans un instant. Vous pouvez continuer à travailler.',
      gesture: 'wait',
      label: 'Mise en ligne…',
    }
  }

  if (unsaved) {
    return {
      tone: 'waiting',
      mark,
      title: 'Un travail n’est pas enregistré',
      note: 'Reprenez-le pour l’enregistrer : il pourra ensuite être mis en ligne.',
      gesture: 'resume',
      label: 'Le reprendre',
    }
  }

  const blocking = payload.problems.filter((one) => one.severity === 'error')
  const first = blocking[0]

  if (first !== undefined) {
    return {
      tone: 'refused',
      mark,
      title: `${blocking.length} ${plural(blocking.length, 'point')} à corriger avant la mise en ligne`,
      note: [first.place, first.message]
        .filter((part) => part !== '')
        .join(' — '),
      gesture: 'fix',
      label: 'Corriger',
    }
  }

  if (last?.outcome === 'failed') {
    return {
      tone: 'refused',
      mark,
      title: 'La dernière mise en ligne n’a pas abouti',
      note: last.message,
      gesture: 'publish',
      label: 'Réessayer',
    }
  }

  if (!online) {
    return {
      tone: 'never',
      mark,
      title: 'Votre site attend sa première mise en ligne',
      note: 'Personne ne le voit encore. Relisez-le, puis mettez-le en ligne quand il vous convient.',
      gesture: 'publish',
      label: 'Mettre en ligne',
    }
  }

  const since =
    last === undefined ? '' : `Mis en ligne le ${MOMENT.format(last.at)}.`

  if (payload.pending.state === 'waiting') {
    return {
      tone: 'waiting',
      mark,
      title: 'Des modifications attendent d’être mises en ligne',
      note: [
        changed(pendingNames(payload)),
        last === undefined
          ? 'Vos visiteurs ne les voient pas encore.'
          : `Vos visiteurs voient encore la version du ${MOMENT.format(last.at)}.`,
      ]
        .filter((part) => part !== '')
        .join(' '),
      gesture: 'publish',
      label: 'Mettre en ligne',
    }
  }

  // Sans dépôt, le panel ignore si quelque chose attend : il le laisse dire au
  // client, et garde le geste sous la main.
  if (payload.pending.state === 'unknown') {
    return {
      tone: 'online',
      mark,
      title: 'Votre site est en ligne',
      note: `${since} Si vous avez enregistré depuis, remettez-le en ligne.`.trim(),
      gesture: 'publish',
      label: 'Mettre en ligne',
    }
  }

  return {
    tone: 'online',
    mark,
    title: 'Votre site est à jour',
    note: `Vos visiteurs voient tout ce que vous avez enregistré. ${since}`.trim(),
    gesture: 'visit',
    label: 'Voir le site',
  }
}

/** Les pages et les billets qui attendent, par le nom que le client leur connaît. */
export function pendingNames(payload: PanelPayload): readonly string[] {
  const { journal } = payload

  return payload.pending.entries.flatMap((entry) => {
    const page = payload.pages.find((one) => one.name === entry)

    if (page !== undefined) return [pageTitle(page, payload.site.name)]

    const post = journal?.posts.find(
      (one) => pendingEntry(journal.route, one.slug) === entry,
    )
    const title = post?.title ?? asideOf(payload, entry)?.title

    return title === undefined ? [] : [title]
  })
}

/**
 * Où en est un billet. « En ligne » ne se dit que de ce qui l’est : un billet
 * qui vient d’être enregistré paraît, mais les visiteurs ne le voient pas
 * encore.
 */
export function postStanding(
  post: Pick<DraftPost, 'slug' | 'hidden'>,
  language: string,
  pending: Pending,
  route: string,
): 'draft' | 'waiting' | 'online' | 'unknown' {
  if (post.hidden[language] === true) return 'draft'
  if (pending.state === 'unknown') return 'unknown'
  if (pending.state === 'never') return 'waiting'

  return pending.entries.includes(pendingEntry(route, post.slug))
    ? 'waiting'
    : 'online'
}

function pendingEntry(route: string, slug: string): string {
  return `${route.replace(/^\//, '')}/${slug}`
}

function changed(names: readonly string[]): string {
  if (names.length === 0) return ''

  const shown = names.slice(0, NAMED).map((name) => `« ${name} »`)
  const rest = names.length - shown.length

  if (rest > 0) shown.push(`${rest} ${plural(rest, 'autre')}`)

  const list =
    shown.length === 1
      ? shown[0]
      : `${shown.slice(0, -1).join(', ')} et ${shown[shown.length - 1]}`

  return names.length === 1 ? `${list} a changé.` : `${list} ont changé.`
}

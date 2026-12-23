// Le bouton d’un écran où l’on écrit : enregistrer d’abord, mettre en ligne
// ensuite. Il est seul, à la même place partout, et il dit toujours la
// prochaine chose à faire.
//
// Les deux gestes se suivent sous le même doigt, et le second est public : un
// double clic sur « Enregistrer » ne doit pas mettre en ligne. Le bouton se
// tient donc un instant sur « Enregistré », sans effet, avant de proposer la
// suite — le temps de lire que c’est fait.

import { useEffect, useState } from 'react'

import { Button } from './ui/Button.js'
import { Check } from './ui/icons.js'

const HOLD = 1500

export function Commit({
  dirty,
  busy,
  online,
  waiting,
  savedAt,
  onSave,
  onPublish,
}: {
  readonly dirty: boolean
  readonly busy: boolean
  /** Une mise en ligne tourne. */
  readonly online: boolean
  /** Quelque chose d’enregistré n’est pas en ligne, ou pourrait ne pas l’être. */
  readonly waiting: boolean
  readonly savedAt: number | undefined
  readonly onSave: () => void
  readonly onPublish: () => void
}) {
  const [seen, setSeen] = useState(savedAt)

  useEffect(() => {
    const timer = setTimeout(() => setSeen(savedAt), HOLD)

    return () => clearTimeout(timer)
  }, [savedAt])

  if (dirty) {
    return (
      <Button
        className="basalte-commit"
        variant="primary"
        busy={busy}
        onClick={onSave}
      >
        Enregistrer
      </Button>
    )
  }

  if (online) {
    return (
      <Button className="basalte-commit" busy>
        Mise en ligne…
      </Button>
    )
  }

  if (!waiting || seen !== savedAt) {
    return (
      <Button className="basalte-commit" disabled icon={<Check />}>
        {waiting ? 'Enregistré' : 'À jour'}
      </Button>
    )
  }

  return (
    <Button
      className="basalte-commit"
      variant="primary"
      disabled={busy}
      onClick={onPublish}
    >
      Mettre en ligne
    </Button>
  )
}

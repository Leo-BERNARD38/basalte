// La ligne d’un billet dans la liste : sa couverture, son titre, sa date, et où
// il en est. Toute la ligne l’ouvre.
//
// L’avancement des traductions se lit ici et nulle part ailleurs : c’est la
// seule vue où l’on compare les billets entre eux.

import { formatDate } from '../fields/date.js'
import type { MediaSummary } from '../server/library.js'
import type { DraftPost } from '../server/posts.js'
import { thumbnail } from './Media.js'
import type { postStanding } from './standing.js'
import { Badge } from './ui/Badge.js'
import { ChevronRight, Image } from './ui/icons.js'
import { Text } from './ui/Text.js'

export function PostRow({
  post,
  media,
  standing,
  language,
  onOpen,
}: {
  readonly post: DraftPost
  readonly media: readonly MediaSummary[]
  readonly standing: ReturnType<typeof postStanding>
  readonly language: string
  readonly onOpen: () => void
}) {
  const cover = media.find((entry) => entry.key === post.fields['cover'])
  const behind = post.progress.filter((step) => step.filled < step.total)

  return (
    <button type="button" className="basalte-post" onClick={onOpen}>
      <span
        className="basalte-post__cover"
        data-away={String(standing === 'draft')}
      >
        {cover === undefined ? (
          <Image size={20} />
        ) : (
          <img src={thumbnail(cover)} alt="" loading="lazy" />
        )}
      </span>

      <span className="basalte-post__text">
        <strong>{post.title}</strong>
        <Text tone="meta" role="label">
          {formatDate(post.date, language)}
          {behind.length > 0 &&
            ` · ${behind.map((step) => step.language.toUpperCase()).join(', ')} à traduire`}
        </Text>
      </span>

      {standing === 'draft' && <Badge tone="muted">Brouillon</Badge>}
      {standing === 'waiting' && <Badge dot="ink">À mettre en ligne</Badge>}
      {standing === 'online' && (
        <Badge tone="muted" dot="online">
          En ligne
        </Badge>
      )}

      <ChevronRight />
    </button>
  )
}

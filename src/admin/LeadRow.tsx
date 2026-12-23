// La ligne d’un message : qui, ce qu’il dit, quand, et s’il a été lu. La même
// sur « Votre site » et dans la boîte.

import type { LeadSummary } from '../server/panel.js'
import { Row, RowGlyph, RowStack, RowText } from './ui/Row.js'
import { Mono, Text } from './ui/Text.js'

const HOUR = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short' })

const DAY = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
})

/**
 * Ce qu’on lit d’un message sans l’ouvrir. Le formulaire ne demande pas de
 * sujet : c’est le texte entier, mis sur une ligne, et la ligne se coupe où
 * la colonne s’arrête. Prendre la première ligne seule ne dirait « Bonjour, »
 * de tout message qui commence par une salutation.
 */
function previewOf(lead: LeadSummary): string {
  const flat = lead.message.replace(/\s+/g, ' ').trim()

  return flat === '' ? 'Message sans texte' : flat
}

/** L’heure du jour, la date au-delà : une colonne de « 14:32 » ne dit rien. */
function stampOf(at: number, now: number): string {
  return new Date(at).toDateString() === new Date(now).toDateString()
    ? HOUR.format(at)
    : DAY.format(at)
}

export function LeadRow({
  lead,
  current,
  onOpen,
}: {
  readonly lead: LeadSummary
  readonly current?: boolean | undefined
  readonly onOpen: () => void
}) {
  const unread = lead.readAt === undefined

  return (
    <Row current={current} onClick={onOpen}>
      <RowGlyph>
        {unread && (
          <span
            className="basalte-badge__dot"
            data-tone="new"
            role="img"
            aria-label="Non lu"
          />
        )}
      </RowGlyph>
      <RowStack>
        <RowText>
          <Text tone={unread ? 'strong' : undefined}>{lead.name}</Text>
        </RowText>
        <RowText>
          <Text tone="meta" role="label">
            {previewOf(lead)}
          </Text>
        </RowText>
      </RowStack>
      <Mono className="basalte-row__note">{stampOf(lead.at, Date.now())}</Mono>
    </Row>
  )
}

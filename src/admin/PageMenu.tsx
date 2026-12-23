// Le choix de la page : le titre de l’écran, qui se déplie.
//
// Ce qu’on regarde se lit au-dessus de ce qu’on regarde, et une seule fois : le
// titre de la barre et le choix de la page disaient le même mot à deux endroits.
//
// Les deux dernières entrées ne sont pas des pages : l’en-tête avec le pied, et
// la fiche de l’entreprise. Un filet les sépare du reste.

import { useState } from 'react'

import type { PanelPayload } from '../server/panel.js'
import { asidesOf } from './asides.js'
import { orderedPages, pageTitle } from './pages.js'
import { ExpandMore } from './ui/icons.js'
import { Anchor, Menu } from './ui/Overlay.js'
import { Row, RowText } from './ui/Row.js'
import { Eyebrow } from './ui/Text.js'

export function PageMenu({
  payload,
  selected,
  title,
  onSelect,
}: {
  readonly payload: PanelPayload
  readonly selected: string
  /** Ce qui est ouvert : le titre de la page, ou celui d’une entrée fixe. */
  readonly title: string
  readonly onSelect: (name: string) => void
}) {
  const [opened, setOpened] = useState(false)
  const site = payload.site.name

  const choose = (name: string) => {
    onSelect(name)
    setOpened(false)
  }

  return (
    <Anchor>
      <h1 className="basalte-page-title">
        <button
          type="button"
          aria-haspopup="true"
          aria-expanded={opened}
          title="Choisir une autre page"
          onClick={() => setOpened(!opened)}
        >
          <span>{title}</span>
          <ExpandMore />
        </button>
      </h1>

      <Menu
        opened={opened}
        align="left"
        label="Vos pages"
        onClose={() => setOpened(false)}
      >
        <Eyebrow className="basalte-menu__note">Vos pages</Eyebrow>

        {orderedPages(payload.pages).map((entry) => (
          <Row
            key={entry.name}
            current={entry.name === selected}
            onClick={() => choose(entry.name)}
          >
            <RowText>{pageTitle(entry, site)}</RowText>
          </Row>
        ))}

        <span className="basalte-menu__rule" />

        {asidesOf(payload).map((entry) => (
          <Row
            key={entry.entry}
            current={entry.entry === selected}
            onClick={() => choose(entry.entry)}
          >
            <RowText>{entry.title}</RowText>
          </Row>
        ))}
      </Menu>
    </Anchor>
  )
}

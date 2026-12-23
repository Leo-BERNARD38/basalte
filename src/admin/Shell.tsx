// Le cadre du panel : la navigation, la barre d’application, ce qui a échoué,
// et ce qui vient de se passer.
//
// Le cadre est celui d’un outil de développeur (D226) : un fond gris, et sur
// lui des plans blancs bordés d’un filet. La navigation est une colonne à
// gauche, réduite à ses icônes sur un écran moyen, et une barre en bas sur un
// téléphone, avec les mêmes quatre destinations dans les trois formes (D231).
// Le compte n’en est pas une : on y va une fois par mois, et il se tient au
// pied de la colonne, ou au bout de la barre d’application.
//
// La barre d’application nomme ce qui est ouvert et porte **une** action, celle
// de l’écran (D232). L’état du site en ligne se lit sur « Votre site » ;
// ailleurs, il ne se dit que lorsqu’il y a quelque chose à en dire — une mise
// en ligne qui tourne, ou qui a échoué.
//
// Ce qui se corrige champ par champ reste dans la page, en liste cliquable
// (D166). Ce qui vient de réussir se dit une fois, en bas, dans une snackbar
// qui s’efface d’elle-même (D205).
//
// Le « ? » de la barre explique l’écran ouvert (D169). Il est à côté des
// actions et non parmi elles : lire n’agit sur rien. Il se referme avec
// l’écran qu’il expliquait.

import type { ReactNode } from 'react'

import type { ContentIssue } from '../content/report.js'
import type { PublishState } from '../publish/publish.js'
import type { PanelPayload } from '../server/panel.js'
import { Help } from './Help.js'
import { IconButton } from './ui/Button.js'
import { LinearProgress, Snackbar } from './ui/Feedback.js'
import {
  AccountCircle,
  Edit as EditIcon,
  Home as HomeIcon,
  Mail,
  Newspaper,
} from './ui/icons.js'
import { Stack } from './ui/Layout.js'
import {
  Brand,
  Navigation,
  TopAppBar,
  type Destination,
} from './ui/Navigation.js'
import { Alert, Banner } from './ui/Surface.js'

export type Screen = 'home' | 'edit' | 'journal' | 'messages' | 'account'

// L’ordre va de l’état du site à ce qu’on y change, puis à ce qu’on y reçoit.
// « Votre site » ne s’appelle pas « Accueil » : le client a déjà une page de ce
// nom. « Compte » est le seul qui ne soit pas une destination de la navigation.
export const SCREENS: readonly {
  readonly value: Screen
  readonly label: string
}[] = [
  { value: 'home', label: 'Votre site' },
  { value: 'edit', label: 'Pages' },
  { value: 'journal', label: 'Actualités' },
  { value: 'messages', label: 'Messages' },
  { value: 'account', label: 'Compte' },
]

const ICONS: Readonly<Record<Screen, ReactNode>> = {
  home: <HomeIcon />,
  edit: <EditIcon />,
  journal: <Newspaper />,
  messages: <Mail />,
  account: <AccountCircle />,
}

/**
 * Les écrans que ce site-là déclare. Le journal peut manquer : un onglet qui
 * mène à un écran vide vaut moins que pas d’onglet du tout, et un client sans
 * journal ignore que la fonction existe.
 */
export function screensFor(journal: boolean): typeof SCREENS {
  return SCREENS.filter((screen) => screen.value !== 'journal' || journal)
}

export function Shell({
  payload,
  screen,
  title,
  support,
  action,
  fill,
  onScreen,
  problems,
  refusal,
  issues,
  onIssue,
  publication,
  notice,
  onNoticeDone,
  children,
}: {
  readonly payload: PanelPayload
  readonly screen: Screen
  /** Ce que la barre nomme : l’écran, la page qu’on y choisit, un billet. */
  readonly title: ReactNode
  /** Ce qui règle l’aperçu, à côté de l’action. */
  readonly support?: ReactNode | undefined
  /** L’action de l’écran, et une seule. */
  readonly action?: ReactNode | undefined
  /**
   * L’écran tient dans la fenêtre plutôt que de la faire défiler : la page ne
   * défile pas sous un aperçu, qui prend toute la hauteur qu’elle laisse.
   */
  readonly fill: boolean
  readonly onScreen: (screen: Screen) => void
  readonly problems: readonly string[]
  /** Ce que le refus annonce. Sans lui, il s’agit d’un enregistrement. */
  readonly refusal?: string | undefined
  /** Ce qui bloque, avec la section et le champ que le serveur a nommés. */
  readonly issues: readonly ContentIssue[]
  readonly onIssue: (issue: ContentIssue) => void
  readonly publication: PublishState
  /** Ce qui vient de réussir, dit une fois. */
  readonly notice: string | undefined
  readonly onNoticeDone: () => void
  readonly children: ReactNode
}) {
  const busyOnline = publication.running || publication.queued
  const destination = (value: Screen, label: string): Destination<Screen> => ({
    value,
    label,
    icon: ICONS[value],
    pending: value === 'messages' ? payload.unread : undefined,
  })

  const navigation = (form: 'side' | 'bottom') => (
    <Navigation
      form={form}
      items={screensFor(payload.journal !== undefined)
        .filter((entry) => entry.value !== 'account')
        .map((entry) => destination(entry.value, entry.label))}
      current={screen}
      onChange={onScreen}
      head={<Brand name={payload.site.name} />}
      foot={destination('account', 'Compte')}
    />
  )

  return (
    <div className="basalte-shell">
      {navigation('side')}

      <div className="basalte-shell__column">
        <TopAppBar
          title={title}
          actions={
            support === undefined && action === undefined ? undefined : (
              <>
                {support}
                {action}
              </>
            )
          }
          tools={
            <>
              <Help key={screen} screen={screen} payload={payload} />
              <span className="basalte-appbar__account">
                <IconButton
                  label="Compte"
                  aria-current={screen === 'account' ? 'page' : undefined}
                  onClick={() => onScreen('account')}
                >
                  <AccountCircle />
                </IconButton>
              </span>
            </>
          }
        />

        {busyOnline && <LinearProgress label="Mise en ligne en cours" />}

        {/* Ce qui a échoué au niveau du site se dit en bandeau plein, d’un
            bord à l’autre et sous la barre, là où l’on peut relancer. Ce qui
            se corrige champ par champ reste dans la page, où le clic mène à
            l’endroit fautif. */}
        {screen !== 'home' &&
          screen !== 'account' &&
          publication.last?.outcome === 'failed' &&
          !busyOnline && (
            <Alert title="La dernière mise en ligne n’a pas abouti">
              {publication.last.message}
            </Alert>
          )}

        {issues.length === 0 && problems.length > 0 && (
          <Alert title={refusal ?? 'Rien n’a été enregistré'}>
            {problems.join(' · ')}
          </Alert>
        )}

        <main className="basalte-main" data-fill={fill ? 'true' : undefined}>
          <Stack gap="region">
            {/* Chaque ligne mène au champ qu’elle nomme : le serveur sait
                quelle section et quel champ, et une liste de phrases faisait
                relire l’écran à la main pour retrouver lequel (D166). */}
            {issues.length > 0 && (
              <Banner tone="refused">
                <Stack gap="sm">
                  <strong>Rien n’a été enregistré</strong>
                  <Stack gap="xs">
                    {issues.map((issue, rank) => (
                      <button
                        key={`${rank}-${issue.message}`}
                        type="button"
                        className="basalte-link basalte-notice"
                        onClick={() => onIssue(issue)}
                      >
                        {where(issue)}
                        {issue.message}
                      </button>
                    ))}
                  </Stack>
                </Stack>
              </Banner>
            )}

            {children}
          </Stack>
        </main>
      </div>

      {navigation('bottom')}

      <Snackbar message={notice} onDone={onNoticeDone} />
    </div>
  )
}

/** Ce que la ligne d’un incident nomme avant son message. */
function where(issue: ContentIssue): string {
  const parts = [issue.section?.label, issue.field].filter(
    (part): part is string => part !== undefined,
  )

  return parts.length === 0 ? '' : `${parts.join(' › ')} : `
}

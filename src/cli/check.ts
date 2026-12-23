// `basalte check` : valide les contenus contre les schémas de leurs blocs, et
// construit le site sous `--build`.
//
// Il n’est pas un test d’intégration. Il ne touche ni à l’authentification, ni
// à la bascule atomique — seulement au contenu, à ses schémas et aux médias
// qu’il référence.
//
// Sous `--build`, quatre vérifications de plus n’ont de sens qu’une fois le
// HTML écrit : le contrat des deux rendus (D108), le plan de titres de chaque
// page, le poids qu’elle fait télécharger, et le fait que la machine sache les
// servir. La dernière regarde le `Caddyfile` du dépôt, écrit à l’`init` et
// jamais régénéré : c’est le seul endroit où un site plus ancien que le second
// rendu se signale avant d’être déployé.

import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { errorsOf, readProject, type Project } from '../content/project.js'
import { allPages } from '../journal/page.js'
import { renderIssue, type ContentIssue } from '../content/report.js'
import { prepareMedia } from '../media/prepare.js'
import {
  checkRatios,
  unusedMedia,
  usageScope,
  type UsageScope,
} from '../media/usage.js'
import { findableIssues } from '../seo/findable.js'
import { danglingRedirects, shadowedRedirects } from '../seo/redirects.js'
import { astroBinary } from '../publish/build.js'
import { checkHeadings } from '../render/outline.js'
import { checkRenders } from '../render/parity.js'
import { checkWeight } from '../render/weight.js'
import { DESKTOP_PREFIX } from '../render/supports.js'
import type { Site } from '../site/define.js'
import { fails, hasFlag, heading, line, succeeds } from './args.js'
import type { Result } from './run.js'

/** Où `--build` écrit, à côté de la racine servie en local et jamais dans `dist/`. */
export const CHECK_OUT = path.join('.basalte', 'check')

export async function check(
  argv: readonly string[],
  cwd: string,
): Promise<Result> {
  const build = hasFlag(argv, '--build')
  const prepared = await prepareMedia(cwd)
  const project = await readProject(cwd)
  // Un billet est une page dont le socle a écrit la structure : les contrôles
  // le regardent comme les autres, sans savoir ce qu’il est.
  const served = allPages(project)
  const lines = [...heading('check', project.site.name)]

  for (const media of prepared) {
    lines.push(
      line('ok', `« ${media.from} » intégré sous la clé « ${media.key} »`),
    )
  }

  const issues = [
    ...project.issues,
    ...checkRatios(
      { ...project.registry, ...project.journal },
      served.map((entry) => ({ name: entry.name, ...entry.page })),
      project.media,
    ),
    ...redirectIssues(project),
    ...orphans(project),
    ...findableIssues({
      pages: served,
      registry: { ...project.registry, ...project.journal },
      languages: project.site.languages,
      business: project.business,
    }),
  ]
  const sections = served.reduce(
    (total, entry) => total + entry.page.blocks.length,
    0,
  )

  const errors = errorsOf(issues)

  for (const issue of issues) {
    lines.push(
      line(
        issue.severity === 'error' ? 'error' : 'warning',
        renderIssue(issue),
      ),
    )
  }

  if (errors.length > 0) {
    return fails(
      lines,
      `${errors.length} problème(s) à corriger. Rien n’a été construit.`,
    )
  }

  lines.push(
    line(
      'ok',
      `${count(project.pages.length, 'page')}${project.site.journal === undefined ? '' : `, ${count(project.posts.length, 'billet')}`}, ${count(sections, 'section')}, ${count(project.sources.length, 'bloc')} disponible(s)`,
    ),
  )

  // La sortie précède la construction : Astro écrit directement sur le
  // terminal, et un rapport rendu après elle se lirait à l’envers.
  if (build) {
    process.stdout.write(`${lines.join('\n')}\n\nConstruction…\n\n`)

    try {
      buildSite(cwd)
    } catch {
      return fails(['La construction a échoué.'])
    }

    const built = [
      ...(await checkRenders(path.join(cwd, CHECK_OUT))),
      ...(await checkHeadings(path.join(cwd, CHECK_OUT))),
      ...(await checkWeight(path.join(cwd, CHECK_OUT))),
      ...(await staleCaddyfile(cwd, project.site)),
    ].map((issue) => line('warning', renderIssue(issue)))

    return succeeds(
      built.length === 0 ? [line('ok', 'construction faite')] : built,
    )
  }

  return succeeds(lines)
}

/**
 * Le `Caddyfile` d’un dépôt né avant le second rendu n’aiguille pas : le site
 * partirait en ligne avec ses deux rendus, et tout le monde recevrait le
 * mobile. Le fichier appartient au dépôt du client, le socle ne le réécrit
 * pas — il le dit.
 */
async function staleCaddyfile(
  cwd: string,
  site: Site,
): Promise<readonly ContentIssue[]> {
  const caddyfile = await readFile(path.join(cwd, 'Caddyfile'), 'utf8').catch(
    () => undefined,
  )

  if (caddyfile === undefined) return []

  const say = (message: string): ContentIssue => ({
    severity: 'warning',
    page: 'Caddyfile',
    message,
  })

  return [
    ...(site.capabilities.desktopRender &&
    !caddyfile.includes(`/${DESKTOP_PREFIX}{path}`)
      ? [
          say(
            'ce site déclare un rendu bureau, et son « Caddyfile » n’aiguille pas : régénère-le depuis un « basalte init » de cette version, ou reporte son bloc « handle » final',
          ),
        ]
      : []),
    ...(caddyfile.includes('handle_errors')
      ? []
      : [
          say(
            'ce « Caddyfile » ne sert pas la page 404 du site : régénère-le depuis un « basalte init » de cette version, ou reporte son bloc « handle_errors »',
          ),
        ]),
    ...(/^\s*Content-Security-Policy/m.test(caddyfile)
      ? [
          say(
            'ce « Caddyfile » impose sa politique de sécurité au panel, qui s’affiche alors en page blanche : écris « ?Content-Security-Policy » et « ?X-Frame-Options » à la place des deux noms',
          ),
        ]
      : []),
  ]
}

// Une redirection qu’une page recouvre n’est jamais suivie, et une redirection
// qui mène nulle part renvoie sur une 404 — deux façons de croire une adresse
// rattrapée alors qu’elle est perdue.
function redirectIssues(project: Project): readonly ContentIssue[] {
  const routes = project.pages.map((entry) => entry.route)
  const redirects = project.site.redirects

  return [
    ...shadowedRedirects(redirects, routes).map((from) => ({
      severity: 'warning' as const,
      page: 'site.config.ts',
      message: `« ${from} » est redirigée et existe aussi comme page : c’est la page qui répond`,
    })),
    ...danglingRedirects(redirects, routes).map((from) => ({
      severity: 'warning' as const,
      page: 'site.config.ts',
      message: `« ${from} » redirige vers « ${redirects[from]} », qui n’est pas une page du site`,
    })),
  ]
}

/** Tout ce qui, dans un dépôt lu, peut citer un média. */
export function projectScope(project: Project): UsageScope {
  return usageScope({
    registry: project.registry,
    chrome: project.chrome,
    journal: project.journal,
    pages: allPages(project).map((entry) => entry.page),
    chromeValues: project.chromeContent,
    business: project.business,
  })
}

// Une image ou un document que plus aucune section ne cite reste dans le
// dépôt. Le signaler suffit — c’est le panel qui sait supprimer proprement.
// Chaque famille tient en une ligne : un site neuf porte une douzaine d’images
// de départ, et une ligne par image noierait le seul avertissement qui compte.
function orphans(project: Project): readonly ContentIssue[] {
  const scope = projectScope(project)

  const unused = (
    keys: readonly string[],
    kind: 'image' | 'document',
    say: (unused: readonly string[]) => string,
  ): readonly ContentIssue[] => {
    const found = unusedMedia({
      keys,
      ...scope,
      manifest: project.media,
      kind,
    })

    return found.length === 0
      ? []
      : [
          {
            severity: 'warning' as const,
            page: 'médiathèque',
            message: say(found),
          },
        ]
  }

  return [
    ...unused(Object.keys(project.media), 'image', (keys) =>
      keys.length === 1
        ? `l’image « ${keys[0]} » n’est employée par aucune section`
        : `${keys.length} images ne sont employées par aucune section — « basalte content --json » les nomme`,
    ),
    ...unused(Object.keys(project.documents), 'document', (keys) =>
      keys.length === 1
        ? `le document « ${keys[0]} » n’est employé par aucune section`
        : `${keys.length} documents ne sont employés par aucune section — « basalte content --json » les nomme`,
    ),
  ]
}

function count(value: number, noun: string): string {
  return `${value} ${noun}${value > 1 ? 's' : ''}`
}

// Astro est une dépendance de pair : c’est celui du dépôt qui construit, jamais
// une copie apportée par le socle.
//
// La sortie ne va pas dans `dist/`, où vit le panel construit — celui-là même
// que la machine exécute. Vérifier que le site se construit ne doit pas
// remplacer l’écran qui sert à le corriger (D68).
function buildSite(cwd: string): void {
  execFileSync(
    process.execPath,
    [astroBinary(cwd), 'build', '--outDir', path.join(cwd, CHECK_OUT)],
    { cwd, stdio: 'inherit' },
  )
}

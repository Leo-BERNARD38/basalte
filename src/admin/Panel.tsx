// L’island unique du panel (invariant 6). Elle tient l’état de la session, le
// brouillon de la page ouverte, et le choix d’une image — tout ce que
// plusieurs écrans partagent.
//
// Astro ne partage aucun contexte React entre islands séparées : un arbre
// unique supprime le problème, et `client:only` évite tout souci
// d’hydratation.
//
// Un brouillon n’est repris du serveur que sur trois évènements : l’ouverture
// du panel, un enregistrement réussi, et un changement de page consenti. Tout
// le reste — une image ajoutée, une description corrigée — recharge la charge
// utile sans y toucher.

import './panel.css'

import { useEffect, useState } from 'react'

import { asideOf, asidesOf, isAside } from './asides.js'
import { Button, IconButton, Spinner } from './ui/Button.js'
import { Add, ArrowBack } from './ui/icons.js'
import { Spacer } from './ui/Layout.js'
import { Modal } from './ui/Overlay.js'
import { Text, Title } from './ui/Text.js'
import type { ContentIssue } from '../content/report.js'
import type { PublishState } from '../publish/publish.js'
import type { DraftPage } from '../server/pages.js'
import type { PanelPayload } from '../server/panel.js'
import { today } from '../fields/date.js'
import type { DraftPost } from '../server/posts.js'
import { Account } from './Account.js'
import {
  applyAppearance,
  readAppearance,
  writeAppearance,
  type Appearance,
} from './appearance.js'
import {
  createPost,
  deletePost,
  loadPanel,
  publishSite,
  readPublication,
  savePage,
  savePost,
  signOut,
} from './api.js'
import { Commit } from './Commit.js'
import { sameDraft, type Draft } from './draft.js'
import { Edit } from './Edit.js'
import { EditingContext, previewAddress, type Editing } from './editing.js'
import { Home, type Glance } from './Home.js'
import { Journal, type PostValues } from './Journal.js'
import { DocumentPicker } from './DocumentPicker.js'
import { MediaPicker } from './MediaPicker.js'
import { Messages } from './Messages.js'
import { PageMenu } from './PageMenu.js'
import { orderedPages, pageTitle } from './pages.js'
import { screensFor, SCREENS, Shell, type Screen } from './Shell.js'
import { SignIn } from './SignIn.js'
import { initialViewport, StageTools, type Viewport } from './Stage.js'

const EMPTY: Draft = { meta: {}, blocks: [] }
const NO_POST: PostValues = { hidden: {}, fields: {} }
const IDLE: PublishState = { running: false, queued: false }

// Un build dure des secondes, pas des millisecondes : le panel revient lire
// l’état plutôt que de tenir une requête ouverte pendant ce temps.
const POLL = 1500

/** Ce que le client s’apprête à faire, quand un brouillon l’en empêche. */
type Asked =
  | { readonly kind: 'page'; readonly name: string }
  | { readonly kind: 'post'; readonly slug: string }
  /** Revenir à la liste des billets. */
  | { readonly kind: 'posts' }
  | { readonly kind: 'sign-out' }

type Picker = {
  readonly current: string
  readonly resolve: (key: string | undefined) => void
}

export default function Panel({ site }: { readonly site: string }) {
  const [payload, setPayload] = useState<PanelPayload | undefined>(undefined)
  // L’apparence de cet appareil : le mode choisi dans « Compte », posé sur
  // la racine dès le montage — le script d’amorçage l’a déjà posé avant, et
  // c’est ce qui évite le clignotement (D208).
  const [appearance, setAppearance] = useState<Appearance>(() =>
    readAppearance(window.localStorage),
  )
  const [ready, setReady] = useState(false)
  const [screen, setScreen] = useState<Screen>(readScreen())
  const [selected, setSelected] = useState('')
  const [language, setLanguage] = useState('')
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [savedAt, setSavedAt] = useState<number | undefined>(undefined)
  const [problems, setProblems] = useState<readonly string[]>([])
  // Le même bandeau sert deux refus : celui d’un enregistrement et celui d’une
  // mise en ligne. Sans ce titre, « Rien n’a été enregistré » s’affichait
  // au-dessus d’un message qui parlait de mise en ligne.
  const [refusal, setRefusal] = useState<string | undefined>(undefined)
  const [issues, setIssues] = useState<readonly ContentIssue[]>([])
  const [busy, setBusy] = useState(false)
  const [picker, setPicker] = useState<Picker | undefined>(undefined)
  const [documentPicker, setDocumentPicker] = useState<Picker | undefined>(
    undefined,
  )
  const [openedPost, setOpenedPost] = useState('')
  const [postDraft, setPostDraft] = useState<PostValues>(NO_POST)
  /** Un billet est ouvert, à la place de la liste. */
  const [reading, setReading] = useState(false)
  /** La fenêtre où un billet naît. */
  const [writing, setWriting] = useState(false)
  /** Le message que « Votre site » a désigné. */
  const [lead, setLead] = useState<number | undefined>(undefined)
  const [glance, setGlance] = useState<Glance>({})
  const [viewport, setViewport] = useState<Viewport>(initialViewport)
  const [asked, setAsked] = useState<Asked | undefined>(undefined)
  const [publication, setPublication] = useState<PublishState>(IDLE)
  const [closed, setClosed] = useState('')
  // Ce qui vient de réussir, dit une fois en bas de l’écran (D205).
  const [notice, setNotice] = useState<string | undefined>(undefined)

  // La section qu’une ligne du résumé désigne. Elle voyage par l’état plutôt
  // que par un appel : c’est l’écran d’édition qui sait ouvrir une section, et
  // la même charge sert quand le client clique une ligne écrite hier.
  //
  // L’écran la suit par identité : recopiée à chaque clic, elle rouvre sa
  // section même quand c’est la même ligne qu’on vient de cliquer.
  const [wanted, setWanted] = useState<ContentIssue | undefined>(undefined)

  // Une session fermée emporte sa raison jusqu’à l’écran de connexion : sans
  // elle, le client retrouve un formulaire vierge et croit s’être déconnecté.
  //
  // Rien à dire quand aucune session n’était ouverte : la toute première visite
  // reçoit le même refus, et « Votre session n’est plus ouverte » y annoncerait
  // la fin de quelque chose qui n’a jamais commencé.
  const dropSession = (message: string) => {
    setPayload(undefined)
    setClosed(payload === undefined ? '' : message)
  }

  // Relit tout ce que le serveur sait du site, en laissant le brouillon où il
  // est.
  //
  // Seule une session refusée ramène à l’écran de connexion. Un serveur qui ne
  // répond pas laisse l’écran en place : il reviendra, et renvoyer le client
  // se connecter lui ferait croire qu’il a perdu ce qu’il vient d’écrire.
  const refresh = async (): Promise<PanelPayload | undefined> => {
    const answer = await loadPanel()

    setReady(true)
    setRefusal(undefined)

    if (!answer.ok) {
      if (answer.signedOut) dropSession(answer.message)
      else setProblems([answer.message])

      return undefined
    }

    const data = answer.data

    setPayload(data)
    setProblems([])
    setIssues([])
    setPublication(data.publication)
    setLanguage(
      (current) =>
        current ||
        (data.site.languages.find((entry) => entry.default)?.code ?? ''),
    )

    return data
  }

  const openPost = (post: DraftPost) => {
    setOpenedPost(post.slug)
    setPostDraft({ hidden: post.hidden, fields: post.fields })
    setProblems([])
    setIssues([])
  }

  const open = (page: DraftPage) => {
    setSelected(page.name)
    setDraft({ meta: page.meta, blocks: page.blocks })
    setProblems([])
    setIssues([])
  }

  // Une entrée qui n’est pas une page s’ouvre comme une page, et le brouillon
  // garde sa forme : ses emplacements sont des sections, elle n’a simplement
  // pas de métadonnées.
  const openAside = (data: PanelPayload, entry: string) => {
    const aside =
      asidesOf(data).find((item) => item.entry === entry) ?? asidesOf(data)[0]

    if (aside === undefined) return

    setSelected(aside.entry)
    setDraft({ meta: {}, blocks: aside.sections })
    setProblems([])
    setIssues([])
  }

  /**
   * Relit, puis ouvre une page et un billet : leurs brouillons viennent alors
   * du serveur. Enregistrer l’un ne doit pas effacer ce que l’autre a de non
   * enregistré : `keep` dit lequel garder tel qu’il est à l’écran.
   */
  const load = async (
    page?: string,
    slug?: string,
    keep: 'page' | 'post' | 'none' = 'none',
  ) => {
    const data = await refresh()

    if (data === undefined) return

    // Le billet ouvert se reprend du serveur au même titre que la page : c’est
    // ce qui fait que « enregistrer » repart de ce que le dépôt contient.
    if (keep !== 'post') {
      const posts = data.journal?.posts ?? []
      const wantedPost = slug ?? openedPost
      const post =
        posts.find((entry) => entry.slug === wantedPost) ??
        (wantedPost === '' ? posts[0] : undefined)

      if (post !== undefined) openPost(post)
      else {
        setOpenedPost('')
        setPostDraft(NO_POST)
      }
    }

    if (keep === 'page') return

    const wanted = page ?? selected

    if (isAside(wanted)) {
      openAside(data, wanted)
      return
    }

    const opened =
      data.pages.find((entry) => entry.name === wanted) ??
      orderedPages(data.pages)[0]

    if (opened !== undefined) open(opened)
    else openAside(data, wanted)
  }

  useEffect(() => {
    applyAppearance(appearance, document.documentElement)
  }, [appearance])

  const chooseAppearance = (next: Appearance) => {
    // Toutes les couleurs changent à la fois : les faire glisser ensemble
    // brouille l’écran, elles basculent donc d’un coup.
    const root = document.documentElement

    root.toggleAttribute('data-switching', true)
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        root.toggleAttribute('data-switching', false),
      ),
    )
    setAppearance(next)
    writeAppearance(window.localStorage, next)
  }

  useEffect(() => {
    void load()

    const follow = () => setScreen(readScreen())

    window.addEventListener('hashchange', follow)

    return () => window.removeEventListener('hashchange', follow)
  }, [])

  const online = publication.running || publication.queued

  useEffect(() => {
    if (!online) return undefined

    const timer = setInterval(async () => {
      const answer = await readPublication()

      if (!answer.ok) return

      const { running, queued } = answer.data.publication

      // Une mise en ligne qui s’achève change ce qui attend, et a pu buter sur
      // un contenu que le panel ne connaissait pas : la charge se relit d’abord,
      // pour que l’écran ne dise pas « en attente » entre les deux.
      const settled = !running && !queued ? await refresh() : undefined

      if (settled === undefined) setPublication(answer.data.publication)
    }, POLL)

    return () => clearInterval(timer)
  }, [online])

  const page = payload?.pages.find((entry) => entry.name === selected)
  const aside = payload === undefined ? undefined : asideOf(payload, selected)
  const saved =
    aside !== undefined
      ? { meta: {}, blocks: aside.sections }
      : page === undefined
        ? undefined
        : { meta: page.meta, blocks: page.blocks }

  const post = payload?.journal?.posts.find(
    (entry) => entry.slug === openedPost,
  )

  // Le journal tient son brouillon à part : ouvrir un billet ne doit pas
  // effacer une page en cours, et l’inverse non plus.
  const postDirty =
    post !== undefined &&
    JSON.stringify(postDraft) !==
      JSON.stringify({ hidden: post.hidden, fields: post.fields })

  const pageDirty = saved !== undefined && !sameDraft(draft, saved)
  const editingJournal = screen === 'journal'
  const dirty = editingJournal ? postDirty : pageDirty

  // Ce que quitter le panel ferait perdre : les deux brouillons, pas
  // seulement celui de l’écran ouvert.
  const anyDirty = pageDirty || postDirty

  // Fermer l’onglet sur des modifications non enregistrées passe par la
  // confirmation du navigateur : le panel n’a pas d’autre prise sur ce
  // départ-là.
  useEffect(() => {
    if (!anyDirty) return undefined

    const warn = (event: BeforeUnloadEvent) => event.preventDefault()

    window.addEventListener('beforeunload', warn)

    return () => window.removeEventListener('beforeunload', warn)
  }, [anyDirty])

  if (!ready) {
    return (
      <div className="basalte-boot">
        <Spinner />
      </div>
    )
  }

  if (payload === undefined) {
    return (
      <SignIn
        site={site}
        notice={closed}
        onSignedIn={() => {
          setClosed('')
          void load()
        }}
      />
    )
  }

  const known = payload

  // Une adresse ancienne peut nommer un écran que le site ne déclare plus :
  // elle ramène à « Votre site » plutôt qu’à un écran vide.
  const available = screensFor(known.journal !== undefined)
  const shown = available.some((entry) => entry.value === screen)
    ? screen
    : 'home'

  const save = async (): Promise<boolean> => {
    setBusy(true)
    setRefusal(undefined)

    const answer = editingJournal
      ? await savePost(openedPost, postDraft)
      : aside === undefined
        ? await savePage(selected, draft)
        : await aside.save(draft)

    if (!answer.ok) {
      setBusy(false)
      setProblems(
        answer.problems.length > 0 ? answer.problems : [answer.message],
      )
      setIssues(answer.issues)

      if (answer.signedOut) dropSession(answer.message)

      return false
    }

    setNotice('Enregistré')
    await load(
      selected,
      editingJournal ? openedPost : undefined,
      editingJournal
        ? pageDirty
          ? 'page'
          : 'none'
        : postDirty
          ? 'post'
          : 'none',
    )

    // Le bouton reste occupé jusqu’à ce que le brouillon soit relu : libéré plus
    // tôt, il reproposait « Enregistrer » le temps d’un battement.
    setSavedAt(Date.now())
    setBusy(false)

    return true
  }

  // Écrire un billet, puis l’ouvrir : le client enchaîne sur son texte sans un
  // clic de plus, ce qui est tout ce qu’on lui demande de faire chaque jour.
  const compose = async (title: string): Promise<boolean> => {
    setBusy(true)

    const answer = await createPost(title, today())

    setBusy(false)

    if (!answer.ok) {
      setProblems(
        answer.problems.length > 0 ? answer.problems : [answer.message],
      )
      setIssues(answer.issues)

      if (answer.signedOut) dropSession(answer.message)

      return false
    }

    setSavedAt(Date.now())
    await load(selected, answer.data.post.slug, pageDirty ? 'page' : 'none')
    setReading(true)

    return true
  }

  const remove = async (slug: string) => {
    setBusy(true)

    const answer = await deletePost(slug)

    setBusy(false)

    if (!answer.ok) {
      setProblems([answer.message])

      if (answer.signedOut) dropSession(answer.message)

      return
    }

    setOpenedPost('')
    setPostDraft(NO_POST)
    setSavedAt(Date.now())
    setReading(false)
    await load(selected, '', pageDirty ? 'page' : 'none')
  }

  // Ce qui part en ligne est ce qui est enregistré, et le geste ne se propose
  // qu’une fois tout enregistré (D232).
  const goOnline = async () => {
    setBusy(true)

    const answer = await publishSite()

    setBusy(false)

    if (answer.ok) {
      setPublication(answer.data.publication)
      setNotice('Mise en ligne lancée')
      return
    }

    setRefusal('La mise en ligne n’a pas démarré')
    setProblems([answer.message])
  }

  const select = (name: string) => {
    if (name === selected) return

    ask({ kind: 'page', name })
  }

  const selectPost = (slug: string) => {
    setReading(true)

    if (slug === openedPost) return

    ask({ kind: 'post', slug })
  }

  // Le même garde-fou pour une page et pour un billet : rien ne fait perdre un
  // brouillon sans le dire.
  function ask(next: Asked): void {
    if (next.kind === 'sign-out' ? anyDirty : dirty) setAsked(next)
    else reveal(next)
  }

  // Enregistrer, puis faire ce qui était demandé — et ne rien faire si
  // l’enregistrement est refusé : les erreurs sont alors sous les yeux.
  const keepThenGo = async () => {
    const next = asked

    if (!(await save())) return

    setAsked(undefined)

    if (next !== undefined) reveal(next)
  }

  const abandon = () => {
    const next = asked

    setAsked(undefined)

    if (next !== undefined) reveal(next)
  }

  function reveal(next: Asked): void {
    if (next.kind === 'sign-out') {
      void leave()

      return
    }

    if (next.kind === 'posts') {
      // Le billet quitté reprend ce que le dépôt contient : la liste ne tient
      // jamais un brouillon qu’elle ne montre pas.
      if (post !== undefined) openPost(post)
      setReading(false)

      return
    }

    if (next.kind === 'post') {
      const post = known.journal?.posts.find(
        (entry) => entry.slug === next.slug,
      )

      if (post !== undefined) openPost(post)

      return
    }

    if (isAside(next.name)) {
      openAside(known, next.name)
      return
    }

    const opened = known.pages.find((entry) => entry.name === next.name)

    if (opened !== undefined) open(opened)
  }

  // La déconnexion attend sa réponse : la donner pour acquise laissait le
  // client devant l’écran de connexion pendant que sa session vivait encore.
  const leave = async () => {
    setBusy(true)

    const answer = await signOut()

    setBusy(false)

    if (answer.ok || answer.signedOut) dropSession('')
    else setProblems([answer.message])
  }

  const editing: Editing = {
    language,
    languages: known.site.languages,
    onLanguage: setLanguage,
    capabilities: known.site.capabilities,
    media: known.media,
    documents: known.documents,
    pickImage: (current) =>
      new Promise((resolve) => setPicker({ current, resolve })),
    pickDocument: (current) =>
      new Promise((resolve) => setDocumentPicker({ current, resolve })),
  }

  const answerPicker = (key: string | undefined) => {
    picker?.resolve(key)
    setPicker(undefined)
  }

  const answerDocumentPicker = (key: string | undefined) => {
    documentPicker?.resolve(key)
    setDocumentPicker(undefined)
  }

  // L’aperçu suit ce qui est ouvert. L’en-tête et le pied se règlent en
  // regardant l’accueil : c’est là qu’ils se voient en entier.
  const route =
    shown === 'journal' ? (post?.route ?? '/') : (page?.route ?? '/')
  const href = previewAddress(route, editing, viewport)
  const staged = shown === 'edit' || (shown === 'journal' && reading)

  const visit = (next: Screen) => {
    setLead(undefined)
    goTo(next)
  }

  const write = () => {
    // Un billet en cours d’écriture passe avant celui qu’on voudrait ouvrir.
    if (!postDirty) {
      setReading(false)
      setWriting(true)
    }

    visit('journal')
  }

  const screenTitle = (text: string) => (
    <Title level={1} role="title">
      {text}
    </Title>
  )

  const title =
    shown === 'edit' && (page !== undefined || aside !== undefined) ? (
      <PageMenu
        payload={known}
        selected={selected}
        title={
          aside?.title ??
          (page === undefined ? '' : pageTitle(page, known.site.name))
        }
        onSelect={select}
      />
    ) : shown === 'journal' && reading ? (
      <>
        <IconButton
          label="Toutes les actualités"
          onClick={() => ask({ kind: 'posts' })}
        >
          <ArrowBack />
        </IconButton>
        {screenTitle(post?.title ?? 'Actualité')}
      </>
    ) : (
      screenTitle(SCREENS.find((entry) => entry.value === shown)?.label ?? '')
    )

  const action = staged ? (
    <Commit
      dirty={dirty}
      busy={busy}
      online={online}
      waiting={known.pending.state !== 'none'}
      savedAt={savedAt}
      onSave={() => void save()}
      onPublish={() => void goOnline()}
    />
  ) : shown === 'journal' ? (
    <Button variant="primary" icon={<Add />} onClick={() => setWriting(true)}>
      Écrire
    </Button>
  ) : undefined

  return (
    <EditingContext.Provider value={editing}>
      <Shell
        payload={known}
        screen={shown}
        title={title}
        support={
          staged ? (
            <StageTools
              viewport={viewport}
              href={href}
              onViewport={setViewport}
            />
          ) : undefined
        }
        action={action}
        fill={staged || shown === 'messages'}
        onScreen={visit}
        problems={problems}
        refusal={refusal}
        issues={issues}
        onIssue={(issue) => setWanted({ ...issue })}
        publication={publication}
        notice={notice}
        onNoticeDone={() => setNotice(undefined)}
      >
        {shown === 'home' && (
          <Home
            payload={known}
            publication={publication}
            glance={glance}
            unsaved={anyDirty}
            busy={busy}
            preview={previewAddress('/', editing, 'desktop')}
            onGlance={setGlance}
            onPublish={() => void goOnline()}
            onResume={() => {
              if (postDirty) setReading(true)

              visit(postDirty ? 'journal' : 'edit')
            }}
            onFix={() => {
              const blocking = known.problems.find(
                (problem) => problem.severity === 'error',
              )

              if (blocking !== undefined) select(blocking.page)

              visit('edit')
            }}
            onPages={() => visit('edit')}
            onCompose={known.journal === undefined ? undefined : write}
            onMessages={(id) => {
              setLead(id)
              goTo('messages')
            }}
            onSignedOut={dropSession}
          />
        )}

        {shown === 'edit' && (
          <Edit
            payload={known}
            selected={selected}
            draft={draft}
            savedAt={savedAt}
            dirty={dirty}
            issues={issues}
            wanted={wanted}
            href={href}
            viewport={viewport}
            onDraft={setDraft}
          />
        )}

        {shown === 'journal' && (
          <Journal
            payload={known}
            selected={openedPost}
            draft={postDraft}
            savedAt={savedAt}
            dirty={dirty}
            busy={busy}
            opened={reading}
            writing={writing}
            href={href}
            viewport={viewport}
            onWriting={setWriting}
            onSelect={selectPost}
            onDraft={setPostDraft}
            issues={issues}
            onCreate={compose}
            onDelete={(slug) => void remove(slug)}
          />
        )}

        {shown === 'messages' && (
          <Messages
            notified={known.notified}
            known={glance.leads}
            first={lead}
            onChanged={(leads) => {
              setGlance((current) => ({ ...current, leads }))
              void refresh()
            }}
            onSignedOut={dropSession}
          />
        )}

        {shown === 'account' && (
          <Account
            account={known.account}
            onLeave={() => ask({ kind: 'sign-out' })}
            appearance={appearance}
            onAppearance={chooseAppearance}
            onSignedOut={dropSession}
          />
        )}
      </Shell>

      <MediaPicker
        opened={picker !== undefined}
        payload={known}
        current={picker?.current ?? ''}
        onChanged={() => void refresh()}
        onClose={() => answerPicker(undefined)}
        onChoose={answerPicker}
      />

      <DocumentPicker
        opened={documentPicker !== undefined}
        payload={known}
        current={documentPicker?.current ?? ''}
        onChanged={() => void refresh()}
        onClose={() => answerDocumentPicker(undefined)}
        onChoose={answerDocumentPicker}
      />

      {/* L’action franche est celle que l’on veut presque toujours : garder son
            travail, puis continuer. Fermer la fenêtre, c’est rester. */}
      <Modal
        opened={asked !== undefined}
        title="Modifications non enregistrées"
        onClose={() => setAsked(undefined)}
        foot={
          <>
            <Button variant="ghost" tone="danger" onClick={abandon}>
              Ne pas enregistrer
            </Button>
            <Spacer />
            <Button
              variant="primary"
              busy={busy}
              onClick={() => {
                void keepThenGo()
              }}
            >
              Enregistrer
            </Button>
          </>
        }
      >
        <Text>{warning(asked)}</Text>
      </Modal>
    </EditingContext.Provider>
  )
}

function warning(asked: Asked | undefined): string {
  if (asked?.kind === 'sign-out') {
    return 'Enregistrez-les avant de vous déconnecter, ou elles seront perdues.'
  }

  if (asked?.kind === 'posts') {
    return 'Enregistrez cette actualité avant de revenir à la liste, ou ce que vous venez d’écrire sera perdu.'
  }

  return asked?.kind === 'post'
    ? 'Enregistrez cette actualité avant d’en ouvrir une autre, ou ce que vous venez d’écrire sera perdu.'
    : 'Enregistrez cette page avant d’en ouvrir une autre, ou ce que vous venez de changer sera perdu.'
}

function readScreen(): Screen {
  const asked = window.location.hash.replace('#', '')

  return SCREENS.some((entry) => entry.value === asked)
    ? (asked as Screen)
    : 'home'
}

function goTo(screen: Screen): void {
  window.location.hash = screen
}

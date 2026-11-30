// Les valeurs du système du panel, dans un module pur.
//
// Le panel n’emprunte rien aux tokens du site (D65) : la direction artistique
// d’un client ne décide pas de la lisibilité de son outil de travail. Ce
// module est la seule source ; `panel.css` en pose les variables `--panel-*`
// et `src/admin/tokens.test.ts` vérifie que les deux disent la même chose.
// `basalte lint` le relit pour tenir le plancher de contraste (D164), et c’est
// pourquoi il n’importe rien : la commande est du Node.
//
// La direction est celle d’un outil de développeur, sobre et dense (D226) :
// des gris neutres sans teinte, un filet d’un pixel pour séparer, l’encre
// pleine pour l’action qui fait, et une seule couleur — l’accent — pour ce
// qui se clique ou a le focus. L’accent est le seul rôle qu’un site change :
// il le tire de sa graine (`scheme.ts`), et ce que ce module écrit est celui
// de la graine par défaut, que `scheme.test.ts` recalcule.

export const tokens = {
  /**
   * Les rôles de couleur, dans les deux modes. La feuille les pose ensemble,
   * en `light-dark()` : c’est `color-scheme` qui choisit, celui du système ou
   * celui que l’appareil force (D208).
   */
  color: {
    light: {
      /** Le fond de l’écran, sous les cartes et autour de l’aperçu. */
      canvas: '#fafafa',
      /** Ce qui se pose sur le fond : carte, barre, menu, fenêtre. */
      surface: '#ffffff',
      /** Le fond d’un contrôle, et de ce qui est choisi. */
      fill: '#f2f2f2',
      fillHover: '#e8e8e8',
      /** Le filet qui sépare deux plans. Il décore : aucun plancher. */
      border: '#e5e5e5',
      /** Le contour d’un champ, et le filet qu’on survole. */
      borderStrong: '#d1d1d1',
      /** Le contour d’une case ou d’un interrupteur éteint : 3:1. */
      control: '#808080',
      text: '#171717',
      textMuted: '#666666',
      /** L’action qui fait : l’encre pleine. */
      solid: '#171717',
      solidHover: '#383838',
      onSolid: '#ffffff',
      accent: '#0b6ae3',
      accentHover: '#005cca',
      onAccent: '#ffffff',
      accentText: '#0065dd',
      accentSubtle: '#e8f1ff',
      danger: '#c8283a',
      dangerSolid: '#c8283a',
      dangerSolidHover: '#a91f30',
      onDanger: '#ffffff',
      dangerSubtle: '#fdecee',
      success: '#1a7f37',
      successSubtle: '#e8f6ec',
      warning: '#9a5b00',
      warningSubtle: '#fff4de',
    },
    dark: {
      canvas: '#000000',
      surface: '#0a0a0a',
      fill: '#1a1a1a',
      fillHover: '#242424',
      border: '#262626',
      borderStrong: '#3d3d3d',
      control: '#707070',
      text: '#ededed',
      textMuted: '#a1a1a1',
      solid: '#ededed',
      solidHover: '#cfcfcf',
      onSolid: '#0a0a0a',
      accent: '#0b6ae3',
      accentHover: '#005ecf',
      onAccent: '#ffffff',
      accentText: '#7fb2ff',
      accentSubtle: '#14243c',
      danger: '#ff6b70',
      dangerSolid: '#c42b36',
      dangerSolidHover: '#d63a44',
      onDanger: '#ffffff',
      dangerSubtle: '#2e0c10',
      success: '#4cc26e',
      successSubtle: '#0b2615',
      warning: '#f0a83a',
      warningSubtle: '#2b1d06',
    },
  },

  /** L’opacité d’un contrôle éteint : son contenu et son fond ensemble. */
  state: {
    disabled: '50%',
  },

  motion: {
    fast: '120ms',
    base: '200ms',
    slow: '320ms',
    ease: 'cubic-bezier(0.2, 0, 0, 1)',
    /** Ce qui entre : vite au départ, posé à l’arrivée. */
    out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },

  /**
   * Trois ombres, et le filet fait le reste. `sm` sous une carte qu’on
   * survole, `md` sous un menu, `lg` sous une fenêtre. En sombre elles ne se
   * voient presque plus : c’est le filet du plan qui détache.
   */
  shadow: {
    sm: '0 1px 2px rgb(0 0 0 / 5%)',
    md: '0 4px 8px -4px rgb(0 0 0 / 8%), 0 12px 24px -8px rgb(0 0 0 / 12%)',
    lg: '0 8px 16px -4px rgb(0 0 0 / 8%), 0 24px 48px -12px rgb(0 0 0 / 20%)',
  },

  scrim: 'rgb(0 0 0 / 40%)',

  /**
   * Les hachures à 45° : un pixel tous les six, sur la couleur du contenu
   * pour qu’elles s’inversent avec le mode. Elles marquent ce qui n’existe
   * pas encore sur le site — un brouillon, une section masquée, un
   * emplacement vide.
   */
  hatch:
    'repeating-linear-gradient(45deg, color-mix(in srgb, currentColor 12%, transparent) 0 1px, transparent 1px 6px)',

  /**
   * Deux rayons et le plein. `sm` pour ce qui se presse ou se saisit, `md`
   * pour ce qui contient ; `xs` pour ce qui tient dans une ligne de texte.
   */
  radius: {
    none: '0',
    xs: '4px',
    sm: '6px',
    md: '12px',
    full: '999px',
  },

  /** Une base de quatre pixels ; `hair` et `xxs` sont des retouches. */
  space: {
    hair: '1px',
    xxs: '2px',
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    xxl: '32px',
    xxxl: '48px',
  },

  /**
   * Six tailles. Le corps à quatorze, l’étiquette d’un bouton ou d’une
   * colonne à treize, la méta à douze ; seize pour un titre de carte — et
   * pour un champ sur un écran tactile, sous lequel iOS agrandit la page —,
   * vingt pour le titre d’un écran, trente-deux pour un chiffre qu’on vient
   * lire. La graisse et l’interligne vivent dans la feuille.
   */
  text: {
    caption: '12px',
    label: '13px',
    body: '14px',
    title: '16px',
    headline: '20px',
    display: '32px',
  },

  font: {
    sans: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
    mono: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace",
  },

  control: {
    /** Une icône, une case, une pastille. */
    mark: '16px',
    xs: '24px',
    sm: '28px',
    /** Un bouton, un champ, une ligne de liste. */
    md: '36px',
    /** Le plancher d’une cible sous un pointeur grossier. */
    touch: '44px',
    bar: '56px',
  },

  width: {
    form: '400px',
    page: '860px',
    /** La colonne où l’on écrit, et le panneau d’une médiathèque. */
    aside: '400px',
    sidebar: '232px',
    menu: '280px',
    modal: '960px',
    snackbar: '420px',
    phone: '414px',
    /**
     * La largeur à laquelle le rendu bureau est demandé, avant réduction :
     * celle d’un petit écran de bureau, où la mise en page est déjà celle du
     * bureau — plus large, la réduction rendait le texte illisible pour rien.
     */
    desktop: '1024px',
    shell: '1600px',
  },
} as const

export type PanelTokens = typeof tokens

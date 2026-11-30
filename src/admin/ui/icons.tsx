// Le jeu d’icônes du panel : des tracés au trait de Lucide, recopiés inline
// (D226).
//
// Chaque glyphe reprend, élément pour élément, le SVG que Lucide publie sur
// sa grille de 24 unités : rien à charger, et l’icône prend la couleur de ce
// qui l’entoure. Les tracés sont sous licence ISC — et MIT pour ceux que
// Lucide tient de Feather —, dont le texte est dans `../fonts/LICENSE.txt`.
//
// Le trait vaut un pixel et demi à toutes les tailles : chaque élément porte
// `vector-effect: non-scaling-stroke`, si bien qu’une icône agrandie par sa
// prop ou par une feuille garde le poids d’un texte de 13 à 14 pixels en
// graisse 400 à 500, au lieu de s’épaissir avec elle.
//
// Une icône ne se nomme pas, sauf quand elle est seule à porter un geste : le
// mot est écrit à côté d’elle, et le dire deux fois l’efface.
//
// Chaque export porte le nom du geste qu’il dit, et le nom que Lucide donne au
// glyphe est noté au-dessus : c’est ce qui permet de retrouver un tracé dans le
// catalogue, ou d’en changer sans toucher aux écrans. Un écran qui a déjà ce
// nom importe l’icône sous un alias local — `Help as HelpIcon` —, jamais
// l’inverse.

import type { ReactNode } from 'react'

type IconProps = {
  readonly size?: number | undefined
  readonly label?: string | undefined
}

type Drawn = IconProps & {
  readonly children: ReactNode
}

const STROKE = 1.5

function Glyph({ size = 16, label, children }: Drawn) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label === undefined
        ? { 'aria-hidden': true }
        : { role: 'img', 'aria-label': label })}
    >
      {children}
    </svg>
  )
}

function Path({ d }: { readonly d: string }) {
  return <path d={d} vectorEffect="non-scaling-stroke" />
}

function Circle({
  cx,
  cy,
  r,
  filled = false,
}: {
  readonly cx: number
  readonly cy: number
  readonly r: number
  readonly filled?: boolean
}) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      vectorEffect="non-scaling-stroke"
      {...(filled ? { fill: 'currentColor' } : {})}
    />
  )
}

function Rect({
  x,
  y,
  width,
  height,
  rx,
}: {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly rx: number
}) {
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={rx}
      vectorEffect="non-scaling-stroke"
    />
  )
}

function Line({
  x1,
  y1,
  x2,
  y2,
}: {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
}) {
  return (
    <line x1={x1} y1={y1} x2={x2} y2={y2} vectorEffect="non-scaling-stroke" />
  )
}

/** `circle-user` — le compte, derrière l’avatar. */
export function AccountCircle({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Circle cx={12} cy={12} r={10} />
      <Circle cx={12} cy={10} r={3} />
      <Path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
    </Glyph>
  )
}

/** `plus` */
export function Add({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M5 12h14" />
      <Path d="M12 5v14" />
    </Glyph>
  )
}

/** `arrow-left` */
export function ArrowBack({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m12 19-7-7 7-7" />
      <Path d="M19 12H5" />
    </Glyph>
  )
}

/** `chevrons-up-down` — la flèche d’une liste déroulante, qui s’ouvre des deux côtés. */
export function ArrowDropDown({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m7 15 5 5 5-5" />
      <Path d="m7 9 5-5 5 5" />
    </Glyph>
  )
}

/** `arrow-right` */
export function ArrowForward({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M5 12h14" />
      <Path d="m12 5 7 7-7 7" />
    </Glyph>
  )
}

/** `check` */
export function Check({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M20 6 9 17l-5-5" />
    </Glyph>
  )
}

/** `chevron-right` — la flèche d’une ligne qui mène ailleurs dans le panel. */
export function ChevronRight({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m9 18 6-6-6-6" />
    </Glyph>
  )
}

/** `x` */
export function Close({ size, label = 'Fermer' }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M18 6 6 18" />
      <Path d="m6 6 12 12" />
    </Glyph>
  )
}

/** `cloud-check` */
export function CloudDone({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m17 15-5.5 5.5L9 18" />
      <Path d="M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327" />
    </Glyph>
  )
}

/** `monitor` — le support bureau, dans le sélecteur d’aperçu et les réglages. */
export function Computer({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Rect x={2} y={3} width={20} height={14} rx={2} />
      <Line x1={8} y1={21} x2={16} y2={21} />
      <Line x1={12} y1={17} x2={12} y2={21} />
    </Glyph>
  )
}

/** `trash-2` */
export function Delete({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M10 11v6" />
      <Path d="M14 11v6" />
      <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <Path d="M3 6h18" />
      <Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </Glyph>
  )
}

/** `file-text` */
export function Description({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
      <Path d="M14 2v5a1 1 0 0 0 1 1h5" />
      <Path d="M10 9H8" />
      <Path d="M16 13H8" />
      <Path d="M16 17H8" />
    </Glyph>
  )
}

/** `grip-vertical` — six points : les sections d’une page et les éléments d’une liste. */
export function DragIndicator({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Circle cx={9} cy={12} r={1} />
      <Circle cx={9} cy={5} r={1} />
      <Circle cx={9} cy={19} r={1} />
      <Circle cx={15} cy={12} r={1} />
      <Circle cx={15} cy={5} r={1} />
      <Circle cx={15} cy={19} r={1} />
    </Glyph>
  )
}

/** `pencil` — l’écran d’édition. */
export function Edit({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
      <Path d="m15 5 4 4" />
    </Glyph>
  )
}

/** `circle-alert` */
export function ErrorMark({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Circle cx={12} cy={12} r={10} />
      <Line x1={12} y1={8} x2={12} y2={12} />
      <Line x1={12} y1={16} x2={12.01} y2={16} />
    </Glyph>
  )
}

/** `chevron-down` — le chevron d’un panneau qui s’ouvre, ou d’un menu qui se déroule. */
export function ExpandMore({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m6 9 6 6 6-6" />
    </Glyph>
  )
}

/** `circle-question-mark` — le point d’interrogation d’une aide qu’on demande (D169). */
export function Help({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Circle cx={12} cy={12} r={10} />
      <Path d="M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5" />
      <Path d="M12 17h.01" />
    </Glyph>
  )
}

/** `image` */
export function Image({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Rect x={3} y={3} width={18} height={18} rx={2} />
      <Circle cx={9} cy={9} r={2} />
      <Path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </Glyph>
  )
}

/** `log-out` */
export function Logout({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m16 17 5-5-5-5" />
      <Path d="M21 12H9" />
      <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    </Glyph>
  )
}

/** `mail` — les messages. */
export function Mail({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" />
      <Rect x={2} y={4} width={20} height={16} rx={2} />
    </Glyph>
  )
}

/** `menu` */
export function Menu({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M4 5h16" />
      <Path d="M4 12h16" />
      <Path d="M4 19h16" />
    </Glyph>
  )
}

/** `chart-column` — les statistiques. */
export function Monitoring({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <Path d="M18 17V9" />
      <Path d="M13 17V5" />
      <Path d="M8 17v-3" />
    </Glyph>
  )
}

/** `ellipsis-vertical` */
export function MoreVert({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Circle cx={12} cy={12} r={1} />
      <Circle cx={12} cy={5} r={1} />
      <Circle cx={12} cy={19} r={1} />
    </Glyph>
  )
}

/** `newspaper` — les actualités. */
export function Newspaper({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M15 18h-5" />
      <Path d="M18 14h-8" />
      <Path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2" />
      <Rect x={10} y={6} width={8} height={4} rx={1} />
    </Glyph>
  )
}

/** `external-link` — la flèche qui sort du cadre : ce qui s’ouvre dans un autre onglet. */
export function OpenInNew({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M15 3h6v6" />
      <Path d="M10 14 21 3" />
      <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </Glyph>
  )
}

/** `images` — la médiathèque. */
export function PhotoLibrary({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16" />
      <Path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2" />
      <Circle cx={13} cy={7} r={1} filled />
      <Rect x={8} y={2} width={14} height={14} rx={2} />
    </Glyph>
  )
}

/** `cloud-upload` */
export function Publish({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M12 13v8" />
      <Path d="M5 16.75A7 7 0 1115.71 9h1.79a4.5 4.5 0 011.5 8.742" />
      <Path d="m9 16 3-3 3 3" />
    </Glyph>
  )
}

/** `save` */
export function Save({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <Path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />
      <Path d="M7 3v4a1 1 0 0 0 1 1h7" />
    </Glyph>
  )
}

/** `search` */
export function Search({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m21 21-4.34-4.34" />
      <Circle cx={11} cy={11} r={8} />
    </Glyph>
  )
}

/** `settings` — les réglages, au pied de la navigation : ce qui appartient à la personne, pas au site. */
export function Settings({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
      <Circle cx={12} cy={12} r={3} />
    </Glyph>
  )
}

/** `smartphone` — le support mobile, à côté du bureau. */
export function Smartphone({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Rect x={6} y={2} width={12} height={20} rx={2} />
      <Path d="M12 18h.01" />
    </Glyph>
  )
}

/** `languages` */
export function Translate({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m5 8 6 6" />
      <Path d="m4 14 6-6 2-3" />
      <Path d="M2 5h12" />
      <Path d="M7 2h1" />
      <Path d="m22 22-5-10-5 10" />
      <Path d="M14 18h6" />
    </Glyph>
  )
}

/** `upload` */
export function Upload({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M12 3v12" />
      <Path d="m17 8-5-5-5 5" />
      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    </Glyph>
  )
}

/** `eye-off` — l’œil barré : un contenu qui reste dans le panel sans paraître. Il ne se nomme pas — le mot est écrit à côté de lui, et le dire deux fois l’efface. */
export function VisibilityOff({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <Path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <Path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <Path d="m2 2 20 20" />
    </Glyph>
  )
}

/** `triangle-alert` */
export function Warning({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <Path d="M12 9v4" />
      <Path d="M12 17h.01" />
    </Glyph>
  )
}

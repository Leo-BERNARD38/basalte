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

/** `house` */
export function Home({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <Path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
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

/** `smartphone` — le support mobile, à côté du bureau. */
export function Smartphone({ size, label }: IconProps) {
  return (
    <Glyph size={size} label={label}>
      <Rect x={6} y={2} width={12} height={20} rx={2} />
      <Path d="M12 18h.01" />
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

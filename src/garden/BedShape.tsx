import type { Bed } from '../lib/types'

const INK = '#4a4436'

/** The fills used by the plan and the bed view. */
export function GroundDefs({ id }: { id: string }) {
  return <defs>
    {/* A thin wash with pen strokes over it, as on an engraved garden plan. */}
    <pattern id={`${id}-soil`} width="40" height="28" patternUnits="userSpaceOnUse"><rect width="40" height="28" fill="#dccbb0" />
      <path d="M3 6h9M20 4h6M31 9h7M8 14h5M22 13h10M2 21h7M15 22h9M31 20h6" stroke="#8f7654" strokeOpacity=".38" strokeWidth=".9" strokeLinecap="round" /></pattern>
    <pattern id={`${id}-path`} width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#fdfcf7" />
      <g fill="#cfc8b4"><circle cx="10" cy="14" r="1" /><circle cx="38" cy="8" r=".8" /><circle cx="50" cy="34" r="1.1" /><circle cx="22" cy="44" r=".9" /></g></pattern>
    <pattern id={`${id}-grass`} width="96" height="80" patternUnits="userSpaceOnUse"><rect width="96" height="80" fill="#e8eddb" />
      <g fill="none" stroke="#8ba36a" strokeWidth="1.2" strokeLinecap="round" strokeOpacity=".75"><path d="M16 26l-3-8M16 26l1-11M16 26l5-7M64 66l-3-8M64 66l1-11M64 66l5-7" /></g></pattern>
  </defs>
}

/** One bed's soil and edging, from its top left corner. Measurements in cm. */
export function BedShape({ id, w, h, bed }: { id: string; w: number; h: number; bed: Pick<Bed, 'shape' | 'edging'> }) {
  const edging = bed.edging ?? 'wood'
  const shape = (grow: number, props: React.SVGProps<SVGRectElement> & React.SVGProps<SVGEllipseElement>) => bed.shape === 'round'
    ? <ellipse cx={w / 2} cy={h / 2} rx={w / 2 + grow} ry={h / 2 + grow} {...props} />
    : <rect x={-grow} y={-grow} width={w + 2 * grow} height={h + 2 * grow} rx={edging === 'none' ? 10 : 1} {...props} />
  return <>
    {shape(0, { fill: `url(#${id}-soil)` })}
    {edging === 'none' && shape(0, { fill: 'none', stroke: '#8f7654', strokeWidth: 2.5, strokeDasharray: '14 6' })}
    {edging === 'wood' && <>{shape(3, { fill: 'none', stroke: '#fdfcf7', strokeWidth: 7 })}{shape(6, { fill: 'none', stroke: INK, strokeWidth: 2 })}{shape(0, { fill: 'none', stroke: INK, strokeWidth: 1.4 })}</>}
    {edging === 'stone' && <>{shape(4, { fill: 'none', stroke: INK, strokeWidth: 12 })}{shape(4, { fill: 'none', stroke: '#eceae2', strokeWidth: 9, strokeDasharray: '15 2 21 2 11 2' })}</>}
  </>
}

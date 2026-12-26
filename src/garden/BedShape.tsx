import type { Bed } from '../lib/types'

/** The fills used by the plan and the bed view. */
export function GroundDefs({ id }: { id: string }) {
  return <defs>
    <pattern id={`${id}-soil`} width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="scale(.7)"><rect width="34" height="34" fill="#b08760" />
      <g fill="#9c734d"><circle cx="6" cy="8" r="1.7" /><circle cx="22" cy="4" r="1.2" /><circle cx="28" cy="20" r="1.8" /><circle cx="13" cy="25" r="1.4" /></g><g fill="#c19a73"><circle cx="15" cy="13" r="1.3" /><circle cx="30" cy="30" r="1.2" /><circle cx="4" cy="21" r="1.1" /></g></pattern>
    <pattern id={`${id}-path`} width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#fbf4e3" />
      <g fill="#ecdfc2"><circle cx="10" cy="14" r="2" /><circle cx="38" cy="8" r="1.6" /><circle cx="50" cy="34" r="2.2" /><circle cx="22" cy="44" r="1.8" /></g></pattern>
    <pattern id={`${id}-grass`} width="70" height="70" patternUnits="userSpaceOnUse"><rect width="70" height="70" fill="#d9edbd" />
      <g fill="none" stroke="#b5d790" strokeWidth="2" strokeLinecap="round"><path d="M12 20l-3-7M12 20l1-9M12 20l5-6M48 52l-3-7M48 52l1-9M48 52l5-6" /></g></pattern>
  </defs>
}

/** One bed's soil and edging, from its top left corner. Measurements in cm. */
export function BedShape({ id, w, h, bed }: { id: string; w: number; h: number; bed: Pick<Bed, 'shape' | 'edging'> }) {
  const edging = bed.edging ?? 'wood'
  const shape = (grow: number, props: React.SVGProps<SVGRectElement> & React.SVGProps<SVGEllipseElement>) => bed.shape === 'round'
    ? <ellipse cx={w / 2} cy={h / 2} rx={w / 2 + grow} ry={h / 2 + grow} {...props} />
    : <rect x={-grow} y={-grow} width={w + 2 * grow} height={h + 2 * grow} rx={edging === 'none' ? 14 : 5} {...props} />
  return <>
    {edging !== 'none' && <g transform="translate(3 5)">{shape(3, { fill: '#7a6a48', fillOpacity: 0.22 })}</g>}
    {shape(0, { fill: `url(#${id}-soil)` })}
    {edging === 'none' && shape(0, { fill: 'none', stroke: '#c9ae86', strokeWidth: 5, strokeOpacity: 0.8 })}
    {edging === 'wood' && <>{shape(0, { fill: 'none', stroke: '#c08a4e', strokeWidth: 8 })}{shape(1, { fill: 'none', stroke: '#e3b77d', strokeWidth: 3 })}</>}
    {edging === 'stone' && <>{shape(0, { fill: 'none', stroke: '#a9a79c', strokeWidth: 10 })}{shape(0, { fill: 'none', stroke: '#dedcd2', strokeWidth: 9, strokeDasharray: '15 3 21 3 11 3' })}</>}
  </>
}

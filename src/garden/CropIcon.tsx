import type { ReactNode } from 'react'
import type { Crop, Shape } from './crops'

const LEAF = '#7f9a5e'
const SHAPES: Record<Shape, (c: string) => ReactNode> = {
  stalk: c => <><path d="M10 29L7 9M16 29V6M22 29l3-20" stroke={c} strokeWidth="4.4" strokeLinecap="round" /><path d="M7 12V5M16 9V2M25 12V5" stroke={LEAF} strokeWidth="5" strokeLinecap="round" /></>,
  flower: c => <><path d="M16 30V18" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" /><path d="M16 27c4 0 6-2 7-5-4 0-6 2-7 5z" fill={LEAF} /><g fill={c}>{[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cx="16" cy="6.5" rx="3.4" ry="5" transform={`rotate(${a} 16 12)`} />)}</g><circle cx="16" cy="12" r="3" fill="#fff6d8" /></>,
  nut: c => <><path d="M16 29C7 25 5 17 9 12h14c4 5 2 13-7 17z" fill={c} /><path d="M7 13c0-6 18-6 18 0-3 2-15 2-18 0z" fill="#5a4320" fillOpacity=".65" /><path d="M12 17c0 4 1 6 3 8" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" /></>,
  round: c => <><circle cx="16" cy="18" r="10" fill={c} /><path d="M16 9l-5-3 4 1 1-4 1 4 4-1z" fill={LEAF} stroke={LEAF} strokeLinejoin="round" /></>,
  long: c => <><path d="M20 8c7 5 4 20-9 20-5 0-5-3-2-4 7-2 6-8 6-13z" fill={c} /><path d="M14 11c1-4 6-5 8-2M19 8l2-5" fill="none" stroke={LEAF} strokeWidth="2.5" strokeLinecap="round" /></>,
  leaf: c => <><path d="M16 3c9 6 10 16 0 22C6 19 7 9 16 3z" fill={c} /><path d="M16 9v20M16 15l4-3M16 15l-4-3M16 21l5-4M16 21l-5-4" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" strokeLinecap="round" /></>,
  head: c => <><circle cx="16" cy="16" r="12" fill={c} /><path d="M16 27C8 22 8 11 16 6c8 5 8 16 0 21M6 13c5 0 9 4 10 9 1-5 5-9 10-9" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="1.6" /></>,
  root: c => <><path d="M8 13c0-4 16-4 16 0 0 7-5 10-8 17-3-7-8-10-8-17z" fill={c} /><path d="M16 11V3M16 11c-1-4-4-6-6-6M16 11c1-4 4-6 6-6" fill="none" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" /></>,
  bulb: c => <><path d="M16 9c1 5 10 6 10 12 0 5-5 8-10 8S6 26 6 21c0-6 9-7 10-12z" fill={c} /><path d="M16 10V2M16 10l4-6" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" /><path d="M16 14c-4 4-4 9-1 14M16 14c4 4 4 9 1 14" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.4" /></>,
  pod: c => <><path d="M5 9c3 13 12 18 23 15C24 12 15 8 5 9z" fill={c} /><circle cx="13" cy="15" r="2.3" fill="#fff" fillOpacity=".6" /><circle cx="18" cy="18" r="2.3" fill="#fff" fillOpacity=".6" /><path d="M5 9L3 5" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" /></>,
  gourd: c => <><path d="M16 9c12-5 15 18 4 18-2 1-6 1-8 0C1 27 4 4 16 9z" fill={c} /><path d="M16 9c-5 5-5 13 0 18 5-5 5-13 0-18z" fill="#fff" fillOpacity=".22" /><path d="M16 9l2-6" stroke={LEAF} strokeWidth="3" strokeLinecap="round" /></>,
  herb: c => <><path d="M16 29V12" stroke={LEAF} strokeWidth="2" strokeLinecap="round" /><g fill={c}><ellipse cx="16" cy="7" rx="4" ry="5" /><ellipse cx="9" cy="13" rx="5.5" ry="3.6" transform="rotate(25 9 13)" /><ellipse cx="23" cy="13" rx="5.5" ry="3.6" transform="rotate(-25 23 13)" /><ellipse cx="9" cy="21" rx="5" ry="3.2" transform="rotate(20 9 21)" /><ellipse cx="23" cy="21" rx="5" ry="3.2" transform="rotate(-20 23 21)" /></g></>,
  berry: c => <><path d="M16 29C8 24 4 17 7 11c3-4 15-4 18 0 3 6-1 13-9 18z" fill={c} /><path d="M8 9l5 1 3-5 3 5 5-1-5 5h-6z" fill={LEAF} /><g fill="#fff" fillOpacity=".75"><circle cx="12" cy="18" r="1" /><circle cx="20" cy="18" r="1" /><circle cx="16" cy="22" r="1" /></g></>,
  cob: c => <><rect x="11" y="3" width="10" height="24" rx="5" fill={c} /><path d="M11 9h10M11 13h10M11 17h10M16 3v20" stroke="#fff" strokeOpacity=".5" /><path d="M16 30C8 28 6 20 8 14c5 3 8 9 8 16zM16 30c8-2 10-10 8-16-5 3-8 9-8 16z" fill={LEAF} /></>,
  tuber: c => <><ellipse cx="16" cy="17" rx="12" ry="9" fill={c} transform="rotate(-18 16 17)" /><g fill="#5a4320" fillOpacity=".5"><circle cx="11" cy="17" r="1.2" /><circle cx="18" cy="13" r="1.2" /><circle cx="20" cy="19" r="1.2" /></g></>,
}

export function CropIcon({ crop, size = 28 }: { crop: Crop; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="crop-icon"><g className="wash" transform="translate(.9 .6)">{SHAPES[crop.shape](crop.color)}</g><g className="ink">{SHAPES[crop.shape](crop.color)}</g></svg>
}

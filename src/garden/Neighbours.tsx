import type { Crop } from './crops'
import { PAIR_SOURCES, pairsOf, PROOF, type Pair } from './companions'
import { PlantPic } from './PlantPic'

export const Why = ({ p }: { p: Pair }) => <span className="muted small up-text">{p.why}. <span className={`proof ${p.proof}`}>{PROOF[p.proof]}</span>
  {p.source && <> <a href={PAIR_SOURCES[p.source].url} target="_blank" rel="noreferrer">{PAIR_SOURCES[p.source].label}</a></>}</span>

/** What to grow beside a plant and what to keep away. `near` marks the ones already in its bed. */
export function Neighbours({ crop, near = [], onPick }: { crop: Crop; near?: string[]; onPick?: (key: string) => void }) {
  const pairs = pairsOf(crop.key)
  if (!pairs.length) return null
  const list = (l: Pair[]) => <ul className="plain pairs">{l.map(p => <li key={p.crop.key}><PlantPic crop={p.crop} size={40} />
    <span>{onPick && !near.includes(p.crop.key) && p.good ? <button className="link-btn" onClick={() => onPick(p.crop.key)}>{p.crop.name}</button> : <strong>{p.crop.name}</strong>}
      {near.includes(p.crop.key) && <span className="tag green">in this bed</span>}<Why p={p} /></span></li>)}</ul>
  const yes = pairs.filter(p => p.good), no = pairs.filter(p => !p.good)
  return <>
    {yes.length > 0 && <><h4>Good neighbours</h4>{list(yes.slice(0, 5))}{yes.length > 5 && <details className="fold"><summary>{yes.length - 5} more</summary>{list(yes.slice(5))}</details>}</>}
    {no.length > 0 && <><h4>Keep apart, or place with care</h4>{list(no.slice(0, 3))}{no.length > 3 && <details className="fold"><summary>{no.length - 3} more</summary>{list(no.slice(3))}</details>}</>}
  </>
}

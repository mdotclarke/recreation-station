import { useState } from 'react'
import { photosOf, photoUrl, type Photo } from '../forage'
import { aboutOf, featuresOf } from './notes'
import { hasDrawing, Plate } from './Plate'

export const Credit = ({ p }: { p: Photo }) => <a href={`https://www.inaturalist.org/photos/${p.id}`} target="_blank" rel="noreferrer">{p.by}, {p.licence}</a>

/** What a plant or mushroom looks like: the drawing, the photos and the words, all sharing the same numbers. */
export function Recognise({ k, name }: { k: string; name: string }) {
  const [active, setActive] = useState<number | null>(null)
  const features = featuresOf(k), photos = photosOf(k), chosen = features.find(f => f.no === active)
  const pick = (no: number) => setActive(a => a === no ? null : no)
  const said = <p className="said" aria-live="polite">{chosen ? <><b>{chosen.no}</b> <strong>{chosen.title}.</strong> {chosen.text}</> : 'Tap a number to see what it marks.'}</p>
  return <div className="recognise">
    <p className="about">{aboutOf(k)}</p>
    {hasDrawing(k) && <figure className="drawn"><Plate k={k} name={name} features={features} active={active} onActive={pick} />{said}</figure>}
    {photos.length > 0 ? <div className={`shots ${photos.length > 1 ? 'two' : ''}`}>{photos.map((p, i) => <figure key={p.id}>
      <div className="shot"><img src={photoUrl(p)} alt={p.shows ? `${name}: ${p.shows}` : name} loading="lazy" />
        {features.flatMap(f => f.pins.filter(q => q.photo === i).map((q, j) => <button key={`${f.no}-${j}`} className={`pin ${active === f.no ? 'on' : ''}`} style={{ left: `${q.x}%`, top: `${q.y}%` }} aria-pressed={active === f.no} aria-label={`${f.no}: ${f.title}`} onClick={() => pick(f.no)}>{f.no}</button>))}</div>
      <figcaption>{p.shows && <>{p.shows}. </>}<Credit p={p} /></figcaption></figure>)}</div>
      : <p className="notice small">No photo yet that we have checked and may reuse. Look it up in a field guide.</p>}
    {photos.length > 0 && chosen && said}
    <h4>How to recognise it</h4>
    <ol className="features">{features.map((f, i) => <li key={f.no} className={active === f.no ? 'on' : ''}><button aria-pressed={active === f.no} onClick={() => pick(f.no)}><b>{f.no}</b><span><strong>{f.title}</strong>{i === 0 && <em>Check this first</em>}<span>{f.text}</span></span></button></li>)}</ol>
  </div>
}

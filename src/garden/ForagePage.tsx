import { useMemo, useState } from 'react'
import { Modal } from '../components/ui'
import { MONTHS, parse, today } from '../lib/dates'
import { DIFFERENCES } from './differences'
import { EMERGENCY, GUIDE_SOURCES, PREFACE } from './fieldguide'
import { DANGERS, dangerOf, FORAGE, forageOf, KINDS, mistakenFor, monthsOf, OUTLINE, photosOf, photoUrl, PLACES, seasonLength, sightingsOf, type Forage as Entry, type Kind, type Photo, type Place } from './forage'
import { SOURCES, type Lookalike } from './lookalikes'
import { MonthStrip } from './MonthStrip'
import { hasDrawing, Plate } from './wild/Plate'
import { Credit, Recognise } from './wild/Recognise'
import type { Find } from './types'

const DANGER = { deadly: 'Deadly', poisonous: 'Poisonous', inedible: 'Not worth eating' }
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** The riskiest thing it can be mixed up with, shown on the card before anyone gets excited. */
const worst = (f: Entry) => f.mistakes.some(m => dangerOf(m.key).danger === 'deadly') ? 'deadly' : f.mistakes.some(m => dangerOf(m.key).danger === 'poisonous') ? 'poisonous' : null

function Picture({ photo, name }: { photo?: Photo; name: string }) {
  return photo ? <img src={photoUrl(photo)} alt={photo.shows ? `${name}: ${photo.shows}` : name} loading="lazy" /> : <span className="no-photo">No checked photo yet</span>
}

export function Forage({ open, setOpen, onCatalogue, finds, onFinds, onFind }: {
  open: string | null; setOpen: (key: string | null) => void; onCatalogue: (key: string) => void
  finds: Find[]; onFinds: () => void; /** Starts saving a find of this kind. */ onFind?: (key: string) => void
}) {
  const now = parse(today()).getMonth()
  const [month, setMonth] = useState<number | null>(now)
  const [kind, setKind] = useState<Kind | ''>('')
  const [place, setPlace] = useState<Place | ''>('')
  const [find, setFind] = useState('')
  const [danger, setDanger] = useState<Lookalike | null>(null)
  const [toxic, setToxic] = useState<'plants' | 'mushrooms'>('plants')

  const list = useMemo(() => {
    const q = find.trim().toLowerCase()
    return FORAGE.filter(f => (q ? `${f.name} ${f.fr} ${f.latin}`.toLowerCase().includes(q) : month === null || monthsOf(f.season).has(month))
      && (!kind || f.kind === kind) && (!place || f.places.includes(place)))
      .sort((a, b) => month === null || q ? a.name.localeCompare(b.name) : seasonLength(a) - seasonLength(b) || a.name.localeCompare(b.name))
  }, [month, kind, place, find])
  const entry = open ? forageOf(open) : undefined

  return <>
    <section className="card">
      <div className="card-head"><h2>{month === null ? 'The whole year' : `Growing wild in ${FULL[month]}`}</h2>
        <button className="btn small" aria-pressed={month === null} onClick={() => setMonth(month === null ? now : null)}>{month === null ? 'This month' : 'All year'}</button></div>
      <div className="month-pick" role="group" aria-label="Month">{MONTHS.map((m, i) =>
        <button key={m} className={i === month ? 'on' : ''} aria-pressed={i === month} onClick={() => { setMonth(i); setFind('') }}>{m}</button>)}</div>
      <div className="filters">
        <label className="field"><span>Where it grows</span><select value={place} onChange={e => setPlace(e.target.value as Place | '')}>
          <option value="">Anywhere</option>{Object.entries(PLACES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Kind</span><select value={kind} onChange={e => setKind(e.target.value as Kind | '')}>
          <option value="">Plants and mushrooms</option>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Find by name</span><input type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="English, French or Latin" /></label>
      </div>
      <p className="muted small">Seasons are for the middle hills, around 500 m. Expect them two or three weeks earlier in the south and later on the plateau.</p>
      <div className="photo-grid">{list.map(f => {
        const w = worst(f)
        return <button key={f.key} className="photo-card" onClick={() => setOpen(f.key)}>
          <Picture photo={photosOf(f.key)[0]} name={f.name} />
          <span className="photo-text"><strong>{f.name}</strong><span className="small muted">{f.fr}</span>
            <span className="small">{f.look[0]}</span>
            {w && <span className={`risk ${w}`}>{w === 'deadly' ? 'Deadly lookalike' : 'Poisonous lookalike'}</span>}</span></button>
      })}</div>
      {!list.length && <div className="empty">Nothing matches. Try another month or place.</div>}
    </section>

    <section className="card">
      <div className="card-head"><h2>The lookalikes</h2>
        <div className="seg" role="group" aria-label="Kind">{(['plants', 'mushrooms'] as const).map(k => <button key={k} className={toxic === k ? 'on' : ''} aria-pressed={toxic === k} onClick={() => setToxic(k)}>{k === 'plants' ? 'Plants' : 'Mushrooms'}</button>)}</div></div>
      <div className="photo-grid">{DANGERS.filter(d => !!d.mushroom === (toxic === 'mushrooms')).map(d =>
        <button key={d.key} className="photo-card" onClick={() => setDanger(d)}><Picture photo={photosOf(d.key)[0]} name={d.name} />
          <span className="photo-text"><strong>{d.name}</strong><span className="small muted">{d.fr}</span><span className={`risk ${d.danger}`}>{DANGER[d.danger]}</span></span></button>)}</div>
      <p className="muted small">The ones most easily taken for the plants above. Many other poisonous plants and mushrooms grow in the Ardèche.</p>
    </section>

    <section className="card">
      <h2>Good to know</h2>
      <p>This guide is for learning to see plants closely. It isn't a way to decide what is safe to eat.</p>
      <div className="sos">{EMERGENCY.map(e => <a key={e.number} href={`tel:${e.number.replace(/ /g, '')}`}><strong>{e.number}</strong><span>{e.name}</span><small>{e.note}</small></a>)}</div>
      <p className="small">If anyone eats something wild and feels ill, call at once, even hours later. The worst mushroom poisonings start 6 or more hours after the meal.</p>
      {PREFACE.map(p => <details key={p.title} className="fold"><summary>{p.title}</summary><ul>{p.points.map(x => <li key={x}>{x}</li>)}</ul></details>)}
      <p className="small muted">Sources: your Foraging in France catalogue, {GUIDE_SOURCES.map((s, i) => <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}.</p>
    </section>

    {entry && <ForageSheet key={entry.key} f={entry} onClose={() => setOpen(null)} onCatalogue={entry.kind === 'mushroom' ? undefined : () => onCatalogue(entry.key)}
      spots={finds.filter(x => x.what === entry.key).length} onFinds={onFinds} onFind={onFind && (() => onFind(entry.key))} onOther={d => { setOpen(null); setDanger(d) }} />}
    {danger && <Modal title={danger.name} onClose={() => setDanger(null)}>
      <p><span className={`risk ${danger.danger}`}>{DANGER[danger.danger]}</span> <span className="muted">{danger.fr}, <i>{danger.latin}</i></span></p>
      <Recognise key={danger.key} k={danger.key} name={danger.name} />
      {mistakenFor(danger.key).length > 0 && <p><strong>Taken for:</strong> {mistakenFor(danger.key).map((f, i) => <span key={f.key}>{i > 0 && ', '}<button className="link-btn" onClick={() => { setDanger(null); setOpen(f.key) }}>{f.name.toLowerCase()}</button></span>)}</p>}
      <p className="muted small basis">Not reviewed by a botanist. For learning only, not for deciding what is safe to eat.</p>
    </Modal>}
  </>
}

/** One plant or mushroom: what it looks like, where it lives, then what sets it apart from anything it could be taken for. */
function ForageSheet({ f, onClose, onCatalogue, spots, onFinds, onFind, onOther }: {
  f: Entry; onClose: () => void; onCatalogue?: () => void; spots: number; onFinds: () => void; onFind?: () => void; onOther: (d: Lookalike) => void
}) {
  const seen = sightingsOf(f.key)
  const sources = [...new Set(f.mistakes.map(m => m.source))]
  return (
    <Modal title={f.name} onClose={onClose} footer={(onCatalogue || onFind) && <>{onFind && <button className="btn primary" onClick={onFind}>Save where I found it</button>}<span style={{ flex: 1 }} />{onCatalogue && <button className="btn" onClick={onCatalogue}>Growing details</button>}</>}>
      <p className="muted">{f.fr}, <i>{f.latin}</i></p>
      <Recognise k={f.key} name={f.name} />

      <h4>Where and when</h4>
      <p>{f.habitat}.{spots > 0 && <> <button className="link-btn" onClick={onFinds}>{spots === 1 ? 'Your saved spot' : `Your ${spots} saved spots`}</button></>}</p>
      <MonthStrip months={monthsOf(f.season)} />
      {seen && seen.total >= 3 && <div className="where"><svg viewBox={`0 0 ${OUTLINE.w} ${OUTLINE.h}`} role="img" aria-label={`Map of the Ardèche with ${seen.total} recorded sightings`}>
        <path d={OUTLINE.path} />{seen.dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" />)}
        {OUTLINE.towns.map(t => <g key={t.name}><rect x={t.x - 1.2} y={t.y - 1.2} width="2.4" height="2.4" /><text x={t.x + 3} y={t.y + 2}>{t.name}</text></g>)}</svg>
        <p className="small">{seen.total} confirmed sightings in the Ardèche on iNaturalist. An empty area usually means nobody has recorded there, not that it doesn't grow.</p></div>}

      <h4>How it's used</h4>
      <p><strong>{f.parts}.</strong> {f.use}</p>
      <p className="notice small">{f.caution}</p>

      {f.mistakes.length > 0 && <><h4>Telling it apart</h4>
        {f.mistakes.map(m => <Compare key={m.key} f={f} other={dangerOf(m.key)} tell={m.tell} onOther={onOther} />)}</>}
      <p className="muted small basis">{f.source && <>{f.kind === 'mushroom' ? 'Description' : 'Uses, season and hazards'} checked against <a href={f.source.url} target="_blank" rel="noreferrer">{f.source.label}</a>. </>}{sources.length > 0 && <>Lookalikes: {sources.map((s, i) => <span key={s}>{i > 0 && '; '}{SOURCES[s].url ? <a href={SOURCES[s].url} target="_blank" rel="noreferrer">{SOURCES[s].label}</a> : SOURCES[s].label.toLowerCase()}</span>)}. </>}Sizes were checked against First Nature or Wikipedia. The features and comparisons have not been reviewed by a local expert. For learning only, not for deciding what is safe to eat.</p>
    </Modal>
  )
}

/** Two plants side by side, one feature per line. The first line is the one that settles it. */
function Compare({ f, other, tell, onOther }: { f: Entry; other: Lookalike; tell: string; onOther: (d: Lookalike) => void }) {
  const rows = DIFFERENCES[`${f.key}|${other.key}`] ?? [], a = photosOf(f.key)[0], b = photosOf(other.key)[0], drawn = hasDrawing(f.key) && hasDrawing(other.key)
  return <div className="compare">
    <div className="compare-heads">
      <figure><Picture photo={a} name={f.name} /><figcaption><strong>{f.name}</strong>{a && <small><Credit p={a} /></small>}</figcaption>{drawn && <Plate k={f.key} name={f.name} />}</figure>
      <figure><Picture photo={b} name={other.name} /><figcaption><strong>{other.name}</strong> <span className={`risk ${other.danger}`}>{DANGER[other.danger]}</span>{b && <small><Credit p={b} /></small>}</figcaption>{drawn && <Plate k={other.key} name={other.name} />}</figure></div>
    {rows.length ? <table><thead className="sr"><tr><th scope="col">Feature</th><th scope="col">{f.name}</th><th scope="col">{other.name}</th></tr></thead><tbody>{rows.map(([k, x, y], i) => <tr key={k} className={i ? '' : 'key'}><th scope="row">{k}{!i && <span>Settles it</span>}</th><td>{x}</td><td>{y}</td></tr>)}</tbody></table> : <p>{tell}</p>}
    <p className="more"><button className="link-btn" onClick={() => onOther(other)}>How to recognise {other.name.toLowerCase()}</button></p>
  </div>
}

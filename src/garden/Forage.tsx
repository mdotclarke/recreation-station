import { useMemo, useState } from 'react'
import { Modal } from '../components/ui'
import { MONTHS, parse, today } from '../lib/dates'
import { EMERGENCY, GUIDE_SOURCES, PREFACE } from './fieldguide'
import { DANGERS, dangerOf, FORAGE, forageOf, KINDS, mistakenFor, monthsOf, OUTLINE, photosOf, photoUrl, PLACES, seasonLength, sightingsOf, type Forage as Entry, type Kind, type Photo, type Place } from './forage'
import { SOURCES, type Lookalike } from './lookalikes'
import { MonthStrip } from './MonthStrip'

const DANGER = { deadly: 'Deadly', poisonous: 'Poisonous', inedible: 'Not worth eating' }
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** The riskiest thing it can be mixed up with, shown on the card before anyone gets excited. */
const worst = (f: Entry) => f.mistakes.some(m => dangerOf(m.key).danger === 'deadly') ? 'deadly' : f.mistakes.some(m => dangerOf(m.key).danger === 'poisonous') ? 'poisonous' : null

function Picture({ photo, name }: { photo?: Photo; name: string }) {
  return photo ? <img src={photoUrl(photo)} alt={photo.shows ? `${name}: ${photo.shows}` : name} loading="lazy" /> : <span className="no-photo">No checked photo yet</span>
}
const Credit = ({ p }: { p: Photo }) => <a href={`https://www.inaturalist.org/photos/${p.id}`} target="_blank" rel="noreferrer">{p.by}, {p.licence}</a>

export function Forage({ open, setOpen, onCatalogue }: { open: string | null; setOpen: (key: string | null) => void; onCatalogue: (key: string) => void }) {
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
      <div className="card-head"><h3>{month === null ? 'All year' : `What to look for in ${FULL[month]}`}</h3>
        <button className="btn small" aria-pressed={month === null} onClick={() => setMonth(month === null ? now : null)}>{month === null ? 'This month' : 'All year'}</button></div>
      <div className="month-pick" role="group" aria-label="Month">{MONTHS.map((m, i) =>
        <button key={m} className={i === month ? 'on' : ''} aria-pressed={i === month} onClick={() => { setMonth(i); setFind('') }}>{m}</button>)}</div>
      <div className="filters">
        <label className="field"><span>Where are you?</span><select value={place} onChange={e => setPlace(e.target.value as Place | '')}>
          <option value="">Anywhere</option>{Object.entries(PLACES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Looking for</span><select value={kind} onChange={e => setKind(e.target.value as Kind | '')}>
          <option value="">Plants and mushrooms</option>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Find by name</span><input type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="English, French or Latin" /></label>
      </div>
      <p className="muted small">Seasons are for the middle hills, around 500 m. Expect them two or three weeks earlier in the south and later on the plateau.</p>
      <div className="photo-grid">{list.map(f => {
        const w = worst(f)
        return <button key={f.key} className="photo-card" onClick={() => setOpen(f.key)}>
          <Picture photo={photosOf(f.key)[0]} name={f.name} />
          <span className="photo-text"><strong>{f.name}</strong><span className="small muted">{f.fr}</span>
            <span className="small">{f.parts}</span>
            {w && <span className={`risk ${w}`}>{w === 'deadly' ? 'Has a deadly lookalike' : 'Has a poisonous lookalike'}</span>}</span></button>
      })}</div>
      {!list.length && <div className="empty">Nothing matches. Try another month or place.</div>}
    </section>

    <section className="card">
      <h3>Before you go</h3>
      <div className="sos">{EMERGENCY.map(e => <a key={e.number} href={`tel:${e.number.replace(/ /g, '')}`}><strong>{e.number}</strong><span>{e.name}</span><small>{e.note}</small></a>)}</div>
      <p className="small">If you feel ill after eating something wild, call at once, even hours later. The worst mushroom poisonings start 6 or more hours after the meal.</p>
      {PREFACE.map(p => <details key={p.title} className="fold"><summary>{p.title}</summary><ul>{p.points.map(x => <li key={x}>{x}</li>)}</ul></details>)}
      <p className="small muted">Sources: your Foraging in France catalogue, {GUIDE_SOURCES.map((s, i) => <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}.</p>
    </section>

    <section className="card">
      <div className="card-head"><h3>Learn these first: what not to pick</h3>
        <div className="seg" role="group" aria-label="Kind">{(['plants', 'mushrooms'] as const).map(k => <button key={k} className={toxic === k ? 'on' : ''} aria-pressed={toxic === k} onClick={() => setToxic(k)}>{k === 'plants' ? 'Plants' : 'Mushrooms'}</button>)}</div></div>
      <div className="photo-grid">{DANGERS.filter(d => !!d.mushroom === (toxic === 'mushrooms')).map(d =>
        <button key={d.key} className="photo-card" onClick={() => setDanger(d)}><Picture photo={photosOf(d.key)[0]} name={d.name} />
          <span className="photo-text"><strong>{d.name}</strong><span className="small muted">{d.fr}</span><span className={`risk ${d.danger}`}>{DANGER[d.danger]}</span></span></button>)}</div>
      <p className="muted small">These are the ones most easily confused with the plants above. Many other poisonous plants and mushrooms grow in the Ardèche.</p>
    </section>

    {entry && <ForageSheet key={entry.key} f={entry} onClose={() => setOpen(null)} onCatalogue={entry.kind === 'mushroom' ? undefined : () => onCatalogue(entry.key)} />}
    {danger && <Modal title={danger.name} onClose={() => setDanger(null)}>
      <Photos photos={photosOf(danger.key)} name={danger.name} />
      <p><span className={`risk ${danger.danger}`}>{DANGER[danger.danger]}</span> {danger.fr}, <i>{danger.latin}</i></p>
      <p>{danger.look}</p>
      {mistakenFor(danger.key).length > 0 && <p><strong>Mistaken for:</strong> {mistakenFor(danger.key).map((f, i) => <span key={f.key}>{i > 0 && ', '}<button className="link-btn" onClick={() => { setDanger(null); setOpen(f.key) }}>{f.name.toLowerCase()}</button></span>)}</p>}
    </Modal>}
  </>
}

function Photos({ photos, name }: { photos: Photo[]; name: string }) {
  if (!photos.length) return <p className="notice small">No photo yet that we have checked and may reuse. Look it up in a field guide.</p>
  return <div className={`photos ${photos.length > 1 ? 'two' : ''}`}>{photos.map(p => <figure key={p.id}><Picture photo={p} name={name} /><figcaption>{p.shows && <>{p.shows}. </>}<Credit p={p} /></figcaption></figure>)}</div>
}

/** One plant or mushroom, in the order you need it outside: where, is it the right one, what else could it be, what to take. */
function ForageSheet({ f, onClose, onCatalogue }: { f: Entry; onClose: () => void; onCatalogue?: () => void }) {
  const [ok, setOk] = useState<Set<string>>(new Set())
  const flip = (k: string) => setOk(s => { const n = new Set(s); if (!n.delete(k)) n.add(k); return n })
  const seen = sightingsOf(f.key)
  const total = f.look.length + f.mistakes.length, done = ok.size === total
  const check = (k: string, text: string) => <label className="checkbox" key={k}><input type="checkbox" checked={ok.has(k)} onChange={() => flip(k)} /> <span>{text}</span></label>
  const sources = [...new Set(f.mistakes.map(m => m.source))]
  return (
    <Modal title={f.name} onClose={onClose} footer={onCatalogue && <><span style={{ flex: 1 }} /><button className="btn" onClick={onCatalogue}>Growing details</button></>}>
      <p className="muted">{f.fr}, <i>{f.latin}</i></p>
      <Photos photos={photosOf(f.key)} name={f.name} />

      <h4>Where and when</h4>
      <p>{f.habitat}.</p>
      <MonthStrip months={monthsOf(f.season)} />
      {seen && seen.total >= 3 && <div className="where"><svg viewBox={`0 0 ${OUTLINE.w} ${OUTLINE.h}`} role="img" aria-label={`Map of the Ardèche with ${seen.total} recorded sightings`}>
        <path d={OUTLINE.path} />{seen.dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" />)}
        {OUTLINE.towns.map(t => <g key={t.name}><rect x={t.x - 1.2} y={t.y - 1.2} width="2.4" height="2.4" /><text x={t.x + 3} y={t.y + 2}>{t.name}</text></g>)}</svg>
        <p className="small">{seen.total} confirmed sightings in the Ardèche on iNaturalist. An empty area usually means nobody has recorded there, not that it doesn't grow.</p></div>}

      <h4>Is it the right one?</h4>
      <div className="checks">{f.look.map(l => check(l, l))}</div>

      {f.mistakes.length > 0 && <><h4>Rule these out</h4>
        {f.mistakes.map(m => {
          const d = dangerOf(m.key), p = photosOf(m.key)[0]
          return <div key={m.key} className="rule-out"><div className="rule-pic"><Picture photo={p} name={d.name} />{p && <small><Credit p={p} /></small>}</div>
            <div><strong>{d.name}</strong> <span className={`risk ${d.danger}`}>{DANGER[d.danger]}</span><div className="muted small">{d.fr}, <i>{d.latin}</i></div>
              <p className="small">{m.tell}</p>{check(m.key, 'Ruled out')}</div></div>
        })}</>}
      <p className={`verdict ${done ? 'done' : ''}`} role="status">{!done ? `${ok.size} of ${total} checked. If any one doesn't match, leave it.`
        : f.kind === 'mushroom' ? 'Everything matches. Now have it checked by a pharmacist or mushroom society before you eat it.' : 'Everything matches. Compare it with a field guide too, until you know it well.'}</p>

      <h4>What to take</h4>
      <p><strong>{f.parts}.</strong> {f.use}</p>
      <p className="notice small">{f.caution}</p>
      <p className="muted small basis">{f.source && <>{f.kind === 'mushroom' ? 'Description' : 'Edible parts, season and hazards'} checked against <a href={f.source.url} target="_blank" rel="noreferrer">{f.source.label}</a>. </>}{(f.kind !== 'mushroom' || !f.source) && 'How to recognise it is from general knowledge, so compare it with a field guide. '}{sources.length > 0 && <>Lookalike advice: {sources.map((s, i) => <span key={s}>{i > 0 && '; '}{SOURCES[s].url ? <a href={SOURCES[s].url} target="_blank" rel="noreferrer">{SOURCES[s].label}</a> : SOURCES[s].label.toLowerCase()}</span>)}. </>}This page helps you learn. It can't confirm what is in your hand.</p>
    </Modal>
  )
}

import { useState } from 'react'
import { Field } from '../components/ui'
import { fmt, today } from '../lib/dates'
import { FORAGE, forageOf, KINDS, photosOf, photoUrl, type Kind } from './forage'
import { around, HOME, SpotMap, type Spot, type View } from './SpotMap'
import type { Find, GardenStore } from './types'
import { canLocate, howFar, readSpot, useHere, wayTo, writeSpot } from './whereabouts'

type Draft = { id: string | null; what: string; name: string; on_date: string; note: string; spot: Spot | null; typed: string }
const blank = (what = ''): Draft => ({ id: null, what, name: '', on_date: today(), note: '', spot: null, typed: '' })
const byName = [...FORAGE].sort((a, b) => a.name.localeCompare(b.name))

/** Where wild things were found, on a map, so the same spot can be reached again. */
export function Finds({ store, canEdit, tiles, start, onStarted, onGuide }: {
  store: GardenStore; canEdit: boolean; /** Whether sharper maps may be loaded from IGN. */ tiles: boolean
  /** A plant or mushroom from the guide to save straight away. */ start: string | null; onStarted: () => void; onGuide: (key: string) => void
}) {
  const [draft, setDraft] = useState<Draft | null>(start ? blank(start) : null)
  const [begun, setBegun] = useState(start)
  if (start && start !== begun) { setBegun(start); setDraft(blank(start)) }
  const [view, setView] = useState<View | null>(null)
  const [openId, setOpen] = useState<string | null>(null), [only, setOnly] = useState('')
  const [follow, setFollow] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [removing, setRemoving] = useState<string | null>(null)
  const { here, problem } = useHere(follow)
  const able = canLocate()

  const kinds = [...new Set(store.finds.map(f => f.name))].sort(), filter = kinds.includes(only) ? only : ''
  const shown = store.finds.filter(f => !filter || f.name === filter)
    .sort((a, b) => here ? wayTo(here, a).metres - wayTo(here, b).metres : b.on_date.localeCompare(a.on_date))
  const at = view ?? (store.finds.length ? around(store.finds) : HOME)
  const show = (f: Spot, zoom = 16) => setView({ lat: f.lat, lon: f.lon, zoom: Math.max(zoom, at.zoom) })
  const close = () => { setDraft(null); setError(null); setBegun(null); onStarted() }
  const run = async (f: () => Promise<string | null>, then: () => void) => { setBusy(true); const e = await f(); setBusy(false); setError(e); if (!e) then() }
  const put = (spot: Spot) => setDraft(d => d && ({ ...d, spot, typed: writeSpot(spot) }))

  const name = draft ? draft.what ? forageOf(draft.what)?.name ?? draft.name : draft.name.trim() : ''
  const save = () => {
    if (!draft?.spot || !name) return
    const f: Find = { id: draft.id ?? crypto.randomUUID(), what: draft.what, name, on_date: draft.on_date, note: draft.note.trim(), lat: Number(draft.spot.lat.toFixed(6)), lon: Number(draft.spot.lon.toFixed(6)) }
    run(() => store.saveFind(f), () => { close(); setOnly(''); setOpen(f.id); show(f) })
  }
  const edit = (f: Find) => { setDraft({ id: f.id, what: f.what, name: f.name, on_date: f.on_date, note: f.note, spot: f, typed: writeSpot(f) }); show(f) }

  return <section className="card finds">
    <div className="card-head"><h2>Where you found it</h2>
      {canEdit && !draft && <button className="btn primary" onClick={() => setDraft(blank())}>Add a find</button>}</div>
    <div className="finds-grid">
      <div>
        <SpotMap view={at} onView={setView} tiles={tiles} here={here} onTap={draft ? put : undefined}
          markers={[...shown.filter(f => f.id !== draft?.id).map(f => ({ id: f.id, lat: f.lat, lon: f.lon, label: `${f.name}, ${fmt(f.on_date)}`, className: openId === f.id ? 'on' : '', onClick: draft ? undefined : () => setOpen(f.id), body: openId === f.id ? <span>{f.name}</span> : undefined })),
            ...draft?.spot ? [{ ...draft.spot, id: 'new', label: 'The new spot', className: 'new' }] : []]} />
        <div className="map-tools">
          <button className="btn small" onClick={() => setView(HOME)}>Le Sablas</button>
          {store.finds.length > 0 && <button className="btn small" onClick={() => setView(around(shown))}>All finds</button>}
          {able && <button className="btn small" aria-pressed={follow} onClick={() => setFollow(f => !f)}>{follow ? 'Stop following me' : 'Show where I am'}</button>}
          {here && <button className="btn small" onClick={() => show(here, 17)}>Centre on me</button>}
        </div>
        {problem && <p className="notice small">{problem}</p>}
        {here && <p className="muted small">You are at {writeSpot(here)}, give or take {howFar(here.accuracy)}.</p>}
      </div>

      <div>{draft ? <form className="form" onSubmit={e => { e.preventDefault(); save() }}>
        <Field label="What did you find?"><select value={draft.what} onChange={e => setDraft({ ...draft, what: e.target.value })}>
          <option value="">Something else</option>
          {(Object.keys(KINDS) as Kind[]).map(k => <optgroup key={k} label={KINDS[k]}>{byName.filter(f => f.kind === k).map(f => <option key={f.key} value={f.key}>{f.name} ({f.fr})</option>)}</optgroup>)}</select></Field>
        {!draft.what && <Field label="Its name"><input value={draft.name} maxLength={60} onChange={e => setDraft({ ...draft, name: e.target.value })} /></Field>}
        <Field label="Where" hint={able ? 'Tap the map, use your position, or paste two numbers from Google Maps.' : 'Tap the map. Or hold a finger on the spot in Google Maps, copy the two numbers it shows, and paste them here.'}>
          <input value={draft.typed} placeholder="44.78120, 4.51800" onChange={e => { const typed = e.target.value, spot = readSpot(typed); setDraft({ ...draft, typed, spot }); if (spot) show(spot) }} /></Field>
        {able && <button type="button" className="btn" onClick={() => { if (here) { put(here); show(here, 17) } else setFollow(true) }}>{here ? 'Use where I am now' : follow ? 'Finding you…' : 'Find my position'}</button>}
        {draft.typed && !draft.spot && <p className="notice small">Those don't look like map numbers. They should look like 44.78120, 4.51800.</p>}
        <Field label="Date"><input type="date" value={draft.on_date} max={today()} required onChange={e => setDraft({ ...draft, on_date: e.target.value })} /></Field>
        <Field label="Note"><textarea rows={3} value={draft.note} maxLength={600} placeholder="Under the third chestnut past the wall" onChange={e => setDraft({ ...draft, note: e.target.value })} /></Field>
        {error && <p className="notice small" role="alert">{error}</p>}
        <div className="row-btns"><button className="btn primary" disabled={busy || !draft.spot || !name || !draft.on_date}>Save</button><button type="button" className="btn" onClick={close}>Cancel</button></div>
        {(!draft.spot || !name) && <p className="muted small">{!name ? 'Say what it is first.' : 'Choose the spot to save it.'}</p>}
      </form>
      : <>
        {kinds.length > 1 && <Field label="Show"><select value={filter} onChange={e => setOnly(e.target.value)}><option value="">Everything</option>{kinds.map(k => <option key={k}>{k}</option>)}</select></Field>}
        {!store.finds.length && <div className="empty">{store.loading ? 'Loading your finds…' : 'No finds saved yet. Add one and its spot stays on this map.'}</div>}
        <ul className="find-list">{shown.map(f => {
          const photo = photosOf(f.what)[0], way = here && wayTo(here, f), on = openId === f.id
          return <li key={f.id} className={on ? 'on' : ''}>
            <button className="find-row" aria-expanded={on} onClick={() => { setOpen(on ? null : f.id); setRemoving(null); if (!on) show(f) }}>
              {photo ? <img src={photoUrl(photo)} alt="" loading="lazy" /> : <span className="no-photo" />}
              <span><strong>{f.name}</strong><span className="small muted">{fmt(f.on_date, { day: 'numeric', month: 'long', year: 'numeric' })}</span>{way && <span className="small">{howFar(way.metres)} {way.towards} of you</span>}</span></button>
            {on && <div className="find-more">
              {f.note && <p>{f.note}</p>}<p className="small muted">{writeSpot(f)}</p>
              {way && <p className="way"><svg viewBox="-12 -12 24 24" style={{ transform: `rotate(${way.bearing}deg)` }} aria-hidden="true"><path d="M0-10L6 8L0 4L-6 8Z" /></svg><span>Go <strong>{way.towards}</strong> for {howFar(way.metres)}. Up is north.</span></p>}
              <div className="row-btns"><a className="btn small primary" href={`https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${f.lat},${f.lon}`} target="_blank" rel="noreferrer">Walk back there</a>
                {f.what && <button className="btn small" onClick={() => onGuide(f.what)}>How to recognise it</button>}
                {canEdit && <button className="btn small" onClick={() => edit(f)}>Edit</button>}
                {canEdit && (removing === f.id ? <button className="btn small danger" disabled={busy} onClick={() => run(() => store.removeFind(f.id), () => { setRemoving(null); setOpen(null) })}>Remove for good</button> : <button className="btn small" onClick={() => setRemoving(f.id)}>Remove</button>)}</div>
              {error && <p className="notice small" role="alert">{error}</p>}</div>}
          </li> })}</ul></>}
        <p className="muted small">Everyone who can open this garden can see these spots. Walk back opens Google Maps and gives it that spot.{!able && ' This page can\'t read your phone\'s position, so Google Maps does the guiding.'}</p>
      </div>
    </div>
  </section>
}

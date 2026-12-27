import { useState } from 'react'
import { addDays, fmt } from '../lib/dates'
import { coldNights, FROST_AT, frostSeason, outNow, thirst, type Thirst } from './alerts'
import { entryFor } from './log'
import { GARDEN } from './suggested'
import type { GardenStore } from './types'
import { plantName, type Batch, type GardenYear } from './year'
import type { Weather } from './weather'

const names = (l: Batch[]) => [...new Set(l.map(b => plantName(b.first).toLowerCase()))].join(', ')
const inDays = (n: number) => n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`

/** Frost and watering for what is in the ground today. Without a live forecast it goes by average dates and what has been logged. */
export function AlertsCard({ store, year, canEdit, weather }: { store: GardenStore; year: GardenYear; canEdit: boolean; weather?: Weather }) {
  const [error, setError] = useState<string | null>(null)
  const [low, setLow] = useState('')
  const [rain, setRain] = useState({ mm: '', on: year.now })
  const [busy, setBusy] = useState(false)
  const { now, batches } = year, s = store.settings, days = weather?.days ?? []
  const out = outNow(batches, now), season = frostSeason(s, now), cold = coldNights(days).filter(d => d.date >= now)
  // Tender plants due to go in within the forecast.
  const soon = batches.filter(b => b.first.planted_on > now && cold.some(c => c.date >= b.first.planted_on) && outNow([b], b.first.planted_on).length)
  const dry = thirst(batches, s, store.log, now, days), bedName = (id: string) => store.beds.find(b => b.id === id)?.name ?? ''
  const today = dry.filter(t => t.due === 0), later = dry.filter(t => t.due > 0)
  const inGround = batches.some(b => b.first.planted_on <= now && !(b.forecast.pickingEnds && b.forecast.pickingEnds < now))
  if (!inGround && !out.length) return null
  const run = async (f: () => Promise<string | null>) => { setBusy(true); const err = await f(); setError(err); setBusy(false); return !err }
  const water = (l: Thirst[]) => run(() => store.addLog(l.map(t => entryFor(t.batch, 'water', now))))
  const addRain = () => {
    const mm = Number(rain.mm.replace(',', '.'))
    if (!(mm > 0 && mm <= 500) || !rain.on || rain.on > now) return setError('Write how many mm fell, and on which day up to today.')
    run(() => store.addLog([{ kind: 'rain', on_date: rain.on, step: null, plant_ids: [], crop: null, variety: null, bed_id: null, amount: mm, unit: 'mm', note: null }])).then(ok => ok && setRain({ mm: '', on: now }))
  }
  const byBed = [...new Set(today.map(t => t.batch.first.bed_id))].map(id => ({ id, list: today.filter(t => t.batch.first.bed_id === id) }))
  const much = (t: Thirst) => t.each ? `${t.each} ${t.each === 1 ? 'litre' : 'litres'} a plant` : `${t.litres} litres per m²`
  const temp = Number(low.replace(',', '.')), asked = low.trim() !== '' && Number.isFinite(temp)
  const recent = store.log.filter(e => (e.kind === 'rain' || e.kind === 'water') && e.on_date >= addDays(now, -7)).sort((a, b) => b.on_date.localeCompare(a.on_date))
  const lastRain = recent.find(e => e.kind === 'rain'), wet = days.filter(d => d.rain >= 1).slice(0, 3)

  if (!out.length && !dry.length && !cold.length) return <section className="card alerts"><p><strong>No frost or watering jobs today.</strong> Nothing outside now is killed by frost, and rain usually covers the watering at this time of year.</p>
    {weather && <WeatherLine weather={weather} store={store} canEdit={canEdit} />}</section>

  return <section className={`card alerts ${cold.length && (out.length || soon.length) ? 'urgent' : ''}`}>
    <h2>Frost and water</h2>
    <div className="alert-cols">
      <div><h3>Frost</h3>
        {cold.length > 0 && out.length > 0 ? <p><strong>{cold.length === 1 ? 'Cold night' : 'Cold nights'} on the way.</strong> {cold.slice(0, 4).map(d => `${fmt(d.date)} (${Math.round(d.min)} °C)`).join(', ')}, usually lowest at dawn. Cover your {names(out)} the evening before.</p>
          : out.length === 0 ? <p>None of the plants outside now are killed by frost.{cold.length > 0 && ` Cold nights are forecast: ${cold.slice(0, 3).map(d => `${fmt(d.date)} (${Math.round(d.min)} °C)`).join(', ')}.`}</p>
            : season.on ? <p><strong>Frost can still catch your {names(out)}.</strong> {now > `${now.slice(0, 4)}-${s.last_frost}` ? `The first autumn frost usually comes around ${fmt(season.date)}. Pick what is ripe and have fleece ready.` : `The last one is usually around ${fmt(season.date)}. Keep fleece ready on clear, still nights.`}</p>
              : <p>Your {names(out)} should be safe until around {fmt(season.date)}, the usual first frost.</p>}
        {soon.length > 0 && <p className="warn">Wait with the {names(soon)}: a cold night is forecast after the planned date.</p>}
        {!days.length && out.length > 0 && <div className="cold-check"><label className="small" htmlFor="low">Lowest temperature forecast tonight</label><span className="unit-input"><input id="low" inputMode="decimal" value={low} onChange={e => setLow(e.target.value)} /><i>°C</i></span>
          {asked && <p className={temp <= FROST_AT ? 'warn' : 'small'}>{temp <= FROST_AT ? `Cover the ${names(out)} tonight, or move pots inside. The ground can freeze when the air is at ${FROST_AT} °C.` : 'No need to cover anything tonight.'}</p>}</div>}
      </div>
      <div><h3>Water</h3>
        {!dry.length && <p>Rain usually covers everything in the ground at this time of year.</p>}
        {byBed.length > 0 && <ul className="plain due">{byBed.map(({ id, list }) => <li key={id}><span><strong>{bedName(id)}</strong>{list.map(t => <span key={t.batch.id} className="up-text small">{plantName(t.batch.first)}: {much(t)}{t.rainOn ? `, or wait for the rain on ${fmt(t.rainOn)}` : ''}</span>)}
          {list.some(t => t.unknown) && <span className="muted small up-text">No watering or rain logged lately, so check whether the soil is dry 5 cm down.</span>}</span>
          {canEdit && <button className="btn small primary" disabled={busy} onClick={() => water(list)}>Watered</button>}</li>)}</ul>}
        {dry.length > 0 && !today.length && <p><strong>Nothing needs water today.</strong></p>}
        {later.length > 0 && <p className="small">Next: {later.slice(0, 4).map(t => `${plantName(t.batch.first).toLowerCase()} (${bedName(t.batch.first.bed_id)}) ${inDays(t.due)}`).join(', ')}.</p>}
        {wet.length > 0 && <p className="small">Rain forecast: {wet.map(d => `${fmt(d.date)}, ${Math.round(d.rain)} mm`).join('; ')}.</p>}
        {dry.length > 0 && canEdit && <form className="rain-form" onSubmit={e => { e.preventDefault(); addRain() }}><span className="small">It rained</span><span className="unit-input"><input inputMode="decimal" aria-label="Rain in mm" value={rain.mm} onChange={e => setRain({ ...rain, mm: e.target.value })} /><i>mm</i></span>
          <input type="date" aria-label="Day it rained" max={now} value={rain.on} onChange={e => setRain({ ...rain, on: e.target.value })} /><button className="btn small" disabled={busy}>Add</button></form>}
        {recent.length > 0 && <p className="muted small">Last logged: {recent[0].kind === 'rain' ? `${recent[0].amount} mm of rain` : 'watering'} on {fmt(recent[0].on_date)}{recent[0].kind === 'water' && lastRain ? `, and ${lastRain.amount} mm of rain on ${fmt(lastRain.on_date)}` : ''}.
          {canEdit && <> <button className="link-btn" disabled={busy} onClick={() => run(() => store.removeLog(recent.filter(e => e.kind === recent[0].kind && e.on_date === recent[0].on_date).map(e => e.id)))}>Take it back</button></>}</p>}
      </div>
    </div>
    <WeatherLine weather={weather} store={store} canEdit={canEdit} />
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>
}

function WeatherLine({ weather, store, canEdit }: { weather?: Weather; store: GardenStore; canEdit: boolean }) {
  const [at, setAt] = useState({ lat: String(GARDEN.lat), lon: String(GARDEN.lon) })
  const [error, setError] = useState<string | null>(null)
  if (!weather) return <p className="muted small">Based on average frost dates and rainfall for zone {store.settings.zone}. Live weather needs the team app to be online.</p>
  if (weather.state === 'ready') return <p className="muted small">Weather: <a href="https://api.met.no/" target="_blank" rel="noreferrer">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, summed up by day.</p>
  if (weather.state === 'loading') return <p className="muted small">Getting the forecast…</p>
  if (weather.state === 'failed') return <p className="muted small">The weather forecast can't be reached, so this goes by average dates for zone {store.settings.zone}.</p>
  const save = async (lat: number, lon: number) => {
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return setError('Write the latitude and longitude as numbers, such as 44.75 and 4.6.')
    setError(await store.saveSettings({ ...store.settings, lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 }))
  }
  const num = (t: string) => t.trim() ? Number(t.replace(',', '.')) : NaN
  return <div className="small"><p className="muted">Based on average dates. Save the garden's place to get the live forecast. It is filled in for {GARDEN.name}, and goes to MET Norway, rounded to about a kilometre.</p>
    {canEdit && <form className="rain-form" onSubmit={e => { e.preventDefault(); save(num(at.lat), num(at.lon)) }}><input aria-label="Latitude" inputMode="decimal" placeholder="Latitude" value={at.lat} onChange={e => setAt({ ...at, lat: e.target.value })} /><input aria-label="Longitude" inputMode="decimal" placeholder="Longitude" value={at.lon} onChange={e => setAt({ ...at, lon: e.target.value })} /><button className="btn small">Save</button>
      <button type="button" className="link-btn" onClick={() => navigator.geolocation?.getCurrentPosition(p => save(p.coords.latitude, p.coords.longitude), () => setError('This device didn\'t give its place.'))}>I'm in the garden now</button></form>}
    {error && <p className="form-error" role="alert">{error}</p>}</div>
}

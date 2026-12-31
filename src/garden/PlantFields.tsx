import { Field } from '../components/ui'
import { addDays, fmt, today } from '../lib/dates'
import { canStart, lasting, type Method } from './crops'
import { goesIn, nextWindow, type Window } from './forecast'
import { cropOf } from './plants'
import type { GardenSettings } from './types'

export type Draft = { crop: string; variety: string; method: Method; planted_on: string; packet: string; notes: string }
export const draftRow = (d: Draft) => ({
  crop: d.crop, variety: d.variety.trim() || null, method: d.method, planted_on: d.planted_on,
  packet_days: d.packet ? Math.round(Number(d.packet)) : null, notes: d.notes.trim() || null,
})
export function draftError(d: Draft): string | null {
  if (!d.planted_on) return 'Choose the planting date.'
  if (d.crop === 'other' && !d.variety.trim()) return 'Write what the plant is.'
  const n = Number(d.packet)
  if (d.packet && !(n >= 1 && n <= 730)) return 'Days to harvest should be between 1 and 730.'
  return null
}
/** The first good day to put it in, or today if that has already started. */
export function bestDate(crop: string, method: Method, packet: number | null, s: GardenSettings): string | null {
  const w = crop === 'other' && !packet ? null : nextWindow(cropOf(crop), method, packet, s, today())
  return w && (w.from > today() ? w.from : today())
}
/** `within` is a month chosen on the plan: the planting then goes in that month, on its first good day. */
export const newDraft = (crop: string, s: GardenSettings, within: Window | null = null): Draft => {
  const method = cropOf(crop).from, good = within && crop !== 'other' ? goesIn(cropOf(crop), s, within) : null
  const chosen = within && [within.from, good?.from ?? '', today()].sort().at(-1)!
  return { crop, method, variety: '', planted_on: chosen ?? bestDate(crop, method, null, s) ?? today(), packet: '', notes: '' }
}

/** The planting date, with the best dates beside it, and the details most people can leave alone. */
export function PlantFields({ d, set, settings, open = false }: { d: Draft; set: (patch: Partial<Draft>) => void; settings: GardenSettings; open?: boolean }) {
  const crop = cropOf(d.crop), future = d.planted_on > today()
  const packet = Number(d.packet) || null
  const w = d.crop === 'other' && !packet ? null : nextWindow(crop, d.method, packet, settings, today()), go = bestDate(d.crop, d.method, packet, settings)
  return <>
    {d.crop === 'other' && <Field label="Plant name"><input value={d.variety} onChange={e => set({ variety: e.target.value })} /></Field>}
    <div className="date-row">
      <Field label={future ? 'Planting date (planned)' : 'Planting date'}><input type="date" value={d.planted_on} onChange={e => set({ planted_on: e.target.value })} /></Field>
      {(w || d.crop !== 'other') && <p className="small"><strong>{w ? `Best ${d.method === 'seed' ? 'sown' : 'planted'} ${fmt(w.from)} to ${fmt(w.to)}` : 'Too cold to grow outside'}</strong><br />
        <span className="muted">{w ? 'Zone' : 'Needs a greenhouse or tunnel in zone'} {settings.zone}{w && d.method === 'plant' && crop.nursery ? `. Start seed indoors around ${fmt(addDays(w.from, -crop.nursery))}` : ''}</span>
        {go && go !== d.planted_on && <><br /><button type="button" className="link-btn" onClick={() => set({ planted_on: go })}>Use {fmt(go)}</button></>}</p>}
    </div>
    <details className="fold" open={open || undefined}><summary>Variety, seed or plant, notes</summary><div className="form">
      <div className="grid2">
        {d.crop !== 'other' && <Field label="Variety"><input value={d.variety} onChange={e => set({ variety: e.target.value })} /></Field>}
        <Field label="How it starts here"><select value={d.method} onChange={e => set({ method: e.target.value as Method })}>
          {canStart(crop, 'seed') && <option value="seed">Sown as seed in the bed</option>}
          {canStart(crop, 'plant') && <option value="plant">{crop.nursery != null || lasting(crop) || crop.key === 'other' ? 'Planted out as a young plant' : 'Planted (bulb, tuber or runner)'}</option>}
        </select></Field>
        <Field label="Days to harvest on the packet" hint="Replaces the typical figure for the crop.">
          <input type="number" inputMode="numeric" min={1} max={730} value={d.packet} onChange={e => set({ packet: e.target.value })} /></Field>
      </div>
      <Field label="Notes"><textarea rows={2} value={d.notes} onChange={e => set({ notes: e.target.value })} /></Field></div></details>
  </>
}

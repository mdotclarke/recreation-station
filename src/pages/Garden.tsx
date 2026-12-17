import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData, useRows } from '../lib/data'
import { MONTHS, monthInRange, parse, today } from '../lib/dates'
import type { Bed, Planting } from '../lib/types'
import { TaskList, useTaskEditor } from '../components/tasks'
import { DocList } from '../components/docs'
import { Field, Modal, Section, clean, fail } from '../components/ui'

const STATUSES: Planting['status'][] = ['planned', 'sown', 'growing', 'harvesting', 'finished']

export default function Garden() {
  const { tasks, canEditArea } = useData()
  const beds = useRows<Bed>('garden_beds', 'sort')
  const plantings = useRows<Planting>('garden_plantings', 'crop')
  const [bedF, setBedF] = useState('')
  const [editP, setEditP] = useState<Planting | 'new' | null>(null)
  const [editB, setEditB] = useState<Bed | 'new' | null>(null)
  const { editor, openTask, newTask } = useTaskEditor({ area_id: 'garden' })
  const can = canEditArea('garden')
  const month = parse(today()).getMonth() + 1
  const list = plantings.rows.filter(p => !bedF || p.bed_id === bedF)
  const bedName = (id: string | null) => beds.rows.find(b => b.id === id)?.name

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Garden</h1><p className="muted">The one-acre garden: what grows where and when, and what it feeds.</p></div>
        {can && <button className="btn primary" onClick={() => setEditP('new')}>+ Add crop</button>}
      </header>

      <section className="card">
        <div className="card-head"><h3>Crop calendar</h3>
          <select value={bedF} onChange={e => setBedF(e.target.value)}><option value="">All zones</option>
            {beds.rows.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
        <div className="legend small"><span className="lg sow" /> Sow <span className="lg out" /> Plant out <span className="lg harvest" /> Harvest</div>
        <div className="crop-grid-wrap">
          <table className="crop-grid">
            <thead><tr><th>Crop</th>{MONTHS.map((m, i) => <th key={m} className={i + 1 === month ? 'now' : ''}>{m[0]}<span className="hide-sm">{m.slice(1)}</span></th>)}</tr></thead>
            <tbody>{list.map(p => (
              <tr key={p.id} onClick={() => can && setEditP(p)} className={can ? 'clickable' : ''}>
                <td><strong>{p.crop}</strong>{p.variety && <span className="muted small"> {p.variety}</span>}
                  <div className="muted small">{bedName(p.bed_id) ?? 'No zone'} · {p.status}{p.for_kitchen ? ' · kitchen' : ''}</div></td>
                {MONTHS.map((_, i) => {
                  const m = i + 1
                  const h = monthInRange(m, p.harvest_from_month, p.harvest_to_month)
                  return <td key={m} className={`${h ? 'harvest' : ''} ${m === month ? 'now' : ''}`}>
                    {p.sow_month === m && <span className="dot sow" title="Sow" />}
                    {p.plant_out_month === m && <span className="dot out" title="Plant out" />}
                  </td>
                })}
              </tr>))}</tbody>
          </table>
        </div>
        {!list.length && <div className="empty">No crops planned yet.</div>}
      </section>

      <div className="cols">
        <div className="col">
          <Section title="Garden jobs" action={<button className="btn small" onClick={newTask}>+ Job</button>}>
            <TaskList tasks={tasks.filter(t => t.area_id === 'garden' && t.status !== 'done')} onOpen={openTask} showArea={false} empty="No open garden jobs." />
          </Section>
          <DocList areaId="garden" title="Garden notes and guides" />
        </div>
        <div className="col narrow">
          <Section title="Zones and beds" action={can ? <button className="btn small" onClick={() => setEditB('new')}>+ Zone</button> : undefined}>
            <ul className="plain">{beds.rows.map(b => (
              <li key={b.id} className={can ? 'clickable' : ''} onClick={() => can && setEditB(b)}>
                <strong>{b.name}</strong>{b.size && <span className="muted"> · {b.size}</span>}
                {b.location && <div className="muted small">{b.location}</div>}
                {b.notes && <div className="muted small">{b.notes}</div>}
              </li>))}</ul>
          </Section>
        </div>
      </div>
      {editor}
      {editP && <PlantingEditor p={editP === 'new' ? null : editP} beds={beds.rows} onClose={() => setEditP(null)} onSaved={plantings.reload} />}
      {editB && <BedEditor b={editB === 'new' ? null : editB} count={beds.rows.length} onClose={() => setEditB(null)} onSaved={beds.reload} />}
    </div>
  )
}

function MonthSelect({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return <select value={value ?? ''} onChange={e => onChange(e.target.value ? Number(e.target.value) : null)}>
    <option value="">–</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
}

function PlantingEditor({ p, beds, onClose, onSaved }: { p: Planting | null; beds: Bed[]; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Partial<Planting>>(p ?? { crop: '', for_kitchen: true, status: 'planned' })
  const set = (k: keyof Planting, v: unknown) => setD(x => ({ ...x, [k]: v }))
  const save = async () => {
    if (!d.crop?.trim()) return alert('Name the crop')
    const { id: _id, ...row } = clean(d as Record<string, unknown>)
    const res = p ? await supabase.from('garden_plantings').update(row).eq('id', p.id) : await supabase.from('garden_plantings').insert(row)
    if (!fail(res.error)) { onSaved(); onClose() }
  }
  const remove = async () => {
    if (!p || !confirm(`Remove ${p.crop}?`)) return
    if (!fail((await supabase.from('garden_plantings').delete().eq('id', p.id)).error)) { onSaved(); onClose() }
  }
  return (
    <Modal title={p ? p.crop : 'Add crop'} onClose={onClose} footer={<>
      {p && <button className="btn danger ghost" onClick={remove}>Remove</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="form">
        <div className="grid2">
          <Field label="Crop"><input value={d.crop ?? ''} onChange={e => set('crop', e.target.value)} /></Field>
          <Field label="Variety"><input value={d.variety ?? ''} onChange={e => set('variety', e.target.value)} /></Field>
          <Field label="Zone"><select value={d.bed_id ?? ''} onChange={e => set('bed_id', e.target.value)}>
            <option value="">None</option>{beds.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Status"><select value={d.status} onChange={e => set('status', e.target.value)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Sow"><MonthSelect value={d.sow_month ?? null} onChange={v => set('sow_month', v)} /></Field>
          <Field label="Plant out"><MonthSelect value={d.plant_out_month ?? null} onChange={v => set('plant_out_month', v)} /></Field>
          <Field label="Harvest from"><MonthSelect value={d.harvest_from_month ?? null} onChange={v => set('harvest_from_month', v)} /></Field>
          <Field label="Harvest to"><MonthSelect value={d.harvest_to_month ?? null} onChange={v => set('harvest_to_month', v)} /></Field>
        </div>
        <label className="checkbox"><input type="checkbox" checked={!!d.for_kitchen} onChange={e => set('for_kitchen', e.target.checked)} /> Grown for the kitchen</label>
        <Field label="Notes"><textarea rows={3} value={d.notes ?? ''} onChange={e => set('notes', e.target.value)} /></Field>
      </div>
    </Modal>
  )
}

function BedEditor({ b, count, onClose, onSaved }: { b: Bed | null; count: number; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Partial<Bed>>(b ?? { name: '', sort: count + 1 })
  const save = async () => {
    if (!d.name?.trim()) return alert('Name the zone')
    const { id: _id, ...row } = clean(d as Record<string, unknown>)
    const res = b ? await supabase.from('garden_beds').update(row).eq('id', b.id) : await supabase.from('garden_beds').insert(row)
    if (!fail(res.error)) { onSaved(); onClose() }
  }
  const remove = async () => {
    if (!b || !confirm(`Remove ${b.name}? Crops in it stay, without a zone.`)) return
    if (!fail((await supabase.from('garden_beds').delete().eq('id', b.id)).error)) { onSaved(); onClose() }
  }
  return (
    <Modal title={b ? b.name : 'New zone'} onClose={onClose} footer={<>
      {b && <button className="btn danger ghost" onClick={remove}>Remove</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="form">
        <Field label="Name"><input value={d.name ?? ''} onChange={e => setD({ ...d, name: e.target.value })} /></Field>
        <div className="grid2">
          <Field label="Where"><input value={d.location ?? ''} onChange={e => setD({ ...d, location: e.target.value })} /></Field>
          <Field label="Size"><input value={d.size ?? ''} onChange={e => setD({ ...d, size: e.target.value })} placeholder="e.g. 10 × 1.2 m" /></Field>
        </div>
        <Field label="Notes"><textarea rows={3} value={d.notes ?? ''} onChange={e => setD({ ...d, notes: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

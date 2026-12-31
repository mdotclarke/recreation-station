import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData, useRows } from '../lib/data'
import type { Supplier } from '../lib/types'
import { TaskList, useTaskEditor } from '../components/tasks'
import { DocList } from '../components/docs'
import { ForKitchen } from '../garden/ForKitchen'
import { Cooking, type View } from '../garden/menu/Cooking'
import { useLearning } from '../garden/GardenApp'
import { useGardenStore } from '../garden/store'
import { useGardenYear } from '../garden/year'
import { Field, Modal, Section, clean, fail } from '../components/ui'

export default function Kitchen() {
  const { tasks, canEditArea } = useData()
  const suppliers = useRows<Supplier>('suppliers', 'name')
  const [edit, setEdit] = useState<Supplier | 'new' | null>(null)
  const { editor, openTask, newTask } = useTaskEditor({ area_id: 'kitchen' })
  const can = canEditArea('kitchen')
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Kitchen</h1><p className="muted">Menus, suppliers, ordering and everything a new chef needs on day one.</p></div>
      </header>
      <FromGarden canEdit={can || canEditArea('garden')} />
      <section className="card">
        <div className="card-head"><h3>Suppliers</h3>{can && <button className="btn small" onClick={() => setEdit('new')}>+ Supplier</button>}</div>
        {suppliers.rows.length ? <div className="table-wrap"><table className="table">
          <thead><tr><th>Name</th><th>Supplies</th><th>Contact</th><th>Order days</th><th>Lead time</th></tr></thead>
          <tbody>{suppliers.rows.map(s => (
            <tr key={s.id} className={can ? 'clickable' : ''} onClick={() => can && setEdit(s)}>
              <td><strong>{s.name}</strong>{s.is_local && <span className="tag">local</span>}{s.notes && <div className="muted small">{s.notes}</div>}</td>
              <td>{s.category}</td>
              <td>{s.contact_name}{s.phone && <div><a href={`tel:${s.phone}`} onClick={e => e.stopPropagation()}>{s.phone}</a></div>}
                {s.email && <div><a href={`mailto:${s.email}`} onClick={e => e.stopPropagation()}>{s.email}</a></div>}</td>
              <td>{s.order_days}</td><td>{s.lead_time}</td>
            </tr>))}</tbody></table></div>
          : <div className="empty">No suppliers yet. Add the local growers and producers as you find them.</div>}
      </section>
      <div className="cols">
        <div className="col">
          <DocList areaId="kitchen" kinds={['menu']} title="Menus" />
          <DocList areaId="kitchen" kinds={['sop', 'guide', 'notes']} title="SOPs and chef handover" />
        </div>
        <div className="col narrow">
          <Section title="Kitchen tasks" action={<button className="btn small" onClick={newTask}>+ Task</button>}>
            <TaskList tasks={tasks.filter(t => t.area_id === 'kitchen' && t.status !== 'done')} onOpen={openTask} showArea={false} empty="No open kitchen tasks." />
          </Section>
        </div>
      </div>
      {editor}
      {edit && <SupplierEditor s={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={suppliers.reload} />}
    </div>
  )
}

/** What the garden will bring in, from the same plan the garden team works with. */
function FromGarden({ canEdit }: { canEdit: boolean }) {
  const store = useLearning(useGardenStore()), year = useGardenYear(store)
  const [view, setView] = useState<View | 'ahead'>('menu'), [week, setWeek] = useState<string | null>(null), [dish, setDish] = useState<string | null>(null)
  // The garden's tables are optional, so the page works without them.
  if (store.loading || store.error) return null
  return <>
    <div className="seg kitchen-views" role="group" aria-label="Menu and recipes">{([['menu', 'Menu'], ['recipes', 'Recipes'], ['drinks', 'Drinks'], ['ahead', 'Harvests ahead']] as const).map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => { setDish(null); setView(k) }}>{l}</button>)}</div>
    {view === 'ahead' ? <ForKitchen store={store} year={year} empty="The garden team hasn't planted anything on the plan yet." />
      : <Cooking view={view} store={store} year={year} canEdit={canEdit} week={week} onWeek={setWeek} open={dish} onOpen={setDish} />}
  </>
}

function SupplierEditor({ s, onClose, onSaved }: { s: Supplier | null; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Partial<Supplier>>(s ?? { name: '', is_local: true })
  const set = (k: keyof Supplier, v: unknown) => setD(x => ({ ...x, [k]: v }))
  const save = async () => {
    if (!d.name?.trim()) return alert('Name the supplier')
    const { id: _id, ...row } = clean(d as Record<string, unknown>)
    const res = s ? await supabase.from('suppliers').update(row).eq('id', s.id) : await supabase.from('suppliers').insert(row)
    if (!fail(res.error)) { onSaved(); onClose() }
  }
  const remove = async () => {
    if (!s || !confirm(`Remove ${s.name}?`)) return
    if (!fail((await supabase.from('suppliers').delete().eq('id', s.id)).error)) { onSaved(); onClose() }
  }
  const text = (k: keyof Supplier, label: string, ph?: string) =>
    <Field label={label}><input value={(d[k] as string) ?? ''} placeholder={ph} onChange={e => set(k, e.target.value)} /></Field>
  return (
    <Modal title={s ? s.name : 'New supplier'} onClose={onClose} footer={<>
      {s && <button className="btn danger ghost" onClick={remove}>Remove</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="form">
        <div className="grid2">
          {text('name', 'Name')}{text('category', 'Supplies', 'e.g. dairy, bread, veg')}
          {text('contact_name', 'Contact')}{text('phone', 'Phone')}
          {text('email', 'Email')}{text('order_days', 'Order days', 'e.g. Mon & Thu by 10am')}
          {text('lead_time', 'Lead time', 'e.g. next day')}
        </div>
        <label className="checkbox"><input type="checkbox" checked={!!d.is_local} onChange={e => set('is_local', e.target.checked)} /> Local producer</label>
        <Field label="Notes"><textarea rows={3} value={d.notes ?? ''} onChange={e => set('notes', e.target.value)} /></Field>
      </div>
    </Modal>
  )
}

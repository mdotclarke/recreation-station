import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData, useRows } from '../lib/data'
import { fmt } from '../lib/dates'
import type { Doc } from '../lib/types'
import { AreaChip, Field, Modal, clean, fail } from './ui'

export const KIND_LABEL: Record<Doc['kind'], string> = { sop: 'SOP', menu: 'Menu', guide: 'Guide', notes: 'Notes' }

export function DocList({ areaId, kinds, title = 'Docs and SOPs' }: { areaId?: string; kinds?: Doc['kind'][]; title?: string }) {
  const { rows, reload } = useRows<Doc>('docs', 'title')
  const { person } = useData()
  const [open, setOpen] = useState<Doc | 'new' | null>(null)
  const [q, setQ] = useState('')
  const list = rows.filter(d => (!areaId || d.area_id === areaId) && (!kinds || kinds.includes(d.kind)) &&
    (!q || (d.title + ' ' + d.body).toLowerCase().includes(q.toLowerCase())))
  return (
    <section className="card">
      <div className="card-head"><h3>{title}</h3><button className="btn small" onClick={() => setOpen('new')}>+ New</button></div>
      {rows.length > 6 && <input className="search" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />}
      {list.length ? <ul className="doc-list">{list.map(d => (
        <li key={d.id} onClick={() => setOpen(d)}>
          <span className="kind">{KIND_LABEL[d.kind]}</span>
          <strong>{d.title}</strong>
          {!areaId && <AreaChip id={d.area_id} />}
          <span className="muted small">{fmt(d.updated_at.slice(0, 10))}{d.updated_by && person(d.updated_by) ? ` · ${person(d.updated_by)!.full_name}` : ''}</span>
        </li>))}</ul> : <div className="empty">No documents yet.</div>}
      {open && <DocEditor doc={open === 'new' ? null : open} defaults={{ area_id: areaId ?? null, kind: kinds?.[0] ?? 'guide' }}
        onClose={() => setOpen(null)} onSaved={reload} />}
    </section>
  )
}

function DocEditor({ doc, defaults, onClose, onSaved }: { doc: Doc | null; defaults: Partial<Doc>; onClose: () => void; onSaved: () => void }) {
  const { areas, me, canEditArea } = useData()
  const [d, setD] = useState<Partial<Doc>>(doc ?? { title: '', body: '', ...defaults })
  const [editing, setEditing] = useState(!doc)
  const canEdit = !doc || canEditArea(doc.area_id) || doc.updated_by === me?.id
  const save = async () => {
    if (!d.title?.trim()) return alert('Give it a title')
    const row = clean({ title: d.title.trim(), kind: d.kind ?? 'guide', area_id: d.area_id ?? null, body: d.body ?? '', updated_by: me?.id })
    const res = doc ? await supabase.from('docs').update(row).eq('id', doc.id) : await supabase.from('docs').insert(row)
    if (!fail(res.error)) { onSaved(); onClose() }
  }
  const remove = async () => {
    if (!doc || !confirm(`Delete "${doc.title}"?`)) return
    if (!fail((await supabase.from('docs').delete().eq('id', doc.id)).error)) { onSaved(); onClose() }
  }
  return (
    <Modal title={doc && !editing ? doc.title : doc ? 'Edit document' : 'New document'} onClose={onClose} footer={
      editing ? <>{doc && <button className="btn danger ghost" onClick={remove}>Delete</button>}<span style={{ flex: 1 }} />
        <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>
        : canEdit ? <><span style={{ flex: 1 }} /><button className="btn" onClick={() => setEditing(true)}>Edit</button></> : undefined}>
      {editing ? <div className="form">
        <Field label="Title"><input value={d.title ?? ''} onChange={e => setD({ ...d, title: e.target.value })} /></Field>
        <div className="grid2">
          <Field label="Type"><select value={d.kind} onChange={e => setD({ ...d, kind: e.target.value as Doc['kind'] })}>
            {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Area"><select value={d.area_id ?? ''} onChange={e => setD({ ...d, area_id: e.target.value })}>
            <option value="">None</option>{areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
        </div>
        <Field label="Content"><textarea rows={14} value={d.body ?? ''} onChange={e => setD({ ...d, body: e.target.value })} /></Field>
      </div> : <div className="doc-body">{doc?.body || <span className="muted">Empty.</span>}</div>}
    </Modal>
  )
}

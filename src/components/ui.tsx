import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import type { Status } from '../lib/types'

export function Modal({ title, onClose, children, footer }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal" role="dialog" aria-label={title}>
        <header><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">×</button></header>
        <div className="modal-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

export function Avatar({ id, size = 26 }: { id: string | null; size?: number }) {
  const { person } = useData()
  const p = person(id)
  if (!p) return <span className="avatar empty" style={{ width: size, height: size, fontSize: size * 0.42 }} title="Unassigned">?</span>
  const initials = p.full_name.split(/\s+/).map(s => s[0]).join('').slice(0, 2).toUpperCase()
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42 }} title={p.full_name}>{initials}</span>
}

export function PersonName({ id }: { id: string | null }) {
  const { person } = useData()
  const p = person(id)
  return p ? <Link to={`/team/${p.id}`} className="person-name"><Avatar id={id} size={22} />{p.full_name}</Link>
    : <span className="muted">Unassigned</span>
}

export function AreaChip({ id, link = true }: { id: string | null; link?: boolean }) {
  const { area } = useData()
  const a = area(id)
  if (!a) return null
  if (!link) return <span className="chip" style={{ '--c': a.color } as React.CSSProperties}>{a.name}</span>
  return <Link to={`/areas/${a.id}`} className="chip" style={{ '--c': a.color } as React.CSSProperties}>{a.name}</Link>
}

export const STATUS_LABEL: Record<Status, string> = { todo: 'To do', doing: 'In progress', blocked: 'Blocked', done: 'Done' }

export function StatusPill({ status }: { status: Status }) {
  return <span className={`pill s-${status}`}>{STATUS_LABEL[status]}</span>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <div className="card-head"><h3>{title}</h3>{action}</div>
      {children}
    </section>
  )
}

export function fail(error: { message: string } | null): boolean {
  if (error) { alert(error.message); return true }
  return false
}

/** Empty strings become null, so optional columns stay clean. */
export function clean<T extends Record<string, unknown>>(o: T): T {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(o)) out[k] = v === '' ? null : v
  return out as T
}

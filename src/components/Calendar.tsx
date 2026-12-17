import { useData } from '../lib/data'
import { addDays, iso, parse, today } from '../lib/dates'
import type { Task } from '../lib/types'

export function MonthCalendar({ month, tasks, onOpen, onNew }: {
  month: string            // any date inside the month, yyyy-mm-dd
  tasks: Task[]
  onOpen: (t: Task) => void
  onNew: (date: string) => void
}) {
  const { area, phases } = useData()
  const first = parse(month); first.setDate(1)
  const start = iso(first)
  const offset = (first.getDay() + 6) % 7 // Monday first
  const gridStart = addDays(start, -offset)
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const weeks = days[35] && parse(days[35]).getMonth() !== first.getMonth() ? 5 : 6
  const byDay = new Map<string, Task[]>()
  for (const t of tasks) if (t.due_date) byDay.set(t.due_date, [...(byDay.get(t.due_date) ?? []), t])
  const t0 = today()

  return (
    <div className="calendar">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} className="cal-dow">{d}</div>)}
      {days.slice(0, weeks * 7).map(d => {
        const inMonth = parse(d).getMonth() === first.getMonth()
        const phase = phases.find(p => p.starts_on === d)
        return (
          <div key={d} className={`cal-day ${inMonth ? '' : 'out'} ${d === t0 ? 'today' : ''}`} onDoubleClick={() => onNew(d)}>
            <div className="cal-num"><span>{parse(d).getDate()}</span>
              <button className="cal-add" onClick={() => onNew(d)} aria-label={`Add task on ${d}`}>+</button></div>
            {phase && <div className="cal-phase" title={phase.name}>{phase.name.split(':')[0]} begins</div>}
            {(byDay.get(d) ?? []).map(t => (
              <button key={t.id} className={`cal-task ${t.status === 'done' ? 'done' : ''} ${t.is_milestone ? 'ms' : ''}`}
                style={{ '--c': area(t.area_id)?.color ?? '#888' } as React.CSSProperties}
                onClick={() => onOpen(t)} title={t.title}>
                {t.is_milestone ? '◆ ' : ''}{t.title}
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}

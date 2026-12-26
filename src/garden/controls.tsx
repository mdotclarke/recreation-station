import { useEffect, useState, type ReactNode } from 'react'

/** A number with minus and plus buttons. Typing is only taken once it makes sense. */
export function Stepper({ label, value, min, max, step, unit = 'm', onChange }: {
  label: string; value: number; min: number; max: number; step: number; unit?: string; onChange: (n: number) => void
}) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const set = (n: number) => { const v = Math.round(Math.min(max, Math.max(min, n)) * 100) / 100; setText(String(v)); if (v !== value) onChange(v) }
  const typed = () => { const n = Number(text.replace(',', '.')); if (text.trim() && Number.isFinite(n)) set(n); else setText(String(value)) }
  return <div className="stepper"><span className="small">{label}</span><div>
    <button type="button" aria-label={`${label}: less`} disabled={value <= min} onClick={() => set(value - step)}>−</button>
    <input inputMode="decimal" aria-label={`${label} in ${unit === 'm' ? 'metres' : unit}`} value={text} onChange={e => setText(e.target.value)} onBlur={typed} onKeyDown={e => e.key === 'Enter' && typed()} /><i>{unit}</i>
    <button type="button" aria-label={`${label}: more`} disabled={value >= max} onClick={() => set(value + step)}>+</button></div></div>
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, ReactNode][]; onChange: (v: T) => void }) {
  return <div className="choice"><span className="small">{label}</span><div className="seg" role="group" aria-label={label}>{options.map(([k, l]) =>
    <button type="button" key={k} className={k === value ? 'on' : ''} aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}</div></div>
}

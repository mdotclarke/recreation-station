import { useState } from 'react'
import type { Guests } from './scale'

/** A whole number that can be typed freely. It counts once it makes sense. */
export function Count({ label, value, onChange, max = 1000 }: { label: string; value: number; onChange: (n: number) => void; max?: number }) {
  const [text, setText] = useState<string | null>(null)
  const put = (n: number) => { setText(null); onChange(Math.min(max, Math.max(0, n))) }
  return <div className="count" role="group" aria-label={label}><span>{label}</span>
    <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={!value} onClick={() => put(value - 1)}>−</button>
    <input inputMode="numeric" aria-label={label} value={text ?? value} onFocus={e => e.target.select()} onChange={e => setText(e.target.value.replace(/\D/g, ''))} onBlur={() => { if (text) put(Number(text)); setText(null) }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
    <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => put(value + 1)}>+</button></div>
}
export function GuestFields({ guests, onChange }: { guests: Guests; onChange: (g: Guests) => void }) {
  return <div className="guests"><Count label="Adults" value={guests.adults} onChange={adults => onChange({ ...guests, adults })} /><Count label="Children" value={guests.children} onChange={children => onChange({ ...guests, children })} /></div>
}

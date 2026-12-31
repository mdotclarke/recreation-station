import { useState } from 'react'

/** Copies a list for a message or a note. Where copying is blocked, the text opens ready to select. */
export function CopyText({ label, text }: { label: string; text: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'show'>('idle')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('copied'); setTimeout(() => setState('idle'), 2500) } catch { setState('show') }
  }
  return state === 'show' ? <textarea className="copy-text" aria-label={label} readOnly autoFocus rows={5} value={text} onFocus={e => e.target.select()} />
    : <button className="btn small" onClick={copy}>{state === 'copied' ? 'Copied' : label}</button>
}

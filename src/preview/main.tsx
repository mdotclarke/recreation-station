import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { GardenApp } from '../garden/GardenApp'
import { usePreviewStore } from './store'

function Preview() {
  const { store, mode } = usePreviewStore()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!store.loading) return
    const t = setTimeout(() => setSlow(true), 10_000)
    return () => clearTimeout(t)
  }, [store.loading])
  return (
    <div className="page preview">
      <GardenApp store={store} canEdit note={<>
        {store.loading && slow && <p className="notice">The saved garden can't be reached yet. It will appear here once the connection is back.</p>}
        {mode === 'unsaved' && <p className="notice small">Changes here are lost when you reload.</p>}</>} />
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><Preview /></StrictMode>)

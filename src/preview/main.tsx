import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { GardenPlanner } from '../garden/GardenPlanner'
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
      <header className="page-head"><div><h1>Garden bed planner</h1>
        <p className="muted">{mode === 'unsaved' ? 'Changes here are lost when you reload.' : 'Changes save by themselves.'} Beds named "Sample" are made up, so edit or delete them.</p></div></header>
      {store.loading && slow && <p className="notice">The saved garden can't be reached yet. It will appear here once the connection is back.</p>}
      <GardenPlanner store={store} canEdit />
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><Preview /></StrictMode>)

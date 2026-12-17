import { DocList } from '../components/docs'

export default function Docs() {
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Docs</h1><p className="muted">SOPs, menus, guides and meeting notes for every area.</p></div>
      </header>
      <DocList title="All documents" />
    </div>
  )
}

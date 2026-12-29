import { useEffect, useRef, useState, type ReactNode } from 'react'
import { GARDEN } from './suggested'

export type Spot = { lat: number; lon: number }
/** Web Mercator, with the whole world from 0 to 1. */
const toMap = (p: Spot) => { const r = p.lat * Math.PI / 180; return { x: (p.lon + 180) / 360, y: (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 } }
const toSpot = (x: number, y: number): Spot => ({ lon: x * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI })

/** Made by scripts/garden-map.py, which prints these edges. They come with the page, so they need no connection. */
const SHEETS = [{ file: 'ardeche', z: 12, x0: 2091, y0: 1467, x1: 2104, y1: 1486 }, { file: 'valley', z: 15, x0: 16789, y0: 11809, x1: 16802, y1: 11822 }]
const TILE = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM'
const LEAST = 9, MOST = 18
const clamp = (z: number) => Math.max(LEAST, Math.min(MOST, z))

export type View = Spot & { zoom: number }
export const HOME: View = { lat: GARDEN.lat, lon: GARDEN.lon, zoom: 15 }

/** A view that takes in every spot. */
export function around(spots: Spot[], size = 420): View {
  if (!spots.length) return HOME
  const p = spots.map(toMap), xs = p.map(q => q.x), ys = p.map(q => q.y), [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return { ...toSpot((a + b) / 2, (c + d) / 2), zoom: Math.min(16, clamp(Math.log2(size * .7 / 256 / Math.max(b - a, d - c, 1e-9)))) }
}

export type Marker = Spot & { id: string; label: string; body?: ReactNode; className?: string; onClick?: () => void }

/** A map to drag and zoom. `tiles` loads the sharp national map online over the two sheets it carries. */
export function SpotMap({ view, onView, markers, onTap, tiles, here }: {
  view: View; onView: (v: View) => void; markers: Marker[]; onTap?: (s: Spot) => void; tiles: boolean; here?: Spot & { accuracy: number } | null
}) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 600, h: 420 })
  const fingers = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0)
  /** The view as last asked for, so that quick moves build on each other. */
  const now = useRef(view); now.current = view
  const scale = 256 * 2 ** view.zoom, c = toMap(view)
  const px = (x: number, y: number) => ({ left: (x - c.x) * scale + size.w / 2, top: (y - c.y) * scale + size.h / 2 })

  /** Moves the map under a point of the screen, keeping that point still while zooming. */
  const shift = (dx: number, dy: number, by = 0, at?: { x: number; y: number }) => {
    const v = now.current, m = toMap(v), z = clamp(v.zoom + by), s0 = 256 * 2 ** v.zoom, s1 = 256 * 2 ** z
    const ax = (at?.x ?? size.w / 2) - size.w / 2, ay = (at?.y ?? size.h / 2) - size.h / 2
    const next = { ...toSpot(m.x + ax / s0 - (ax + dx) / s1, m.y + ay / s0 - (ay + dy) / s1), zoom: z }
    now.current = next; onView(next)
  }
  const latest = useRef(shift); latest.current = shift

  useEffect(() => {
    const el = box.current!
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const watch = new ResizeObserver(measure); watch.observe(el)
    // React listens for the wheel passively, which would let the page scroll as well.
    const wheel = (e: WheelEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); latest.current(0, 0, -Math.max(-60, Math.min(60, e.deltaY)) / 120, { x: e.clientX - r.left, y: e.clientY - r.top }) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { watch.disconnect(); el.removeEventListener('wheel', wheel) }
  }, [])

  const point = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const down = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId); if (!fingers.current.size) moved.current = 0
    fingers.current.set(e.pointerId, point(e))
  }
  const move = (e: React.PointerEvent) => {
    const was = fingers.current.get(e.pointerId)
    if (!was) return
    const is = point(e), other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    moved.current += Math.hypot(is.x - was.x, is.y - was.y)
    if (other) {
      const d0 = Math.hypot(was.x - other.x, was.y - other.y), d1 = Math.hypot(is.x - other.x, is.y - other.y), mid = { x: (was.x + other.x) / 2, y: (was.y + other.y) / 2 }
      shift((is.x - was.x) / 2, (is.y - was.y) / 2, d0 > 0 && d1 > 0 ? Math.log2(d1 / d0) : 0, mid)
    } else if (moved.current > 5) shift(is.x - was.x, is.y - was.y)
    fingers.current.set(e.pointerId, is)
  }
  const up = (e: React.PointerEvent) => {
    const had = fingers.current.delete(e.pointerId)
    if (e.type !== 'pointerup' || !had || fingers.current.size || moved.current > 5 || !onTap) return
    const p = point(e); onTap(toSpot(c.x + (p.x - size.w / 2) / scale, c.y + (p.y - size.h / 2) / scale))
  }

  const z = Math.round(view.zoom), across = 2 ** z, side = scale / across
  const grid = tiles ? Array.from({ length: Math.ceil(size.w / side) + 1 }, (_, i) => Math.floor(c.x * across - size.w / 2 / side) + i)
    .flatMap(x => Array.from({ length: Math.ceil(size.h / side) + 1 }, (_, j) => ({ x, y: Math.floor(c.y * across - size.h / 2 / side) + j }))) : []
  // Metres across one screen pixel here, for the scale bar and the ring of doubt round your position.
  const metre = 40075016 * Math.cos(view.lat * Math.PI / 180) / scale
  const bar = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find(m => m / metre > 55) ?? 50000
  const me = here && toMap(here)
  return <div className={`spot-map ${onTap ? 'placing' : ''}`} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <div className="sheets">
      {SHEETS.map(s => { const w = 2 ** s.z; return <img key={s.file} src={`${import.meta.env.BASE_URL}maps/${s.file}.webp`} alt="" draggable={false} style={{ ...px(s.x0 / w, s.y0 / w), width: (s.x1 - s.x0) / w * scale, height: (s.y1 - s.y0) / w * scale }} /> })}
      {grid.map(t => <img key={`${z}/${t.x}/${t.y}`} src={`${TILE}&TILEMATRIX=${z}&TILEROW=${t.y}&TILECOL=${t.x}`} alt="" draggable={false} onError={e => { e.currentTarget.style.visibility = 'hidden' }} style={{ ...px(t.x / across, t.y / across), width: side + .5, height: side + .5 }} />)}
    </div>
    {here && me && <><i className="doubt" style={{ ...px(me.x, me.y), width: here.accuracy / metre * 2, height: here.accuracy / metre * 2 }} /><i className="me" style={px(me.x, me.y)} /></>}
    {markers.map(m => { const p = toMap(m), at = px(p.x, p.y); return <button key={m.id} type="button" className={`mark ${m.className ?? ''}`} style={at} aria-label={m.label} title={m.label} onClick={m.onClick}><svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C10 24 2 19 2 11.5a10 10 0 0 1 20 0C22 19 14 24 12 31Z" /><circle cx="12" cy="11.5" r="3.6" /></svg>{m.body}</button> })}
    <div className="map-zoom"><button type="button" aria-label="Zoom in" onClick={() => shift(0, 0, 1)}>+</button><button type="button" aria-label="Zoom out" onClick={() => shift(0, 0, -1)}>−</button></div>
    <span className="map-scale" style={{ width: bar / metre }}>{bar < 1000 ? `${bar} m` : `${bar / 1000} km`}</span>
    <a className="source" href="https://geoservices.ign.fr" target="_blank" rel="noreferrer">Plan IGN © IGN</a>
  </div>
}

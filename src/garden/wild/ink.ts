/**
 * The pen behind the field guide's plates. Shapes are painted in order, each with paper beneath it, so that
 * nearer parts hide what is behind them. Named points mark where a feature sits, for the numbers on the plate.
 */
export type Pt = [x: number, y: number]
export type Mark = { d: string; wash?: string; line?: number; bare?: boolean }
export const INK = '#2b3327'
export const n = (v: number) => Math.round(v * 10) / 10
const RAD = Math.PI / 180

export class Sketch {
  marks: Mark[] = []
  at: Record<string, Pt> = {}
  private flip = 1
  /** Small drawings need a finer pen. */
  private get pen() { return Math.max(.55, Math.min(1.1, this.k)) }
  private ox: number
  private oy: number
  private k: number
  constructor(ox = 0, oy = 0, k = 1) { this.ox = ox; this.oy = oy; this.k = k }
  /** A sketch that draws into this one, moved and scaled. */
  inset(x: number, y: number, k = 1, flip = false): Sketch {
    const s = new Sketch(this.ox + x * this.k * this.flip, this.oy + y * this.k, this.k * k)
    s.marks = this.marks; s.at = this.at; s.flip = flip ? -this.flip : this.flip
    return s
  }
  /** How far the drawing reaches: left, top, right, bottom. */
  bounds(): [number, number, number, number] {
    const b: [number, number, number, number] = [1e9, 1e9, -1e9, -1e9]
    for (const m of this.marks) for (const q of m.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) { b[0] = Math.min(b[0], +q[1]); b[1] = Math.min(b[1], +q[2]); b[2] = Math.max(b[2], +q[1]); b[3] = Math.max(b[3], +q[2]) }
    return b
  }
  /** Sets another drawing down in this one, moved sideways. */
  add(o: Sketch, dx: number) {
    for (const m of o.marks) this.marks.push({ ...m, d: m.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n(+x + dx)} ${y}`) })
    for (const [k, [x, y]] of Object.entries(o.at)) this.at[k] = [n(x + dx), y]
  }
  private p([x, y]: Pt): Pt { return [n(this.ox + x * this.k * this.flip), n(this.oy + y * this.k)] }
  name(key: string, x: number, y: number) { this.at[key] = this.p([x, y]) }
  private path(pts: Pt[], closed: boolean, smooth: boolean) {
    const q = pts.map(p => this.p(p)), N = q.length
    if (!smooth) return `M${q.map(p => p.join(' ')).join('L')}${closed ? 'Z' : ''}`
    const g = (i: number) => closed ? q[(i + N) % N] : q[Math.max(0, Math.min(N - 1, i))]
    let d = `M${q[0].join(' ')}`
    for (let i = 0; i < (closed ? N : N - 1); i++) {
      const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
      d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${c.join(' ')}`
    }
    return d + (closed ? 'Z' : '')
  }
  /** A closed shape, coloured in. */
  fill(pts: Pt[], wash: string, { smooth = true, line = .8 } = {}) { this.marks.push({ d: this.path(pts, true, smooth), wash, line: line * this.pen }) }
  /** Colour with no outline and no paper beneath, to shade what is already there. */
  tint(pts: Pt[], wash: string, smooth = true) { this.marks.push({ d: this.path(pts, true, smooth), wash, line: 0, bare: true }) }
  line(pts: Pt[], w = .8, smooth = true) { this.marks.push({ d: this.path(pts, false, smooth), line: w * this.pen }) }
  /** Many short strokes of one weight. */
  hatch(strokes: Pt[][], w = .4) { if (strokes.length) this.marks.push({ d: strokes.map(s => this.path(s, false, s.length > 2)).join(''), line: w * this.pen }) }
  oval(x: number, y: number, rx: number, ry: number, wash: string, line = .8, turn = 0) {
    const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD)
    this.fill(Array.from({ length: 12 }, (_, i) => { const a = i * 30 * RAD, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return [x + u * c - v * s, y + u * s + v * c] as Pt }), wash, { line })
  }
}

/** A steady wobble from -1 to 1, so that lines look drawn by hand but never change between visits. */
export const wob = (i: number) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 }
/** The point `along` a line setting off from (x, y) at an angle (0 is up, clockwise), and `aside` to its right. */
export const go = (x: number, y: number, angle: number, along: number, aside = 0): Pt => {
  const s = Math.sin(angle * RAD), c = Math.cos(angle * RAD)
  return [x + along * s + aside * c, y - along * c + aside * s]
}
export const range = (count: number) => Array.from({ length: count }, (_, i) => i)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

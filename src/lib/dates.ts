export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function iso(d: Date): string {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
export function parse(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function today(): string { return iso(new Date()) }
export function addDays(s: string, n: number): string { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export function fmt(s: string | null, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  if (!s) return ''
  return parse(s).toLocaleDateString('en-GB', opts)
}
export function fmtLong(s: string | null): string {
  return fmt(s, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}
/** Is month m (1-12) inside the range from..to, wrapping across the new year. */
export function monthInRange(m: number, from: number | null, to: number | null): boolean {
  if (!from) return false
  const end = to ?? from
  return from <= end ? m >= from && m <= end : m >= from || m <= end
}

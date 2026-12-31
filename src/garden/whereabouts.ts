import { useEffect, useState } from 'react'
import type { Spot } from './SpotMap'

/** False where the page is shown inside another site that keeps the phone's position from it. */
export const canLocate = () => 'geolocation' in navigator && (document as { featurePolicy?: { allowsFeature: (f: string) => boolean } }).featurePolicy?.allowsFeature('geolocation') !== false

export type Here = Spot & { accuracy: number }
/** Follows the phone's position while `on`. It stays on the phone unless a find is saved there. */
export function useHere(on: boolean): { here: Here | null; problem: string | null } {
  const [here, setHere] = useState<Here | null>(null), [problem, setProblem] = useState<string | null>(null)
  useEffect(() => {
    if (!on) { setHere(null); setProblem(null); return }
    const id = navigator.geolocation.watchPosition(
      p => { setHere({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy }); setProblem(null) },
      e => setProblem(e.code === e.PERMISSION_DENIED ? 'Your browser is keeping your position from this page. Allow it in the site settings, then try again.' : 'No position yet. It works best outdoors, with a clear view of the sky.'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [on])
  return { here, problem }
}

/** Metres between two spots, and the compass direction from the first to the second. */
export function wayTo(a: Spot, b: Spot) {
  const k = Math.PI / 180, dy = (b.lat - a.lat) * 111195, dx = (b.lon - a.lon) * 111195 * Math.cos((a.lat + b.lat) / 2 * k)
  const metres = Math.hypot(dx, dy), bearing = (Math.atan2(dx, dy) / k + 360) % 360
  return { metres, bearing, towards: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(bearing / 45) % 8] }
}
export const howFar = (m: number) => m < 1000 ? `${Math.max(1, m < 100 ? Math.round(m) : Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`

/** Reads a pair such as "44.78120, 4.51800", also inside a Google Maps address. */
export function readSpot(text: string): Spot | null {
  const m = text.match(/(-?\d{1,2}\.\d+)\s*°?\s*N?\s*[,;\s]\s*(-?\d{1,3}\.\d+)/i)
  if (!m) return null
  const lat = Number(m[1]), lon = Number(m[2])
  return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null
}
export const writeSpot = (s: Spot) => `${s.lat.toFixed(5)}, ${s.lon.toFixed(5)}`

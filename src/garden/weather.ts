/**
 * The weather forecast for the garden, from MET Norway (api.met.no, CC BY 4.0). It needs the garden's
 * place, and a page that is allowed to reach other sites, so the try-out page goes without it.
 */
import { useEffect, useState } from 'react'
import { iso } from '../lib/dates'

export type WeatherDay = { date: string; min: number; max: number; rain: number }
export type Weather = { days: WeatherDay[]; state: 'none' | 'loading' | 'ready' | 'failed' }

type Step = { time: string; data: {
  instant: { details: { air_temperature?: number } }
  next_1_hours?: { details?: { precipitation_amount?: number } }
  next_6_hours?: { details?: { precipitation_amount?: number; air_temperature_min?: number; air_temperature_max?: number } }
} }
/** Turns the hourly forecast into days. Each stretch of rain is counted once, on the finest step given. */
export function daysFrom(steps: Step[]): WeatherDay[] {
  const out = new Map<string, WeatherDay>()
  for (const { time, data } of steps) {
    const date = iso(new Date(time)), d = out.get(date) ?? { date, min: Infinity, max: -Infinity, rain: 0 }, six = data.next_6_hours?.details
    const temps = [data.instant.details.air_temperature, ...(data.next_1_hours ? [] : [six?.air_temperature_min, six?.air_temperature_max])].filter((t): t is number => t !== undefined)
    d.min = Math.min(d.min, ...temps); d.max = Math.max(d.max, ...temps)
    d.rain += data.next_1_hours?.details?.precipitation_amount ?? (data.next_1_hours ? 0 : six?.precipitation_amount ?? 0)
    out.set(date, d)
  }
  return [...out.values()].filter(d => Number.isFinite(d.min))
}

/** Asks again only once the last answer has run out, as MET Norway requires. */
export function useWeather(lat: number | null, lon: number | null): Weather {
  const [got, setGot] = useState<Weather>({ days: [], state: 'loading' })
  useEffect(() => {
    if (lat === null || lon === null) return
    // Two decimals is about a kilometre: close enough, and no more than the service needs to know.
    const at = `lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, key = `garden-weather:${at}`
    let live = true
    const load = async () => {
      try {
        const kept = JSON.parse(localStorage.getItem(key) ?? 'null') as { until: number; days: WeatherDay[] } | null
        if (kept && kept.until > Date.now()) { if (live) setGot({ days: kept.days, state: 'ready' }); return }
        const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?${at}`)
        if (!r.ok) throw new Error(String(r.status))
        const days = daysFrom((await r.json()).properties.timeseries)
        const until = Math.max(Date.parse(r.headers.get('expires') ?? '') || 0, Date.now() + 30 * 60_000)
        localStorage.setItem(key, JSON.stringify({ until, days }))
        if (live) setGot({ days, state: 'ready' })
      } catch { if (live) setGot({ days: [], state: 'failed' }) }
    }
    load()
    return () => { live = false }
  }, [lat, lon])
  return lat === null || lon === null ? { days: [], state: 'none' } : got
}

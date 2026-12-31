import { useEffect, useRef, useState } from 'react'
import { lasting } from './crops'
import { progress, stageOf, type Stage } from './forecast'
import { cropOf } from './plants'
import type { Plant } from './types'
import type { Batch } from './year'

/** The width of an element, kept up to date. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(340)
  useEffect(() => {
    const ro = new ResizeObserver(() => ref.current?.clientWidth && setWidth(ref.current.clientWidth))
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Where a pointer is, in the drawing's own units. */
export function pointIn(svg: SVGSVGElement, e: { clientX: number; clientY: number }) {
  const m = svg.getScreenCTM()
  return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : new DOMPoint()
}

export type Look = { plant: Plant; batch: Batch; stage: Stage; /** Half its spread in cm, for its age. */ r: number }
/** How each planting looks on a date: not there yet, small, full size, ready to pick, or gone. */
export function looksOn(batches: Batch[], date: string, whole: boolean): Look[] {
  return batches.flatMap(b => {
    const crop = cropOf(b.first.crop), stage = stageOf(b.first.planted_on, b.forecast, date)
    if (!whole && (stage === 'planned' || (stage === 'over' && !lasting(crop)))) return []
    const size = stage === 'planned' ? 0.7 : lasting(crop) && stage !== 'growing' ? 1 : 0.55 + 0.45 * progress(b.first.planted_on, b.forecast, date)
    return b.plants.map(plant => ({ plant, batch: b, stage, r: Math.min(crop.spacing, 130) / 2 * 0.98 * size }))
  }).sort((a, b) => a.r - b.r)
}

import { addDays, parse } from '../../lib/dates'

/** Monday of the week this day is in. */
export const weekOf = (day: string) => addDays(day, -((parse(day).getDay() + 6) % 7))
export const weekDays = (week: string) => Array.from({ length: 7 }, (_, i) => addDays(week, i))

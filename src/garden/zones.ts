/**
 * USDA hardiness zones, tuned to the Ardèche and the country around it.
 *
 * A hardiness zone only measures how cold winter nights get, so a zone number elsewhere can come
 * with very different summers and frosts. Generic US charts put the last frost in zone 8 in mid
 * March, weeks too early for a mountain valley here. The anchor is zone 8b: Grospierres (127 m),
 * whose Météo-France records show about one April frost a year and almost none in May. Each half
 * zone colder is about 2.5 °C cooler all year, as you climb. The other frost dates are estimates.
 */
export type ZoneId = '7a' | '7b' | '8a' | '8b' | '9a' | '9b' | '10a'
export type Zone = {
  id: ZoneId; coldest: string; place: string
  /** Difference in mean temperature from the Grospierres station, in °C. */
  offset: number
  last_frost: string; first_frost: string
}
export const ZONES: Zone[] = [
  { id: '7a', coldest: '−18 to −15 °C', place: 'High plateau, around 1,400 m', offset: -7.5, last_frost: '06-05', first_frost: '09-25' },
  { id: '7b', coldest: '−15 to −12 °C', place: 'Upper slopes, around 1,000 m', offset: -5, last_frost: '05-22', first_frost: '10-05' },
  { id: '8a', coldest: '−12 to −9 °C', place: 'Mountain valleys, around 500 m', offset: -2.5, last_frost: '05-08', first_frost: '10-20' },
  { id: '8b', coldest: '−9 to −7 °C', place: 'Lower Ardèche, around 150 m', offset: 0, last_frost: '04-22', first_frost: '11-05' },
  { id: '9a', coldest: '−7 to −4 °C', place: 'Sheltered spots in the Rhône valley', offset: 1, last_frost: '04-01', first_frost: '11-20' },
  { id: '9b', coldest: '−4 to −1 °C', place: 'Near the Mediterranean', offset: 1.8, last_frost: '03-05', first_frost: '12-10' },
  { id: '10a', coldest: '−1 to 2 °C', place: 'Mediterranean coast', offset: 2.5, last_frost: '02-01', first_frost: '12-31' },
]
export const zoneOf = (id: string): Zone => ZONES.find(z => z.id === id) ?? ZONES.find(z => z.id === '8a')!

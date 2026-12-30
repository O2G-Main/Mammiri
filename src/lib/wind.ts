import { useCallback, useEffect, useMemo, useState } from 'react'
import { type Point, project, unproject, ZOOM } from '@/lib/geo'
import type { MapArea } from '@/lib/map-view'
import type { WindReport } from '@/lib/types'

// Kisi titik angin dengan kebun di tengahnya, rata di piksel dunia: 0,4 derajat (sekitar 44 km) per langkah.
const COLUMNS = 13
const ROWS = 17
const STEP = project([0, 0.4]).x - project([0, 0]).x

/** Daerah yang punya data angin. */
export const WIND_AREA: MapArea = { minZoom: ZOOM - 10, reach: { x: ((COLUMNS - 1) / 2) * STEP, y: ((ROWS - 1) / 2) * STEP } }

/** Kecepatan (km/jam) dan warnanya, dari tenang sampai kencang. */
export const windScale: [kmh: number, color: [r: number, g: number, b: number]][] = [
  [0, [58, 88, 158]],
  [5, [56, 134, 178]],
  [10, [58, 168, 140]],
  [20, [104, 178, 66]],
  [30, [222, 172, 58]],
  [45, [210, 88, 60]],
  [60, [150, 62, 146]],
]

export function windColor(kmh: number) {
  const above = windScale.findIndex(([speed]) => speed > kmh)
  if (above < 0) return windScale.at(-1)![1]
  const [[low, from], [high, to]] = [windScale[above - 1], windScale[above]]
  return from.map((c, i) => c + ((to[i] - c) * (kmh - low)) / (high - low))
}

/** Angin di sekitar kebun. `at` memberi arah gerak udara di titik dunia itu: x ke timur, y ke selatan, m/s. */
export type WindField = { time: Date; at: (p: Point) => Point }

/** Bentuk yang disimpan di HP, supaya saat dibuka lagi atau tanpa sinyal anginnya langsung ada. */
type Saved = {
  fetchedAt: number
  /** Waktu data anginnya, milidetik. */
  time: number
  /** Arah gerak udara per titik kisi, baris demi baris dari barat laut. */
  x: number[]
  y: number[]
  now: Pick<WindReport, 'speedKmh' | 'fromDeg' | 'tempMin' | 'tempMax'>
}

const KEY = 'mammiri-angin'
// Setiap titik kisi dihitung satu panggilan dari jatah gratis 10.000 per hari, jadi jangan diambil terlalu sering.
const FRESH = 30 * 60_000

const gridPoints = (farm: Point): Point[] =>
  Array.from({ length: COLUMNS * ROWS }, (_, i) => ({
    x: farm.x - WIND_AREA.reach.x + (i % COLUMNS) * STEP,
    y: farm.y - WIND_AREA.reach.y + Math.floor(i / COLUMNS) * STEP,
  }))

/** Arah datang angin (derajat dari utara) dan kecepatannya ke arah gerak udara di peta. */
const motion = (speed: number, fromDeg: number): Point => {
  const angle = (fromDeg * Math.PI) / 180
  return { x: -Math.sin(angle) * speed, y: Math.cos(angle) * speed }
}

async function forecast(points: Point[], params: Record<string, string>, signal: AbortSignal) {
  const places = points.map(unproject)
  const query = new URLSearchParams({
    latitude: places.map(([lat]) => lat.toFixed(2)).join(),
    longitude: places.map(([, lng]) => lng.toFixed(2)).join(),
    current: 'wind_speed_10m,wind_direction_10m',
    wind_speed_unit: 'ms',
    timeformat: 'unixtime',
    timezone: 'Asia/Makassar',
    ...params,
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal })
  if (!response.ok) throw new Error(`Open-Meteo ${response.status}`)
  return response.json()
}

async function load(farm: Point, signal: AbortSignal): Promise<Saved> {
  const [grid, here] = await Promise.all([
    forecast(gridPoints(farm), {}, signal),
    forecast([farm], { daily: 'temperature_2m_max,temperature_2m_min', forecast_days: '1' }, signal),
  ])
  const moves = grid.map((p: typeof here) => motion(p.current.wind_speed_10m, p.current.wind_direction_10m))
  const saved: Saved = {
    fetchedAt: Date.now(),
    time: here.current.time * 1000,
    x: moves.map((m: Point) => m.x),
    y: moves.map((m: Point) => m.y),
    now: {
      speedKmh: Math.round(here.current.wind_speed_10m * 3.6),
      fromDeg: here.current.wind_direction_10m,
      tempMin: Math.round(here.daily.temperature_2m_min[0]),
      tempMax: Math.round(here.daily.temperature_2m_max[0]),
    },
  }
  if (![...saved.x, ...saved.y, ...Object.values(saved.now)].every(Number.isFinite)) throw new Error('Data angin tidak lengkap')
  return saved
}

function read(): Saved | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)!) as Saved | null
    if (saved?.x.length === COLUMNS * ROWS) return saved
  } catch {
    // Isinya rusak atau penyimpanan ditutup: dianggap belum pernah diambil.
  }
}

function toField({ time, x, y }: Saved, farm: Point): WindField {
  const [origin] = gridPoints(farm)
  return {
    time: new Date(time),
    at: (p) => {
      const column = Math.max(0, Math.min(COLUMNS - 1.001, (p.x - origin.x) / STEP))
      const row = Math.max(0, Math.min(ROWS - 1.001, (p.y - origin.y) / STEP))
      const i = Math.floor(row) * COLUMNS + Math.floor(column)
      const [right, down] = [column % 1, row % 1]
      const mix = (v: number[]) =>
        (v[i] * (1 - right) + v[i + 1] * right) * (1 - down) +
        (v[i + COLUMNS] * (1 - right) + v[i + COLUMNS + 1] * right) * down
      return { x: mix(x), y: mix(y) }
    },
  }
}

/** Angin saat ini dari Open-Meteo, diperbarui saat aplikasi dibuka lagi. `farm` harus objek yang tetap sama. */
export function useWind(farm: Point) {
  const [saved, setSaved] = useState(read)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    const leaving = new AbortController()
    let busy = false
    const refresh = async () => {
      if (busy || document.hidden || Date.now() - (read()?.fetchedAt ?? 0) < FRESH) return
      busy = true
      setFailed(false)
      try {
        const next = await load(farm, leaving.signal)
        setSaved(next)
        try {
          localStorage.setItem(KEY, JSON.stringify(next))
        } catch {
          // Penyimpanan penuh atau ditutup: anginnya tetap tampil, hanya tidak tersimpan.
        }
      } catch {
        if (!leaving.signal.aborted) setFailed(true)
      }
      busy = false
    }
    refresh()
    const timer = setInterval(refresh, FRESH)
    document.addEventListener('visibilitychange', refresh, { signal: leaving.signal })
    return () => {
      leaving.abort()
      clearInterval(timer)
    }
  }, [farm, attempt])

  const field = useMemo(() => saved && toField(saved, farm), [saved, farm])
  const now = useMemo(() => saved && { ...saved.now, time: new Date(saved.time) }, [saved])
  return { field, now, failed, retry }
}

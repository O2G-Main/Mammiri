import { type RefObject, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { center, type Point, ZOOM } from '@/lib/geo'
import { isCalm } from '@/lib/reveal'

/** Titik tengah layar dalam piksel dunia (tingkat ZOOM) dan tingkat zoom, boleh pecahan. */
export type MapView = Point & { zoom: number }
export type Size = { width: number; height: number }

/** Sejauh mana peta boleh dijauhkan dan digeser. `reach` = jarak dari kebun ke tepinya, piksel dunia. */
export type MapArea = { minZoom: number; reach: Point }

/** Sekitar kebun saja (kira-kira 7 km) supaya tidak tersesat. Lebih jauh dari ini penanda petak bertumpuk. */
export const NEAR: MapArea = { minZoom: 14.5, reach: { x: 12000, y: 12000 } }
// Lebih dekat dari ini citranya pecah.
const MAX_ZOOM = 19.5
/** Kecepatan luncur tertinggi, piksel per milidetik. Sekali geser paling jauh sekitar satu layar. */
const MAX_SPEED = 2

/** Piksel layar per piksel dunia. */
export const scaleOf = (view: MapView) => 2 ** (view.zoom - ZOOM)

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/** Zoom dengan titik `at` (dihitung dari tengah layar) tetap di tempatnya. */
function zoomAt(view: MapView, at: Point, target: number, minZoom: number): MapView {
  const zoom = clamp(target, minZoom, MAX_ZOOM)
  const shift = 1 / scaleOf(view) - 2 ** (ZOOM - zoom)
  return { x: view.x + at.x * shift, y: view.y + at.y * shift, zoom }
}

const pan = (view: MapView, dx: number, dy: number): MapView => ({
  ...view,
  x: view.x - dx / scaleOf(view),
  y: view.y - dy / scaleOf(view),
})

/** Zoom terjauh yang layarnya masih penuh terisi daerah itu. */
const farthest = ({ minZoom, reach }: MapArea, { width, height }: Size) =>
  Math.max(minZoom, ZOOM + Math.log2(Math.max(width / reach.x, height / reach.y) / 2))

/** Tepi layar ditahan di dalam daerah di sekitar `home`. */
function hold(view: MapView, home: Point, area: MapArea, size: Size): MapView {
  const zoom = Math.max(view.zoom, farthest(area, size))
  const scale = scaleOf({ ...view, zoom })
  const [roomX, roomY] = [area.reach.x - size.width / 2 / scale, area.reach.y - size.height / 2 / scale]
  return { x: clamp(view.x, home.x - roomX, home.x + roomX), y: clamp(view.y, home.y - roomY, home.y + roomY), zoom }
}

/** Tampilan yang memuat semua titik di tengah `box`, bagian layar yang tidak tertutup apa-apa. */
function fit(points: Point[], screen: DOMRect, box: DOMRect, minZoom: number): MapView {
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)]
  const [left, right, top, low] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const room = Math.min((box.width * 0.8) / (right - left), (Math.max(box.height, 80) * 0.86) / (low - top))
  const zoom = clamp(ZOOM + Math.log2(room), minZoom, 18)
  const middle = {
    x: box.left + box.width / 2 - screen.left - screen.width / 2,
    y: box.top + box.height / 2 - screen.top - screen.height / 2,
  }
  return pan({ x: (left + right) / 2, y: (top + low) / 2, zoom }, middle.x, middle.y)
}

/** Satu jari yang sedang menggambar. `moved` = sudah bergeser dari tempat awalnya. */
export type Hold = {
  move: (to: Point, moved: boolean) => void
  end: (to: Point, moved: boolean) => void
  cancel: () => void
}

/** Peta yang bisa digeser dan dizoom di elemen `ref`, awalnya memuat semua `points`. */
export function useMapView({
  ref,
  windowRef,
  area,
  points,
  target,
  onTap,
  onHold,
}: {
  ref: RefObject<HTMLElement | null>
  /** Bagian layar yang tidak tertutup bar dan kartu. */
  windowRef: RefObject<HTMLElement | null>
  area: MapArea
  points: Point[]
  /** Setiap objek baru membuat peta meluncur sampai memuat titik-titiknya. */
  target: { points: Point[] }
  /** Ketukan di titik dunia ini. `scale` = piksel layar per piksel dunia. */
  onTap: (at: Point, scale: number) => void
  /** Jari pertama menyentuh titik dunia ini. Kalau ada hasilnya, jari itu menggambar dan petanya diam. */
  onHold: (at: Point, scale: number) => Hold | undefined
}) {
  const [size, setSize] = useState<Size>()
  const [view, setView] = useState<MapView>()
  const show = useRef<(points: Point[]) => void>(undefined)
  const outside = useRef<() => boolean>(undefined)
  const tap = useEffectEvent(onTap)
  const touch = useEffectEvent(onHold)
  const allowed = useEffectEvent(() => area)

  useLayoutEffect(() => {
    const element = ref.current!
    const home = center(points)
    let live: MapView
    let frame = 0
    // Yang harus tetap terlihat saat ukuran layar berubah. Kosong setelah peta digeser sendiri.
    let framed: Point[] | undefined = points
    const screen = () => ({ width: element.clientWidth, height: element.clientHeight })
    const minZoom = () => farthest(allowed(), screen())
    const within = (next: MapView) => hold(next, home, allowed(), screen())
    const goal = (next: Point[]) =>
      within(fit(next, element.getBoundingClientRect(), windowRef.current!.getBoundingClientRect(), minZoom()))
    const put = (next: MapView) => {
      live = next
      // Paling banyak satu gambar ulang per frame, walau jari mengirim lebih sering.
      frame ||= requestAnimationFrame(() => {
        frame = 0
        setView(live)
      })
    }
    let measured: Size | undefined
    const measure = () => {
      const now = screen()
      // Hanya jendelanya yang berubah, misalnya panel petak dibuka: petaknya meluncur ke tengah jendela yang baru.
      if (framed && measured?.width === now.width && measured.height === now.height) return show.current!(framed)
      measured = now
      setSize(now)
      live = framed ? goal(framed) : within(live)
      setView(live)
    }
    const { run, release } = listen(element, {
      read: () => live,
      minZoom,
      write: (next) => {
        framed = undefined
        put(within(next))
      },
      tap: (at) => tap(pan(live, -at.x, -at.y), scaleOf(live)),
      hold: (at) => {
        const world = (p: Point) => pan(live, -p.x, -p.y)
        const held = touch(world(at), scaleOf(live))
        if (!held) return
        // Selama menggambar petanya tidak meluncur sendiri.
        framed = undefined
        return { ...held, move: (to, moved) => held.move(world(to), moved), end: (to, moved) => held.end(world(to), moved) }
      },
    })
    outside.current = () => {
      const held = within(live)
      return held.zoom !== live.zoom || held.x !== live.x || held.y !== live.y
    }
    show.current = (next) => {
      framed = next
      const [from, to] = [live, goal(next)]
      if (from.zoom === to.zoom && from.x === to.x && from.y === to.y) return
      if (isCalm()) return put(to)
      const duration = 700 + Math.abs(to.zoom - from.zoom) * 90
      let time = 0
      run((elapsed) => {
        time = Math.min(1, time + elapsed / duration)
        const t = time < 0.5 ? 4 * time ** 3 : 1 - (2 - 2 * time) ** 3 / 2
        const mix = (a: number, b: number) => a + (b - a) * t
        const zoom = mix(from.zoom, to.zoom)
        // Bergeser seirama dengan perubahan skalanya, jadi zoom jauh berpusat di satu titik dan kebunnya tidak terlempar.
        const [start, end] = [2 ** -from.zoom, 2 ** -to.zoom]
        const share = Math.abs(to.zoom - from.zoom) < 0.01 ? t : (2 ** -zoom - start) / (end - start)
        put({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, zoom })
        return time < 1
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(windowRef.current!)
    return () => {
      observer.disconnect()
      release()
      cancelAnimationFrame(frame)
    }
  }, [ref, windowRef, points])

  const shown = useRef(target)
  useLayoutEffect(() => {
    // Saat halaman dibuka semua petak yang ditampilkan, jadi target pertama dilewati.
    if (shown.current === target) return
    shown.current = target
    show.current!(target.points)
  }, [target])

  const back = useEffectEvent(() => show.current!(target.points))
  useLayoutEffect(() => {
    // Daerahnya menyempit saat ganti mode: kembali ke petak hanya kalau petanya sedang di luar daerah yang baru.
    if (outside.current!()) back()
  }, [area])

  return { size, view }
}

/** Geser satu jari, cubit dua jari, ketuk, ketuk dua kali, roda mouse, dan keyboard. */
function listen(
  element: HTMLElement,
  {
    read,
    minZoom,
    write,
    tap: onTap,
    hold: onHold,
  }: {
    read: () => MapView
    minZoom: () => number
    write: (view: MapView) => void
    /** Dihitung dari tengah layar. */
    tap: (at: Point) => void
    hold: (at: Point) => Hold | undefined
  },
) {
  const listeners = new AbortController()
  const { signal } = listeners
  const fingers = new Map<number, Point>()
  let grab = { x: 0, y: 0, spread: 0 }
  let speed = { x: 0, y: 0 }
  let moved = 0
  let movedAt = 0
  let lastTap = { x: 0, y: 0, time: -Infinity }
  let frame = 0
  let held: Hold | undefined

  const fromMiddle = (p: Point): Point => {
    const box = element.getBoundingClientRect()
    return { x: p.x - box.left - box.width / 2, y: p.y - box.top - box.height / 2 }
  }
  const grip = () => {
    const [a, b] = fingers.values()
    return { ...center([...fingers.values()]), spread: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  }
  /** Panggil `step` tiap frame dengan milidetik sejak frame sebelumnya, sampai hasilnya `false`. */
  const run = (step: (elapsed: number) => boolean) => {
    cancelAnimationFrame(frame)
    let last = performance.now()
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - last)
      last = now
      if (step(elapsed)) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  const glideZoom = (at: Point, by: number) => {
    const from = read().zoom
    if (isCalm()) return write(zoomAt(read(), at, from + by, minZoom()))
    let time = 0
    run((elapsed) => {
      time = Math.min(1, time + elapsed / 280)
      write(zoomAt(read(), at, from + by * (1 - (1 - time) ** 3), minZoom()))
      return time < 1
    })
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    cancelAnimationFrame(frame)
    element.setPointerCapture(e.pointerId)
    // Jari kedua datang: batal menggambar, petanya digeser atau dicubit.
    held?.cancel()
    held = undefined
    if (!fingers.size) {
      moved = 0
      held = onHold(fromMiddle({ x: e.clientX, y: e.clientY }))
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    speed = { x: 0, y: 0 }
    movedAt = e.timeStamp
    grab = grip()
  }

  const move = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const next = grip()
    const [dx, dy] = [next.x - grab.x, next.y - grab.y]
    if (held) {
      moved += Math.hypot(dx, dy)
      grab = next
      return held.move(fromMiddle(next), moved >= 8)
    }
    let view = pan(read(), dx, dy)
    if (next.spread && grab.spread)
      view = zoomAt(view, fromMiddle(next), view.zoom + Math.log2(next.spread / grab.spread), minZoom())
    write(view)

    const elapsed = Math.max(1, e.timeStamp - movedAt)
    speed = { x: speed.x * 0.4 + (dx / elapsed) * 0.6, y: speed.y * 0.4 + (dy / elapsed) * 0.6 }
    moved += Math.hypot(dx, dy) + Math.abs(next.spread - grab.spread)
    movedAt = e.timeStamp
    grab = next
  }

  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return
    if (held) {
      if (e.type === 'pointercancel') held.cancel()
      else held.end(fromMiddle({ x: e.clientX, y: e.clientY }), moved >= 8)
      held = undefined
      return
    }
    if (fingers.size) {
      // Satu jari diangkat setelah mencubit: lanjut menggeser dengan jari yang tersisa, tanpa meloncat.
      grab = grip()
      speed = { x: 0, y: 0 }
      return
    }
    if (e.type === 'pointercancel') return
    if (moved < 8) {
      const tap = { x: e.clientX, y: e.clientY, time: e.timeStamp }
      const double = tap.time - lastTap.time < 300 && Math.hypot(tap.x - lastTap.x, tap.y - lastTap.y) < 30
      lastTap = double ? { ...tap, time: -Infinity } : tap
      if (double) glideZoom(fromMiddle(tap), 1)
      else onTap(fromMiddle(tap))
      return
    }
    // Meluncur pelan setelah dilepas, kecuali jarinya sudah berhenti dulu.
    if (isCalm() || e.timeStamp - movedAt > 60) return
    const brake = Math.min(1, MAX_SPEED / Math.hypot(speed.x, speed.y))
    speed = { x: speed.x * brake, y: speed.y * brake }
    run((elapsed) => {
      write(pan(read(), speed.x * elapsed, speed.y * elapsed))
      const slow = Math.exp(-elapsed / 280)
      speed = { x: speed.x * slow, y: speed.y * slow }
      return Math.hypot(speed.x, speed.y) > 0.02
    })
  }

  const wheel = (e: WheelEvent) => {
    e.preventDefault()
    cancelAnimationFrame(frame)
    // Cubitan di touchpad laptop datang sebagai roda dengan ctrl, angkanya jauh lebih kecil.
    const target = read().zoom - e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)
    write(zoomAt(read(), fromMiddle({ x: e.clientX, y: e.clientY }), target, minZoom()))
  }

  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const step = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]
    if (step) write(pan(read(), step[0], step[1]))
    else if (e.key === '+' || e.key === '=') glideZoom({ x: 0, y: 0 }, 1)
    else if (e.key === '-') glideZoom({ x: 0, y: 0 }, -1)
    // Tanpa jari: menaruh titik di tengah layar.
    else if (e.key === 'Enter') onHold({ x: 0, y: 0 })?.end({ x: 0, y: 0 }, false)
    else return
    e.preventDefault()
  }

  element.addEventListener('pointerdown', down, { signal })
  element.addEventListener('pointermove', move, { signal })
  element.addEventListener('pointerup', up, { signal })
  element.addEventListener('pointercancel', up, { signal })
  element.addEventListener('wheel', wheel, { signal, passive: false })
  element.addEventListener('keydown', key, { signal })
  return {
    run,
    release: () => {
      listeners.abort()
      cancelAnimationFrame(frame)
    },
  }
}

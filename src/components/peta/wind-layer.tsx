import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { type MapView, scaleOf, type Size } from '@/lib/map-view'
import { isCalm } from '@/lib/reveal'
import { type WindField, windColor } from '@/lib/wind'
import { createFlow } from '@/lib/wind-flow'

/** Warna kecepatan angin dan garis-garis putih yang hanyut searah angin, di atas citra. */
export function WindLayer({ field, view, size }: { field: WindField; view: MapView; size: Size }) {
  return (
    <>
      <SpeedColors field={field} view={view} size={size} />
      <WindLines field={field} view={view} size={size} />
    </>
  )
}

/** Satu piksel canvas mewakili sekian piksel layar. Peralihan warnanya dihaluskan browser saat diperbesar. */
const COARSE = 8

function SpeedColors({ field, view, size }: { field: WindField; view: MapView; size: Size }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [width, height] = [Math.ceil(size.width / COARSE), Math.ceil(size.height / COARSE)]

  useLayoutEffect(() => {
    const context = ref.current!.getContext('2d')!
    const image = context.createImageData(width, height)
    const scale = scaleOf(view)
    for (let i = 0; i < width * height; i++) {
      const wind = field.at({
        x: view.x + (((i % width) + 0.5) * COARSE - size.width / 2) / scale,
        y: view.y + ((Math.floor(i / width) + 0.5) * COARSE - size.height / 2) / scale,
      })
      image.data.set([...windColor(Math.hypot(wind.x, wind.y) * 3.6), 255], i * 4)
    }
    context.putImageData(image, 0, 0)
  }, [field, view, size, width, height])

  // Makin dekat ke kebun makin tipis, supaya petaknya tetap kelihatan.
  const opacity = Math.max(0.25, Math.min(0.78, 0.78 - (view.zoom - 10) * 0.07))
  return (
    <canvas
      ref={ref}
      aria-hidden
      width={width}
      height={height}
      className="absolute top-0 left-0"
      style={{ width: width * COARSE, height: height * COARSE, opacity }}
    />
  )
}

function WindLines({ field, view, size }: { field: WindField; view: MapView; size: Size }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [flow] = useState(createFlow)
  const density = Math.min(2, devicePixelRatio)

  const advance = useEffectEvent((elapsed: number) => {
    flow.step(elapsed, field, view, size)
    flow.draw(ref.current!, view, size)
  })
  useEffect(() => {
    if (isCalm()) return
    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      // Setelah tertahan lama, misalnya aplikasi ditinggal, garisnya tidak meloncat.
      advance(Math.max(0, Math.min(50, now - last)))
      last = now
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  useLayoutEffect(() => {
    if (!isCalm()) return
    // Gerakan dikurangi: garis arahnya tetap ada, hanya diam.
    const still = createFlow()
    for (let i = 0; i < 14; i++) still.step(80, field, view, size)
    still.draw(ref.current!, view, size)
  }, [field, view, size])

  return (
    <canvas
      ref={ref}
      aria-hidden
      width={Math.round(size.width * density)}
      height={Math.round(size.height * density)}
      className="absolute inset-0 size-full"
    />
  )
}

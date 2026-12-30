// Diringkas dari github.com/deepraj21/opaline (MIT, lihat LICENSE-opaline).
import type { GlassMap } from '@/lib/glass-refraction'

/** Tepi kaca memecah warna sedikit: merah, hijau, dan biru digeser dengan jarak berbeda. */
const DISPERSION = 0.12
const CHANNELS = [
  { name: 'r', shift: 1, values: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'g', shift: 1 - DISPERSION, values: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'b', shift: 1 - DISPERSION * 2, values: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' },
]

/** Filter SVG yang membiaskan latar mengikuti `map`. Dipakai lewat backdrop-filter: url(#id). */
export function GlassFilter({
  id,
  map,
  width,
  height,
  blur,
  saturation,
  specular,
}: {
  id: string
  map: GlassMap
  width: number
  height: number
  blur: number
  saturation: number
  /** Kuat kilau tepi, 0-1. */
  specular: number
}) {
  const area = { x: '0', y: '0', width, height }
  return (
    <filter id={id} {...area} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
      <feImage href={map.url} {...area} preserveAspectRatio="none" result="map" />
      {CHANNELS.flatMap(({ name, shift, values }) => [
        <feDisplacementMap
          key={name}
          in="blur"
          in2="map"
          scale={map.scale * shift}
          xChannelSelector="R"
          yChannelSelector="G"
          result={`d${name}`}
        />,
        <feColorMatrix key={`${name}-only`} in={`d${name}`} type="matrix" values={values} result={name} />,
      ])}
      <feBlend in="r" in2="g" mode="screen" result="rg" />
      <feBlend in="rg" in2="b" mode="screen" result="refracted" />
      <feColorMatrix in="refracted" type="saturate" values={String(saturation)} result="saturated" />
      {map.specular && (
        <>
          <feImage href={map.specular} {...area} preserveAspectRatio="none" result="specularMap" />
          <feComponentTransfer in="specularMap" result="specular">
            <feFuncA type="linear" slope={specular} />
          </feComponentTransfer>
          <feComposite in="specular" in2="saturated" operator="over" />
        </>
      )}
    </filter>
  )
}

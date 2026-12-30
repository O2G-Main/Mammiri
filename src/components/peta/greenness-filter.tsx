// Dari tanah terbuka ke daun rimbun. Sama dengan .greenness-scale di styles/farm-map.css.
const RAMP = { r: '0.55 0.86 0.93 0.5 0.06', g: '0.13 0.42 0.8 0.76 0.45', b: '0.08 0.14 0.32 0.2 0.16' }

/**
 * Filter SVG `#greenness`: mewarnai citra menurut seberapa hijau tiap titiknya dibanding merah dan biru.
 * ponytail: perkiraan dari foto berwarna yang tanggalnya bukan hari ini, bukan NDVI. Ganti dengan
 * NDVI Sentinel-2 kalau kondisi tanaman terbaru dibutuhkan.
 */
export function GreennessFilter() {
  const index = '-3.02 4.2 -1.18 0 0.4 '
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="greenness" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
        <feColorMatrix values={`${index.repeat(3)}0 0 0 1 0`} />
        <feComponentTransfer result="ramp">
          <feFuncR type="table" tableValues={RAMP.r} />
          <feFuncG type="table" tableValues={RAMP.g} />
          <feFuncB type="table" tableValues={RAMP.b} />
        </feComponentTransfer>
        {/* Sedikit citra asli dicampurkan, jadi pohon dan pematang tetap terlihat. */}
        <feComposite in="ramp" in2="SourceGraphic" operator="arithmetic" k1="0.6" k2="0.36" k3="0.05" />
      </filter>
    </svg>
  )
}

/** Panah menunjuk ke mana angin bertiup. Arahnya sudah ditulis sebagai teks, jadi gambar ini hiasan. */
export function Compass({ fromDeg }: { fromDeg: number }) {
  return (
    <svg viewBox="0 0 80 80" width={76} height={76} aria-hidden>
      <circle cx="40" cy="40" r="39" fill="rgb(0 0 0 / 16%)" stroke="rgb(255 255 255 / 22%)" />
      {Array.from({ length: 24 }, (_, i) =>
        i % 6 ? (
          <path
            key={i}
            d="M40 5V8"
            stroke="white"
            strokeOpacity={0.4}
            strokeLinecap="round"
            transform={`rotate(${i * 15} 40 40)`}
          />
        ) : null,
      )}
      <g fill="white" fontSize="10" fontWeight="600" textAnchor="middle">
        <text x="40" y="13.5">U</text>
        <text x="70" y="43.6">T</text>
        <text x="40" y="73.5">S</text>
        <text x="10" y="43.6">B</text>
      </g>
      <g transform={`rotate(${fromDeg + 180} 40 40)`}>
        <g className="compass-in">
          <path d="M40 58V34" stroke="#a5dc5f" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 21L47.5 36L40 32.5L32.5 36Z" fill="#a5dc5f" stroke="#a5dc5f" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  )
}

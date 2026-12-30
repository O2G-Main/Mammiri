export type MapLayer = {
  name: string
  detail: string
  /** Pengolah warna citra satelitnya. */
  filter?: string
  /** Garis jalan digambar di atas citra. */
  roads?: boolean
  /** Warna kecepatan dan garis angin saat ini digambar di atas citra, dan petanya bisa mundur sejauh datanya. */
  wind?: boolean
  /** Arti warna dari ujung ke ujung, kalau warnanya bukan warna asli. */
  legend?: { from: string; to: string }
  /** Syarat lisensi: sumbernya harus disebut di aplikasi. Tampil di bawah pilihan tampilan peta. */
  credit: string
}

const IMAGERY = 'Citra: Esri, Vantor, Earthstar Geographics, GIS User Community'

export const mapLayers: MapLayer[] = [
  { name: 'Satelit', detail: 'Foto udara kebun', credit: IMAGERY },
  {
    name: 'Angin',
    detail: 'Arah dan kecepatan saat ini',
    filter: 'saturate(0.45) brightness(0.9)',
    wind: true,
    // Lisensi CC BY 4.0: Open-Meteo wajib disebut.
    credit: `${IMAGERY}. Nama tempat: HERE, Garmin, © OpenStreetMap contributors. Angin: Open-Meteo.com (CC BY 4.0)`,
  },
  {
    name: 'Kehijauan',
    detail: 'Perkiraan dari warna citra',
    // Didefinisikan di components/peta/greenness-filter.
    filter: 'url(#greenness)',
    legend: { from: 'Tanah terbuka', to: 'Rimbun' },
    credit: IMAGERY,
  },
  {
    name: 'Jalan',
    detail: 'Jalan di sekitar kebun',
    filter: 'saturate(0.35) brightness(0.55)',
    roads: true,
    credit: `${IMAGERY}. Jalan: HERE, Garmin, © OpenStreetMap contributors`,
  },
]

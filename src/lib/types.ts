import type { Polygon } from '@/lib/geo'

export type Risk = 'tinggi' | 'sedang' | 'rendah'

/** Satu kebun tetangga, dilihat dari satu petak. Tetangga yang dekat dengan dua petak tercatat di keduanya. */
export type Neighbor = {
  /** Unik dalam satu petak, misalnya "Tetangga barat laut". */
  name: string
  planting: Date
  /** Tanggal tanamnya sudah ditanyakan. Tanpa ini tanggalnya masih perkiraan. */
  confirmed?: boolean
  flowering: Date
  /** Porsi waktu (0-1) angin datang dari arahnya selama ia berbunga: aturan.porsi_angin_searah. */
  windShare: number
  outline: Polygon
}

export type Field = {
  name: string
  /** Kelas dari aturan.nilai_risiko, diambil dari tetangga yang paling berisiko. */
  risk: Risk
  planting: Date
  flowering: Date
  outline: Polygon
  /** Minimal satu. */
  neighbors: Neighbor[]
}

export type WindReport = {
  location: string
  time: Date
  speedKmh: number
  /** Arah DATANG angin, derajat dari utara searah jarum jam (sama dengan kolom wd BMKG). */
  fromDeg: number
  tempMin: number
  tempMax: number
  flowering: Date
  /** Arah kebun tetangga yang perlu diawasi, derajat dari utara. */
  watchDeg: number
}

export type HistoryEntry = { date: Date; plot: string; event: string; risk?: Risk }

/** Tanpa `risk` berarti kabar perubahan ramalan bunga. */
export type Notice = { date: Date; title: string; detail: string; risk?: Risk; unread: boolean }

export type User = { name: string; photo: string }

/** Nama petak yang tindakannya sudah dikerjakan, beserta waktunya. */
export type Done = Record<string, Date>

/** Keputusan petani untuk satu petak, dasar keputusannya saat itu, dan hasilnya setelah panen. */
export type Decision = {
  plot: string
  date: Date
  choice: string
  reason: string
  /** `plantings` = tanggal tanam petaknya, lalu semua tetangganya. */
  basis: { risk: Risk; plantings: Date[] }
  result?: { date: Date; mixed: boolean }
}

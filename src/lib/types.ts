import type { Polygon } from '@/lib/geo'

export type Risk = 'tinggi' | 'sedang' | 'rendah'

export type Field = {
  name: string
  /** Kelas dari aturan.nilai_risiko. */
  risk: Risk
  planting: Date
  neighborPlanting: Date
  flowering: Date
  neighborFlowering: Date
  /** Porsi waktu (0-1) angin datang dari arah tetangga selama tetangga berbunga: aturan.porsi_angin_searah. */
  windShare: number
  outline: Polygon
  neighborOutline: Polygon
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

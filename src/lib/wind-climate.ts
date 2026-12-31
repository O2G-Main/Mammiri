import type { Point } from '@/lib/geo'

/**
 * Porsi waktu (persen) angin datang dari tiap arah, mulai utara searah jarum jam per 22,5 derajat. Satu baris per bulan.
 * Dihitung dengan aturan.porsi_angin_searah dari NASA POWER di Moncongloe: jam 09.00-15.00, Januari 2022 - November 2026.
 * ponytail: rata-rata sebulan, hanya untuk sekitar Moncongloe. Hitung per minggu berbunga di server nanti.
 */
const SHARES = [
  [14, 1, 0, 0, 0, 0, 0, 1, 1, 2, 6, 29, 85, 97, 93, 70],
  [14, 1, 0, 0, 0, 0, 0, 0, 1, 2, 9, 36, 85, 97, 90, 64],
  [15, 2, 1, 2, 3, 3, 3, 4, 5, 8, 17, 42, 78, 87, 79, 52],
  [8, 5, 6, 12, 17, 19, 21, 17, 21, 26, 34, 48, 55, 49, 39, 22],
  [7, 7, 10, 26, 44, 54, 58, 49, 34, 24, 20, 17, 16, 15, 11, 9],
  [2, 3, 6, 27, 55, 70, 79, 64, 37, 23, 13, 8, 6, 5, 3, 2],
  [1, 1, 2, 20, 53, 75, 87, 73, 43, 21, 10, 6, 4, 2, 1, 1],
  [0, 0, 1, 18, 59, 79, 86, 75, 38, 19, 13, 7, 4, 2, 0, 0],
  [1, 0, 2, 17, 43, 62, 71, 66, 45, 31, 24, 16, 11, 7, 4, 2],
  [4, 3, 4, 9, 23, 33, 43, 47, 44, 41, 37, 37, 29, 22, 16, 7],
  [6, 4, 4, 8, 11, 14, 16, 16, 20, 26, 37, 55, 63, 56, 42, 21],
  [8, 0, 0, 0, 0, 1, 3, 4, 9, 12, 20, 43, 83, 87, 77, 54],
]

/** Arah dari satu titik ke titik lain di peta, derajat dari utara searah jarum jam. */
export const bearing = (from: Point, to: Point) =>
  ((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI + 360) % 360

/** Porsi waktu (0-1) angin datang dari arah `deg` pada bulan `date`. */
export const windShareFrom = (deg: number, date: Date) => SHARES[date.getMonth()][Math.round(deg / 22.5) % 16] / 100

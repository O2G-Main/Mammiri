import { addDays, daysBetween } from '@/lib/dates'
import { relate } from '@/lib/geo'
import type { Field, Neighbor, Risk } from '@/lib/types'
import { capital } from '@/lib/utils'

export const riskColor: Record<Risk, string> = {
  tinggi: 'var(--risk-high)',
  sedang: 'var(--risk-medium)',
  rendah: 'var(--risk-low)',
}

/** Untuk tulisan dan batang di atas kaca gelap. */
export const riskLight: Record<Risk, string> = {
  tinggi: 'var(--risk-high-light)',
  sedang: 'var(--risk-medium-light)',
  rendah: 'var(--risk-low-light)',
}

/** Nama tetangga di tempat yang memuat semua petak: "Tetangga barat laut Petak Utara". */
export const neighborName = (field: Field, neighbor: Neighbor) => `${neighbor.name} ${field.name}`

/** "Tetangga barat laut" jadi "Barat laut", untuk tempat yang sempit. */
export const neighborSide = ({ name }: Neighbor) => capital(name.replace('Tetangga ', ''))

/** "Petak Utara" jadi "Utara", untuk tempat yang sempit. */
export const shortName = (plot: string) => plot.replace('Petak ', '')

/**
 * Syarat isolasi kebun benih: jarak ke jagung lain, atau beda tanam 3 minggu (petunjuk teknis Kementan, proposal [6]).
 * Jaraknya sama dengan JARAK_ISOLASI di TKT 3/Model/aturan.py, yang belum menilai beda tanamnya.
 */
export const ISOLATION = { meters: 300, days: 21 }
export const isIsolated = (meters: number, plantingDays: number) =>
  meters >= ISOLATION.meters || plantingDays >= ISOLATION.days

/** Satu petak terhadap satu tetangga yang berjarak `meters`: selisih harinya, syarat isolasinya, dan kelasnya. */
export function judge(field: Pick<Field, 'planting' | 'flowering'>, neighbor: Neighbor, meters: number) {
  const plantingDays = Math.abs(daysBetween(field.planting, neighbor.planting))
  const days = Math.abs(daysBetween(field.flowering, neighbor.flowering))
  return { neighbor, meters, days, plantingDays, isolated: isIsolated(meters, plantingDays), risk: riskOf(days, meters) }
}
type Judged = ReturnType<typeof judge>

const order: Risk[] = ['tinggi', 'sedang', 'rendah']
/** Paling mendesak di atas. Sama dengan aturan.kunci_prioritas: kelas dulu, lalu porsi angin dari arah tetangga. */
export const byUrgency = (a: Judged, b: Judged) =>
  order.indexOf(a.risk) - order.indexOf(b.risk) || b.neighbor.windShare - a.neighbor.windShare

/** Petak terhadap semua tetangganya beserta letaknya. Yang pertama paling mendesak dan menentukan kelas petaknya. */
export const compare = (field: Field) =>
  field.neighbors
    .map((neighbor) => {
      const place = relate(field.outline, neighbor.outline)
      return { ...judge(field, neighbor, place.meters), place }
    })
    .sort(byUrgency)
export type Pair = ReturnType<typeof compare>[number]

export const sortByUrgency = (fields: Field[]) =>
  fields
    .map((field) => ({ field, worst: compare(field)[0] }))
    .sort((a, b) => byUrgency(a.worst, b.worst))
    .map(({ field }) => field)

/** Petak yang dibuka lebih dulu: yang diminta, kalau tidak ada yang berisiko tinggi. */
export const pickField = (fields: Field[], name?: string) =>
  fields.find((f) => f.name === name) ?? fields.find((f) => f.risk === 'tinggi') ?? fields[0]

/** Seberapa sering angin datang dari arah tetangga. Batasnya PORSI_SEARAH dan PORSI_JARANG di TKT 3/Model/aturan.py. */
export const windFrequency = (percent: number) => (percent >= 50 ? 'sering' : percent <= 10 ? 'jarang' : 'kadang')

// Batas kelas dari TKT 3/Model/aturan.py (JARAK_TINGGI, JARAK_SEDANG, bobot_sinkron).
export const distanceRisk = (meters: number): Risk => (meters <= 90 ? 'tinggi' : meters <= 276 ? 'sedang' : 'rendah')
export const syncRisk = (days: number): Risk => (days <= 3 ? 'tinggi' : days <= 7 ? 'sedang' : 'rendah')
/** Kelas terhadap satu tetangga = yang lebih rendah dari keduanya. */
export const riskOf = (days: number, meters: number): Risk =>
  order[Math.max(order.indexOf(syncRisk(days)), order.indexOf(distanceRisk(meters)))]

/**
 * Petak dengan tanggal tanam satu tetangga yang sudah dipastikan. Ramalan bunga tetangga itu bergeser sebanyak itu juga.
 * ponytail: suhunya dianggap sama dan windShare tetap untuk minggu berbunga yang lama. Hitung ulang di server nanti.
 */
export function confirmNeighbor(field: Field, name: string, planting: Date): Field {
  const neighbors = field.neighbors.map((n) =>
    n.name === name
      ? { ...n, planting, flowering: addDays(n.flowering, daysBetween(n.planting, planting)), confirmed: true }
      : n,
  )
  return judged({ ...field, neighbors })
}

/** Petak dengan tanggal tanam baru. Ramalan bunganya bergeser sebanyak itu juga. */
export const movePlanting = (field: Field, planting: Date): Field =>
  judged({ ...field, planting, flowering: addDays(field.flowering, daysBetween(field.planting, planting)) })

const judged = (field: Field): Field => ({ ...field, risk: compare(field)[0].risk })

/** Diringkas dari TINDAKAN di TKT 3/Model/aturan.py, dengan bahasa petani. Geser tanam hanya kalau belum ditanam. */
export function actionFor(field: Field) {
  const action = {
    tinggi: `Periksa petak dan tetangga, lalu pilih ${
      field.planting > new Date() ? 'geser tanam, ' : ''
    }cabut bunga jantan atau pisahkan panen.`,
    sedang: 'Siapkan cabut bunga jantan jelang berbunga.',
    rendah: 'Lanjutkan pemantauan rutin.',
  }[field.risk]
  return compare(field).some((pair) => pair.meters < ISOLATION.meters) ? `${action} Tanya pengawas benih soal jaraknya.` : action
}

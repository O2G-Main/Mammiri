import { daysBetween } from '@/lib/dates'
import { relate } from '@/lib/geo'
import type { Field, Risk } from '@/lib/types'

export const riskColor: Record<Risk, string> = {
  tinggi: 'var(--risk-high)',
  sedang: 'var(--risk-medium)',
  rendah: 'var(--risk-low)',
}

export const neighborName = (field: Field) => `Tetangga ${field.name}`

/** "Petak Utara" jadi "Utara", untuk tempat yang sempit. */
export const shortName = (plot: string) => plot.replace('Petak ', '')

/** Letak petak terhadap kebun tetangganya, ditambah selisih hari berbunga keduanya. */
export const compare = (field: Field) => ({
  ...relate(field.outline, field.neighborOutline),
  days: Math.abs(daysBetween(field.flowering, field.neighborFlowering)),
})

/** Petak yang dibuka lebih dulu: yang diminta, kalau tidak ada yang berisiko tinggi. */
export const pickField = (fields: Field[], name?: string) =>
  fields.find((f) => f.name === name) ?? fields.find((f) => f.risk === 'tinggi') ?? fields[0]

const order: Risk[] = ['tinggi', 'sedang', 'rendah']
/** Paling mendesak di atas. Sama dengan aturan.kunci_prioritas: kelas dulu, lalu porsi angin dari arah tetangga. */
export const byUrgency = (a: Field, b: Field) =>
  order.indexOf(a.risk) - order.indexOf(b.risk) || b.windShare - a.windShare

// Batas kelas dari TKT 3/Model/aturan.py (JARAK_TINGGI, JARAK_SEDANG, bobot_sinkron).
// Kelas petak = yang lebih rendah dari keduanya.
export const distanceRisk = (meters: number): Risk => (meters <= 90 ? 'tinggi' : meters <= 276 ? 'sedang' : 'rendah')
export const syncRisk = (days: number): Risk => (days <= 3 ? 'tinggi' : days <= 7 ? 'sedang' : 'rendah')

/** Diringkas dari TINDAKAN di TKT 3/Model/aturan.py, dengan bahasa petani. Geser tanam hanya kalau belum ditanam. */
export const actionFor = ({ risk, planting }: Field) =>
  ({
    tinggi: `Periksa petak dan tetangga, lalu pilih ${
      planting > new Date() ? 'geser tanam, ' : ''
    }cabut bunga jantan atau pisahkan panen.`,
    sedang: 'Siapkan cabut bunga jantan jelang berbunga.',
    rendah: 'Lanjutkan pemantauan rutin.',
  })[risk]

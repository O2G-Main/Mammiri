import { shortDate } from '@/lib/dates'
import type { PlantingOption } from '@/lib/planting-options'
import type { Decision, Field } from '@/lib/types'

/** Pilihan yang bisa dicatat. Petak yang belum ditanam memilih tanggal tanam, yang sudah ditanam memilih penanganannya. */
export const choicesFor = (field: Field, option: PlantingOption, today: Date): { choice: string; planting?: Date }[] =>
  field.planting > today
    ? [{ choice: `Tanam ${shortDate(option.planting)}`, planting: option.planting }]
    : [{ choice: 'Cabut bunga jantan' }, { choice: 'Pisahkan panen' }, { choice: 'Pantau dulu' }]

export const reasons = ['Supaya tidak tercampur', 'Saran pengawas benih', 'Musim dan air', 'Tenaga dan biaya']

/** Keadaan yang jadi dasar sebuah keputusan. */
export const basisOf = ({ risk, planting, neighbors }: Field): Decision['basis'] => ({
  risk,
  plantings: [planting, ...neighbors.map((n) => n.planting)],
})

/** Tanggal yang jadi dasar keputusannya sudah berubah, jadi keputusannya perlu dilihat lagi. */
export const needsReview = ({ basis, result }: Decision, field: Field) => !result && `${basis.plantings}` !== `${basisOf(field).plantings}`

/** Dugaan aplikasi dibanding hasil panennya. */
export function verdictOf({ basis: { risk }, result }: Pick<Decision, 'basis' | 'result'>) {
  if (!result) return 'dugaan'
  if (result.mixed) return risk === 'rendah' ? 'meleset' : 'sesuai'
  return risk === 'rendah' ? 'sesuai' : 'lebih baik'
}

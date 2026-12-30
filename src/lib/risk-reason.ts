import { compassName } from '@/lib/compass'
import { shortDate } from '@/lib/dates'
import { compare, distanceRisk, syncRisk } from '@/lib/fields'
import type { Field, Risk } from '@/lib/types'

export type Factor = 'petak' | 'jarak' | 'bunga' | 'tanam' | 'suhu' | 'angin'

const near: Record<Risk, string> = { tinggi: 'dekat', sedang: 'agak dekat', rendah: 'jauh' }
const together: Record<Risk, string> = {
  tinggi: 'berbunga hampir bersamaan',
  sedang: 'waktu berbunganya berdekatan',
  rendah: 'waktu berbunganya berjauhan',
}
const outcome: Record<Risk, string> = {
  tinggi: 'Serbuk sari tetangga bisa sampai saat petakmu berbunga.',
  sedang: 'Serbuk sari tetangga masih mungkin sampai ke petakmu.',
  rendah: 'Karena itu risikonya rendah.',
}
const syncRule: Record<Risk, string> = {
  tinggi: 'Selisih sampai 3 hari termasuk risiko tinggi.',
  sedang: 'Selisih 4-7 hari termasuk risiko sedang.',
  rendah: 'Selisih lebih dari 7 hari termasuk risiko rendah.',
}

/** Nilai dan penjelasan tiap faktor di balik kelas risiko satu petak. */
export function explainRisk(field: Field, tempMin: number, tempMax: number): Record<Factor, { value: string; reason: string }> {
  const { meters, bearing, days } = compare(field)
  const distance = distanceRisk(meters)
  const sync = syncRisk(days)
  const wind = `${Math.round(field.windShare * 100)}%`
  // Kelas petak mengikuti faktor yang lebih rendah, jadi satu faktor rendah sudah cukup menurunkannya.
  const link = (distance === 'rendah') === (sync === 'rendah') ? ' dan' : sync === 'rendah' ? ', tapi' : ', walau'

  return {
    petak: {
      value: field.risk,
      reason: `Kebun tetangga ${near[distance]}${link} ${together[sync]}. ${outcome[field.risk]}`,
    },
    jarak: {
      value: `${meters} m`,
      reason: `Kebun tetangga berjarak ${meters} meter di ${compassName(bearing)}, termasuk risiko ${distance}. ${
        meters < 300 ? 'Syarat isolasi 300 meter belum terpenuhi.' : 'Syarat isolasi 300 meter sudah terpenuhi.'
      }`,
    },
    bunga: {
      value: `${days} hari`,
      reason: `Tetangga berbunga ${shortDate(field.neighborFlowering)}, petakmu ${shortDate(field.flowering)}. ${syncRule[sync]}`,
    },
    tanam: {
      value: shortDate(field.planting),
      reason: `Tanggal tanam petakmu ${shortDate(field.planting)}, tetangga ${shortDate(field.neighborPlanting)}. Dari sini perkiraan berbunga mulai dihitung.`,
    },
    suhu: {
      value: `${tempMin}-${tempMax}°C`,
      reason: 'Panas harian sejak tanam dijumlahkan untuk memperkirakan tanggal berbunga petakmu dan tetangga.',
    },
    angin: {
      value: wind,
      reason: `Saat tetangga berbunga, angin ${field.windShare <= 0.1 ? 'jarang datang' : 'datang'} dari arahnya (${wind} waktu). Dipakai untuk mengurutkan petak, bukan mengubah tingkat risiko.`,
    },
  }
}

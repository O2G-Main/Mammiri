import { shortDate } from '@/lib/dates'
import { compare, distanceRisk, ISOLATION, neighborSide, syncRisk } from '@/lib/fields'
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

/** Nilai dan penjelasan tiap faktor di balik kelas risiko satu petak, dari tetangga yang menentukannya. */
export function explainRisk(field: Field, tempMin: number, tempMax: number): Record<Factor, { value: string; reason: string }> {
  const [{ neighbor, meters, days, isolated }] = compare(field)
  const side = `yang ${neighborSide(neighbor).toLowerCase()}`
  const distance = distanceRisk(meters)
  const sync = syncRisk(days)
  const wind = `${Math.round(neighbor.windShare * 100)}%`
  // Kelas petak mengikuti faktor yang lebih rendah, jadi satu faktor rendah sudah cukup menurunkannya.
  const link = (distance === 'rendah') === (sync === 'rendah') ? ' dan' : sync === 'rendah' ? ', tapi' : ', walau'

  return {
    petak: {
      value: field.risk,
      reason: `${
        field.neighbors.length > 1 ? `Dari ${field.neighbors.length} tetangga, ${side} paling berisiko:` : neighbor.name
      } ${near[distance]}${link} ${together[sync]}. ${outcome[field.risk]}`,
    },
    jarak: {
      value: `${meters} m`,
      reason: `${neighbor.name} berjarak ${meters} meter, termasuk risiko ${distance}. ${
        isolated ? 'Syarat kebun benih terpenuhi.' : `Syarat kebun benih, ${ISOLATION.meters} meter atau beda tanam 3 minggu, belum terpenuhi.`
      }`,
    },
    bunga: {
      value: `${days} hari`,
      reason: `${neighbor.name} berbunga ${shortDate(neighbor.flowering)}, petakmu ${shortDate(field.flowering)}. ${syncRule[sync]}`,
    },
    tanam: {
      value: shortDate(field.planting),
      reason: `Tanggal tanam petakmu ${shortDate(field.planting)}, ${neighbor.name.toLowerCase()} ${shortDate(neighbor.planting)}${neighbor.confirmed ? '' : ' (perkiraan)'}. Dari sini perkiraan berbunga mulai dihitung.`,
    },
    suhu: {
      value: `${tempMin}-${tempMax}°C`,
      reason: 'Panas harian sejak tanam dijumlahkan untuk memperkirakan tanggal berbunga petakmu dan tetangga.',
    },
    angin: {
      value: wind,
      reason: `Saat ${neighbor.name.toLowerCase()} berbunga, angin ${neighbor.windShare <= 0.1 ? 'jarang datang' : 'datang'} dari arahnya (${wind} waktu). Dipakai untuk mengurutkan petak, bukan mengubah tingkat risiko.`,
    },
  }
}

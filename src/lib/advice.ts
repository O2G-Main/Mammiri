import { addDays, daysBetween, shortDate } from '@/lib/dates'
import { compare, ISOLATION, neighborSide } from '@/lib/fields'
import { asRecorded, DATE_ERROR, saferPlanting, simulate, type Temps } from '@/lib/simulate'
import type { Field } from '@/lib/types'

/** Satu langkah: kapan, apa, lalu alasannya. `kind` menentukan ikonnya. Langkah `ask` berisi isian tanggal tanam tiap tetangga. */
export type Step = { kind: 'ask' | 'shift' | 'supervisor' | 'watch' | 'detassel' | 'harvest'; when: string; title: string; detail: string; done?: boolean }

/** Masalahnya dalam satu kalimat. */
export const problemOf = (field: Field) =>
  ({
    tinggi: 'Jagungmu dan jagung tetangga berbunga hampir bersamaan, jadi mudah kawin silang.',
    sedang: 'Jagungmu dan jagung tetangga masih mungkin kawin silang.',
    rendah: compare(field).every((pair) => pair.isolated)
      ? 'Kecil kemungkinan jagungmu kawin silang dengan jagung tetangga.'
      : 'Kecil kemungkinan kawin silang, tapi syarat kebun benih belum terpenuhi.',
  })[field.risk]

/** Langkah untuk satu petak menurut urutan waktunya. Penjabaran TINDAKAN di TKT 3/Model/aturan.py dengan bahasa petani. */
export function stepsFor(field: Field, temps: Temps, today: Date): Step[] {
  const { risk, flowering, planting, neighbors } = field
  const pairs = compare(field)
  const steps: Step[] = [
    neighbors.every((n) => n.confirmed)
      ? {
          kind: 'ask',
          when: 'Sudah dipastikan',
          title: neighbors.length > 1 ? 'Semua tetangga sudah ditanya' : 'Tetangga sudah ditanya',
          detail: 'Perkiraan bunganya sudah mengikuti tanggal ini.',
          done: true,
        }
      : {
          kind: 'ask',
          when: 'Sekarang',
          title: 'Tanya tanggal tanam tetangga',
          detail: `Tanggal yang masih perkiraan bisa meleset sekitar ${DATE_ERROR} hari.`,
        },
  ]

  const untilPlanting = daysBetween(today, planting)
  const now = asRecorded(field, temps)
  const shift =
    untilPlanting > 0 && !simulate(field, now, temps).safe && saferPlanting(field, now, temps, -untilPlanting)
  if (shift)
    steps.push({
      kind: 'shift',
      when: 'Sebelum menanam',
      title: `Ganti tanggal tanam ke ${shortDate(addDays(planting, shift))}`,
      detail: `Beda tanamnya jadi cukup dan bunganya tidak bersamaan dengan ${neighbors.length > 1 ? 'semua ' : ''}tetangga.`,
    })
  // Yang beda tanamnya paling sedikit paling jauh dari syarat.
  const [close] = pairs.filter((p) => p.meters < ISOLATION.meters).sort((a, b) => a.plantingDays - b.plantingDays)
  if (close)
    steps.push({
      kind: 'supervisor',
      when: untilPlanting > 0 ? 'Sebelum menanam' : 'Sekarang',
      title: 'Tanya pengawas benih',
      detail: `Jarak ke ${close.neighbor.name.toLowerCase()} ${close.meters} m, syaratnya ${ISOLATION.meters} m. Beda tanamnya ${
        close.plantingDays
      } hari, ${close.isolated ? 'pastikan itu sudah cukup' : 'belum 3 minggu'}.`,
    })
  if (risk === 'rendah')
    steps.push({ kind: 'watch', when: 'Seperti biasa', title: 'Pantau kebunmu', detail: 'Lanjutkan pemantauan rutin.' })

  const { neighbor } = pairs[0]
  if (risk === 'sedang')
    steps.push({
      kind: 'watch',
      when: `Menjelang ${shortDate(neighbor.flowering < flowering ? neighbor.flowering : flowering)}`,
      title: 'Lihat bunga di kebunmu dan tetangga',
      detail: `${neighbor.name} diperkirakan berbunga ${shortDate(neighbor.flowering)}, kebunmu ${shortDate(flowering)}.`,
    })
  if (risk !== 'rendah')
    steps.push({
      kind: 'detassel',
      when: `Sebelum ${shortDate(flowering)}`,
      title: 'Siapkan tenaga cabut bunga jantan',
      detail: 'Bunga jantan ada di pucuk tanaman jagung.',
    })
  if (risk === 'tinggi')
    steps.push({
      kind: 'harvest',
      when: 'Saat panen',
      title: `Pisahkan panen sisi ${pairs
        .filter((p) => p.risk === 'tinggi')
        .map((p) => neighborSide(p.neighbor).toLowerCase())
        .join(' dan ')}`,
      detail: 'Kalau bunga jantannya tidak sempat dicabut. Sisi itu menghadap tetangga yang berisiko tinggi.',
    })
  return steps
}

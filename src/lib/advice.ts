import { compassName } from '@/lib/compass'
import { addDays, daysBetween, shortDate } from '@/lib/dates'
import { compare } from '@/lib/fields'
import { asRecorded, saferPlanting, type Temps } from '@/lib/simulate'
import type { Field, Risk } from '@/lib/types'

/** Satu langkah: kapan, apa, lalu alasannya. `kind` menentukan ikonnya. */
export type Step = { kind: 'ask' | 'shift' | 'watch' | 'detassel' | 'harvest'; when: string; title: string; detail: string }

/** Jarak minimal kebun benih ke jagung lain, meter. Sama dengan JARAK_ISOLASI di TKT 3/Model/aturan.py. */
export const ISOLATION = 300

/** Masalahnya dalam satu kalimat. */
export const problemOf: Record<Risk, string> = {
  tinggi: 'Jagungmu dan jagung tetangga berbunga hampir bersamaan, jadi mudah kawin silang.',
  sedang: 'Jagungmu dan jagung tetangga masih mungkin kawin silang.',
  rendah: 'Kecil kemungkinan jagungmu kawin silang dengan jagung tetangga.',
}

/** Langkah untuk satu petak menurut urutan waktunya. Penjabaran TINDAKAN di TKT 3/Model/aturan.py dengan bahasa petani. */
export function stepsFor(field: Field, temps: Temps, today: Date): Step[] {
  const { risk, flowering, neighborFlowering, planting, neighborPlanting } = field
  if (risk === 'rendah')
    return [{ kind: 'watch', when: 'Seperti biasa', title: 'Pantau kebunmu', detail: 'Belum ada yang perlu diubah.' }]

  const { bearing } = compare(field)
  const steps: Step[] = []
  if (risk === 'tinggi')
    steps.push({
      kind: 'ask',
      when: 'Sekarang',
      title: 'Tanya tanggal tanam tetangga',
      detail: `Di sini tercatat ${shortDate(neighborPlanting)}. Kalau beda, perkiraannya ikut berubah.`,
    })

  const untilPlanting = daysBetween(today, planting)
  const shift = untilPlanting > 0 && saferPlanting(field, asRecorded(field, temps), temps, -untilPlanting)
  if (shift)
    steps.push({
      kind: 'shift',
      when: 'Sebelum menanam',
      title: `Ganti tanggal tanam ke ${shortDate(addDays(planting, shift))}`,
      detail: 'Bunganya jadi tidak bersamaan dengan tetangga.',
    })

  if (risk === 'sedang')
    steps.push({
      kind: 'watch',
      when: `Menjelang ${shortDate(neighborFlowering < flowering ? neighborFlowering : flowering)}`,
      title: 'Lihat bunga di kedua kebun',
      detail: `Tetangga diperkirakan berbunga ${shortDate(neighborFlowering)}, kebunmu ${shortDate(flowering)}.`,
    })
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
      title: `Pisahkan panen sisi ${compassName(bearing)}`,
      detail: 'Kalau bunga jantannya tidak sempat dicabut. Sisi itu paling dekat ke tetangga.',
    })
  return steps
}

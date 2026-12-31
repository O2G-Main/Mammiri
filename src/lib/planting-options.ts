import { addDays, dateRange, daysBetween, shortDate } from '@/lib/dates'
import { asRecorded, DATE_ERROR, REACH, saferPlanting, simulate, staysSafe, type Temps } from '@/lib/simulate'
import type { Field } from '@/lib/types'

/** `now` tanggal yang tercatat, `week` mundur seminggu, `safe` cukup aman, `sure` tetap aman walau tanggal tetangga meleset. */
type Kind = 'now' | 'week' | 'safe' | 'sure'

/** Pilihan tanggal tanam yang layak dibandingkan. Petak yang sudah ditanam hanya diandaikan mundur. */
export function plantingOptions(field: Field, temps: Temps, today: Date) {
  const recorded = asRecorded(field, temps)
  const earliest = Math.min(0, daysBetween(field.planting, today))
  const at = (planting: number) => ({ ...recorded, planting })
  const option = (kind: Kind, shift: number, error = 0) => {
    // Rentang amannya diteruskan ke arah geserannya, sampai bertemu tetangga lain atau batas pencarian.
    const step = Math.sign(shift)
    let end = shift
    if (kind === 'safe' || kind === 'sure')
      while (Math.abs(end) < REACH && end + step >= earliest && staysSafe(field, at(end + step), temps, error)) end += step
    return {
      kind,
      shift,
      planting: addDays(field.planting, shift),
      /** Tanggal terakhir yang masih seaman ini, kosong kalau masih aman sampai batas pencarian. */
      until: end !== shift && Math.abs(end) < REACH ? addDays(field.planting, end) : undefined,
      ...simulate(field, at(shift), temps),
    }
  }

  const now = option('now', 0)
  if (staysSafe(field, recorded, temps, DATE_ERROR)) return [now]
  const safe = now.safe ? undefined : saferPlanting(field, recorded, temps, earliest)
  const sure = saferPlanting(field, recorded, temps, earliest, DATE_ERROR)
  return [
    now,
    // Mundur sedikit sering dicoba petani, padahal belum tentu menurunkan risikonya.
    ...(now.risk !== 'rendah' && safe && safe > 7 ? [option('week', 7)] : []),
    ...(safe && safe !== sure ? [option('safe', safe)] : []),
    ...(sure ? [option('sure', sure, DATE_ERROR)] : []),
  ]
}
export type PlantingOption = ReturnType<typeof plantingOptions>[number]

/** Arti pilihan itu dalam satu atau dua kalimat, termasuk rentang amannya. */
export function explainOption({ kind, shift, planting, until, safe }: PlantingOption, field: Field, options: PlantingOption[], today: Date) {
  const planted = field.planting <= today
  if (kind === 'week') return 'Mundur seminggu belum cukup untuk syarat benih.'
  if (kind === 'now') {
    if (options.length === 1 && safe) return 'Tanggal ini aman untuk benih, juga kalau tanggal tetangga meleset.'
    if (!options.some((o) => o.kind === 'safe' || o.kind === 'sure') && !safe)
      return `Tidak ada tanggal aman dalam ${REACH} hari. Tanya pengawas benih soal pilihan lain.`
    return planted ? 'Sudah ditanam. Tanggal lain hanya pengandaian, berguna untuk musim depan.' : 'Rencanamu sekarang, masih bisa diubah.'
  }
  const range = until
    ? dateRange(...(shift > 0 ? ([planting, until] as const) : ([until, planting] as const)))
    : `${shift > 0 ? 'mulai' : 'paling lambat'} ${shortDate(planting)}`
  const guessed = field.neighbors.some((n) => !n.confirmed)
  const condition = !guessed ? '' : kind === 'sure' ? `, walau tanggal tetangga meleset ${DATE_ERROR} hari` : ', asal tanggal tetangga benar'
  return `Aman kalau tanam ${range}${condition}. Cocokkan dulu dengan musim hujan.`
}

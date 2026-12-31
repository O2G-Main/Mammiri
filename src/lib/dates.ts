const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('id-ID', options)
  return (date: Date) => format.format(date)
}

/** 12 Feb */
export const shortDate = formatter({ day: 'numeric', month: 'short' })
/** 12 Feb 2027 */
export const shortDateYear = formatter({ day: 'numeric', month: 'short', year: 'numeric' })
/** 12 Februari 2027 */
export const longDate = formatter({ day: 'numeric', month: 'long', year: 'numeric' })
/** Jumat, 12 Februari 2027 */
export const fullDate = formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
/** Februari */
export const monthName = formatter({ month: 'long' })
/** 13.00 */
export const clock = formatter({ hour: '2-digit', minute: '2-digit' })

/** 8-15 Des, atau 28 Des - 3 Jan kalau berganti bulan. */
export const dateRange = (from: Date, to: Date) =>
  sameDay(from, to)
    ? shortDate(from)
    : from.getMonth() === to.getMonth()
      ? `${from.getDate()}-${shortDate(to)}`
      : `${shortDate(from)} - ${shortDate(to)}`

export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/** Tanggal 1, `step` bulan dari `date`. */
export const startOfMonth = (date: Date, step = 0) => new Date(date.getFullYear(), date.getMonth() + step, 1)

export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

/** Selisih hari kalender, positif kalau `to` sesudah `from`. Jam diabaikan. */
export const daysBetween = (from: Date, to: Date) =>
  (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
    Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
  864e5

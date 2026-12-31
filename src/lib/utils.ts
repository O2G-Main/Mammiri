// Tanpa tailwind-merge (29 KB): jangan menimpa kelas yang bertabrakan, pilih salah satu.
export { clsx as cn } from 'clsx'

/** Untuk sambungan kalimat. Hanya huruf pertama, jadi nama bulan tetap berhuruf besar. */
export const uncapital = (text: string) => text[0].toLowerCase() + text.slice(1)
export const capital = (text: string) => text[0].toUpperCase() + text.slice(1)

// Jalankan: pnpm test. Angkanya dari data contoh di lib/sample.ts.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const load = async (name) => {
  const src = fileURLToPath(new URL('../src', import.meta.url))
  const { module } = await runnerImport(`${src}/lib/${name}.ts`, { configFile: false, logLevel: 'error', resolve: { alias: { '@': src } } })
  return module
}
const [{ fields }, { askFirst }, { plantingOptions }, { changesBetween }, { impactGraph }, { basisOf, choicesFor, needsReview, verdictOf }, { confirmNeighbor, movePlanting }, { shortDate, dateRange, addDays }] =
  await Promise.all(['sample', 'ask-first', 'planting-options', 'changes', 'context-graph', 'decisions', 'fields', 'dates'].map(load))

const temps = { min: 24, max: 31 }
const today = new Date(2026, 11, 31)
const [utara, tengah, selatan] = fields
const flips = (field) => askFirst(field, temps).map(({ neighbor, flips }) => [neighbor.name, flips.map((f) => `${f.outcome} ${dateRange(f.from, f.to)}`)])

test('tetangga yang jawabannya mengubah risiko ditanya dulu', () => {
  assert.deepEqual(flips(utara), [['Tetangga barat laut', ['sedang 8-15 Des', 'sedang 23-28 Des']]])
  // Yang paling berisiko di Petak Tengah tetangga barat, tapi jawabannya tidak mengubah apa pun.
  assert.deepEqual(flips(tengah), [['Tetangga timur laut', ['tinggi 20-26 Des']]])
  assert.deepEqual(flips(selatan), [['Tetangga timur', ['aman 10-11 Des', 'sedang 25-30 Des']]])
  // Sudah aman, tapi hanya pas-pasan: tetangga yang tanam lebih lambat membatalkan syarat benihnya.
  assert.deepEqual(flips(movePlanting(selatan, addDays(selatan.planting, 9))), [['Tetangga timur', ['rendah 21-30 Des']]])
})

test('tetangga yang sudah dipastikan tidak ditanya lagi', () => {
  const next = confirmNeighbor(utara, 'Tetangga barat laut', new Date(2026, 11, 10))
  assert.equal(next.risk, 'sedang')
  assert.ok(!askFirst(next, temps).some(({ neighbor }) => neighbor.name === 'Tetangga barat laut'))
})

test('pilihan tanggal tanam: minggu depan, cukup aman, tetap aman walau meleset', () => {
  const options = (field, now = today) => plantingOptions(field, temps, now).map(({ kind, shift }) => [kind, shift])
  assert.deepEqual(options(utara), [['now', 0], ['week', 7], ['safe', 27], ['sure', 37]])
  assert.deepEqual(options(selatan), [['now', 0], ['safe', 9], ['sure', 19]])
  // Semua tetangga sudah pasti: cukup aman sama dengan tetap aman.
  const sure = confirmNeighbor(selatan, 'Tetangga timur', selatan.neighbors[0].planting)
  assert.deepEqual(options(sure), [['now', 0], ['sure', 9]])
  // Sudah digeser ke tanggal aman: tidak ada saran lain.
  assert.deepEqual(options(movePlanting(selatan, addDays(selatan.planting, 19))), [['now', 0]])
})

test('perubahan tanggal tetangga menyebut semua yang ikut berubah', () => {
  const next = confirmNeighbor(utara, 'Tetangga barat laut', new Date(2026, 11, 10))
  assert.deepEqual(
    changesBetween(utara, next).map(({ name, from, to }) => [name, from, to]),
    [
      ['Tanam barat laut', '18 Des', '10 Des'],
      ['Selisih bunga barat laut', '1 hari', '9 hari'],
      ['Risiko petak', 'tinggi', 'sedang'],
    ],
  )
  assert.deepEqual(changesBetween(utara, utara), [])
  assert.deepEqual(
    changesBetween(utara, confirmNeighbor(utara, 'Tetangga barat laut', utara.neighbors[0].planting)).map(({ to }) => to),
    ['dipastikan'],
  )
})

test('menggeser tanam ikut menggeser ramalan bunga dan risikonya', () => {
  const next = movePlanting(utara, addDays(utara.planting, 27))
  assert.equal(shortDate(next.flowering), '11 Mar')
  assert.equal(next.risk, 'rendah')
})

test('graf dampak selalu turun dan tiap titik punya asal data', () => {
  for (const field of fields) {
    const [option] = plantingOptions(field, temps, today)
    const { nodes, edges } = impactGraph(field, option)
    const row = Object.fromEntries(nodes.map((n) => [n.id, n.row]))
    assert.equal(nodes.length, 3 + 2 * field.neighbors.length)
    assert.equal(edges.length, 1 + 4 * field.neighbors.length)
    assert.ok(edges.every(({ from, to }) => row[to] === row[from] + 1))
    assert.ok(nodes.every((n) => n.sources.length > 0))
  }
})

test('keputusan ditandai cek ulang begitu dasarnya berubah', () => {
  const decision = { plot: utara.name, date: today, choice: 'Pisahkan panen', reason: 'Saran pengawas benih', basis: basisOf(utara) }
  assert.ok(!needsReview(decision, utara))
  assert.ok(needsReview(decision, confirmNeighbor(utara, 'Tetangga barat laut', new Date(2026, 11, 10))))
  // Tanggalnya ternyata benar: dasarnya sama, jadi tidak perlu diulang.
  assert.ok(!needsReview(decision, confirmNeighbor(utara, 'Tetangga barat laut', utara.neighbors[0].planting)))
})

test('hasil panen dibandingkan dengan dugaan', () => {
  const verdict = (risk, mixed) => verdictOf({ basis: { risk }, result: { date: today, mixed } })
  assert.equal(verdict('tinggi', true), 'sesuai')
  assert.equal(verdict('rendah', false), 'sesuai')
  assert.equal(verdict('rendah', true), 'meleset')
  assert.equal(verdict('tinggi', false), 'lebih baik')
  assert.equal(verdictOf({ basis: { risk: 'tinggi' } }), 'dugaan')
})

test('pilihan geser tanam hanya untuk petak yang belum ditanam', () => {
  const move = (field, i) => choicesFor(field, plantingOptions(field, temps, today)[i], today).filter((c) => c.planting)
  assert.equal(move(utara, 1).length, 0)
  assert.deepEqual(move(selatan, 1).map((c) => c.choice), ['Tanam 10 Jan'])
})

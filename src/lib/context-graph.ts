import { longDate, shortDate } from '@/lib/dates'
import { ISOLATION, neighborSide } from '@/lib/fields'
import type { PlantingOption } from '@/lib/planting-options'
import { DATE_ERROR } from '@/lib/simulate'
import type { Field, Risk } from '@/lib/types'

export type GraphNode = {
  id: string
  kind: 'petak' | 'tetangga' | 'bunga' | 'syarat' | 'panen'
  /** 0 petak, 1 tanam, 2 berbunga, 3 panen. */
  row: 0 | 1 | 2 | 3
  label: string
  value: string
  title: string
  text: string
  /** Asal datanya: nama sumber dan seberapa pasti. */
  sources: string[]
  /** Nama tetangga, supaya tanggalnya bisa diisi dari titik ini. */
  neighbor?: string
}
/** Dari sebab ke akibat. Tanpa `risk` berarti garis syarat benih. */
export type GraphEdge = { from: string; to: string; risk?: Risk; met?: boolean }

/**
 * Context graph satu petak untuk satu pilihan tanggal tanam: tanam, berbunga, lalu panen.
 * Hubungannya sama dengan TKT 3/Model/graf.py, dibaca dari sebab ke akibat.
 */
export function impactGraph(field: Field, { shift, planting, flowering, pairs, risk, safe }: PlantingOption) {
  const forecast = shift ? 'Rumus panas dengan suhu sekarang' : 'Rumus panas, dikoreksi model AI'
  const isolated = pairs.every((pair) => pair.isolated)
  const nodes: GraphNode[] = [
    {
      id: 'petak',
      kind: 'petak',
      row: 0,
      label: field.name,
      value: `Tanam ${shortDate(planting)}`,
      title: shift ? `Kalau ${field.name} ditanam ${shortDate(planting)}` : field.name,
      text: `Berbunga sekitar ${longDate(flowering)}.`,
      sources: [shift ? 'Pengandaian' : 'Catatan tanam', 'Suhu dari Open-Meteo', forecast],
    },
    ...pairs.flatMap(({ neighbor, meters, days, plantingDays }): GraphNode[] => {
      const side = neighborSide(neighbor)
      return [
        {
          id: `tetangga:${neighbor.name}`,
          kind: 'tetangga',
          row: 1,
          label: side,
          value: `${meters} m`,
          title: neighbor.name,
          text: `Tanam ${shortDate(neighbor.planting)}, beda ${plantingDays} hari dengan petakmu. Jaraknya ${meters} m.`,
          sources: [
            neighbor.confirmed ? 'Tanggal sudah dipastikan' : `Tanggal perkiraan, bisa meleset ${DATE_ERROR} hari`,
            'Jarak dari batas petak di peta',
          ],
          neighbor: neighbor.name,
        },
        {
          id: `bunga:${neighbor.name}`,
          kind: 'bunga',
          row: 2,
          label: 'Selisih bunga',
          value: `${days} hari`,
          title: `Bunga ${side.toLowerCase()}`,
          text: `Tetangga berbunga sekitar ${shortDate(neighbor.flowering)}, petakmu ${shortDate(flowering)}. ${
            days <= 7 ? 'Serbuk sarinya masih bisa sampai ke petakmu.' : 'Sudah tidak bersamaan.'
          }`,
          sources: [neighbor.confirmed ? 'Tanggal tanam yang dipastikan' : 'Tanggal tanam perkiraan', 'Suhu dari Open-Meteo', forecast],
        },
      ]
    }),
    {
      id: 'syarat',
      kind: 'syarat',
      row: 2,
      label: 'Syarat benih',
      value: isolated ? 'Terpenuhi' : 'Belum',
      title: `Syarat benih ${isolated ? 'terpenuhi' : 'belum terpenuhi'}`,
      text: `Jarak minimal ${ISOLATION.meters} m, atau beda tanam minimal ${ISOLATION.days} hari, dengan setiap tetangga.`,
      sources: ['Petunjuk teknis Kementan', 'Keputusan akhir di pengawas benih'],
    },
    {
      id: 'panen',
      kind: 'panen',
      row: 3,
      label: { tinggi: 'Mudah tercampur', sedang: 'Bisa tercampur', rendah: safe ? 'Aman untuk benih' : 'Jarang tercampur' }[risk],
      value: `Risiko ${risk}`,
      title: `Risiko ${risk}`,
      text: safe
        ? 'Bunganya tidak bersamaan dan syarat benih terpenuhi.'
        : risk === 'rendah'
          ? 'Kecil kemungkinan tercampur, tapi syarat benih belum terpenuhi.'
          : `Ditentukan tetangga yang paling berisiko: ${pairs
              .filter((pair) => pair.risk === risk)
              .map((pair) => neighborSide(pair.neighbor).toLowerCase())
              .join(' dan ')}.`,
      sources: ['Aturan jarak dan selisih bunga', 'Masih dugaan sampai ada hasil panen'],
    },
  ]
  const edges: GraphEdge[] = [
    ...pairs.flatMap(({ neighbor, risk, isolated }): GraphEdge[] => {
      const [near, bloom] = [`tetangga:${neighbor.name}`, `bunga:${neighbor.name}`]
      return [
        { from: near, to: 'syarat', met: isolated },
        { from: 'petak', to: near, risk },
        { from: near, to: bloom, risk },
        { from: bloom, to: 'panen', risk },
      ]
    }),
    { from: 'syarat', to: 'panen', met: isolated },
  ]
  return { nodes, edges }
}
export type ImpactGraph = ReturnType<typeof impactGraph>

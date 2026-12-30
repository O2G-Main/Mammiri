import { neighborName } from '@/lib/fields'
import type { Field } from '@/lib/types'

type NodeKind = 'peringatan' | 'ramalan' | 'petak' | 'cuaca' | 'aturan' | 'model'
export type GraphNode = { id: string; kind: NodeKind; field?: Field; neighbor?: boolean }
/** Arah sisi dari kesimpulan ke sumbernya, seperti di graf.py. */
export type GraphEdge = { from: string; to: string; relation: string }
export type Graph = { nodes: GraphNode[]; edges: GraphEdge[] }

export const SUHU = 'cuaca:suhu'
export const ANGIN = 'cuaca:angin'
export const GDD = 'aturan:gdd'
export const RISIKO = 'aturan:risiko'
export const MODEL = 'model:ai'
export const warningId = (f: Field) => `peringatan:${f.name}-${neighborName(f)}`

/** Salinan buat_graf, tambah_petak, dan tambah_peringatan dari TKT 3/Model/graf.py. Nama hubungannya sama. */
export function buildGraph(fields: Field[]): Graph {
  const nodes: GraphNode[] = [
    { id: RISIKO, kind: 'aturan' },
    { id: ANGIN, kind: 'cuaca' },
  ]
  const edges: GraphEdge[] = []
  const link = (from: string, to: string, relation: string) => edges.push({ from, to, relation })

  for (const field of fields) nodes.push({ id: warningId(field), kind: 'peringatan', field })
  for (const kind of ['ramalan', 'petak'] as const)
    for (const field of fields)
      for (const neighbor of [false, true])
        nodes.push({ id: `${kind}:${neighbor ? neighborName(field) : field.name}`, kind, field, neighbor })
  nodes.push({ id: SUHU, kind: 'cuaca' }, { id: GDD, kind: 'aturan' }, { id: MODEL, kind: 'model' })

  for (const field of fields) {
    const pair = [field.name, neighborName(field)]
    for (const name of pair) {
      for (const source of [`petak:${name}`, SUHU, GDD]) link(`ramalan:${name}`, source, 'dihitung_dari')
      link(`ramalan:${name}`, MODEL, 'dikoreksi_oleh')
    }
    const warning = warningId(field)
    link(`petak:${pair[0]}`, `petak:${pair[1]}`, 'bertetangga')
    link(warning, `petak:${pair[0]}`, 'petak_benih')
    link(warning, `petak:${pair[1]}`, 'tetangga')
    link(warning, RISIKO, 'dinilai_dengan')
    for (const name of pair) link(warning, `ramalan:${name}`, 'memakai_ramalan')
    link(warning, ANGIN, 'memakai_angin')
  }
  return { nodes, edges }
}

/**
 * Semua simpul yang terhubung ke `start` beserta jaraknya (dalam langkah).
 * Peringatan dan ramalan ditelusuri ke sumbernya (sama dengan graf.lacak),
 * simpul lain ditelusuri ke semua yang memakainya. "bertetangga" bukan sumber: tetangga
 * tidak memengaruhi ramalan bunga petak lain. Garisnya hanya menyala kalau kedua petaknya terpakai.
 */
export function trace({ nodes, edges }: Graph, start: string) {
  const kind = nodes.find((n) => n.id === start)!.kind
  const toSources = kind === 'peringatan' || kind === 'ramalan'
  const steps = new Map([[start, 0]])
  const path: { edge: GraphEdge; step: number }[] = []
  const beside = edges.filter((e) => e.relation === 'bertetangga')
  const sources = edges.filter((e) => e.relation !== 'bertetangga')
  // Map tetap dibaca sambil bertambah, jadi ini penelusuran melebar.
  for (const [id, step] of steps)
    for (const edge of sources) {
      const [here, next] = toSources ? [edge.from, edge.to] : [edge.to, edge.from]
      if (here !== id) continue
      path.push({ edge, step })
      if (!steps.has(next)) steps.set(next, step + 1)
    }
  if (toSources)
    for (const edge of beside)
      if (steps.has(edge.from) && steps.has(edge.to)) path.push({ edge, step: steps.get(edge.to)! })
  return { toSources, steps, path }
}
export type Trace = ReturnType<typeof trace>

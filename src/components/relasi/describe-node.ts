import type { ComponentType } from 'react'
import { AiIcon, AlertIcon, CalculatorIcon, FlowerIcon, RulerIcon, SunCloudIcon, WindIcon } from '@/components/icons/line-icons'
import { KebunIcon, TetanggaIcon } from '@/components/icons/morph-icons'
import { ANGIN, GDD, type GraphNode, MODEL, RISIKO, SUHU } from '@/lib/context-graph'
import { longDate, shortDate } from '@/lib/dates'
import { compare, neighborName, shortName } from '@/lib/fields'

export type NodeView = {
  /** Letak dalam persen dari bidang graf. */
  at: [x: number, y: number]
  label: string
  /** Baris kedua di bawah label, hanya untuk peringatan. */
  value?: string
  title: string
  text: string
  icon: ComponentType
}

const capital = (text: string) => text[0].toUpperCase() + text.slice(1)

const shared: Record<string, NodeView> = {
  [RISIKO]: {
    at: [30, 5.5],
    label: 'Aturan risiko',
    title: 'Aturan risiko',
    text: 'Menilai jarak dan selisih berbunga, lalu memakai tingkat yang lebih rendah dari keduanya.',
    icon: RulerIcon,
  },
  [ANGIN]: {
    at: [70, 5.5],
    label: 'Angin',
    title: 'Angin saat berbunga',
    text: 'Mengurutkan petak yang didahulukan. Tingkat risikonya tetap.',
    icon: WindIcon,
  },
  [SUHU]: {
    at: [17, 91],
    label: 'Suhu harian',
    title: 'Suhu harian',
    text: 'Panas tiap hari sejak tanam, bahan untuk meramal tanggal berbunga.',
    icon: SunCloudIcon,
  },
  [GDD]: {
    at: [50, 91],
    label: 'Rumus panas',
    title: 'Rumus panas',
    text: 'Menjumlahkan panas di atas 10°C setiap hari. Suhu tertinggi dihitung sampai 30°C saja.',
    icon: CalculatorIcon,
  },
  [MODEL]: {
    at: [83, 91],
    label: 'Model AI',
    title: 'Model AI',
    text: 'Mengoreksi tanggal berbunga dari rumus panas. Tingkat risiko tetap diputuskan aturan.',
    icon: AiIcon,
  },
}

/** Letak, tulisan, dan ikon satu simpul. Tiap petak punya satu kolom, sumber bersama di atas dan bawah. */
export function describeNode({ id, kind, field, neighbor }: GraphNode, column: number, columns: number): NodeView {
  if (!field) return shared[id]
  const middle = ((column + 0.5) / columns) * 100
  const side = middle + (neighbor ? 1 : -1) * (25 / columns)
  const own = shortName(field.name)
  const name = neighbor ? neighborName(field) : field.name
  const { meters, days } = compare(field)

  if (kind === 'peringatan')
    return {
      at: [middle, 25],
      label: own,
      value: capital(field.risk),
      title: `Peringatan ${field.name}`,
      text: `Risiko ${field.risk}. Selisih berbunga ${days} hari, jarak ${meters} meter.`,
      icon: AlertIcon,
    }
  if (kind === 'ramalan') {
    const date = neighbor ? field.neighborFlowering : field.flowering
    return {
      at: [side, neighbor ? 51.5 : 46.5],
      label: shortDate(date),
      title: `Ramalan bunga ${name}`,
      text: `Berbunga sekitar ${longDate(date)}, dihitung dari tanggal tanam dan panas harian.`,
      icon: FlowerIcon,
    }
  }
  return {
    at: [side, neighbor ? 72.5 : 67.5],
    label: neighbor ? 'Tetangga' : own,
    title: name,
    text: `Tanam ${longDate(neighbor ? field.neighborPlanting : field.planting)}. Jaraknya ${meters} meter dari ${
      neighbor ? field.name : 'kebun tetangga'
    }.`,
    icon: neighbor ? TetanggaIcon : KebunIcon,
  }
}

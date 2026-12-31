import { useCallback, useMemo, useState } from 'react'
import { HomeIcon, KebunIcon, PetaIcon, RelasiIcon, RiwayatIcon } from '@/components/icons/morph-icons'
import { GlassBottomBar, type BottomBarItem } from '@/components/ui/glass-bottom-bar'
import { GradualBlur } from '@/components/ui/gradual-blur'
import { shortDate } from '@/lib/dates'
import { basisOf } from '@/lib/decisions'
import { confirmNeighbor, movePlanting } from '@/lib/fields'
import { project } from '@/lib/geo'
import { fields as sampleFields, history as sampleHistory, wind as sampleWind } from '@/lib/sample'
import type { Decision, Done, Field, HistoryEntry } from '@/lib/types'
import { uncapital } from '@/lib/utils'
import { useWind } from '@/lib/wind'
import { ComingSoon } from '@/pages/coming-soon'
import { Dashboard } from '@/pages/dashboard'
import { Peta } from '@/pages/peta'
import { Relasi } from '@/pages/relasi'

const menu: BottomBarItem[] = [
  { value: 'dashboard', label: 'Dashboard', icon: HomeIcon },
  { value: 'kebun', label: 'Kebun Saya', icon: KebunIcon },
  { value: 'peta', label: 'Peta', icon: PetaIcon, featured: true },
  { value: 'relasi', label: 'Relasi', icon: RelasiIcon },
  { value: 'riwayat', label: 'Riwayat', icon: RiwayatIcon },
]

const farm = project(sampleFields[0].outline[0])

export function App() {
  const [page, setPage] = useState('dashboard')
  // Petak yang dibuka dari kartu di Dashboard.
  const [plot, setPlot] = useState<string>()
  const [fields, setFields] = useState(sampleFields)
  const [history, setHistory] = useState(sampleHistory)
  // ponytail: petak baru, tanggal tetangga, keputusan, centang tindakan, dan status terbaca hilang saat aplikasi dimuat ulang. Simpan ke server begitu ada akun.
  const [done, setDone] = useState<Done>({})
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [read, setRead] = useState(false)
  const { field, now, failed, retry } = useWind(farm)
  // Angin dan suhu asli menggantikan contohnya begitu termuat.
  const wind = useMemo(() => ({ ...sampleWind, ...now }), [now])

  // Fungsi-fungsi ini tetap sama antar render, jadi komponen ber-memo di bawahnya tidak ikut digambar ulang.
  const toggleDone = useCallback(
    (name: string) => setDone(({ [name]: finished, ...rest }) => (finished ? rest : { ...rest, [name]: new Date() })),
    [],
  )
  /** Simpan petak yang berubah atau baru. Kelas risiko yang berganti ikut masuk riwayat. */
  const updateFields = useCallback(
    (next: Field[], news: Omit<HistoryEntry, 'date'>[]) => {
      const date = new Date()
      const changed = next.filter(({ name, risk }) => fields.find((f) => f.name === name)?.risk !== risk)
      const risks = changed.map(({ name, risk }) => ({ date, plot: name, event: `Risiko ${risk}`, risk }))
      setFields(next)
      setHistory((all) => [...risks, ...news.map((entry) => ({ date, ...entry })), ...all])
      // Tindakannya ikut berganti, jadi centang yang lama tidak berlaku lagi.
      setDone((all) => Object.fromEntries(Object.entries(all).filter(([name]) => !changed.some((f) => f.name === name))))
    },
    [fields],
  )
  const confirmPlanting = useCallback(
    (plot: string, neighbor: string, planting: Date) =>
      updateFields(
        fields.map((f) => (f.name === plot ? confirmNeighbor(f, neighbor, planting) : f)),
        [{ plot, event: `${neighbor} tanam ${shortDate(planting)}` }],
      ),
    [fields, updateFields],
  )
  const decide = (plot: string, choice: string, reason: string, planting?: Date) => {
    const field = fields.find((f) => f.name === plot)!
    const next = planting ? movePlanting(field, planting) : field
    updateFields(
      fields.map((f) => (f === field ? next : f)),
      [{ plot, event: `Keputusan: ${uncapital(choice)}` }],
    )
    setDecisions((all) => [{ plot, date: new Date(), choice, reason, basis: basisOf(next) }, ...all])
  }
  /** Hasil panen melekat ke keputusan terakhir petaknya. */
  const recordHarvest = (plot: string, mixed?: boolean) =>
    setDecisions((all) => {
      const latest = all.find((d) => d.plot === plot)
      return all.map((d) => (d === latest ? { ...d, result: mixed === undefined ? undefined : { date: new Date(), mixed } } : d))
    })
  const markRead = useCallback(() => setRead(true), [])
  const open = useCallback(
    (next: string, plot?: string) => {
      if (next !== page) window.scrollTo(0, 0)
      setPlot(plot)
      setPage(next)
    },
    [page],
  )

  return (
    <>
      {page === 'dashboard' ? (
        <Dashboard
          fields={fields}
          history={history}
          wind={wind}
          done={done}
          read={read}
          onToggleDone={toggleDone}
          onRead={markRead}
          onOpen={open}
        />
      ) : page === 'peta' ? (
        <Peta
          fields={fields}
          wind={wind}
          windField={field}
          windFailed={failed}
          onRetryWind={retry}
          onConfirmNeighbor={confirmPlanting}
          onUpdateFields={updateFields}
          onOpen={open}
        />
      ) : page === 'relasi' ? (
        <Relasi
          fields={fields}
          plot={plot}
          temps={{ min: wind.tempMin, max: wind.tempMax }}
          decisions={decisions}
          onConfirmNeighbor={confirmPlanting}
          onDecide={decide}
          onHarvest={recordHarvest}
        />
      ) : (
        <ComingSoon />
      )}
      {/* Dashboard punya blur atas sendiri, menyatu dengan sapaan. */}
      {page !== 'dashboard' && <GradualBlur position="top" height="calc(env(safe-area-inset-top) + 56px)" />}
      <GradualBlur position="bottom" height="calc(var(--nav-space) + 24px)" strength={1.5} exponential={false} />
      <GlassBottomBar items={menu} value={page} onValueChange={open} />
    </>
  )
}

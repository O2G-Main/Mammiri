import { useCallback, useMemo, useState } from 'react'
import { HomeIcon, KebunIcon, PetaIcon, RelasiIcon, RiwayatIcon } from '@/components/icons/morph-icons'
import { GlassBottomBar, type BottomBarItem } from '@/components/ui/glass-bottom-bar'
import { GradualBlur } from '@/components/ui/gradual-blur'
import { project } from '@/lib/geo'
import { fields, wind as sampleWind } from '@/lib/sample'
import type { Done } from '@/lib/types'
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

const farm = project(fields[0].outline[0])

export function App() {
  const [page, setPage] = useState('dashboard')
  // Petak yang dibuka dari kartu di Dashboard.
  const [plot, setPlot] = useState<string>()
  // ponytail: centang tindakan dan status terbaca hilang saat aplikasi dimuat ulang. Simpan ke server begitu ada akun.
  const [done, setDone] = useState<Done>({})
  const [read, setRead] = useState(false)
  const { field, now, failed, retry } = useWind(farm)
  // Angin dan suhu asli menggantikan contohnya begitu termuat.
  const wind = useMemo(() => ({ ...sampleWind, ...now }), [now])

  // Fungsi-fungsi ini tetap sama antar render, jadi komponen ber-memo di bawahnya tidak ikut digambar ulang.
  const toggleDone = useCallback(
    (name: string) => setDone(({ [name]: finished, ...rest }) => (finished ? rest : { ...rest, [name]: new Date() })),
    [],
  )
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
          wind={wind}
          done={done}
          read={read}
          onToggleDone={toggleDone}
          onRead={markRead}
          onOpen={open}
        />
      ) : page === 'peta' ? (
        <Peta wind={wind} windField={field} windFailed={failed} onRetryWind={retry} onOpen={open} />
      ) : page === 'relasi' ? (
        <Relasi fields={fields} plot={plot} />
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

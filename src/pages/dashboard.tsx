import { useCallback } from 'react'
import { ActionList } from '@/components/dashboard/action-list'
import { FloweringCalendar } from '@/components/dashboard/flowering-calendar'
import { GreetingBar } from '@/components/dashboard/greeting-bar'
import { HistoryTable } from '@/components/dashboard/history-table'
import { MyFields } from '@/components/dashboard/my-fields'
import { RiskReason } from '@/components/dashboard/risk-reason'
import { WindCard } from '@/components/dashboard/wind-card'
import { reveal } from '@/lib/reveal'
import { notices, user } from '@/lib/sample'
import type { Done, Field, HistoryEntry, WindReport } from '@/lib/types'

export function Dashboard({
  fields,
  history,
  wind,
  done,
  read,
  onToggleDone,
  onRead,
  onOpen,
}: {
  fields: Field[]
  history: HistoryEntry[]
  wind: WindReport
  done: Done
  /** Notifikasi sudah dibuka. */
  read: boolean
  onToggleDone: (plot: string) => void
  onRead: () => void
  onOpen: (page: string, plot?: string) => void
}) {
  const openFields = useCallback(() => onOpen('kebun'), [onOpen])
  const openGraph = useCallback((plot: string) => onOpen('relasi', plot), [onOpen])
  const finished = Object.entries(done).map(([plot, date]) => ({ date, plot, event: 'Tindakan selesai' }))

  return (
    <main className="min-h-[100dvh] pb-(--nav-space)">
      <h1 className="sr-only">Dashboard</h1>
      <GreetingBar user={user} notices={notices} read={read} onRead={onRead} />
      <div className="hero" data-dark>
        <div aria-hidden className="hero-pattern" />
        <div ref={reveal} className="reveal">
          <WindCard report={wind} />
        </div>
      </div>
      <MyFields fields={fields} onSeeAll={openFields} />
      <div className="grid gap-[16px] pt-[16px] pr-(--page-right) pl-(--page-left)">
        <ActionList fields={fields} done={done} onToggle={onToggleDone} />
        <FloweringCalendar fields={fields} />
        <RiskReason fields={fields} tempMin={wind.tempMin} tempMax={wind.tempMax} onOpenGraph={openGraph} />
        <HistoryTable entries={[...finished, ...history]} onSeeAll={() => onOpen('riwayat')} />
      </div>
    </main>
  )
}

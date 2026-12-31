import { useMemo, useRef, useState } from 'react'
import { addDraft, draftField, takenBy } from '@/lib/draft-field'
import { closeRing, type Draft, EARLIEST, ringsOf, startDrag, type Tool, undoPoint } from '@/lib/draw'
import { compare } from '@/lib/fields'
import { type Point, project } from '@/lib/geo'
import type { Hold } from '@/lib/map-view'
import type { Field } from '@/lib/types'

/** Jangkauan jari ke satu titik, piksel layar. */
const REACH = 24

/** Petak yang sedang digambar dan dicoba di peta, sebelum disimpan. */
export function useDraft(fields: Field[], onAdd: (added: ReturnType<typeof addDraft>) => void) {
  const [today] = useState(() => new Date())
  const [draft, setDraft] = useState<Draft>()
  const [tool, setTool] = useState<Tool>('Tambah titik')
  const [panel, setPanel] = useState<'open' | 'closing'>()
  // Yang harus tampil di peta saat panelnya terbuka. Tidak mengikuti jari, supaya petanya diam selama petak digeser.
  const [frame, setFrame] = useState<Point[]>()
  const adding = useRef(false)
  const taken = useMemo(() => takenBy(fields), [fields])
  const field = useMemo(() => (draft && ringsOf(draft).length ? draftField(draft, fields, today) : undefined), [draft, fields, today])

  const openPanel = (draft: Draft) => {
    const field = draftField(draft, fields, today)
    // Cukup sampai tetangga yang paling berisiko, supaya petaknya masih cukup besar untuk digeser.
    setFrame([field.outline.map(project), compare(field)[0].place.neighbor, ...ringsOf(draft).map((ring) => ring.points)].flat())
    // Batasnya sudah jadi, jadi jari sekarang menggesernya.
    setTool('Geser titik')
    setPanel('open')
  }
  const put = (next: Draft) => {
    setDraft(next)
    if (draft!.drawing && !next.drawing) openPanel(next)
  }

  const draw = (next: Draft) => {
    setTool('Tambah titik')
    setDraft(next)
  }

  return {
    draft,
    tool,
    field,
    frame,
    panel,
    today,
    start: () => {
      setFrame(undefined)
      setDraft({ neighbors: [] })
    },
    change: setDraft,
    pickTool: setTool,
    /** Ganti jenis petak tidak menghapus titik dan tanggal yang sudah diisi. */
    pickKind: (neighbor: boolean) => {
      const { drawing } = draft!
      const earliest = neighbor ? EARLIEST.neighbor : EARLIEST.own
      if (drawing) setDraft({ ...draft!, drawing: { ...drawing, neighbor, shift: Math.max(drawing.shift, earliest) } })
      else draw({ neighbors: [], drawing: { neighbor, points: [], shift: 0 } })
    },
    pickPlanting: (shift: number) => setDraft({ ...draft!, drawing: { ...draft!.drawing!, shift } }),
    drawNeighbor: () => draw({ ...draft!, problem: undefined, drawing: { neighbor: true, points: [], shift: 0 } }),
    undo: () => setDraft(undoPoint(draft!)),
    finish: () => put(closeRing(draft!, taken)),
    simulate: () => openPanel(draft!),
    /** Membuang gambar yang belum jadi. Kalau sudah ada petak yang jadi, kembali ke panelnya. */
    cancel: () => {
      if (draft!.drawing && field) put({ own: draft!.own, neighbors: draft!.neighbors })
      else setDraft(undefined)
    },
    add: () => (adding.current = true),
    closing: () => setPanel('closing'),
    closed: () => {
      setPanel(undefined)
      if (!adding.current) return
      // Disimpan setelah panelnya hilang, jadi isinya tidak berubah selama menutup.
      adding.current = false
      setDraft(undefined)
      onAdd(addDraft(draft!, fields, today))
    },
    hold: (at: Point, scale: number): Hold | undefined => {
      const drag = draft && !adding.current ? startDrag(draft, tool, at, REACH / scale, taken) : undefined
      if (!drag) return
      setDraft(drag(at, false, false))
      return {
        move: (to, moved) => setDraft(drag(to, moved, false)),
        end: (to, moved) => put(drag(to, moved, true)),
        cancel: () => setDraft(draft),
      }
    },
  }
}

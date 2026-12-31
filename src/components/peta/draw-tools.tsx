import { CloseIcon, DrawPointIcon, HandIcon, MovePointIcon, UndoIcon } from '@/components/icons/line-icons'
import { Segmented } from '@/components/ui/segmented'
import { SmallButton } from '@/components/ui/small-button'
import type { Tool } from '@/lib/draw'

const icons: Record<Tool, typeof HandIcon> = {
  'Tambah titik': DrawPointIcon,
  'Geser titik': MovePointIcon,
  'Geser peta': HandIcon,
}
const all = Object.keys(icons) as Tool[]

/** Alat gambar di pojok, tepat di atas kartu petunjuk. Alat yang menyala menentukan kerja satu jari di peta. */
export function DrawTools({
  tool,
  points,
  onTool,
  onUndo,
  onCancel,
}: {
  tool: Tool
  /** Jumlah titik yang sudah ditaruh. Kosong kalau batasnya sudah tersambung. */
  points?: number
  onTool: (tool: Tool) => void
  onUndo: () => void
  onCancel: () => void
}) {
  const drawing = points !== undefined
  return (
    <div role="group" aria-label="Alat gambar" className="draw-tools glass-night">
      <Segmented
        label="Kerja jari di peta"
        options={drawing ? all : all.slice(1)}
        value={tool}
        icon={(option) => {
          const ToolIcon = icons[option]
          return <ToolIcon />
        }}
        onChange={onTool}
      />
      <i aria-hidden className="mx-[2px] h-[24px] border-l border-white/20" />
      {drawing && <SmallButton label="Hapus titik terakhir" icon={<UndoIcon />} disabled={!points} onClick={onUndo} />}
      <SmallButton label="Batal menggambar" icon={<CloseIcon />} onClick={onCancel} />
    </div>
  )
}

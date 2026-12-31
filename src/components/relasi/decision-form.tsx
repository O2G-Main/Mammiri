import { useRef, useState } from 'react'
import { CheckIcon } from '@/components/icons/line-icons'
import { ChoiceCards } from '@/components/ui/choice-cards'
import { MorphDialog } from '@/components/ui/morph-dialog'
import { reasons } from '@/lib/decisions'
import { uncapital } from '@/lib/utils'

/** Tombol yang berubah bentuk jadi formulir: apa keputusannya dan kenapa. */
export function DecisionForm({ choices, onSave }: { choices: string[]; onSave: (choice: string, reason: string) => void }) {
  // Tombol yang dipencet, selama formulirnya terbuka.
  const [button, setButton] = useState<HTMLElement | null>(null)
  const [choice, setChoice] = useState<string>()
  const [reason, setReason] = useState<string>()
  // Baru disimpan setelah formulirnya tertutup, karena tombolnya bisa ikut hilang.
  const saved = useRef(false)
  // Kalau pilihannya cuma satu, tidak perlu ditanya lagi.
  const [only, more] = choices
  const picked = more ? choice : only
  const title = more ? 'Catat keputusan' : `Pilih ${uncapital(only)}`

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={(e) => {
          setChoice(undefined)
          setReason(undefined)
          setButton(e.currentTarget)
        }}
        className="sheet-button sheet-button-main card-button"
      >
        <CheckIcon />
        {title}
      </button>
      {button && (
        <MorphDialog from={button} title={title} icon={<CheckIcon />} onClose={() => {
            setButton(null)
            if (saved.current) onSave(picked!, reason!)
            saved.current = false
          }}>
          {(close) => (
            <form
              className="grid gap-[16px] pb-[8px]"
              onSubmit={(e) => {
                e.preventDefault()
                if (!picked || !reason) return
                saved.current = true
                close()
              }}
            >
              {more && (
                <ChoiceCards legend="Apa yang kamu pilih?" value={choice} choices={choices.map(asChoice)} onChange={setChoice} />
              )}
              <ChoiceCards legend="Apa alasan utamanya?" value={reason} choices={reasons.map(asChoice)} onChange={setReason} />
              <button type="submit" disabled={!picked || !reason} className="sheet-button sheet-button-main card-button">
                Simpan
              </button>
            </form>
          )}
        </MorphDialog>
      )}
    </>
  )
}

const asChoice = (text: string) => ({ value: text, label: text })

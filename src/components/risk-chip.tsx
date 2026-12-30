import type { CSSProperties } from 'react'
import { riskColor } from '@/lib/fields'
import type { Risk } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Label kaca berwarna: "Risiko tinggi". Letaknya diatur lewat `className`. */
export function RiskChip({ risk, className }: { risk: Risk; className: string }) {
  return (
    <span
      style={{ '--glass-color': riskColor[risk] } as CSSProperties}
      className={cn('glass-risk rounded-full px-[10px] py-[4px] text-[min(0.6875rem,16px)] leading-snug font-semibold', className)}
    >
      Risiko {risk}
    </span>
  )
}

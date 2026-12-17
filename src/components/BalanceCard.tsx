import { useMemo } from 'react'
import { money } from '../lib/dates'
import { tr } from '../i18n'

interface Props {
  income: number
  expense: number
  lessonsDone: number
  lessonsTotal: number // not counting cancelled
  pending: number // fees of lessons still waiting to be paid
  date?: string // ISO day, printed as the note's serial
}

// Guilloche: the fine interlaced curves printed on banknotes, drawn as
// hypotrochoids. Several with different pen offsets lay over each other.
function rosette(R: number, r: number, d: number, steps = 900) {
  const k = (R - r) / r
  const turns = r / gcd(R, r)
  let p = ''
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 * turns
    const x = 180 + (R - r) * Math.cos(t) + d * Math.cos(k * t)
    const y = 180 + (R - r) * Math.sin(t) - d * Math.sin(k * t)
    p += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)
  }
  return p
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

export function BalanceCard({ income, expense, lessonsDone, lessonsTotal, pending, date }: Props) {
  const net = income - expense
  const sign = net < 0 ? '−' : ''
  const paths = useMemo(() => [rosette(150, 49, 62), rosette(150, 49, 48), rosette(150, 49, 34), rosette(150, 49, 20), rosette(120, 37, 28)], [])
  const serial = (date ?? '').replace(/-/g, '')
  const micro = Array(6).fill('CASH FLOW · ΚΑΘΑΡΟ ΥΠΟΛΟΙΠΟ ·').join(' ')
  return (
    <section aria-label={tr('Καθαρό υπόλοιπο ημέρας')}>
      <div className="note">
        <svg className="guil" viewBox="0 0 360 360" aria-hidden="true">
          {paths.map((d, i) => <path key={i} d={d} />)}
        </svg>
        <div className="micro" aria-hidden="true">{micro}</div>
        <div className="relative mt-3">
          <p className="mono text-[11px] uppercase tracking-[.16em] text-[color:var(--ink2)]">{tr('Καθαρό υπόλοιπο ημέρας')}</p>
          <p className={`amount mt-2 text-[52px] ${net < 0 ? 'text-[color:var(--vermilion)]' : 'text-[color:var(--ink)]'}`}>{sign}{money(Math.abs(net))}</p>
        </div>
        <div className="relative mt-6 flex items-end justify-between">
          <p className="serial">{`A ${serial.slice(4)} ${serial.slice(0, 4)}`.trim()}</p>
          {lessonsTotal > 0 && (
            <p className="mono text-right text-[11px] leading-4 text-[color:var(--ink2)]">{tr('Ραντεβού {0}/{1}', lessonsDone, lessonsTotal)}<br />{pending > 0 ? tr('Εκκρεμούν {0}', money(pending)) : tr('Όλα πληρώθηκαν ✓')}</p>
          )}
        </div>
        <div className="micro mt-3" aria-hidden="true">{micro}</div>
      </div>
      <div className="plates">
        <div className="plate">
          <small className="text-[color:var(--income)]">+ {tr('Έσοδα')}</small>
          <b>{money(income)}</b>
        </div>
        <div className="plate">
          <small className="text-[color:var(--vermilion)]">− {tr('Έξοδα')}</small>
          <b>{money(expense)}</b>
        </div>
      </div>
    </section>
  )
}

import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { money } from '../lib/dates'
import { tr } from '../i18n'

interface Props {
  income: number
  expense: number
  lessonsDone: number
  lessonsTotal: number // not counting cancelled
  pending: number // fees of lessons still waiting to be paid
}

export function BalanceCard({ income, expense, lessonsDone, lessonsTotal, pending }: Props) {
  const net = income - expense
  const total = income + expense
  const inShare = total > 0 ? (income / total) * 100 : 50
  return (
    <div className="flow-card">
      <svg className="wave" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 50 C60 20 120 80 200 50 S340 20 400 50 V90 H0Z" fill="#7de3f4" fillOpacity=".35" />
        <path d="M0 65 C70 40 130 90 210 62 S340 40 400 66 V90 H0Z" fill="#9ec5ff" fillOpacity=".3" />
      </svg>
      <div className="relative">
        <p className="text-sm text-white/70">{tr('Καθαρό υπόλοιπο ημέρας')}</p>
        <p className={`font-display mt-1 text-5xl font-bold ${net < 0 ? 'text-[#ffb4c0]' : 'text-white'}`}>{money(net)}</p>
        <div className="mt-5">
          <div className="flow-bar">
            <i style={{ width: `${inShare}%`, background: '#5eead4' }} />
            <i style={{ width: `${100 - inShare}%`, background: '#fb7185' }} />
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="flex items-center gap-1 text-[#99f6e4]"><ArrowUpRight size={15} /> {tr('Έσοδα')} <b className="font-display ml-1 text-base text-white">{money(income)}</b></span>
            <span className="flex items-center gap-1 text-[#fda4af]"><ArrowDownRight size={15} /> {tr('Έξοδα')} <b className="font-display ml-1 text-base text-white">{money(expense)}</b></span>
          </div>
        </div>
        {lessonsTotal > 0 && (
          <p className="mt-4 text-xs text-white/70">
            {tr('Ραντεβού {0}/{1}', lessonsDone, lessonsTotal)} · {pending > 0 ? tr('Εκκρεμούν {0}', money(pending)) : tr('Όλα πληρώθηκαν ✓')}
          </p>
        )}
      </div>
    </div>
  )
}

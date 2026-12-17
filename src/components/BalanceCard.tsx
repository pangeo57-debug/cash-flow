import { useEffect, useState } from 'react'
import { money } from '../lib/dates'
import { tr } from '../i18n'

interface Props {
  income: number
  expense: number
  lessonsDone: number
  lessonsTotal: number // not counting cancelled
  pending: number // fees of lessons still waiting to be paid
}

// A 270° instrument dial: the day's income fills it clockwise (verdigris),
// the day's expense takes the rest (garnet). The needle sits where they meet.
const R = 112
const C = 2 * Math.PI * R
const SPAN = (270 / 360) * C
const GAP = 7

export function BalanceCard({ income, expense, lessonsDone, lessonsTotal, pending }: Props) {
  const net = income - expense
  const total = income + expense
  const inLen = total > 0 ? Math.max(0, (income / total) * SPAN - (income > 0 && expense > 0 ? GAP / 2 : 0)) : 0
  const exLen = total > 0 ? Math.max(0, (expense / total) * SPAN - (income > 0 && expense > 0 ? GAP / 2 : 0)) : 0
  const [on, setOn] = useState(false)
  useEffect(() => { const id = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(id) }, [])
  const start = 135 // degrees: the dial opens at the bottom
  const needle = start + (total > 0 ? (income / total) * 270 : 0)
  const ticks = Array.from({ length: 55 }, (_, i) => i)
  const caps = (x: string) => x.normalize('NFD').replace(/[\u0300-\u0344]/g, '').toUpperCase()
  const sign = net < 0 ? '−' : ''
  const abs = money(Math.abs(net))
  return (
    <section aria-label={tr('Καθαρό υπόλοιπο ημέρας')}>
      <div className="dial">
        <svg viewBox="0 0 300 300" role="img" aria-label={`${sign}${abs}`}>
          <defs>
            <linearGradient id="gIn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5fd3b0" /><stop offset="1" stopColor="#c9f2e2" /></linearGradient>
            <linearGradient id="gEx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e5566d" /><stop offset="1" stopColor="#f4a0ad" /></linearGradient>
            <radialGradient id="gFace" cx=".5" cy=".4" r=".7"><stop offset="0" stopColor="#262031" /><stop offset="1" stopColor="#0f0d16" /></radialGradient>
          </defs>
          <circle cx="150" cy="150" r="146" fill="url(#gFace)" stroke="rgb(236 220 176 / .22)" strokeWidth="1" />
          <circle cx="150" cy="150" r="140" fill="none" stroke="rgb(236 220 176 / .08)" strokeWidth="1" />
          {ticks.map((i) => {
            const a = ((start + (i / 54) * 270) * Math.PI) / 180
            const long = i % 9 === 0
            const r1 = 134, r2 = long ? 124 : 129
            return <line key={i} x1={150 + r1 * Math.cos(a)} y1={150 + r1 * Math.sin(a)} x2={150 + r2 * Math.cos(a)} y2={150 + r2 * Math.sin(a)} stroke={long ? '#ecdcb0' : 'rgb(236 220 176 / .35)'} strokeWidth={long ? 1.6 : 1} />
          })}
          <g className="dial-sweep">
            <circle className="arc" cx="150" cy="150" r={R} fill="none" stroke="rgb(236 220 176 / .1)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${SPAN} ${C}`} transform={`rotate(${start} 150 150)`} />
            {inLen > 0 && <circle className="arc" cx="150" cy="150" r={R} fill="none" stroke="url(#gIn)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${on ? inLen : 0} ${C}`} transform={`rotate(${start} 150 150)`} />}
            {exLen > 0 && <circle className="arc" cx="150" cy="150" r={R} fill="none" stroke="url(#gEx)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${on ? exLen : 0} ${C}`} transform={`rotate(${start + ((SPAN - exLen) / C) * 360} 150 150)`} />}
          </g>
          {total > 0 && <circle cx={150 + R * Math.cos((needle * Math.PI) / 180)} cy={150 + R * Math.sin((needle * Math.PI) / 180)} r="5" fill="#0f0d16" stroke="#ecdcb0" strokeWidth="2" />}
        </svg>
        <div className="centre">
          <p className="text-[11px] tracking-[.18em] text-[#ecdcb0]/70">{caps(tr('Καθαρό υπόλοιπο ημέρας'))}</p>
          <p className={`serif num mt-1 text-[44px] font-semibold leading-none ${net < 0 ? 'text-[#f4a0ad]' : 'text-[#f3efe6]'}`}>{sign}{abs}</p>
          {lessonsTotal > 0 && (
            <p className="mt-3 text-xs text-[#9e9890]">{tr('Ραντεβού {0}/{1}', lessonsDone, lessonsTotal)}<br />{pending > 0 ? tr('Εκκρεμούν {0}', money(pending)) : tr('Όλα πληρώθηκαν ✓')}</p>
          )}
        </div>
      </div>
      <div className="ledger-split mt-2">
        <div className="px-1 py-3 text-center">
          <p className="text-[11px] tracking-[.16em] text-[#5fd3b0]">{caps(tr('Έσοδα'))}</p>
          <p className="serif num mt-1 text-xl font-medium text-slate-100">{money(income)}</p>
        </div>
        <i />
        <div className="px-1 py-3 text-center">
          <p className="text-[11px] tracking-[.16em] text-[#f08a9b]">{caps(tr('Έξοδα'))}</p>
          <p className="serif num mt-1 text-xl font-medium text-slate-100">{money(expense)}</p>
        </div>
      </div>
    </section>
  )
}

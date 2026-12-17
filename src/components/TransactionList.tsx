import { Trash2, Zap } from 'lucide-react'
import type { Transaction } from '../types'
import { findCategory } from '../constants'
import { money } from '../lib/dates'
import { tr } from '../i18n'

export function TransactionList({ items, onDelete, onEdit }: { items: Transaction[]; onDelete: (id: string) => void; onEdit: (t: Transaction) => void }) {
  const sorted = [...items].sort((a, b) => b.createdAt - a.createdAt)
  return (
    <section>
      <h2 className="eyebrow-rule serif mb-1 text-lg font-medium italic text-[color:var(--champagne)]">{tr('Κινήσεις ημέρας')}</h2>
      {sorted.length === 0 && <p className="rounded-2xl border border-dashed border-fg/10 py-6 text-center text-sm text-slate-500">{tr('Καμία κίνηση')}</p>}
      <ul>
        {sorted.map((t) => {
          const c = findCategory(t.category)
          const Icon = c.icon
          const inc = t.type === 'income'
          return (
            <li key={t.id} className="ledger-row">
              <button disabled={!!t.lessonId} onClick={() => onEdit(t)} className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default">
                <span className="rounded-full p-2" style={{ boxShadow: `inset 0 0 0 1px ${c.color}66`, color: c.color }}><Icon size={16} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 truncate text-sm font-medium text-fg">{c.label}{t.source === 'auto' && <Zap size={12} className="shrink-0 text-amber-400" aria-label={tr('Αυτόματη καταγραφή')} />}</span>
                  {t.note && <span className="block truncate text-xs text-slate-400">{t.note}</span>}
                </span>
                <span className={`serif num text-[17px] font-medium ${inc ? 'text-[#5fd3b0]' : 'text-[#f08a9b]'}`}>{inc ? '+' : '−'}{money(t.amount)}</span>
              </button>
              <button onClick={() => onDelete(t.id)} aria-label={tr('Διαγραφή')} className="rounded-full p-1.5 text-slate-500 active:scale-95"><Trash2 size={15} /></button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

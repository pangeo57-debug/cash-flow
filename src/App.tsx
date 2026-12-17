import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { BarChart3, CalendarDays, ClipboardPaste, Mic, LineChart, CalendarRange, ChevronLeft, SettingsIcon, ChevronRight, Minus, Plus } from 'lucide-react'
import { useAppData } from './store'
import { addDays, formatLong, periodRange, todayISO } from './lib/dates'
import { BalanceCard } from './components/BalanceCard'
import { Schedule } from './components/Schedule'
import { TransactionList } from './components/TransactionList'
import { TransactionSheet } from './components/TransactionSheet'
import { LessonSheet } from './components/LessonSheet'
import { useTheme } from './theme'
import { useCloudSync } from './useSync'
import { QuickAdd } from './components/QuickAdd'
import { LockScreen } from './components/LockScreen'
import { loadLock } from './lib/lock'
import { parseMessage } from './lib/message'
import { guessCategory } from './lib/autocat'
import { findCategory } from './constants'
import { ackPayments, isConfigured, loadCfg, pullPayments } from './lib/cloud'
import { Settings } from './components/Settings'
import { RecurringSheet } from './components/RecurringSheet'
import { holidayName } from './lib/holidays'
import { Week } from './components/Week'
import { SlotSheet } from './components/SlotSheet'
import type { Lesson, RecurringTx, Transaction, TxType, WeeklySlot } from './types'
import { tr, useLang } from './i18n'

// recharts is heavy: load it only when the stats tab is opened
const Analytics = lazy(() => import('./components/Analytics').then((m) => ({ default: m.Analytics })))

const Overall = lazy(() => import('./components/Overall').then((m) => ({ default: m.Overall })))

type Tab = 'today' | 'week' | 'stats' | 'overall' | 'settings'

const tabs = () => [['today', tr('Μέρα'), CalendarDays], ['week', tr('Εβδομάδα'), CalendarRange], ['stats', tr('Στατιστικά'), BarChart3], ['overall', tr('Συνολικά'), LineChart], ['settings', tr('Ρυθμίσεις'), SettingsIcon]] as const

export default function App() {
  useLang() // re-render the whole tree when the language changes
  const { data, ready, storageError, addTransaction, deleteTransaction, saveLesson, setLessonStatus, deleteLesson, ensureRange, saveSlot, saveWeekAsProgramme, deleteSlot, ensureRecurring, saveRecurring, deleteRecurring, updateSettings, replaceData, updateTransaction, importInbox, importEntries } = useAppData()
  const theme = useTheme()
  const [tab, setTab] = useState<Tab>('today')
  const [date, setDate] = useState(todayISO())
  const [txSheet, setTxSheet] = useState<TxType | null>(null)
  const [lessonSheet, setLessonSheet] = useState<{ lesson?: Lesson } | null>(null)

  const [week, setWeek] = useState(() => periodRange('week', todayISO()))
  const [quickOpen, setQuickOpen] = useState(false)
  const [plusOpen, setPlusOpen] = useState(false)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [recSheet, setRecSheet] = useState<{ item?: RecurringTx } | null>(null)
  const [slotSheet, setSlotSheet] = useState<{ slot?: WeeklySlot } | null>(null)

  // Generate lessons from the weekly programme for what's on screen
  useEffect(() => {
    if (!ready) return
    ensureRange(date, date)
    ensureRange(week.from, week.to)
  }, [ready, date, week.from, week.to, data.weeklySlots, ensureRange])

  const [locked, setLocked] = useState(() => !!loadLock())
  const hiddenAt = useRef(0)
  useEffect(() => {
    // lock again after the app has been in the background for the configured time
    const onVis = () => {
      const cfg = loadLock()
      if (!cfg) return
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now()
      else if (hiddenAt.current && Date.now() - hiddenAt.current >= cfg.timeout * 1000) setLocked(true)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])
  const sync = useCloudSync(data, ready, replaceData)
  const [toast, setToast] = useState<string | null>(null)
  const importRef = useRef(importEntries)
  importRef.current = importEntries
  const syncing = useRef(false)

  // Pull payments the iPhone Shortcut dropped in the cloud mailbox (no-op until it's set up in Settings)
  const syncCloud = useCallback(async (): Promise<{ added: number; invalid?: number; error?: string }> => {
    if (storageError) return { added: 0, error: 'local-storage-unavailable' }
    const cfg = loadCfg()
    if (!isConfigured(cfg)) return { added: 0, error: 'not-configured' }
    if (syncing.current) return { added: 0 }
    syncing.current = true
    try {
      const { entries, invalid } = await pullPayments(cfg)
      const r = await importRef.current(entries)
      // Acknowledge only rows that parsed successfully and are now safely stored.
      const ackIds = entries.map((entry) => Number(entry.id.slice(3))).filter(Number.isFinite)
      await ackPayments(cfg, ackIds)
      if (r.added) setToast(tr('⚡ Καταγράφηκαν αυτόματα {0} {1}', r.added, r.added === 1 ? tr('πληρωμή') : tr('πληρωμές')))
      if (invalid) setToast(tr('⚠ {0} πληρωμές δεν διαβάστηκαν και έμειναν στη θυρίδα για έλεγχο.', invalid))
      return { added: r.added, invalid }
    } catch (e) {
      return { added: 0, error: e instanceof Error ? e.message : 'error' }
    } finally {
      syncing.current = false
    }
  }, [storageError])

  // A bank message pasted by hand (e.g. copied from Viber)
  const pasteMessage = async (text: string, day: string): Promise<{ ok: boolean; summary?: string }> => {
    const e = parseMessage(`msg:${Date.now()}`, day, text)
    if (!e) return { ok: false }
    await importEntries([e])
    const cat = e.type === 'income' ? 'Άλλο Έσοδο' : guessCategory(e.merchant, data.settings.merchantRules)
    return { ok: true, summary: `${e.type === 'income' ? '+' : '−'}${e.amount.toFixed(2).replace('.', ',')} € · ${e.merchant || '—'} (${findCategory(cat).label})` }
  }

  // One tap: read the copied bank message from the clipboard and record it for the day on screen
  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText()
      const r = await pasteMessage(text, date)
      setToast(r.ok ? `📋 ${r.summary}` : tr('Δεν βρέθηκε ποσό στο μήνυμα που αντέγραψες'))
    } catch {
      setToast(tr('Δεν επιτράπηκε η επικόλληση από το πρόχειρο'))
    }
  }

  useEffect(() => {
    if (!ready) return
    void syncCloud()
    const onVisible = () => document.visibilityState === 'visible' && void syncCloud()
    document.addEventListener('visibilitychange', onVisible)
    const timer = setInterval(onVisible, 60000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(timer)
    }
  }, [ready, syncCloud])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (ready) ensureRecurring()
  }, [ready, date, data.recurring, ensureRecurring])

  if (locked) return <LockScreen onUnlock={() => setLocked(false)} />
  if (!ready) return null

  const holiday = (iso: string) => holidayName(iso, data.settings.region)

  const dayTx = data.transactions.filter((t) => t.date === date)
  const dayLessons = data.lessons.filter((l) => l.date === date)
  const income = dayTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = dayTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const active = dayLessons.filter((l) => l.status !== 'cancelled')
  const pending = active.filter((l) => l.status === 'scheduled').reduce((a, l) => a + l.fee, 0)
  const lastFee = [...data.lessons].sort((a, b) => b.date.localeCompare(a.date))[0]?.fee ?? 20

  return (
    <div className="mx-auto flex h-full max-w-lg flex-col bg-page lg:max-w-none lg:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col gap-1 border-r border-fg/10 bg-slate-900 p-4 lg:flex">
        <div className="mb-4 flex items-center gap-3 px-2 pt-2">
          <img src="./icon-192.png" alt="" className="h-10 w-10 rounded-xl" />
          <span className="text-lg font-bold text-fg">Cash Flow</span>
        </div>
        {tabs().map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${tab === id ? 'bg-indigo-500/15 text-indigo-400' : 'text-slate-400 hover:bg-fg/5'}`}>
            <Icon size={20} /> {label}
          </button>
        ))}
      </aside>
      {tab !== 'today' && tab !== 'settings' && (
        <button onClick={() => setTab('settings')} aria-label={tr('Ρυθμίσεις')} className="fixed right-4 z-20 rounded-full border border-[color:var(--hair)] bg-slate-950/80 p-2 text-[color:var(--champagne)] active:scale-95 lg:hidden" style={{ top: 'max(1rem, env(safe-area-inset-top))' }}><SettingsIcon size={18} /></button>
      )}
      <main className="flex-1 overflow-y-auto px-4 pb-36 safe-t lg:px-8 lg:pb-28">
        <div className="mx-auto w-full lg:max-w-5xl">
        {storageError && <div role="alert" className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">{tr('{0} Κάνε λήψη αντιγράφου ασφαλείας πριν κλείσεις την εφαρμογή.', storageError)}</div>}
        {tab === 'today' ? (
          <div className="space-y-6 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-6 lg:space-y-0">
            <header className="flex items-end justify-between lg:col-span-2">
              <button onClick={() => setDate(todayISO())} className="text-left">
                <p className="text-[11px] tracking-[.2em] text-[color:var(--champagne)]/70">{(date === todayISO() ? tr('Σήμερα') : tr('Μέρα')).normalize('NFD').replace(/[\u0300-\u0344]/g, '').toUpperCase()}</p>
                <p className="serif mt-0.5 text-[28px] font-medium capitalize leading-[1.05] text-slate-100">{formatLong(date)}</p>
                {holiday(date) && <p className="mt-1 text-xs font-medium text-amber-300">{tr('🎉 Αργία: {0}', holiday(date))}</p>}
                {date !== todayISO() && <p className="mt-1 text-xs text-indigo-300">{tr('Πάτα για σήμερα')}</p>}
              </button>
              <div className="flex gap-2 pb-1">
                <button onClick={() => setTab('settings')} aria-label={tr('Ρυθμίσεις')} className="rounded-full border border-[color:var(--hair)] p-2 text-[color:var(--champagne)] active:scale-95"><SettingsIcon size={18} /></button>
                <button onClick={() => setDate(addDays(date, -1))} aria-label={tr('Προηγούμενη ημέρα')} className="rounded-full border border-[color:var(--hair)] p-2 text-[color:var(--champagne)] active:scale-95"><ChevronLeft size={18} /></button>
                <button onClick={() => setDate(addDays(date, 1))} aria-label={tr('Επόμενη ημέρα')} className="rounded-full border border-[color:var(--hair)] p-2 text-[color:var(--champagne)] active:scale-95"><ChevronRight size={18} /></button>
              </div>
            </header>
            <div className="lg:col-start-1 lg:row-start-2">
  <BalanceCard income={income} expense={expense} lessonsDone={active.length - active.filter((l) => l.status === 'scheduled').length} lessonsTotal={active.length} pending={pending} />
            </div>
            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-2">
  <Schedule lessons={dayLessons} onAdd={() => setLessonSheet({})} onEdit={(lesson) => setLessonSheet({ lesson })} onStatus={setLessonStatus} />
            </div>
            <div className="lg:col-start-1 lg:row-start-3">
  <TransactionList items={dayTx} onDelete={deleteTransaction} onEdit={setEditTx} />
            </div>
          </div>
        ) : tab === 'week' ? (
          <Week
            from={week.from}
            to={week.to}
            setRange={(from, to) => setWeek({ from, to })}
            lessons={data.lessons}
            slots={data.weeklySlots}
            onOpenDay={(d) => { setDate(d); setTab('today') }}
            onAddSlot={() => setSlotSheet({})}
            onEditSlot={(slot) => setSlotSheet({ slot })}
            onSaveWeek={saveWeekAsProgramme}
            holiday={holiday}
            onStatus={setLessonStatus}
          />
        ) : tab === 'overall' ? (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-fg">{tr('Συνολικά')}</h1>
            <Suspense fallback={<p className="py-10 text-center text-sm text-slate-500">{tr('Φόρτωση…')}</p>}>
              <Overall data={data} isLight={theme.isLight} />
            </Suspense>
          </div>
        ) : tab === 'settings' ? (
          <Settings data={data} onSettings={updateSettings} onAdd={() => setRecSheet({})} onEdit={(item) => setRecSheet({ item })} onImport={replaceData} onImportInbox={importInbox} onSync={syncCloud} onPasteMessage={pasteMessage} sync={sync.state} onSyncNow={sync.syncNow} theme={theme.pref} onTheme={theme.choose} />
        ) : (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-fg">{tr('Στατιστικά')}</h1>
            <Suspense fallback={<p className="py-10 text-center text-sm text-slate-500">{tr('Φόρτωση…')}</p>}>
              <Analytics data={data} anchor={date} isLight={theme.isLight} />
            </Suspense>
          </div>
        )}
        </div>
      </main>

      {plusOpen && (
        <div className="plus-menu" onClick={() => setPlusOpen(false)}>
          <button onClick={() => { setPlusOpen(false); setTxSheet('income') }}><Plus size={18} className="text-[#5fd3b0]" /> {tr('Έσοδο')}</button>
          <button onClick={() => { setPlusOpen(false); setTxSheet('expense') }}><Minus size={18} className="text-[#f08a9b]" /> {tr('Έξοδο')}</button>
          <button onClick={() => { setPlusOpen(false); setQuickOpen(true) }}><Mic size={18} className="text-indigo-300" /> {tr('Φωνητική καταγραφή')}</button>
          <button onClick={() => { setPlusOpen(false); void pasteFromClipboard() }}><ClipboardPaste size={18} className="text-indigo-300" /> {tr('Καταγραφή από αντιγραμμένο μήνυμα')}</button>
        </div>
      )}

      <nav className="dock lg:hidden">
        {tabs().slice(0, 2).map(([id, label, Icon]) => (
          <button key={id} onClick={() => { setTab(id); setPlusOpen(false) }} className={`tab ${tab === id ? 'on' : ''}`}><Icon size={22} />{label}</button>
        ))}
        <button aria-label={tr('Προσθήκη')} aria-expanded={plusOpen} onClick={() => { if (tab !== 'today') setTab('today'); setPlusOpen((v) => !v) }} className={`plus ${plusOpen ? 'open' : ''}`}><Plus size={28} strokeWidth={2.4} /></button>
        {tabs().slice(2, 4).map(([id, label, Icon]) => (
          <button key={id} onClick={() => { setTab(id); setPlusOpen(false) }} className={`tab ${tab === id ? 'on' : ''}`}><Icon size={22} />{label}</button>
        ))}
      </nav>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-fg shadow-lg ring-1 ring-fg/10">{toast}</div>
        </div>
      )}
      {quickOpen && (
        <QuickAdd
          learned={data.settings.merchantRules}
          onClose={() => setQuickOpen(false)}
          onSave={(v) => { addTransaction({ ...v, date }); setQuickOpen(false); setToast(`${v.type === 'income' ? '+' : '−'}${v.amount.toFixed(2).replace('.', ',')} € · ${v.note || ''}`) }}
        />
      )}
      {editTx && (
        <TransactionSheet
          type={editTx.type}
          initial={{ category: editTx.category, amount: editTx.amount, note: editTx.note }}
          onClose={() => setEditTx(null)}
          onSave={(v) => { updateTransaction(editTx.id, v); setEditTx(null) }}
        />
      )}
      {recSheet && (
        <RecurringSheet
          item={recSheet.item}
          onClose={() => setRecSheet(null)}
          onSave={(v) => { saveRecurring(v); setRecSheet(null) }}
          onDelete={recSheet.item ? () => { deleteRecurring(recSheet.item!.id); setRecSheet(null) } : undefined}
        />
      )}
      {slotSheet && (
        <SlotSheet
          slot={slotSheet.slot}
          weekday={(new Date(week.from + 'T00:00').getDay() + 6) % 7}
          defaultFee={lastFee}
          onClose={() => setSlotSheet(null)}
          onSave={(v) => { saveSlot(v); setSlotSheet(null) }}
          onDelete={slotSheet.slot ? () => { deleteSlot(slotSheet.slot!.id); setSlotSheet(null) } : undefined}
        />
      )}
      {txSheet && (
        <TransactionSheet
          type={txSheet}
          onClose={() => setTxSheet(null)}
          onSave={(v) => {
            addTransaction({ type: txSheet, date, ...v })
            setTxSheet(null)
          }}
        />
      )}
      {lessonSheet && (
        <LessonSheet
          lesson={lessonSheet.lesson}
          date={date}
          defaultFee={lastFee}
          onClose={() => setLessonSheet(null)}
          onSave={(v) => {
            saveLesson(v)
            setLessonSheet(null)
          }}
          onDelete={lessonSheet.lesson ? () => { deleteLesson(lessonSheet.lesson!.id); setLessonSheet(null) } : undefined}
        />
      )}
    </div>
  )
}

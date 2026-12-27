import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Task } from '../types'
import { computeCPM } from '../utils/cpm'
import type { Lang } from '../i18n'

const TEXT = {
  de: { title: 'Zeitplan', hint: 'Balken ziehen verschiebt den Start, der rechte Griff ändert die Dauer. Nachfolger rücken mit.', planned: 'Gespeicherter Plan', critical: 'Kritisch', other: 'Mit Puffer', end: 'Projektende', same: 'wie gespeichert', later: 'Tage später', earlier: 'Tage früher', reset: 'Zurücksetzen', days: 'Tage', move: 'Verschieben', resize: 'Dauer ändern' },
  en: { title: 'Schedule', hint: 'Drag a bar to move its start, the right handle changes the duration. Successors move with it.', planned: 'Saved plan', critical: 'Critical', other: 'With slack', end: 'Project end', same: 'as saved', later: 'days later', earlier: 'days earlier', reset: 'Reset', days: 'days', move: 'Move', resize: 'Change duration' },
  ar: { title: 'الجدول الزمني', hint: 'اسحب الشريط لتغيير البداية، والمقبض الأيمن لتغيير المدة. تتحرك المهام التالية معه.', planned: 'الخطة المحفوظة', critical: 'حرج', other: 'مع فائض', end: 'نهاية المشروع', same: 'كما هو محفوظ', later: 'أيام تأخير', earlier: 'أيام أبكر', reset: 'إعادة', days: 'يوم', move: 'تحريك', resize: 'تغيير المدة' },
}

type Drag = { id: string; mode: 'move' | 'size'; x: number; lag: number; duration: number; perDay: number; scale: number }

/** Gantt chart that can be edited by dragging. The saved plan stays visible underneath for comparison. */
export default function InteractiveGantt({ tasks, baseline, lang, onChange }: { tasks: Task[]; baseline: Task[]; lang: Lang; onChange: (next: Task[]) => void }) {
  const x = TEXT[lang]
  const track = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const cpm = computeCPM(tasks)
  const base = computeCPM(baseline)
  if (cpm.hasCycle || tasks.length === 0) return null

  // The axis is frozen while dragging so the bar stays under the pointer.
  const scale = drag?.scale ?? Math.ceil(Math.max(cpm.projectDuration, base.projectDuration, 1) * 1.15)
  const pct = (v: number) => `${(v / scale) * 100}%`
  const delta = cpm.projectDuration - base.projectDuration
  const changed = JSON.stringify(tasks) !== JSON.stringify(baseline)
  const ordered = [...tasks].sort((a, b) => cpm.order.indexOf(a.id) - cpm.order.indexOf(b.id))
  const patch = (id: string, p: Partial<Task>) => onChange(tasks.map((t) => (t.id === id ? { ...t, ...p } : t)))

  const start = (e: PointerEvent, t: Task, mode: Drag['mode']) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const width = track.current?.getBoundingClientRect().width ?? 1
    setDrag({ id: t.id, mode, x: e.clientX, lag: t.lag ?? 0, duration: t.duration, perDay: width / scale, scale })
  }
  const move = (e: PointerEvent) => {
    if (!drag) return
    const d = Math.round((e.clientX - drag.x) / drag.perDay)
    const task = tasks.find((t) => t.id === drag.id)!
    if (drag.mode === 'move') {
      const lag = Math.max(0, drag.lag + d)
      if (lag !== (task.lag ?? 0)) patch(drag.id, { lag })
    } else {
      const duration = Math.max(1, drag.duration + d)
      if (duration !== task.duration) patch(drag.id, { duration })
    }
  }
  const key = (e: KeyboardEvent, t: Task) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    if (e.shiftKey) patch(t.id, { duration: Math.max(1, t.duration + d) })
    else patch(t.id, { lag: Math.max(0, (t.lag ?? 0) + d) })
  }

  return (
    <section className="border border-edge bg-surface2 rounded-lg p-4 sm:p-5 mb-8 no-print" aria-label={x.title}>
      <div className="flex items-start justify-between gap-3 flex-wrap mb-1">
        <h3 className="font-display text-lg font-semibold text-ink">{x.title}</h3>
        <div className="flex items-center gap-3">
          <p className="text-sm text-ink2" aria-live="polite">
            {x.end}: <b className="text-ink">{cpm.projectDuration} {x.days}</b>{' '}
            <b style={{ color: delta > 0 ? '#ff7a3d' : delta < 0 ? '#3fb6a8' : undefined }}>{delta === 0 ? x.same : `${Math.abs(delta)} ${delta > 0 ? x.later : x.earlier}`}</b>
          </p>
          <button onClick={() => onChange(baseline)} disabled={!changed} className="px-3 py-1.5 text-xs font-semibold border border-fieldEdge rounded text-ink2 disabled:opacity-30">{x.reset}</button>
        </div>
      </div>
      <p className="text-xs text-ink3 mb-3">{x.hint}</p>

      <ul className="space-y-1">
        {ordered.map((t, row) => {
          const r = cpm.results[t.id]
          const b = base.results[t.id]
          const bt = baseline.find((q) => q.id === t.id)
          return (
            <li key={t.id} className="grid grid-cols-1 sm:grid-cols-[minmax(84px,190px)_1fr] gap-x-3 items-center">
              <span className={`truncate text-xs sm:text-sm ${r.critical ? 'text-ink font-semibold' : 'text-ink2'}`} title={t.name}>{t.name}</span>
              <div ref={row === 0 ? track : undefined} className="relative h-9 border-s border-edge" dir="ltr">
                {b && bt && <i className="absolute bottom-1 h-1 rounded bg-ink3 opacity-50" style={{ left: pct(b.es), width: pct(bt.duration) }} />}
                {r.float > 0 && <i className="absolute top-[13px] h-0.5 bg-ink3 opacity-60" style={{ left: pct(r.ef), width: pct(r.float) }} />}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`${x.move}: ${t.name}, ${r.es} – ${r.ef} ${x.days}. ${x.resize}: Shift`}
                  onPointerDown={(e) => start(e, t, 'move')}
                  onPointerMove={move}
                  onPointerUp={() => setDrag(null)}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={(e) => key(e, t)}
                  className={`absolute top-1 h-5 rounded cursor-grab active:cursor-grabbing select-none ${r.critical ? 'bg-gold-500' : 'bg-ink3'}`}
                  style={{ left: pct(r.es), width: pct(t.duration), touchAction: 'none', minWidth: 14 }}
                >
                  <span
                    data-resize
                    onPointerDown={(e) => start(e, t, 'size')}
                    onPointerMove={move}
                    onPointerUp={() => setDrag(null)}
                    className="absolute -right-3 top-0 h-5 w-2.5 rounded-sm cursor-ew-resize bg-ink opacity-40"
                    style={{ touchAction: 'none' }}
                  />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(84px,190px)_1fr] gap-x-3 text-[11px] text-ink3 font-mono">
        <span className="hidden sm:block" />
        <div className="flex justify-between pt-1 border-t border-edge" dir="ltr">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => <span key={f}>{Math.round(scale * f)}</span>)}
        </div>
      </div>
      <p className="flex items-center gap-4 flex-wrap text-xs text-ink2 mt-3">
        <span className="flex items-center gap-1.5"><i className="inline-block w-4 h-2.5 rounded-sm bg-gold-500" />{x.critical}</span>
        <span className="flex items-center gap-1.5"><i className="inline-block w-4 h-2.5 rounded-sm bg-ink3" />{x.other}</span>
        <span className="flex items-center gap-1.5"><i className="inline-block w-4 h-1 rounded bg-ink3 opacity-50" />{x.planned}</span>
      </p>
    </section>
  )
}

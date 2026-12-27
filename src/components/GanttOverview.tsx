import type { Project } from '../types'
import { computeCPM } from '../utils/cpm'
import type { Lang } from '../i18n'

const TEXT = {
  de: { title: 'Zeitplan mit kritischem Pfad', days: 'Tage', critical: 'Kritisch', slack: 'Puffer', open: 'Analyse öffnen', day: 'Tag' },
  en: { title: 'Schedule with critical path', days: 'days', critical: 'Critical', slack: 'Slack', open: 'Open analysis', day: 'Day' },
  ar: { title: 'الجدول الزمني مع المسار الحرج', days: 'يوم', critical: 'حرج', slack: 'فائض', open: 'فتح التحليل', day: 'يوم' },
}

/** Every project as a Gantt chart: critical tasks highlighted, slack drawn as a thin tail. */
export default function GanttOverview({ projects, lang, onOpen }: { projects: Project[]; lang: Lang; onOpen: (id: string) => void }) {
  const x = TEXT[lang]
  return (
    <section className="mb-6" aria-label={x.title}>
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <h2 className="font-display text-lg font-semibold text-ink">{x.title}</h2>
        <p className="flex items-center gap-4 text-xs text-ink2">
          <span className="flex items-center gap-1.5"><i className="inline-block w-4 h-2.5 rounded-sm bg-gold-500" />{x.critical}</span>
          <span className="flex items-center gap-1.5"><i className="inline-block w-4 h-2.5 rounded-sm bg-ink3 opacity-60" />{x.slack}</span>
        </p>
      </div>
      <div className="grid gap-4">
        {projects.map((p) => {
          const cpm = computeCPM(p.tasks)
          if (cpm.hasCycle || p.tasks.length === 0) return null
          const total = Math.max(cpm.projectDuration, 1)
          const pct = (v: number) => `${(v / total) * 100}%`
          return (
            <article key={p.id} className="border border-edge rounded-lg p-4 bg-panel">
              <header className="flex items-baseline justify-between gap-3 flex-wrap mb-3">
                <h3 className="font-semibold text-ink">{p.name}</h3>
                <span className="text-sm text-ink2 font-mono">{cpm.projectDuration} {x.days}</span>
                <button onClick={() => onOpen(p.id)} className="ms-auto text-sm font-semibold text-gold-400 hover:underline">{x.open} →</button>
              </header>
              <ul className="space-y-1.5">
                {p.tasks.map((task) => {
                  const r = cpm.results[task.id]
                  if (!r) return null
                  return (
                    <li key={task.id} className="grid grid-cols-[minmax(100px,190px)_1fr] gap-3 items-center text-xs" title={`${task.name}: ${x.day} ${r.es} – ${r.ef}, ${x.slack} ${r.float}`}>
                      <span className={`truncate ${r.critical ? 'text-ink font-semibold' : 'text-ink2'}`}>{task.name}</span>
                      <div className="relative h-4" dir="ltr">
                        <i className={`absolute top-0.5 h-3 rounded-sm ${r.critical ? 'bg-gold-500' : 'bg-ink3'}`} style={{ left: pct(r.es), width: pct(task.duration) }} />
                        {r.float > 0 && <i className="absolute top-[7px] h-0.5 bg-ink3 opacity-60" style={{ left: pct(r.ef), width: pct(r.float) }} />}
                      </div>
                    </li>
                  )
                })}
              </ul>
              <div className="grid grid-cols-[minmax(100px,190px)_1fr] gap-3 mt-2 text-[11px] text-ink3 font-mono">
                <span />
                <div className="flex justify-between" dir="ltr">
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => <span key={f}>{Math.round(total * f)}</span>)}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

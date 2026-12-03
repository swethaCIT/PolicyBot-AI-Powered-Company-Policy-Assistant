import { Calendar, Megaphone } from 'lucide-react'
import { ANNOUNCEMENTS } from '../data/dashboardData'

const CATEGORY_COLORS = {
  Holiday: 'bg-sky-50 text-sky-700',
  'Policy Update': 'bg-indigo-50 text-indigo-700',
  Benefits: 'bg-emerald-50 text-emerald-700',
  'Company Event': 'bg-violet-50 text-violet-700',
}

/**
 * Company Announcements feed showing static HR updates and notices.
 */
export default function CompanyAnnouncements() {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-white shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Megaphone className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Company Announcements
            </h2>
            <p className="text-xs text-slate-500">
              Latest HR notices & policy updates
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {ANNOUNCEMENTS.map((item) => (
          <article
            key={item.id}
            className="px-5 py-4 transition-colors hover:bg-slate-50/70"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  CATEGORY_COLORS[item.category] ?? 'bg-slate-100 text-slate-700'
                }`}
              >
                {item.category}
              </span>

              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                <Calendar className="h-3 w-3" />
                {item.date}
              </span>
            </div>

            <h3 className="mt-2 text-sm font-semibold text-slate-900">
              {item.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {item.summary}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}

import { CalendarClock, FileText, Users } from 'lucide-react'
import { OVERVIEW_CARDS } from '../data/dashboardData'

const ICON_MAP = {
  Users,
  CalendarClock,
  FileText,
}

/**
 * Three-column overview grid highlighting Total Employees,
 * Leave Requests, and Company Policies.
 */
export default function OverviewCards() {
  return (
    <section aria-label="HR Overview Metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {OVERVIEW_CARDS.map((card) => {
          const Icon = ICON_MAP[card.icon]
          return (
            <div
              key={card.id}
              className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs transition-shadow hover:shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {card.value}
                  </p>
                </div>

                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.accentBg} ${card.accentText}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="font-medium text-slate-600">{card.subtitle}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                  {card.badge}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

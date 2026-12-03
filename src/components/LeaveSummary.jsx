import { CalendarDays, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { LEAVE_METRICS, LEAVE_REQUESTS } from '../data/dashboardData'

const STATUS_STYLES = {
  Approved: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    icon: CheckCircle2,
  },
  Pending: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    icon: Clock,
  },
  Declined: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    icon: XCircle,
  },
}

/**
 * Simple Leave Summary section showing monthly leave breakdown
 * and a clean list of recent static leave requests.
 */
export default function LeaveSummary() {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Leave Summary
            </h2>
            <p className="text-xs text-slate-500">
              December overview and recent requests
            </p>
          </div>
        </div>

        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          40 total days logged
        </span>
      </div>

      {/* Compact status summary */}
      <div className="grid grid-cols-3 gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3.5">
        {LEAVE_METRICS.map((metric) => (
          <div key={metric.label} className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${metric.color}`} />
              <span className="text-xs font-medium text-slate-600">
                {metric.label}
              </span>
            </div>
            <span
              className={`mt-1 w-fit rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums sm:mt-0 ${metric.pillBg}`}
            >
              {metric.count}
            </span>
          </div>
        ))}
      </div>

      {/* Recent leave requests table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs font-medium text-slate-400 uppercase">
              <th className="px-5 py-3">Employee</th>
              <th className="hidden px-4 py-3 sm:table-cell">Type</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-5 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {LEAVE_REQUESTS.map((request) => {
              const statusStyle = STATUS_STYLES[request.status]
              const StatusIcon = statusStyle.icon

              return (
                <tr
                  key={request.id}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                        {request.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {request.employee}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {request.department}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="hidden px-4 py-3.5 text-slate-600 sm:table-cell">
                    {request.type}
                  </td>

                  <td className="px-4 py-3.5">
                    <p className="text-slate-700">{request.dates}</p>
                    <p className="text-xs text-slate-400">{request.days}</p>
                  </td>

                  <td className="px-5 py-3.5 text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle.badge}`}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {request.status}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

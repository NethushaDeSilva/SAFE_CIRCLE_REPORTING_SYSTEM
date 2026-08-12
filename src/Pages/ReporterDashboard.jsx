import { Link } from "react-router-dom";
import SummaryCard from "../Components/SummaryCard";
import { SummaryCardSkeleton, TableSkeleton } from "../Components/Skeleton";
import ReporterStatusBadge from "../Components/ReporterStatusBadge";
import { useApp } from "../Context/AppContextBase";
import { useIncidents } from "../hooks/useIncidents";
import { formatDate } from "../utils/formatters";
import ReporterLayout from "./ReporterLayout";

export default function ReporterDashboard() {
  const { profile, user } = useApp();
  const { incidents, loading, stats } = useIncidents({ reporterId: user?.uid });
  const recent = incidents.slice(0, 3);
  const displayName = profile?.fullName || user?.displayName || user?.email?.split("@")[0] || "Reporter";

  return (
    <ReporterLayout>
      <header className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-muted dark:text-slate-400">
            Reporter Dashboard
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
            Welcome {displayName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-semibold text-slate-600 dark:text-slate-300">
            Track the reports submitted from your account.
          </p>
        </div>

        <Link
          to="/reporter/report"
          className="inline-flex justify-center rounded-lg bg-brand-700 px-7 py-3 font-black text-white shadow-lg transition hover:bg-brand-800"
        >
          New Incident
        </Link>
      </header>

      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }, (_, index) => <SummaryCardSkeleton key={index} />)
        ) : (
          <>
            <SummaryCard title="Total reports" value={stats.total} />
            <SummaryCard title="Awaiting assignment" value={stats.notAssigned} tone="warning" />
            <SummaryCard title="Active" value={stats.active} tone="danger" />
            <SummaryCard title="Resolved" value={stats.resolved} tone="success" />
          </>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-white/60 bg-white shadow-xl dark:border-white/10 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-black">Recent entries</h2>
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Latest 3 reports</p>
          </div>
          <Link to="/reporter/my-reports" className="text-sm font-black text-brand-700 hover:underline dark:text-white">
            View all reports
          </Link>
        </div>

        {loading ? (
          <TableSkeleton rows={3} />
        ) : recent.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-black text-slate-700 dark:text-slate-200">No incidents reported yet.</p>
            <Link
              to="/reporter/report"
              className="mt-4 inline-flex rounded-lg bg-brand-700 px-5 py-3 font-black text-white"
            >
              New Incident
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-5 py-4">Incident ID</th>
                  <th className="px-5 py-4">Incident Type</th>
                  <th className="px-5 py-4">Date Reported</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Priority</th>
                  <th className="px-5 py-4 text-center">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {recent.map((incident) => (
                  <tr key={incident.id} className="hover:bg-slate-50 dark:hover:bg-white/5">
                    <td className="px-5 py-4 font-mono text-xs text-slate-500">
                      {incident.incidentId || incident.id.slice(0, 8)}
                    </td>
                    <td className="px-5 py-4 font-black">{incident.type || "-"}</td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                      {incident.date || formatDate(incident.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{incident.location || "-"}</td>
                    <td className="px-5 py-4 font-bold">{incident.priority || "Medium"}</td>
                    <td className="px-5 py-4 text-center">
                      <ReporterStatusBadge status={incident.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/reporter/my-reports/${incident.id}`}
                        className="font-black text-brand-700 hover:underline dark:text-white"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </ReporterLayout>
  );
}

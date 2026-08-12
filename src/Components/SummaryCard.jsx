// Statistic tile used on the reporter, dispatcher and admin dashboards.
// The `tone` prop picks a colour so the four tiles can be told apart at a
// glance: neutral for totals, amber for waiting, red for urgent, green for done.
export default function SummaryCard({ title, value, tone = "default" }) {
  const tones = {
    default: { bar: "bg-brand-600", text: "text-brand-700 dark:text-brand-300" },
    warning: { bar: "bg-accent-500", text: "text-accent-700 dark:text-accent-400" },
    danger: { bar: "bg-rose-500", text: "text-rose-700 dark:text-rose-400" },
    success: { bar: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
  };

  const { bar, text } = tones[tone] || tones.default;

  return (
    <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 dark:border-white/10 dark:bg-slate-900">
      {/* Coloured edge instead of a drop shadow, so the cards stay flat. */}
      <span className={`w-1.5 shrink-0 ${bar}`} aria-hidden="true" />

      <div className="flex min-h-28 flex-1 flex-col justify-center gap-1 px-5 py-4">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
          {title}
        </p>
        <p className={`text-3xl font-bold tracking-tight sm:text-4xl ${text}`}>{value}</p>
      </div>
    </div>
  );
}

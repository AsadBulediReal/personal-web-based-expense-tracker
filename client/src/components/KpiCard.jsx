export default function KpiCard({ label, value, detail, tone = "default", icon: Icon }) {
  const tones = {
    default: "border-slate-200 bg-white",
    mint: "border-emerald-200 bg-emerald-50",
    amber: "border-amber-200 bg-amber-50",
    coral: "border-red-200 bg-red-50"
  };

  return (
    <section className={`rounded border p-4 shadow-soft ${tones[tone]}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {Icon ? <Icon className="text-slate-500" size={18} /> : null}
      </div>
      <p className="text-2xl font-bold tracking-normal">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </section>
  );
}

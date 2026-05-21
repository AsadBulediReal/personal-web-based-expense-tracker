import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, Calendar, X } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "../store/authStore.js";
import { useFinanceStore } from "../store/financeStore.js";
import { currency } from "../utils/formatters.js";

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

function buildMonthDays(year, month, spendingByDate, maxSpend) {
  const firstDay = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const leadingBlanks = firstDay.getUTCDay();
  const cells = Array.from({ length: leadingBlanks }, (_, index) => ({ key: `blank-${month}-${index}`, blank: true }));

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(Date.UTC(year, month, day));
    const key = dateKey(date);
    const spending = spendingByDate.get(key) || { total: 0, count: 0 };
    const intensity = spending.total ? Math.max(0.18, spending.total / maxSpend) : 0;

    cells.push({
      key,
      date: key,
      day,
      ...spending,
      intensity
    });
  }

  return cells;
}

export default function CalendarPage() {
  const [selectedDay, setSelectedDay] = useState(null);
  const user = useAuthStore((state) => state.user);
  const heatmap = useFinanceStore((state) => state.yearlyAnalytics?.heatmap || []);
  const currencyCode = user?.currency || "USD";
  const year = new Date().getFullYear();
  const spendingByDate = new Map(heatmap.map((day) => [day.date, day]));
  const max = Math.max(...heatmap.map((day) => day.total), 1);
  const totalSpent = heatmap.reduce((sum, day) => sum + day.total, 0);
  const spendingDays = heatmap.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-normal">Calendar</h1>
          <p className="text-sm text-slate-500">A yearly view of spending intensity</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm sm:text-right">
          <div className="rounded border border-slate-200 bg-white px-3 py-2 shadow-soft">
            <p className="text-xs text-slate-500">Spending days</p>
            <p className="font-bold">{spendingDays}</p>
          </div>
          <div className="rounded border border-slate-200 bg-white px-3 py-2 shadow-soft">
            <p className="text-xs text-slate-500">Year total</p>
            <p className="font-bold">{currency(totalSpent, currencyCode)}</p>
          </div>
        </div>
      </div>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold">{year}</p>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Less</span>
            {[0, 0.25, 0.5, 0.75, 1].map((level) => (
              <span
                key={level}
                className="h-3 w-3 rounded border border-slate-200"
                style={{ backgroundColor: level ? `rgba(22, 160, 133, ${level})` : "#f1f5f9" }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {monthNames.map((monthName, monthIndex) => {
            const cells = buildMonthDays(year, monthIndex, spendingByDate, max);

            return (
              <section key={monthName} className="rounded border border-slate-200 p-3">
                <h2 className="mb-2 text-sm font-bold">{monthName}</h2>
                <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400">
                  {weekdayNames.map((day) => (
                    <span key={day}>{day.slice(0, 1)}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {cells.map((cell) =>
                    cell.blank ? (
                      <span key={cell.key} className="aspect-square" />
                    ) : (
                      <button
                        key={cell.key}
                        onClick={() => setSelectedDay(cell)}
                        className="group relative grid aspect-square w-full place-items-center rounded border border-slate-100 text-[10px] text-slate-500 transition-transform hover:scale-110 hover:z-10"
                        aria-label={`${cell.date}: ${currency(cell.total, currencyCode)}${cell.count ? ` across ${cell.count} expense(s)` : ""}`}
                        style={{
                          backgroundColor: cell.intensity ? `rgba(22, 160, 133, ${cell.intensity})` : "#f8fafc",
                          color: cell.intensity > 0.55 ? "#ffffff" : undefined
                        }}
                      >
                        {cell.day}
                        <DayDetails cell={cell} currencyCode={currencyCode} />
                      </button>
                    )
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </section>

      {selectedDay && <DayDetailsModal cell={selectedDay} onClose={() => setSelectedDay(null)} currencyCode={currencyCode} />}
    </div>
  );
}

function DayDetails({ cell, currencyCode }) {
  if (cell.blank) return null;
  return (
    <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 hidden w-64 -translate-x-1/2 rounded border border-slate-200 bg-white p-3 text-left text-xs text-ink shadow-soft group-hover:block">
      <span className="mb-2 block border-b border-slate-100 pb-2">
        <span className="block font-bold">{cell.date}</span>
        <span className="text-slate-500">
          {cell.count ? `${currency(cell.total, currencyCode)} spending · ${cell.count} event(s)` : "No activity"}
        </span>
      </span>
      <span className="block text-slate-400 font-medium uppercase tracking-tighter text-[9px]">Click for full analytics</span>
    </span>
  );
}

function DayDetailsModal({ cell, onClose, currencyCode }) {
  const transactions = cell.transactions || [];
  const income = cell.income || 0;
  const expenses = cell.total || 0;
  const net = income - expenses;

  // Simple daily analytics
  const expenseTransactions = transactions.filter((t) => t.type === "expense");
  const categories = expenseTransactions.reduce((acc, t) => {
    acc[t.category || "Uncategorized"] = (acc[t.category || "Uncategorized"] || 0) + t.amount;
    return acc;
  }, {});
  const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm transition-all animate-in fade-in duration-200">
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-200">
        <header className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-mint/10 p-2 text-mint">
              <Calendar size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{cell.date}</h3>
              <p className="text-xs text-slate-500">Daily financial analytics & transactions</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </header>

        <main className="p-6">
          <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Opening</p>
              <p className="mt-1 font-bold text-slate-700">{currency(cell.openingBalance || 0, currencyCode)}</p>
            </div>
            <div className="rounded-lg border border-mint/20 bg-mint/5 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-mint/70">Income</p>
              <p className="mt-1 font-bold text-mint">+{currency(income, currencyCode)}</p>
            </div>
            <div className="rounded-lg border border-coral/20 bg-coral/5 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-coral/70">Expenses</p>
              <p className="mt-1 font-bold text-coral">-{currency(expenses, currencyCode)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-100 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Closing</p>
              <p className="mt-1 font-bold text-slate-900">{currency(cell.closingBalance || 0, currencyCode)}</p>
            </div>
          </div>

          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Daily Insight</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`h-2.5 w-2.5 rounded-full ${net >= 0 ? "bg-mint" : "bg-coral"}`} />
                  <p className="text-sm font-medium text-slate-700">
                    {net > 0 ? "Positive surplus today!" : net < 0 ? "Daily deficit recorded." : "Balanced day."}
                  </p>
                </div>
                {topCategory && (
                  <div className="rounded-lg bg-white p-3 shadow-sm">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Top Spending</p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      {topCategory[0]} <span className="ml-1 text-xs font-normal text-slate-500">({currency(topCategory[1], currencyCode)})</span>
                    </p>
                  </div>
                )}
                {!topCategory && !income && <p className="text-sm italic text-slate-400">No financial activity to analyze.</p>}
              </div>
            </section>

            <section className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Cash Flow Ratio</h4>
              {income || expenses ? (
                <div className="space-y-2">
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-200">
                    <div className="bg-mint transition-all" style={{ width: `${income ? (income / (income + expenses)) * 100 : 0}%` }} />
                    <div className="bg-coral transition-all" style={{ width: `${expenses ? (expenses / (income + expenses)) * 100 : 0}%` }} />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold">
                    <span className="text-mint">IN: {Math.round(income ? (income / (income + expenses)) * 100 : 0)}%</span>
                    <span className="text-coral">OUT: {Math.round(expenses ? (expenses / (income + expenses)) * 100 : 0)}%</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm italic text-slate-400">Add data to see flow ratio.</p>
              )}
            </section>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-900">Transactions ({transactions.length})</h4>
            {transactions.length ? (
              <div className="max-h-[240px] space-y-2 overflow-y-auto pr-2 custom-scrollbar">
                {transactions.map((tx) => {
                  const Icon = tx.type === "income" ? ArrowUpRight : tx.type === "expense" ? ArrowDownRight : ArrowLeftRight;
                  const tone = tx.type === "income" ? "text-mint" : tx.type === "expense" ? "text-coral" : "text-amber";
                  const bg = tx.type === "income" ? "bg-mint/10" : tx.type === "expense" ? "bg-coral/10" : "bg-amber/10";

                  return (
                    <div key={tx.id} className="flex items-center justify-between rounded-lg border border-slate-50 bg-white p-3 shadow-sm hover:border-slate-200 transition-all">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-full p-2 ${bg} ${tone}`}>
                          <Icon size={16} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{tx.description}</p>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tx.categoryColor || "#64748b" }} />
                              {tx.category || "Uncategorized"}
                            </span>
                            <span>•</span>
                            <span>{tx.paymentMode}</span>
                          </div>
                        </div>
                      </div>
                      <div className={`text-right font-bold ${tone}`}>
                        {tx.type === "expense" ? "-" : tx.type === "income" ? "+" : ""}
                        {currency(tx.amount, currencyCode)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center">
                <p className="text-sm text-slate-400">No transactions recorded for this day.</p>
              </div>
            )}
          </div>
        </main>

        <footer className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 text-right">
          <button onClick={onClose} className="rounded-lg bg-slate-900 px-6 py-2 text-sm font-bold text-white shadow-soft hover:bg-slate-800 transition-all active:scale-95">
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}

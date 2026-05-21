import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Landmark, Target } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import EmptyState from "../components/EmptyState.jsx";
import KpiCard from "../components/KpiCard.jsx";
import ScoreBadge from "../components/ScoreBadge.jsx";
import { useAuthStore } from "../store/authStore.js";
import { useFinanceStore } from "../store/financeStore.js";
import { currency, percent, shortDate } from "../utils/formatters.js";

const classificationLabels = {
  needs: "Needs",
  wants: "Wants",
  savings: "Savings",
  salary: "Salary",
  freelance: "Freelance",
  other_income: "Other income"
};

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const colors = ["#16a085", "#e76f51", "#0891b2", "#ca8a04", "#7c3aed", "#64748b"];

function compactMonth(month) {
  return new Date(`${month}-01T00:00:00.000Z`).toLocaleDateString(undefined, { month: "short" });
}

function groupTotals(items, keyGetter) {
  const grouped = new Map();

  for (const item of items) {
    const key = keyGetter(item);
    grouped.set(key, (grouped.get(key) || 0) + item.amount);
  }

  return Array.from(grouped, ([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
}

export default function AnalyticsPage() {
  const user = useAuthStore((state) => state.user);
  const currencyCode = user?.currency || "USD";
  const monthly = useFinanceStore((state) => state.monthlyAnalytics);
  const yearly = useFinanceStore((state) => state.yearlyAnalytics);
  const expenses = useFinanceStore((state) => state.expenses);

  const expenseTransactions = expenses.filter((expense) => expense.type === "expense");
  const incomeTransactions = expenses.filter((expense) => expense.type === "income");
  const totals = monthly?.totals || {};
  const budget = monthly?.budget || {};
  const netCashFlow = totals.netCashFlow || 0;
  const savingsRate = totals.income ? ((totals.income - totals.expenses) / totals.income) * 100 : null;
  const daysElapsed = new Date().getDate();
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const projectedSpend = totals.expenses ? (totals.expenses / daysElapsed) * daysInMonth : 0;

  const byMonth = (yearly?.byMonth || []).reduce((acc, item) => {
    const existing = acc.find((entry) => entry.month === item.month) || { month: item.month, label: compactMonth(item.month), income: 0, expenses: 0 };
    existing[item.type === "income" ? "income" : "expenses"] = item.total;
    if (!acc.includes(existing)) acc.push(existing);
    return acc;
  }, []);

  const monthlyFlow = (monthly?.byDay || []).map((day) => ({
    ...day,
    label: shortDate(day.date)
  }));

  const classificationData = groupTotals(expenseTransactions, (expense) => classificationLabels[expense.classification] || "Other");
  const paymentData = groupTotals(expenseTransactions, (expense) => expense.paymentMode || "other");
  const weekdayData = weekdayLabels.map((day) => ({ day, total: 0 }));
  for (const expense of expenseTransactions) {
    weekdayData[new Date(expense.date).getDay()].total += expense.amount;
  }

  const topExpenses = [...expenseTransactions].sort((a, b) => b.amount - a.amount).slice(0, 5);
  const topCategory = monthly?.byCategory?.[0];
  const highestDay = monthlyFlow.reduce((top, day) => (day.expenses > (top?.expenses || 0) ? day : top), null);
  const averageExpense = expenseTransactions.length ? totals.expenses / expenseTransactions.length : 0;

  const insights = [
    topCategory ? `${topCategory.category} is your highest spending category this month.` : "Add expenses to reveal your top category.",
    highestDay?.expenses ? `${highestDay.label} is your highest spending day at ${currency(highestDay.expenses, currencyCode)}.` : "Daily spending insights will appear after more entries.",
    budget.limit ? `You have used ${percent(budget.usedPercent)} of your planned budget.` : "Set a monthly budget to unlock budget adherence insights.",
    incomeTransactions.length ? `You logged ${incomeTransactions.length} income entr${incomeTransactions.length === 1 ? "y" : "ies"} this period.` : "Add income entries to calculate savings rate."
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-normal">Analytics</h1>
          <p className="text-sm text-slate-500">Spending behavior, cash flow, habits, and monthly signals</p>
        </div>
        <ScoreBadge score={monthly?.financialScore} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Net cash flow" value={currency(netCashFlow, currencyCode)} detail="Income minus expenses" icon={netCashFlow >= 0 ? ArrowUpRight : ArrowDownRight} tone={netCashFlow >= 0 ? "mint" : "coral"} />
        <KpiCard label="Savings rate" value={savingsRate == null ? "Pending" : percent(savingsRate)} detail="Based on income logged" icon={Target} />
        <KpiCard label="Projected spend" value={currency(projectedSpend, currencyCode)} detail="Month-end pace" icon={Activity} tone="amber" />
        <KpiCard label="Average expense" value={currency(averageExpense, currencyCode)} detail="Per expense transaction" icon={Landmark} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 font-bold">This month cash flow</h2>
          {monthlyFlow.length ? (
            <div className="h-80">
              <ResponsiveContainer>
                <AreaChart data={monthlyFlow}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="rounded border border-slate-200 bg-white p-3 shadow-soft">
                            <p className="mb-1 text-xs font-bold text-slate-500">{label}</p>
                            <div className="space-y-1 text-sm">
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-500">Income:</span>
                                <span className="font-bold text-mint">{currency(data.income, currencyCode)}</span>
                              </p>
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-500">Expenses:</span>
                                <span className="font-bold text-coral">{currency(data.expenses, currencyCode)}</span>
                              </p>
                              <div className="my-1 border-t border-slate-100" />
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-500">Opening:</span>
                                <span className="font-medium">{currency(data.openingBalance, currencyCode)}</span>
                              </p>
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-500">Closing:</span>
                                <span className="font-bold">{currency(data.closingBalance, currencyCode)}</span>
                              </p>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area dataKey="income" stroke="#16a085" fill="#16a085" fillOpacity={0.15} />
                  <Area dataKey="expenses" stroke="#e76f51" fill="#e76f51" fillOpacity={0.16} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No cash flow data" body="Income and expense movement appears here after entries are logged." />
          )}
        </section>

        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 font-bold">Personal insights</h2>
          <div className="space-y-3">
            {insights.map((insight) => (
              <div key={insight} className="flex gap-3 rounded border border-slate-100 bg-slate-50 p-3 text-sm">
                <AlertTriangle className="mt-0.5 shrink-0 text-amber" size={16} />
                <p className="text-slate-700">{insight}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 font-bold">Yearly income vs expenses</h2>
          {byMonth.length ? (
            <div className="h-80">
              <ResponsiveContainer>
                <LineChart data={byMonth}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => currency(value, currencyCode)} />
                  <Line dataKey="income" stroke="#16a085" strokeWidth={2} />
                  <Line dataKey="expenses" stroke="#e76f51" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No yearly data" body="Your monthly trend appears after transactions are logged." />
          )}
        </section>

        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 font-bold">Category ranking</h2>
          {monthly?.byCategory?.length ? (
            <div className="h-80">
              <ResponsiveContainer>
                <BarChart data={monthly.byCategory} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="category" type="category" tick={{ fontSize: 12 }} width={110} />
                  <Tooltip formatter={(value) => currency(value, currencyCode)} />
                  <Bar dataKey="total" fill="#16a085" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No category data" body="Expense categories will rank here for the selected month." />
          )}
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <AnalyticsPie title="Expense classification" data={classificationData} currencyCode={currencyCode} showPercentages />
        <AnalyticsPie title="Payment mode mix" data={paymentData} currencyCode={currencyCode} showPercentages />
        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 font-bold">Weekday pattern</h2>
          {expenseTransactions.length ? (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={weekdayData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => currency(value, currencyCode)} />
                  <Bar dataKey="total" fill="#0891b2" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No weekday pattern" body="Weekday behavior appears after expenses are logged." />
          )}
        </section>
      </div>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
        <h2 className="mb-4 font-bold">Largest expenses</h2>
        {topExpenses.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {topExpenses.map((expense) => (
              <article key={expense._id} className="rounded border border-slate-200 p-3">
                <p className="truncate text-sm font-bold">{expense.description}</p>
                <p className="mt-1 text-lg font-bold text-coral">{currency(expense.amount, currencyCode)}</p>
                <p className="mt-1 text-xs text-slate-500">{expense.category?.name || "Uncategorized"} - {shortDate(expense.date)}</p>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No expense ranking" body="Your largest expenses will appear here." />
        )}
      </section>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
        <h2 className="mb-4 font-bold">Daily balance history</h2>
        {monthlyFlow.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-500">
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4 text-right">Opening</th>
                  <th className="pb-3 pr-4 text-right">Income</th>
                  <th className="pb-3 pr-4 text-right">Expense</th>
                  <th className="pb-3 text-right">Closing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {[...monthlyFlow].reverse().map((day) => (
                  <tr key={day.date} className="hover:bg-slate-50/50">
                    <td className="py-3 pr-4 font-medium">{day.label}</td>
                    <td className="py-3 pr-4 text-right text-slate-500">{currency(day.openingBalance, currencyCode)}</td>
                    <td className="py-3 pr-4 text-right text-mint font-medium">+{currency(day.income, currencyCode)}</td>
                    <td className="py-3 pr-4 text-right text-coral font-medium">-{currency(day.expenses, currencyCode)}</td>
                    <td className="py-3 text-right font-bold">{currency(day.closingBalance, currencyCode)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No daily history" body="Daily balance movements will appear here." />
        )}
      </section>
    </div>
  );
}

function AnalyticsPie({ title, data, currencyCode, showPercentages = false }) {
  const total = data.reduce((sum, item) => sum + item.total, 0);

  return (
    <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
      <h2 className="mb-4 font-bold">{title}</h2>
      {data.length ? (
        <>
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="total" nameKey="name" innerRadius={45} outerRadius={78}>
                  {data.map((entry, index) => (
                    <Cell key={entry.name} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, _name, item) => [
                    `${currency(value, currencyCode)} (${percent(total ? (value / total) * 100 : 0)})`,
                    item.payload.name
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {showPercentages ? (
            <div className="mt-3 space-y-2">
              {data.map((item, index) => {
                const share = total ? (item.total / total) * 100 : 0;

                return (
                  <div key={item.name} className="flex items-center justify-between gap-3 rounded border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                      <span className="truncate font-medium">{item.name}</span>
                    </span>
                    <span className="whitespace-nowrap text-slate-600">
                      {currency(item.total, currencyCode)} · <span className="font-bold text-ink">{percent(share)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState title="No data yet" body="This breakdown appears after expenses are logged." />
      )}
    </section>
  );
}

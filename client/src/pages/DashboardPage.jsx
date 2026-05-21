import { Activity, Banknote, CreditCard, Landmark, PiggyBank, ReceiptText, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import EmptyState from "../components/EmptyState.jsx";
import ExpenseTable from "../components/ExpenseTable.jsx";
import KpiCard from "../components/KpiCard.jsx";
import ScoreBadge from "../components/ScoreBadge.jsx";
import { useAuthStore } from "../store/authStore.js";
import { useFinanceStore } from "../store/financeStore.js";
import { currency } from "../utils/formatters.js";

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const { expenses, monthlyAnalytics, budgets, loading } = useFinanceStore();
  const code = user?.currency || "USD";
  const recent = expenses.slice(0, 6);
  const totals = monthlyAnalytics?.totals || {};
  const financialScore = monthlyAnalytics?.financialScore;
  const byCategory = monthlyAnalytics?.byCategory || [];
  const byDay = monthlyAnalytics?.byDay || [];
  const activeExpenseDays = byDay.filter((day) => day.expenses > 0).length;
  const activeDayAverage = activeExpenseDays ? (totals.expenses || 0) / activeExpenseDays : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-normal">Dashboard</h1>
          <p className="text-sm text-slate-500">This month at a glance</p>
        </div>
        <ScoreBadge score={financialScore} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Monthly spend" value={currency(totals.expenses, code)} detail="Expenses logged this month" icon={ReceiptText} />
        <KpiCard label="Net cash flow" value={currency(totals.netCashFlow, code)} detail="Income minus expenses" icon={TrendingUp} tone="mint" />
        <KpiCard label="Budget usage" value={`${monthlyAnalytics?.budget?.usedPercent || 0}%`} detail={`${currency(monthlyAnalytics?.budget?.limit || 0, code)} planned`} icon={Activity} tone="amber" />
        <KpiCard label="Spending day avg" value={currency(activeDayAverage, code)} detail="Average on days with expenses" icon={PiggyBank} />
      </div>

      <div>
        <h2 className="mb-3 text-base font-bold">Account Balances</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Bank"
            value={currency(monthlyAnalytics?.balances?.bank || 0, code)}
            detail={`In: ${currency(monthlyAnalytics?.balanceBreakdown?.bank?.in || 0, code)} | Out: ${currency(monthlyAnalytics?.balanceBreakdown?.bank?.out || 0, code)}`}
            icon={Landmark}
            tone="default"
          />
          <KpiCard
            label="Cash"
            value={currency(monthlyAnalytics?.balances?.cash || 0, code)}
            detail={`In: ${currency(monthlyAnalytics?.balanceBreakdown?.cash?.in || 0, code)} | Out: ${currency(monthlyAnalytics?.balanceBreakdown?.cash?.out || 0, code)}`}
            icon={Banknote}
            tone="default"
          />
          <KpiCard
            label="Card"
            value={currency(monthlyAnalytics?.balances?.card || 0, code)}
            detail={`In: ${currency(monthlyAnalytics?.balanceBreakdown?.card?.in || 0, code)} | Out: ${currency(monthlyAnalytics?.balanceBreakdown?.card?.out || 0, code)}`}
            icon={CreditCard}
            tone="default"
          />
          <KpiCard
            label="Wallet"
            value={currency(monthlyAnalytics?.balances?.wallet || 0, code)}
            detail={`In: ${currency(monthlyAnalytics?.balanceBreakdown?.wallet?.in || 0, code)} | Out: ${currency(monthlyAnalytics?.balanceBreakdown?.wallet?.out || 0, code)}`}
            icon={Wallet}
            tone="default"
          />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 text-base font-bold">Income vs expenses</h2>
          {byDay.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={byDay}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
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
                                <span className="font-bold text-mint">{currency(data.income, code)}</span>
                              </p>
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-500">Expenses:</span>
                                <span className="font-bold text-coral">{currency(data.expenses, code)}</span>
                              </p>
                              <div className="my-1 border-t border-slate-100" />
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-500">Opening:</span>
                                <span className="font-medium">{currency(data.openingBalance, code)}</span>
                              </p>
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-500">Closing:</span>
                                <span className="font-bold">{currency(data.closingBalance, code)}</span>
                              </p>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="income" fill="#16a085" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" fill="#e76f51" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title={loading ? "Loading chart" : "No chart data"} body="Add transactions to visualize your month." />
          )}
        </section>
        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 text-base font-bold">Category breakdown</h2>
          {byCategory.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={byCategory} dataKey="total" nameKey="category" innerRadius={55} outerRadius={90}>
                    {byCategory.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No categories yet" body="Spending categories appear once expenses are logged." />
          )}
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold">Recent expenses</h2>
          </div>
          <ExpenseTable expenses={recent} currencyCode={code} />
        </section>
        <section className="rounded border border-slate-200 bg-white p-4 shadow-soft">
          <h2 className="mb-4 text-base font-bold">Budget progress</h2>
          <div className="space-y-4">
            {budgets.length ? (
              budgets.map((budget) => {
                const used = budget.limit ? Math.min(100, (budget.spent / budget.limit) * 100) : 0;
                return (
                  <div key={budget._id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium">{budget.category?.name}</span>
                      <span className="text-slate-500">{currency(budget.spent, code)} / {currency(budget.limit, code)}</span>
                    </div>
                    <div className="h-2 rounded bg-slate-100">
                      <div className="h-2 rounded bg-mint" style={{ width: `${used}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState title="No budgets set" body="Create monthly category budgets to track progress." />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

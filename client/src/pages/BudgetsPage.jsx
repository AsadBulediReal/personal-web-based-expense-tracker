import { Save, Trash2 } from "lucide-react";
import { useState } from "react";
import Button from "../components/Button.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { useAuthStore } from "../store/authStore.js";
import { useFinanceStore } from "../store/financeStore.js";
import { currency } from "../utils/formatters.js";

export default function BudgetsPage() {
  const { categories, budgets, saveBudget, deleteBudget } = useFinanceStore();
  const user = useAuthStore((state) => state.user);
  const expenseCategories = categories.filter((category) => (category.type || "expense") === "expense");
  const [form, setForm] = useState({ category: "", limit: "", month: new Date().toISOString().slice(0, 7) });

  async function submit(event) {
    event.preventDefault();
    const category = form.category === "general" ? null : form.category;
    await saveBudget({ ...form, category, limit: Number(form.limit) });
    setForm({ ...form, category: "", limit: "" });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-normal">Budgets</h1>
        <p className="text-sm text-slate-500">Set monthly limits by category</p>
      </div>
      <form className="grid gap-3 rounded border border-slate-200 bg-white p-4 shadow-soft md:grid-cols-[1fr_1fr_1fr_auto]" onSubmit={submit}>
        <select className="focus-ring rounded border border-slate-200 px-3 py-2" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>
          <option value="">Select Target...</option>
          <option value="general">General (All Categories)</option>
          {expenseCategories.map((category) => (
            <option key={category._id} value={category._id}>{category.name}</option>
          ))}
        </select>
        <input className="focus-ring rounded border border-slate-200 px-3 py-2" type="month" value={form.month} onChange={(event) => setForm({ ...form, month: event.target.value })} required />
        <input className="focus-ring rounded border border-slate-200 px-3 py-2" type="number" min="0" placeholder="Limit" value={form.limit} onChange={(event) => setForm({ ...form, limit: event.target.value })} required />
        <Button>
          <Save size={16} />
          Save
        </Button>
      </form>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {budgets.length ? (
          budgets.map((budget) => {
            const used = budget.limit ? Math.min(100, (budget.spent / budget.limit) * 100) : 0;
            return (
              <article key={budget._id} className="rounded border border-slate-200 bg-white p-4 shadow-soft">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900">{budget.category?.name || "General Budget"}</h2>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{budget.month}</span>
                  </div>
                  <button
                    onClick={() => deleteBudget(budget._id)}
                    className="rounded-full p-2 text-slate-400 transition-colors hover:bg-coral/10 hover:text-coral"
                    title="Remove Budget"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <p className="text-2xl font-bold">{currency(budget.spent, user?.currency || "USD")}</p>
                <p className="text-sm text-slate-500">of {currency(budget.limit, user?.currency || "USD")}</p>
                <div className="mt-4 h-2 rounded bg-slate-100">
                  <div className={`h-2 rounded ${used > 90 ? "bg-coral" : "bg-mint"}`} style={{ width: `${used}%` }} />
                </div>
              </article>
            );
          })
        ) : (
          <div className="md:col-span-2 xl:col-span-3">
            <EmptyState title="No budgets yet" body="Add a category budget for the current month." />
          </div>
        )}
      </section>
    </div>
  );
}

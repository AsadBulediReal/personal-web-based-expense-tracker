import { Download, Plus } from "lucide-react";
import { useState } from "react";
import Button from "../components/Button.jsx";
import ExpenseFormModal from "../components/ExpenseFormModal.jsx";
import ExpenseTable from "../components/ExpenseTable.jsx";
import { api } from "../services/api.js";
import { useAuthStore } from "../store/authStore.js";
import { useFinanceStore } from "../store/financeStore.js";

export default function ExpensesPage() {
  const [modalExpense, setModalExpense] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { expenses, categories, filters, setFilters, deleteExpense, loadCoreData } = useFinanceStore();
  const user = useAuthStore((state) => state.user);

  async function exportCsv() {
    const response = await api.post("/reports/export", {}, { responseType: "blob" });
    const url = URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.download = "expense-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function editExpense(expense) {
    setModalExpense(expense);
    setModalOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-normal">Expenses</h1>
          <p className="text-sm text-slate-500">Log, filter, edit, and export transactions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv}>
            <Download size={16} />
            Export
          </Button>
          <Button onClick={() => { setModalExpense(null); setModalOpen(true); }}>
            <Plus size={16} />
            Add
          </Button>
        </div>
      </div>

      <section className="grid gap-3 rounded border border-slate-200 bg-white p-4 shadow-soft md:grid-cols-4">
        <input
          className="focus-ring rounded border border-slate-200 px-3 py-2 text-sm md:col-span-2"
          placeholder="Search description"
          value={filters.search}
          onChange={(event) => setFilters({ search: event.target.value })}
          onBlur={loadCoreData}
        />
        <select className="focus-ring rounded border border-slate-200 px-3 py-2 text-sm" value={filters.category} onChange={(event) => { setFilters({ category: event.target.value }); setTimeout(loadCoreData, 0); }}>
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>{category.name}</option>
          ))}
        </select>
        <select className="focus-ring rounded border border-slate-200 px-3 py-2 text-sm" value={filters.type} onChange={(event) => { setFilters({ type: event.target.value }); setTimeout(loadCoreData, 0); }}>
          <option value="">All types</option>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
          <option value="transfer">Transfer</option>
        </select>
      </section>

      <ExpenseTable expenses={expenses} currencyCode={user?.currency || "USD"} onEdit={editExpense} onDelete={deleteExpense} />
      {modalOpen ? <ExpenseFormModal expense={modalExpense} onClose={() => setModalOpen(false)} /> : null}
    </div>
  );
}

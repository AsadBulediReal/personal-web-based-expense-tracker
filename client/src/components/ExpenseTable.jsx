import { Edit2, Trash2 } from "lucide-react";
import { currency, shortDate } from "../utils/formatters.js";
import EmptyState from "./EmptyState.jsx";

const accountLabels = {
  cash: "Cash",
  card: "Card",
  bank: "Bank",
  wallet: "Wallet",
  other: "Other"
};

export default function ExpenseTable({ expenses, currencyCode, onEdit, onDelete }) {
  const showActions = Boolean(onEdit || onDelete);
  if (!expenses.length) {
    return <EmptyState title="No transactions yet" body="Add an expense or income entry to start seeing your spending history." />;
  }

  return (
    <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-soft">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Amount</th>
              {showActions ? <th className="px-4 py-3 text-right">Actions</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {expenses.map((expense) => (
              <tr key={expense._id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{shortDate(expense.date)}</td>
                <td className="px-4 py-3 font-medium">{expense.description}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: expense.type === "transfer" ? "#0891b2" : expense.category?.color || "#64748b" }} />
                    {expense.type === "transfer" ? "Transfer" : expense.category?.name || "Uncategorized"}
                  </span>
                </td>
                <td className="px-4 py-3 capitalize text-slate-500">
                  {expense.type === "transfer"
                    ? `${accountLabels[expense.transferFrom] || expense.transferFrom} to ${accountLabels[expense.transferTo] || expense.transferTo}`
                    : expense.paymentMode}
                </td>
                <td className={`px-4 py-3 text-right font-semibold ${expense.type === "income" ? "text-mint" : expense.type === "transfer" ? "text-sky-700" : "text-ink"}`}>
                  {expense.type === "income" ? "+" : expense.type === "transfer" ? "" : "-"}
                  {currency(expense.amount, currencyCode)}
                </td>
                {showActions ? (
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {onEdit ? (
                        <button className="focus-ring rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-ink" onClick={() => onEdit(expense)} aria-label="Edit">
                          <Edit2 size={16} />
                        </button>
                      ) : null}
                      {onDelete ? (
                        <button className="focus-ring rounded p-2 text-slate-500 hover:bg-red-50 hover:text-coral" onClick={() => onDelete(expense._id)} aria-label="Delete">
                          <Trash2 size={16} />
                        </button>
                      ) : null}
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

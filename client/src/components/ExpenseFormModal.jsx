import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useFinanceStore } from "../store/financeStore.js";
import { autoCorrectText, getTextSuggestions } from "../utils/spellcheck.js";
import Button from "./Button.jsx";

const initialState = {
  description: "",
  amount: "",
  date: new Date().toISOString().slice(0, 10),
  category: "",
  paymentMode: "card",
  type: "expense",
  transferFrom: "bank",
  transferTo: "cash",
  classification: "needs",
  notes: ""
};

const accountOptions = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank" },
  { value: "wallet", label: "Wallet" },
  { value: "other", label: "Other" }
];

const classificationOptions = {
  expense: [
    { value: "needs", label: "Needs" },
    { value: "wants", label: "Wants" },
    { value: "savings", label: "Savings" }
  ],
  income: [
    { value: "salary", label: "Salary" },
    { value: "freelance", label: "Freelance" },
    { value: "other_income", label: "Other" }
  ],
  transfer: [{ value: "needs", label: "Transfer" }]
};

const visibleIncomeCategoryNames = new Set(["Investments", "Gift", "Sold Item", "Other Income"]);

function normalizeClassification(type, classification) {
  const options = classificationOptions[type] || classificationOptions.expense;
  return options.some((option) => option.value === classification) ? classification : options[0].value;
}

export default function ExpenseFormModal({ expense, onClose }) {
  const categories = useFinanceStore((state) => state.categories);
  const addExpense = useFinanceStore((state) => state.addExpense);
  const updateExpense = useFinanceStore((state) => state.updateExpense);
  const [suggestions, setSuggestions] = useState({ description: [], notes: [] });
  const [form, setForm] = useState(() => {
    const type = expense?.type || initialState.type;

    return {
      ...initialState,
      ...expense,
      type,
      classification: normalizeClassification(type, expense?.classification || initialState.classification),
      category: expense?.category?._id || expense?.category || "",
      date: expense?.date ? new Date(expense.date).toISOString().slice(0, 10) : initialState.date
    };
  });
  const [saving, setSaving] = useState(false);

  const title = useMemo(() => (expense ? "Edit transaction" : "Add transaction"), [expense]);
  const currentClassificationOptions = classificationOptions[form.type] || classificationOptions.expense;
  const currentCategoryOptions = categories.filter((category) => {
    const categoryType = category.type || "expense";
    if (categoryType !== form.type) return false;
    if (form.type === "income") return visibleIncomeCategoryNames.has(category.name);
    return true;
  });

  function updateField(event) {
    const { name, value } = event.target;

    if (name === "type") {
      setForm({
        ...form,
        type: value,
        classification: classificationOptions[value][0].value,
        category: "",
        paymentMode: value === "transfer" ? form.transferFrom : form.paymentMode
      });
      return;
    }

    setForm({ ...form, [name]: value });

    if (name === "description" || name === "notes") {
      setSuggestions({ ...suggestions, [name]: getTextSuggestions(value) });
    }
  }

  function applySuggestion(fieldName, word, corrected) {
    const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const correctedValue = form[fieldName].replace(new RegExp(`\\b${escapedWord}\\b`, "g"), corrected);

    setForm({ ...form, [fieldName]: correctedValue });
    setSuggestions({ ...suggestions, [fieldName]: getTextSuggestions(correctedValue) });
  }

  function applyAllSuggestions(fieldName) {
    const correctedValue = autoCorrectText(form[fieldName]);

    setForm({ ...form, [fieldName]: correctedValue });
    setSuggestions({ ...suggestions, [fieldName]: getTextSuggestions(correctedValue) });
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    const payload = { ...form, amount: Number(form.amount) };
    if (payload.type === "transfer") {
      payload.category = undefined;
      payload.paymentMode = payload.transferFrom;
    }
    if (expense?._id) {
      await updateExpense(expense._id, payload);
    } else {
      await addExpense(payload);
    }
    setSaving(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
      <form className="w-full max-w-2xl rounded bg-white p-5 shadow-soft" onSubmit={submit}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" className="focus-ring rounded p-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="text-sm font-medium text-slate-600">Description</span>
            <input
              className={`focus-ring mt-1 w-full rounded border px-3 py-2 ${
                suggestions.description.length ? "border-amber-300 bg-amber-50" : "border-slate-200"
              }`}
              name="description"
              value={form.description}
              onChange={updateField}
              spellCheck={true}
              autoCorrect="on"
              autoCapitalize="sentences"
              lang="en"
              required
            />
            <SuggestionList
              fieldName="description"
              suggestions={suggestions.description}
              onApply={applySuggestion}
              onApplyAll={applyAllSuggestions}
            />
          </label>
          <label>
            <span className="text-sm font-medium text-slate-600">Amount</span>
            <input className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="amount" type="number" min="0" step="0.01" value={form.amount} onChange={updateField} required />
          </label>
          <label>
            <span className="text-sm font-medium text-slate-600">Date</span>
            <input className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="date" type="date" value={form.date} onChange={updateField} required />
          </label>
          {form.type === "transfer" ? (
            <>
              <label>
                <span className="text-sm font-medium text-slate-600">From</span>
                <select className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="transferFrom" value={form.transferFrom} onChange={updateField}>
                  {accountOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="text-sm font-medium text-slate-600">To</span>
                <select className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="transferTo" value={form.transferTo} onChange={updateField}>
                  {accountOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <>
              <label>
                <span className="text-sm font-medium text-slate-600">Category</span>
                <select className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="category" value={form.category} onChange={updateField} required>
                  <option value="">Choose {form.type} category</option>
                  {currentCategoryOptions.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="text-sm font-medium text-slate-600">Payment</span>
                <select className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="paymentMode" value={form.paymentMode} onChange={updateField}>
                  {accountOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <label>
            <span className="text-sm font-medium text-slate-600">Type</span>
            <select className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="type" value={form.type} onChange={updateField}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="transfer">Transfer</option>
            </select>
          </label>
          {form.type === "transfer" ? (
            <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              Transfers move money between accounts and do not count as spending.
            </div>
          ) : (
            <label>
              <span className="text-sm font-medium text-slate-600">Classification</span>
              <select className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" name="classification" value={form.classification} onChange={updateField}>
                {currentClassificationOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="sm:col-span-2">
            <span className="text-sm font-medium text-slate-600">Notes</span>
            <textarea
              className={`focus-ring mt-1 min-h-24 w-full rounded border px-3 py-2 ${
                suggestions.notes.length ? "border-amber-300 bg-amber-50" : "border-slate-200"
              }`}
              name="notes"
              value={form.notes}
              onChange={updateField}
              spellCheck={true}
              autoCorrect="on"
              autoCapitalize="sentences"
              lang="en"
            />
            <SuggestionList fieldName="notes" suggestions={suggestions.notes} onApply={applySuggestion} onApplyAll={applyAllSuggestions} />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving" : "Save"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function SuggestionList({ fieldName, suggestions, onApply, onApplyAll }) {
  if (!suggestions.length) return null;

  return (
    <div className="mt-2 rounded border border-amber-200 bg-white p-3 shadow-soft">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-amber-700">Spelling suggestions</p>
        <button
          type="button"
          className="focus-ring inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-ink hover:bg-slate-100"
          onClick={() => onApplyAll(fieldName)}
        >
          <Check size={14} />
          Apply all
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={`${suggestion.word}-${suggestion.corrected}`}
            type="button"
            className="focus-ring rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:border-mint hover:bg-emerald-50"
            onClick={() => onApply(fieldName, suggestion.word, suggestion.corrected)}
          >
            <span className="line-through decoration-coral">{suggestion.word}</span>
            <span className="mx-1 text-slate-400">to</span>
            <span className="font-semibold text-mint">{suggestion.corrected}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

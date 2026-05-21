import { create } from "zustand";
import { api } from "../services/api.js";

const currentMonth = () => new Date().toISOString().slice(0, 7);

export const useFinanceStore = create((set, get) => ({
  expenses: [],
  categories: [],
  budgets: [],
  monthlyAnalytics: null,
  yearlyAnalytics: null,
  loading: false,
  error: "",
  filters: { search: "", category: "", type: "" },
  setFilters: (filters) => set({ filters: { ...get().filters, ...filters } }),
  loadCoreData: async () => {
    set({ loading: true, error: "" });
    try {
      const [categories, expenses, budgets, monthlyAnalytics, yearlyAnalytics] = await Promise.all([
        api.get("/categories"),
        api.get("/expenses", { params: get().filters }),
        api.get("/budgets", { params: { month: currentMonth() } }),
        api.get("/analytics/monthly", { params: { month: currentMonth() } }),
        api.get("/analytics/yearly", { params: { year: new Date().getFullYear() } })
      ]);
      set({
        categories: categories.data,
        expenses: expenses.data,
        budgets: budgets.data,
        monthlyAnalytics: monthlyAnalytics.data,
        yearlyAnalytics: yearlyAnalytics.data,
        loading: false
      });
    } catch (error) {
      set({ error: error.response?.data?.message || "Unable to load data", loading: false });
    }
  },
  addExpense: async (payload) => {
    const { data } = await api.post("/expenses", payload);
    set({ expenses: [data, ...get().expenses] });
    await get().loadCoreData();
  },
  updateExpense: async (id, payload) => {
    const { data } = await api.put(`/expenses/${id}`, payload);
    set({ expenses: get().expenses.map((item) => (item._id === id ? data : item)) });
    await get().loadCoreData();
  },
  deleteExpense: async (id) => {
    await api.delete(`/expenses/${id}`);
    set({ expenses: get().expenses.filter((item) => item._id !== id) });
    await get().loadCoreData();
  },
  addCategory: async (payload) => {
    const { data } = await api.post("/categories", payload);
    set({ categories: [...get().categories, data] });
  },
  saveBudget: async (payload) => {
    await api.post("/budgets", payload);
    await get().loadCoreData();
  },
  deleteBudget: async (id) => {
    await api.delete(`/budgets/${id}`);
    await get().loadCoreData();
  }
}));

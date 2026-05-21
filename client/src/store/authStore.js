import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "../services/api.js";

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: async (payload) => {
        const { data } = await api.post("/auth/login", payload);
        set({ user: data.user, token: data.token, isAuthenticated: true });
      },
      signup: async (payload) => {
        const { data } = await api.post("/auth/signup", payload);
        set({ user: data.user, token: data.token, isAuthenticated: true });
      },
      updateProfile: async (payload) => {
        const { data } = await api.put("/auth/me", payload);
        set({ user: data.user });
      },
      logout: () => set({ user: null, token: null, isAuthenticated: false })
    }),
    { name: "expense-tracker-auth" }
  )
);

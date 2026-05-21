import { Wallet } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button.jsx";
import { useAuthStore } from "../store/authStore.js";

export default function AuthPage({ mode }) {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const signup = useAuthStore((state) => state.signup);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", currency: "USD" });
  const isSignup = mode === "signup";

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (isSignup) {
        await signup(form);
      } else {
        await login({ email: form.email, password: form.password });
      }
      navigate("/");
    } catch (authError) {
      setError(authError.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f6f8f7] px-4 py-8 md:grid-cols-[1fr_460px]">
      <section className="hidden items-center justify-center p-8 md:flex">
        <div className="max-w-xl">
          <div className="mb-6 grid h-14 w-14 place-items-center rounded bg-ink text-white">
            <Wallet size={26} />
          </div>
          <h1 className="text-4xl font-bold tracking-normal text-ink">Expense Tracker</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">
            A fast personal dashboard for daily spending, budgets, and monthly money patterns.
          </p>
        </div>
      </section>
      <section className="flex items-center justify-center">
        <form className="w-full max-w-md rounded border border-slate-200 bg-white p-6 shadow-soft" onSubmit={submit}>
          <h2 className="text-2xl font-bold">{isSignup ? "Create account" : "Welcome back"}</h2>
          <p className="mt-1 text-sm text-slate-500">{isSignup ? "Start tracking in a couple of fields." : "Sign in to your dashboard."}</p>
          {error ? <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          <div className="mt-5 space-y-4">
            {isSignup ? (
              <label className="block">
                <span className="text-sm font-medium text-slate-600">Name</span>
                <input className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              </label>
            ) : null}
            <label className="block">
              <span className="text-sm font-medium text-slate-600">Email</span>
              <input className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-600">Password</span>
              <input className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" type="password" minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
            </label>
            {isSignup ? (
              <label className="block">
                <span className="text-sm font-medium text-slate-600">Currency</span>
                <select className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2" value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })}>
                  <option value="USD">USD</option>
                  <option value="PKR">PKR</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </label>
            ) : null}
          </div>
          <Button className="mt-5 w-full" disabled={loading}>
            {loading ? "Please wait" : isSignup ? "Create account" : "Sign in"}
          </Button>
          <p className="mt-4 text-center text-sm text-slate-500">
            {isSignup ? "Already have an account?" : "New here?"}{" "}
            <Link className="font-semibold text-ink hover:underline" to={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Sign in" : "Create one"}
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}

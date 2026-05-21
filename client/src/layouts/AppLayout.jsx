import { Bell, CalendarDays, ChartNoAxesCombined, CreditCard, Gauge, Menu, Search, Settings, WalletCards } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/authStore.js";
import { useFinanceStore } from "../store/financeStore.js";

const navItems = [
  { to: "/", label: "Dashboard", icon: Gauge },
  { to: "/expenses", label: "Expenses", icon: CreditCard },
  { to: "/budgets", label: "Budgets", icon: WalletCards },
  { to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings }
];

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const loadCoreData = useFinanceStore((state) => state.loadCoreData);
  const setFilters = useFinanceStore((state) => state.setFilters);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData]);

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-ink">
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-72 border-r border-slate-200 bg-white px-4 py-5 transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded bg-mint text-sm font-bold text-white">ET</div>
          <div>
            <p className="text-sm font-semibold">Expense Tracker</p>
            <p className="text-xs text-slate-500">Personal finance</p>
          </div>
        </div>
        <nav className="space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded px-3 py-2 text-sm font-medium transition ${
                  isActive ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button className="focus-ring rounded p-2 lg:hidden" onClick={() => setOpen((value) => !value)} aria-label="Menu">
              <Menu size={20} />
            </button>
            <div className="relative max-w-lg flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                className="focus-ring w-full rounded border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm"
                placeholder="Search expenses"
                onChange={(event) => setFilters({ search: event.target.value })}
              />
            </div>
            <button className="focus-ring hidden rounded border border-slate-200 p-2 text-slate-600 sm:block" aria-label="Notifications">
              <Bell size={18} />
            </button>
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <button className="text-xs text-slate-500 hover:text-ink" onClick={logout}>
                Sign out
              </button>
            </div>
          </div>
        </header>
        <main className="px-4 py-5 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

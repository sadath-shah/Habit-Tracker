import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Flame, LayoutDashboard, LogOut, Menu, Plus, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/?new=1", label: "New Habit", icon: Plus, matchPath: "/", end: true },
  { to: "/profile", label: "Profile", icon: User, end: true },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  function isActive(item: (typeof NAV_ITEMS)[number]) {
    const path = item.matchPath ?? item.to;
    return location.pathname === path && (item.to !== "/?new=1" || location.search.includes("new=1"));
  }

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-800 bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
        <Link to="/" className="flex items-center gap-2 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 ring-1 ring-inset ring-zinc-700">
            <Flame className="h-4 w-4 text-indigo-400" strokeWidth={2.25} />
          </span>
          <span className="text-base font-semibold tracking-tight">HabitFlow</span>
        </Link>

        {user && (
          <>
            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      active ? "text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                    {active && <span className="ml-1 h-1 w-1 rounded-full bg-indigo-400" aria-hidden />}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </>
        )}
      </div>

      {user && mobileOpen && (
        <nav className="border-t border-zinc-800 px-4 py-3 md:hidden">
          <div className="mb-3 truncate text-xs text-zinc-500">{user.email}</div>
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active ? "bg-zinc-900 text-white" : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="mt-1 flex items-center gap-2 rounded-lg border border-zinc-800 px-3 py-2.5 text-left text-sm font-medium text-zinc-300"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

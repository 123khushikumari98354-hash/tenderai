import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Search,
  FileSearch,
  Building2,
  Bot,
  CalendarClock,
  FolderLock,
  GitCompare,
  CreditCard,
  ShieldCheck,
  LogOut,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.svg";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/tenders", label: "Tender Discovery", icon: Search },
  { to: "/analysis", label: "AI PDF Analysis", icon: FileSearch },
  { to: "/assistant", label: "Tender AI Assistant", icon: Bot },
  { to: "/compare", label: "Compare Tenders", icon: GitCompare },
  { to: "/deadlines", label: "Deadline Tracker", icon: CalendarClock },
  { to: "/vault", label: "Document Vault", icon: FolderLock },
  { to: "/profile", label: "Business Profile", icon: Building2 },
  { to: "/subscription", label: "Subscription", icon: CreditCard },
];

export default function Sidebar({ open, onClose }) {
  const { user, subscription, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col bg-navy-900 text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <img src={logo} alt="TenderAI" className="h-9 w-9" />
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">
                TENDER<span className="text-cyan-400">AI</span>
              </div>
              <div className="text-[10px] font-medium tracking-wide text-slate-400">
                Discover. Analyse. Qualify. Win.
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-950/40"
                    : "text-slate-300 hover:bg-navy-800 hover:text-white"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}

          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              onClick={onClose}
              className={({ isActive }) =>
                `mt-3 flex items-center gap-3 rounded-xl border border-cyan-500/20 px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-cyan-500/20 text-cyan-300"
                    : "text-cyan-300/80 hover:bg-navy-800 hover:text-cyan-200"
                }`
              }
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin Panel</span>
            </NavLink>
          )}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 rounded-xl bg-navy-800/80 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Active Plan</span>
              <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                {subscription?.plan || "FREE"}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              AI Analyses: {subscription?.analyses_used_this_month || 0} /{" "}
              {subscription?.analyses_limit || 3}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    ((subscription?.analyses_used_this_month || 0) /
                      Math.max(1, subscription?.analyses_limit || 3)) *
                      100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Log out"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

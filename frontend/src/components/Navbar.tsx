import React from "react";
import { Sparkles, CalendarHeart, LayoutGrid, ShieldCheck, LogOut, LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export type AppView = "landing" | "dashboard" | "templates" | "schedule" | "admin";

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeView, onNavigate, onOpenAuth }) => {
  const { user, logout } = useAuth();

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode; authRequired?: boolean; adminOnly?: boolean }> = [
    { id: "dashboard", label: "Dashboard", icon: <CalendarHeart className="w-4 h-4" />, authRequired: true },
    { id: "templates", label: "Templates", icon: <LayoutGrid className="w-4 h-4" /> },
    { id: "schedule", label: "Schedule Wish", icon: <Sparkles className="w-4 h-4" />, authRequired: true },
    { id: "admin", label: "Superadmin", icon: <ShieldCheck className="w-4 h-4" />, authRequired: true, adminOnly: true },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <button
          onClick={() => onNavigate("landing")}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-amber-400 shadow-lg shadow-pink-500/25">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Wish Master
            </span>
            <span className="hidden sm:block text-[11px] text-slate-400">
              Midnight Magic, Delivered
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          {navItems.map((item) => {
            if (item.authRequired && !user) return null;
            if (item.adminOnly && user?.role !== "superadmin") return null;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-white/15 text-white shadow-inner border border-white/20"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.icon}
                <span className="hidden md:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-medium text-white">{user.email}</span>
                <span className="text-[10px] uppercase tracking-wider text-pink-400">
                  {user.role}
                </span>
              </div>
              <button
                onClick={() => {
                  logout();
                  onNavigate("landing");
                }}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/15 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 hover:brightness-110 transition"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

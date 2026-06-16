import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { BarChart3, Bell, Building2, ClipboardList, CloudSun, LogOut, Menu, Moon, Settings, Sun, X } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";

const navItems = [
  { to: "/propriedades", label: "Propriedades", icon: Building2 },
  { to: "/mapa-clima", label: "Mapa de Clima", icon: CloudSun },
  { to: "/alertas", label: "Alertas", icon: Bell },
  { to: "/operacoes", label: "Operações", icon: ClipboardList },
  { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
];

const FULL_BLEED_PATTERNS = [/^\/mapa-clima$/, /^\/propriedades$/, /^\/propriedades\/[^/]+$/];

function navLinkClass({ isActive }) {
  return `flex items-center gap-3 rounded-xl px-3 py-2.5 font-display text-sm font-semibold transition ${
    isActive
      ? "bg-safra/10 text-safra"
      : "text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
  }`;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [dark, setDark] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const isFullBleed = FULL_BLEED_PATTERNS.some((pattern) => pattern.test(location.pathname));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <div className="flex h-screen overflow-hidden bg-surfaceLight text-slate-800 dark:bg-surfaceDark dark:text-slate-100">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white/60 px-4 py-6 dark:border-slate-800 dark:bg-slate-950/60 md:flex">
        <div className="px-2">
          <Logo />
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={navLinkClass}>
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setDark((value) => !value)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-slate-800/60"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
            {dark ? "Modo claro" : "Modo escuro"}
          </button>

          <div className="rounded-xl bg-slate-900/5 px-3 py-2.5 dark:bg-slate-800/40">
            <p className="font-display text-sm font-semibold leading-tight">
              {user?.first_name || user?.email}
            </p>
            <p className="truncate text-xs leading-tight text-slate-500 dark:text-slate-400">
              {user?.organization?.name}
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:text-red-500 dark:text-slate-300 dark:hover:text-red-400"
          >
            <LogOut size={18} />
            Sair
          </button>
        </div>
      </aside>

      <div className="flex h-screen flex-1 flex-col overflow-hidden">
        {/* Top bar (mobile) */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/70 md:hidden">
          <Logo className="h-8 w-8" labelClassName="text-lg" />
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="rounded-lg border border-slate-300 p-1.5 text-slate-600 dark:border-slate-700 dark:text-slate-300"
            aria-label="Abrir menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        {mobileOpen && (
          <nav className="space-y-1 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950 md:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <Icon size={18} />
                  {item.label}
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => setDark((value) => !value)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 dark:text-slate-300"
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
              {dark ? "Modo claro" : "Modo escuro"}
            </button>
            <div className="rounded-xl bg-slate-900/5 px-3 py-2.5 dark:bg-slate-800/40">
              <p className="font-display text-sm font-semibold leading-tight">
                {user?.first_name || user?.email}
              </p>
              <p className="truncate text-xs leading-tight text-slate-500 dark:text-slate-400">
                {user?.organization?.name}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 dark:text-slate-300 dark:hover:text-red-400"
            >
              <LogOut size={18} />
              Sair
            </button>
          </nav>
        )}

        {isFullBleed ? (
          <main className="relative flex-1 overflow-hidden">
            <Outlet />
          </main>
        ) : (
          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto max-w-7xl">
              <Outlet />
            </div>
          </main>
        )}

        {!isFullBleed && (
          <footer className="border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
            AgroWind — clima por talhão e decisão de manejo. Dados via Open-Meteo.
          </footer>
        )}
      </div>
    </div>
  );
}

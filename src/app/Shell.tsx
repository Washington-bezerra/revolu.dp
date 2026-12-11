import { useEffect, useState } from "react";
import { Link, Outlet } from "@tanstack/react-router";
import { useStore } from "../data/store";
import { modulesFor } from "../modules/registry";

const sideLink =
  "flex items-center gap-3 rounded-2xl px-3 py-2 text-sm text-muted transition duration-200 hover:bg-white/5 hover:text-text active:scale-[0.98]";
const sideActive =
  "flex items-center gap-3 rounded-2xl glass-pill px-3 py-2 text-sm text-text shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]";

const dockLink =
  "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[11px] text-muted transition duration-200 active:scale-95";
const dockActive = "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full glass-pill py-2 text-[11px] text-text";

const THEME_KEY = "revolu.theme";

function useTheme(): [string, () => void] {
  const [theme, setTheme] = useState<string>(() => localStorage.getItem(THEME_KEY) ?? "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);
  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}

// Shell com vidro líquido: painel flutuante no desktop, pílula flutuante no mobile.
// O fundo tem luz suave atrás do vidro: sem ela, o material não tem o que refratar.
export function Shell() {
  const { person, people, setViewerId } = useStore();
  const [theme, toggleTheme] = useTheme();
  const modules = modulesFor(person.role);
  const primary = modules.filter((m) => m.primary);

  return (
    <div className="min-h-dvh">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-48 left-1/4 size-[38rem] rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute top-1/2 -right-40 size-[34rem] rounded-full bg-[#7b61ff]/10 blur-3xl" />
        <div className="absolute -bottom-40 left-0 size-[30rem] rounded-full bg-ok/[0.06] blur-3xl" />
      </div>

      <a href="#main" className="skip-link">
        Pular para o conteúdo
      </a>

      <aside className="glass fixed inset-y-4 left-4 z-20 hidden w-60 flex-col rounded-[28px] p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2 pt-1">
          <span className="size-2.5 rounded-full bg-accent shadow-[0_0_14px_var(--color-accent)]" />
          <p className="text-sm font-semibold tracking-tight">revolu.dp</p>
        </div>
        <nav aria-label="Módulos" className="flex flex-col gap-1">
          {modules.map((m) => (
            <Link key={m.id} to={m.path} className={sideLink} activeProps={{ className: sideActive }}>
              {m.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-3 border-t border-line pt-4">
          <label className="flex flex-col gap-1.5 px-2 text-xs text-muted">
            Ver como (demonstração)
            <select
              value={person.id}
              onChange={(e) => setViewerId(e.target.value)}
              className="rounded-xl border border-line bg-bg/60 px-2.5 py-2 text-sm text-text outline-none focus-visible:border-accent"
            >
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-2xl px-3 py-2 text-left text-sm text-muted transition hover:bg-white/5 hover:text-text"
          >
            {theme === "dark" ? "Usar tema claro" : "Usar tema escuro"}
          </button>
        </div>
      </aside>

      <main id="main" className="min-w-0 md:pl-[17.5rem]">
        <Outlet />
      </main>

      <nav
        aria-label="Principal"
        className="glass fixed inset-x-4 bottom-4 z-20 flex h-16 items-stretch gap-1 rounded-full p-1.5 md:hidden"
      >
        {primary.map((m) => (
          <Link key={m.id} to={m.path} className={dockLink} activeProps={{ className: dockActive }}>
            {m.label}
          </Link>
        ))}
        <Link to="/mais" className={dockLink} activeProps={{ className: dockActive }}>
          Mais
        </Link>
      </nav>
    </div>
  );
}

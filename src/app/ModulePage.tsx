import { Link } from "@tanstack/react-router";
import { useStore } from "../data/store";
import { MODULES, modulesFor } from "../modules/registry";

// Verificação de papel na própria rota: o módulo não aparece nem abre para quem não tem acesso.
export function ModulePage({ moduleId }: { moduleId: string }) {
  const { person } = useStore();
  const mod = MODULES.find((m) => m.id === moduleId);
  if (!mod) return null;
  const allowed = mod.roles.includes(person.role);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12 lg:pb-12">
      <h1 className="text-2xl font-semibold tracking-tight">{mod.label}</h1>
      {allowed ? (
        <p className="mt-2 text-sm text-muted">Módulo previsto. Modelo de dados e rotas prontos; a tela completa entra depois.</p>
      ) : (
        <p className="mt-2 text-sm text-muted">Você não tem acesso a este módulo.</p>
      )}
    </section>
  );
}

export function MaisPage() {
  const { person } = useStore();
  const modules = modulesFor(person.role);
  return (
    <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12 lg:pb-12">
      <h1 className="text-2xl font-semibold tracking-tight">Mais</h1>
      <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-4">
        {modules.map((m) => (
          <li key={m.id} className="bg-bg">
            <Link to={m.path} className="block px-5 py-5 text-sm transition duration-200 hover:bg-white/[0.04]">
              {m.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

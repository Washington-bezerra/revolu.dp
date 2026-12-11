import { peopleDirectory } from "../../data/fixtures";
import { useStore } from "../../data/store";
import { visiblePeople, type Role } from "../../domain/access";

const ROLE_LABEL: Record<Role, string> = { employee: "Colaborador", manager: "Gestor", hr: "RH" };

// Diretório de pessoas: só RH. Lista o que o papel permite ver, sem dados de ponto.
export function PessoasScreen() {
  const { person } = useStore();

  if (person.role !== "hr") {
    return (
      <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12">
        <h1 className="text-2xl font-semibold tracking-tight">Pessoas</h1>
        <p className="mt-2 text-sm text-muted">Você não tem acesso a este módulo.</p>
      </section>
    );
  }

  const people = visiblePeople(person, peopleDirectory);
  const nameOf = (id: string | null) => (id ? peopleDirectory.find((p) => p.id === id)?.name ?? "—" : "—");

  return (
    <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12 lg:pb-12">
      <h1 className="text-2xl font-semibold tracking-tight">Pessoas</h1>
      <p className="mt-1 text-sm text-muted">{people.length} pessoas na empresa</p>
      <ul className="mt-8 divide-y divide-line">
        {people.map((p) => {
          const full = peopleDirectory.find((x) => x.id === p.id)!;
          return (
            <li key={p.id} className="grid grid-cols-[1fr_auto] gap-4 py-4 sm:grid-cols-[1fr_1fr_auto]">
              <div>
                <p className="text-sm text-text">{full.name}</p>
                <p className="mt-0.5 text-xs text-muted sm:hidden">Gestor: {nameOf(p.managerId)}</p>
              </div>
              <p className="hidden text-sm text-muted sm:block">Gestor: {nameOf(p.managerId)}</p>
              <span className="self-center rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
                {ROLE_LABEL[p.role]}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

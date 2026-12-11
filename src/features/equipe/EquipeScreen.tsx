import { useState } from "react";
import { peopleDirectory, punchesByPerson } from "../../data/fixtures";
import { useStore } from "../../data/store";
import { canDecide } from "../../domain/requests";
import { countByState, teamStatus } from "../../domain/team";
import { formatClock } from "../../domain/time";

const STATE_LABEL = { working: "Trabalhando", on_break: "Em intervalo", out: "Fora" } as const;
const STATE_DOT = {
  working: "bg-ok shadow-[0_0_12px_var(--color-ok)]",
  on_break: "bg-warn",
  out: "bg-muted",
} as const;

function minuteOfNow(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function hhmm(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function EquipeScreen() {
  const { person, requests, decideRequest } = useStore();
  const [now] = useState(minuteOfNow);
  const [notes, setNotes] = useState<Record<string, string>>({});

  if (person.role === "employee") {
    return (
      <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12">
        <h1 className="text-2xl font-semibold tracking-tight">Equipe</h1>
        <p className="mt-2 text-sm text-muted">Esta área é para gestores e RH. Você não tem acesso à presença de outras pessoas.</p>
      </section>
    );
  }

  const nameOf = (id: string) => peopleDirectory.find((p) => p.id === id)!.name;
  const members = teamStatus(person, peopleDirectory, (id) => punchesByPerson[id] ?? [], now);
  const counts = countByState(members);
  const toDecide = requests.filter((r) => {
    const requester = peopleDirectory.find((p) => p.id === r.requesterId)!;
    return r.status === "pending" && canDecide(person, requester);
  });
  const withIssues = members.filter((m) => m.inconsistencies > 0);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12 lg:pb-12">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Equipe</h1>
        <p className="mt-1 text-sm text-muted">
          {person.role === "hr" ? "Empresa" : "Seu time"} · {hhmm(now)}
        </p>
        <p className="mt-3 text-sm text-muted">
          <span className="tnum text-text">{counts.working}</span> trabalhando ·{" "}
          <span className="tnum text-text">{counts.onBreak}</span> em intervalo ·{" "}
          <span className="tnum text-text">{counts.out}</span> fora
        </p>
      </header>

      <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-10">
          <div>
            <h2 className="text-sm font-medium text-muted">Presença agora</h2>
            {members.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Nenhum membro no seu time.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {members.map((m) => (
                  <li key={m.person.id} className="flex items-center justify-between gap-4 py-4">
                    <div className="flex items-center gap-3">
                      <span className={`size-2 rounded-full transition-colors duration-500 ${STATE_DOT[m.state]}`} />
                      <p className="whitespace-nowrap text-sm text-text">{nameOf(m.person.id)}</p>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="whitespace-nowrap text-muted">{STATE_LABEL[m.state]}</span>
                      <span className="tnum w-14 text-right text-text">{hhmm(m.workedMinutes)}</span>
                      {m.inconsistencies > 0 && (
                        <span className="rounded-full border border-warn/40 px-2 py-0.5 text-xs text-warn">
                          {m.inconsistencies} inconsistência
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h2 className="text-sm font-medium text-muted">Inconsistências do time</h2>
            {withIssues.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Nenhuma inconsistência hoje.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {withIssues.map((m) => (
                  <li key={m.person.id} className="text-warn">
                    {nameOf(m.person.id)}: {m.inconsistencies} a revisar
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside aria-label="Aprovações" className="xl:border-l xl:border-line xl:pl-10">
          <h2 className="text-sm font-medium text-muted">Aprovações pendentes</h2>
          {toDecide.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Nada para aprovar.</p>
          ) : (
            <ul className="mt-4 space-y-5">
              {toDecide.map((r) => (
                <li key={r.id} className="rounded-2xl border border-line p-4">
                  <p className="text-sm text-text">{nameOf(r.requesterId)}</p>
                  <p className="tnum mt-1 text-xs text-muted">
                    {r.payload.date.split("-").reverse().join("/")} · {formatClock(r.payload.minute)}
                  </p>
                  <p className="mt-2 text-sm text-muted">{r.payload.reason}</p>
                  <input
                    aria-label={`Observação para ${nameOf(r.requesterId)}`}
                    value={notes[r.id] ?? ""}
                    onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                    placeholder="Observação (opcional)"
                    className="mt-3 h-10 w-full rounded-xl border border-line bg-bg px-3 text-sm text-text outline-none placeholder:text-muted focus-visible:border-accent"
                  />
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => decideRequest(r.id, "rejected", notes[r.id] || undefined)}
                      className="h-10 rounded-xl border border-line text-sm text-text transition hover:border-danger/60 hover:text-danger"
                    >
                      Recusar
                    </button>
                    <button
                      type="button"
                      onClick={() => decideRequest(r.id, "approved", notes[r.id] || undefined)}
                      className="h-10 rounded-xl bg-accent text-sm font-medium text-accent-ink transition hover:brightness-110 active:scale-[0.98]"
                    >
                      Aprovar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </section>
  );
}

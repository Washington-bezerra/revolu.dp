import { useState, type FormEvent } from "react";
import { peopleNames, TODAY_ISO } from "../../data/fixtures";
import { useStore } from "../../data/store";
import type { AdjustmentRequest, RequestStatus, TimeAdjustment } from "../../domain/requests";
import { formatClock, parseClock, type PunchType } from "../../domain/time";

const KIND_LABEL: Record<PunchType, string> = {
  in: "Entrada",
  break_start: "Início do intervalo",
  break_end: "Fim do intervalo",
  out: "Saída",
};

const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "Pendente",
  approved: "Aprovada",
  rejected: "Recusada",
  cancelled: "Cancelada",
};

const STATUS_CLASS: Record<RequestStatus, string> = {
  pending: "text-warn border-warn/40",
  approved: "text-ok border-ok/40",
  rejected: "text-danger border-danger/40",
  cancelled: "text-muted border-line",
};

const EVENT_TEXT = (actor: string, action: string) => {
  switch (action) {
    case "created":
      return "Solicitação enviada";
    case "approved":
      return `Aprovada por ${actor}`;
    case "rejected":
      return `Recusada por ${actor}`;
    default:
      return "Cancelada pelo solicitante";
  }
};

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function minuteOf(hhmm: string): number | null {
  try {
    return parseClock(hhmm);
  } catch {
    return null;
  }
}

export function SolicitacoesScreen() {
  const { requests, createRequest, cancelRequest } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [form, setForm] = useState({ date: TODAY_ISO, kind: "out" as PunchType, time: "18:00", reason: "" });

  const selected = requests.find((r) => r.id === selectedId) ?? requests[0] ?? null;
  const open = requests.filter((r) => r.status === "pending");
  const history = requests.filter((r) => r.status !== "pending");

  function submit(e: FormEvent) {
    e.preventDefault();
    const minute = minuteOf(form.time);
    if (minute === null) {
      setErrors(["Informe um horário válido."]);
      return;
    }
    const payload: TimeAdjustment = { date: form.date, kind: form.kind, minute, reason: form.reason };
    try {
      const created = createRequest(payload);
      setSelectedId(created.id);
      setCreating(false);
      setErrors([]);
      setForm({ date: TODAY_ISO, kind: "out", time: "18:00", reason: "" });
    } catch (err) {
      setErrors((err as Error).message.split(". ").filter(Boolean));
    }
  }

  function handleCancel(id: string) {
    cancelRequest(id);
  }

  return (
    <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12 lg:pb-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Solicitações</h1>
          <p className="mt-1 text-sm text-muted">
            {open.length} {open.length === 1 ? "pendente" : "pendentes"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="h-11 rounded-2xl bg-accent px-5 text-sm font-medium text-accent-ink transition hover:brightness-110 active:scale-[0.98]"
        >
          {creating ? "Fechar" : "Novo ajuste de ponto"}
        </button>
      </header>

      {creating && (
        <form onSubmit={submit} className="glass mt-8 grid gap-4 rounded-3xl p-5 sm:grid-cols-2" aria-label="Novo ajuste de ponto">
          <label className="flex flex-col gap-1.5 text-sm text-muted">
            Data
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="h-11 rounded-xl border border-line bg-bg px-3 text-text outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-muted">
            Batida
            <select
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value as PunchType })}
              className="h-11 rounded-xl border border-line bg-bg px-3 text-text outline-none focus:border-accent"
            >
              {(Object.keys(KIND_LABEL) as PunchType[]).map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-muted">
            Horário
            <input
              type="time"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
              className="tnum h-11 rounded-xl border border-line bg-bg px-3 text-text outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-muted sm:col-span-2">
            Motivo
            <textarea
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              rows={3}
              className="rounded-xl border border-line bg-bg px-3 py-2 text-text outline-none focus:border-accent"
            />
          </label>
          {errors.length > 0 && (
            <ul role="alert" className="text-sm text-danger sm:col-span-2">
              {errors.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:justify-between">
            <p className="text-xs text-muted">A batida original não muda. Se aprovado, o ajuste entra como um registro novo.</p>
            <button
              type="submit"
              className="h-11 rounded-2xl bg-accent px-6 text-sm font-medium text-accent-ink transition hover:brightness-110 active:scale-[0.98]"
            >
              Enviar solicitação
            </button>
          </div>
        </form>
      )}

      <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-8">
          <RequestGroup title="Abertas" items={open} selectedId={selectedId} onSelect={setSelectedId} />
          <RequestGroup title="Histórico" items={history} selectedId={selectedId} onSelect={setSelectedId} />
        </div>

        <aside aria-label="Detalhe da solicitação" className="xl:border-l xl:border-line xl:pl-10">
          {selected ? (
            <RequestDetail request={selected} onCancel={() => handleCancel(selected.id)} />
          ) : (
            <p className="text-sm text-muted">Selecione uma solicitação.</p>
          )}
        </aside>
      </div>
    </section>
  );
}

function RequestGroup({
  title,
  items,
  selectedId,
  onSelect,
}: {
  title: string;
  items: AdjustmentRequest[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div>
      <h2 className="text-sm font-medium text-muted">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Nada aqui.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {items.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onSelect(r.id)}
                aria-current={r.id === selectedId ? "true" : undefined}
                className={`flex w-full items-center justify-between gap-4 rounded-xl px-3 py-4 text-left transition duration-200 hover:bg-white/[0.03] ${
                  r.id === selectedId ? "bg-white/[0.05]" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm text-text">
                    {KIND_LABEL[r.payload.kind]} · <span className="tnum">{formatClock(r.payload.minute)}</span>
                  </p>
                  <p className="tnum mt-1 text-xs text-muted">{formatDate(r.payload.date)}</p>
                </div>
                <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs ${STATUS_CLASS[r.status]}`}>
                  {STATUS_LABEL[r.status]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RequestDetail({ request, onCancel }: { request: AdjustmentRequest; onCancel: () => void }) {
  const { person } = useStore();
  const canCancel = request.status === "pending" && request.requesterId === person.id;
  return (
    <div>
      <p className="text-sm text-muted">{formatDate(request.payload.date)}</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">
        {KIND_LABEL[request.payload.kind]} às <span className="tnum">{formatClock(request.payload.minute)}</span>
      </h2>
      <p className="mt-3 text-sm text-muted">{request.payload.reason}</p>

      <ol className="mt-8 space-y-5 border-l border-line pl-5">
        {request.events.map((ev, i) => (
          <li key={i} className="relative">
            <span className="absolute top-1.5 -left-[25px] size-2 rounded-full bg-accent" />
            <p className="text-sm text-text">{EVENT_TEXT(peopleNames[ev.actorId] ?? ev.actorId, ev.action)}</p>
            <p className="tnum mt-0.5 text-xs text-muted">{ev.at.replace("T", " ").slice(0, 16)}</p>
            {ev.note && <p className="mt-1 text-sm text-muted">“{ev.note}”</p>}
          </li>
        ))}
      </ol>

      {canCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="mt-10 h-11 w-full rounded-2xl border border-line text-sm text-text transition hover:border-muted"
        >
          Cancelar solicitação
        </button>
      )}
    </div>
  );
}

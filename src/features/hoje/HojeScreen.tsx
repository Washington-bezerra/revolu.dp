import { useEffect, useState, type ReactNode } from "react";
import { currentProfile, hourBankMinutes, pendingItems, todayPunches } from "../../data/fixtures";
import { maxDailyMinutes } from "../../domain/profiles";
import {
  computeDay,
  expectedExit,
  formatClock,
  formatDuration,
  type Inconsistency,
  type Punch,
  type PunchType,
} from "../../domain/time";
import { DayTimeline } from "./DayTimeline";
import { useCountUp } from "./useCountUp";

type StateKey = "out" | "working" | "on_break";

const PRIMARY_ACTION: Record<StateKey, { type: PunchType; label: string }> = {
  out: { type: "in", label: "Registrar entrada" },
  working: { type: "out", label: "Registrar saída" },
  on_break: { type: "break_end", label: "Voltar do intervalo" },
};

const STATUS_DOT: Record<StateKey, string> = {
  out: "bg-muted",
  working: "bg-ok shadow-[0_0_12px_var(--color-ok)]",
  on_break: "bg-warn",
};

const schedule = {
  dailyMinutes: currentProfile.dailyMinutes,
  maxDailyMinutes: maxDailyMinutes(currentProfile),
  breakMinutes: currentProfile.breakMinutes,
  breakRequired: currentProfile.breakRequired,
};

function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function hhmm(minutes: number): string {
  const abs = Math.max(0, minutes);
  return `${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

function statusText(state: StateKey, firstIn: number | null, breakStart: number | null): string {
  if (state === "working") return `Trabalhando desde ${formatClock(firstIn ?? 0)}`;
  if (state === "on_break") return `Em intervalo desde ${formatClock(breakStart ?? 0)}`;
  return "Fora do expediente";
}

const INCONSISTENCY_TEXT: Record<Inconsistency["kind"], string> = {
  invalid_sequence: "Batida fora de ordem",
  missing_break: "Intervalo não registrado",
  over_limit: "Jornada acima do limite",
};

interface HojeScreenProps {
  initialPunches?: Punch[];
  // Horário fixo para testes; sem ele, o relógio real atualiza a cada 30s.
  now?: number;
}

export function HojeScreen({ initialPunches = todayPunches, now: fixedNow }: HojeScreenProps) {
  const [punches, setPunches] = useState<Punch[]>(initialPunches);
  const [now, setNow] = useState(() => fixedNow ?? minuteOfDay(new Date()));

  useEffect(() => {
    if (fixedNow !== undefined) return;
    const id = setInterval(() => setNow(minuteOfDay(new Date())), 30_000);
    return () => clearInterval(id);
  }, [fixedNow]);

  const day = computeDay(punches, now);
  const exit = expectedExit(punches, schedule, now);
  const state = day.state as StateKey;
  const action = PRIMARY_ACTION[state];
  const progress = Math.min(100, Math.round((day.workedMinutes / schedule.dailyMinutes) * 100));
  const workedShown = useCountUp(day.workedMinutes);
  const pending = pendingItems[0];
  const inconsistencies = day.inconsistencies;
  const bankLimit = currentProfile.hourBankLimitMinutes;

  const register = (type: PunchType) => setPunches((list) => [...list, { type, minute: now }]);

  // Atalho: Espaço bate o ponto quando nenhum controle tem o foco.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.target !== document.body) return;
      e.preventDefault();
      setPunches((list) => [...list, { type: action.type, minute: now }]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [action.type, now]);

  const rawDate = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(
    new Date(),
  );
  const todayLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12 lg:pb-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hoje</h1>
          <p className="mt-1 text-sm text-muted">{todayLabel}</p>
        </div>
        <p role="status" className="inline-flex items-center gap-2.5 rounded-full border border-line px-3.5 py-1.5 text-sm text-muted">
          <span className={`size-2 rounded-full transition-colors duration-500 ${STATUS_DOT[state]}`} />
          {statusText(state, day.firstIn, day.breakStart)}
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <p className="text-sm text-muted">Trabalhado hoje</p>
          <p className="tnum mt-2 text-7xl font-semibold tracking-tight lg:text-8xl">{hhmm(workedShown)}</p>
          <p className="mt-2 text-sm text-muted">
            de {hhmm(schedule.dailyMinutes)} da jornada · {progress}%
          </p>

          <div className="mt-10">
            <DayTimeline work={day.work} rest={day.rest} now={now} exit={exit} />
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => register(action.type)}
              className="flex h-16 flex-1 items-center justify-center whitespace-nowrap rounded-2xl bg-accent text-lg font-medium text-accent-ink transition duration-200 hover:brightness-110 active:scale-[0.98]"
            >
              {action.label}
            </button>
            {state === "working" && (
              <button
                type="button"
                onClick={() => register("break_start")}
                className="h-16 whitespace-nowrap rounded-2xl border border-line px-6 text-sm text-text transition hover:border-muted sm:w-48"
              >
                Iniciar intervalo
              </button>
            )}
          </div>
          <p aria-hidden className="mt-3 text-xs text-muted">
            Atalho: Espaço
          </p>
        </div>

        <aside className="flex flex-col gap-8 lg:border-l lg:border-line lg:pl-10">
          <Metric
            label="Banco de horas"
            value={formatDuration(hourBankMinutes)}
            tone="ok"
            hint={`limite de ${hhmm(bankLimit)}`}
          >
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-ok transition-[width] duration-700 ease-out"
                style={{ width: `${Math.min(100, (hourBankMinutes / bankLimit) * 100)}%` }}
              />
            </div>
          </Metric>

          <Metric
            label="Posso sair às"
            value={exit === null ? "—" : formatClock(exit)}
            hint={exit === null ? "Jornada encerrada" : "considerando o intervalo"}
          />

          <div>
            <Metric
              label="Inconsistências"
              value={String(inconsistencies.length)}
              tone={inconsistencies.length > 0 ? "warn" : undefined}
            />
            {inconsistencies.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1.5 text-sm text-warn">
                {inconsistencies.map((i, idx) => (
                  <li key={idx}>{INCONSISTENCY_TEXT[i.kind]}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-line p-4 text-sm">
            <span className="text-muted">{pending.label}</span>
            <button type="button" className="shrink-0 font-medium text-accent">
              Ver
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  tone,
  hint,
  children,
}: {
  label: string;
  value: string;
  tone?: "ok" | "warn";
  hint?: string;
  children?: ReactNode;
}) {
  const toneClass = tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : "text-text";
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className={`tnum mt-1 text-4xl font-semibold tracking-tight ${toneClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {children}
    </div>
  );
}

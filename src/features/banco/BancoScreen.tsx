import { useState } from "react";
import { currentProfile, hourBank, hourBankLedger, todayPunches, TODAY_ISO } from "../../data/fixtures";
import { useCountUp } from "../hoje/useCountUp";
import { projectBalance, type LedgerOrigin } from "../../domain/hours-bank";
import { computeDay, formatDuration, parseClock } from "../../domain/time";

const ORIGIN_LABEL: Record<LedgerOrigin, string> = {
  punch: "Batida",
  adjustment: "Ajuste",
  approval: "Aprovado",
  compensation: "Compensação",
};

function hhmm(minutes: number): string {
  const abs = Math.abs(minutes);
  return `${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function daysUntil(iso: string): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${TODAY_ISO}T00:00:00Z`)) / 86_400_000);
}

const LIMIT = currentProfile.hourBankLimitMinutes;

// Projeção: saldo de fechamento se a pessoa sair no horário escolhido, com a tolerância do perfil.
function projectFor(leave: string): { value: number | null; error: string | null } {
  try {
    const minute = parseClock(leave);
    const worked = computeDay(todayPunches, minute).workedMinutes;
    return {
      value: projectBalance(hourBank.balance, worked, currentProfile.dailyMinutes, currentProfile.toleranceMinutes),
      error: null,
    };
  } catch {
    return { value: null, error: "Informe um horário válido." };
  }
}

export function BancoScreen() {
  const balanceShown = useCountUp(hourBank.balance);
  const [leave, setLeave] = useState("18:00");
  const projection = projectFor(leave);
  const fillPct = Math.min(100, (hourBank.balance / LIMIT) * 100);
  const overPct = Math.min(100, (hourBank.overLimitMinutes / LIMIT) * 100);

  const ledger = [...hourBankLedger].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const live = hourBank.batches.filter((b) => b.status !== "expired" && b.remaining > 0);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 lg:px-10 lg:pt-12 lg:pb-12">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Banco de horas</h1>
      </header>

      <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <p className="tnum text-7xl font-semibold tracking-tight text-ok lg:text-8xl">
            {balanceShown < 0 ? "-" : "+"}
            {hhmm(balanceShown)}
          </p>
          <p className="mt-2 text-sm text-muted">
            Limite de {hhmm(LIMIT)} · vencimento em {currentProfile.hourBankExpiryMonths} meses
          </p>

          <div className="mt-10" aria-label="Saldo em relação ao limite">
            <div className="relative h-3 overflow-hidden rounded-full bg-surface ring-1 ring-line">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-ok transition-[width] duration-700 ease-out"
                style={{ width: `${fillPct}%` }}
              />
              {overPct > 0 && (
                <div
                  className="absolute inset-y-0 right-0 bg-[repeating-linear-gradient(135deg,var(--color-warn)_0_4px,transparent_4px_8px)] opacity-70"
                  style={{ width: `${overPct}%` }}
                />
              )}
            </div>
            <div className="tnum mt-2 flex justify-between text-xs text-muted">
              <span>0h</span>
              <span>{hhmm(LIMIT / 2)}</span>
              <span>{hhmm(LIMIT)}</span>
            </div>
          </div>

          <div className="mt-12">
            <h2 className="text-sm font-medium text-muted">Lotes e vencimentos</h2>
            <ul className="mt-4 divide-y divide-line">
              {hourBank.batches.map((b) => {
                const days = daysUntil(b.expiresOn);
                const expired = b.status === "expired";
                const pct = b.initial > 0 ? (b.remaining / b.initial) * 100 : 0;
                return (
                  <li key={b.entryId} className="grid grid-cols-[1fr_auto] items-center gap-4 py-4">
                    <div className="min-w-0">
                      <p className={`tnum text-sm ${expired ? "text-muted line-through" : "text-text"}`}>
                        {formatDuration(b.remaining).slice(1)} de {formatDuration(b.initial).slice(1)} · gerado em{" "}
                        {formatDate(b.date)}
                      </p>
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
                        <div
                          className={`h-full rounded-full transition-[width] duration-700 ease-out ${
                            expired ? "bg-muted/40" : b.status === "expiring" ? "bg-warn" : "bg-accent"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <p className={`tnum text-sm ${b.status === "expiring" ? "text-warn" : "text-muted"}`}>
                      {expired ? "expirado" : `vence em ${days} dias`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-12">
            <h2 className="text-sm font-medium text-muted">Extrato</h2>
            <ul className="mt-4 divide-y divide-line">
              {ledger.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="tnum text-sm text-muted">{formatDate(e.date)}</span>
                    <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
                      {ORIGIN_LABEL[e.origin]}
                    </span>
                  </div>
                  <span className={`tnum text-sm font-medium ${e.minutes < 0 ? "text-warn" : "text-ok"}`}>
                    {formatDuration(e.minutes)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="flex flex-col gap-8 xl:border-l xl:border-line xl:pl-10">
          <div>
            <label htmlFor="leave-at" className="text-sm text-muted">
              Se eu sair às
            </label>
            <input
              id="leave-at"
              type="time"
              value={leave}
              onChange={(e) => setLeave(e.target.value)}
              className="tnum mt-2 h-11 w-full rounded-xl border border-line bg-bg px-3 text-text outline-none focus-visible:border-accent"
            />
            <p className="mt-3 text-sm text-muted">Saldo de fechamento</p>
            <p className="tnum mt-1 text-4xl font-semibold tracking-tight text-ok">
              {projection.value === null ? "—" : formatDuration(projection.value)}
            </p>
            {projection.error && (
              <p role="alert" className="mt-2 text-sm text-danger">
                {projection.error}
              </p>
            )}
            <p className="mt-2 text-xs text-muted">
              Considera a tolerância de {currentProfile.toleranceMinutes} min do perfil.
            </p>
          </div>

          <div>
            <p className="text-sm text-muted">Próximo vencimento</p>
            {hourBank.nextExpiry ? (
              <>
                <p className="tnum mt-1 text-4xl font-semibold tracking-tight">
                  {formatDuration(hourBank.nextExpiry.minutes).slice(1)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  vencem em {formatDate(hourBank.nextExpiry.expiresOn)} ({daysUntil(hourBank.nextExpiry.expiresOn)} dias)
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">Nenhum lote com vencimento próximo.</p>
            )}
          </div>

          <div>
            <p className="text-sm text-muted">Lotes válidos</p>
            <p className="tnum mt-1 text-4xl font-semibold tracking-tight">{live.length}</p>
            <p className="mt-1 text-xs text-muted">o débito usa sempre o lote mais antigo</p>
          </div>

          {hourBank.overLimitMinutes > 0 && (
            <div className="rounded-2xl border border-warn/40 p-4 text-sm text-warn">
              {formatDuration(hourBank.overLimitMinutes).slice(1)} acima do limite: precisa ser pago ou compensado.
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

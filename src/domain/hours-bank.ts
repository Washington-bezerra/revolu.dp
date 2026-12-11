// Banco de horas: lançamentos com origem, compensações consumindo o lote mais antigo,
// vencimento por lote e excesso sobre o limite. Datas em YYYY-MM-DD. Sem React.

export type LedgerOrigin = "punch" | "adjustment" | "approval" | "compensation";

export interface LedgerEntry {
  id: string;
  date: string;
  minutes: number; // positivo = crédito (hora extra); negativo = débito (compensação)
  origin: LedgerOrigin;
}

export interface HourBankRules {
  limitMinutes: number;
  expiryMonths: number;
}

export type BatchStatus = "active" | "expiring" | "expired";

export interface Batch {
  entryId: string;
  date: string;
  expiresOn: string;
  initial: number;
  remaining: number;
  status: BatchStatus;
}

export interface HourBankSummary {
  asOf: string;
  balance: number;
  overLimitMinutes: number;
  batches: Batch[];
  nextExpiry: { expiresOn: string; minutes: number } | null;
}

const EXPIRING_WINDOW_DAYS = 30;

// Soma meses sem estourar o mês: 31/01 + 1 mês = 28 ou 29/02.
export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  const target = new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay)));
  return target.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function summarizeHourBank(entries: LedgerEntry[], asOf: string, rules: HourBankRules): HourBankSummary {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  const batches: Batch[] = sorted
    .filter((e) => e.minutes > 0 && e.origin !== "compensation")
    .map((e) => ({
      entryId: e.id,
      date: e.date,
      expiresOn: addMonths(e.date, rules.expiryMonths),
      initial: e.minutes,
      remaining: e.minutes,
      status: "active" as BatchStatus,
    }));

  // Débito consome o lote mais antigo que já existia e ainda estava válido na data do débito.
  let deficit = 0;
  for (const debit of sorted.filter((e) => e.minutes < 0)) {
    let need = -debit.minutes;
    for (const b of batches) {
      if (need === 0) break;
      if (b.date > debit.date || b.expiresOn < debit.date || b.remaining === 0) continue;
      const take = Math.min(need, b.remaining);
      b.remaining -= take;
      need -= take;
    }
    deficit += need;
  }

  let balance = -deficit;
  for (const b of batches) {
    const days = daysBetween(asOf, b.expiresOn);
    if (days < 0) {
      b.status = "expired";
    } else {
      b.status = days <= EXPIRING_WINDOW_DAYS ? "expiring" : "active";
      balance += b.remaining;
    }
  }

  const live = batches.filter((b) => b.status !== "expired" && b.remaining > 0);
  const nextDate = live.map((b) => b.expiresOn).sort()[0];
  const nextExpiry = nextDate
    ? { expiresOn: nextDate, minutes: live.filter((b) => b.expiresOn === nextDate).reduce((s, b) => s + b.remaining, 0) }
    : null;

  return {
    asOf,
    balance,
    overLimitMinutes: Math.max(0, balance - rules.limitMinutes),
    batches,
    nextExpiry,
  };
}

// Tolerância: diferença diária dentro da faixa não entra no saldo.
export function applyTolerance(minutes: number, toleranceMinutes: number): number {
  return Math.abs(minutes) <= toleranceMinutes ? 0 : minutes;
}

// Saldo projetado se a pessoa sair num horário: saldo atual + saldo do dia naquele horário.
export function projectBalance(
  balance: number,
  workedAtLeave: number,
  dailyMinutes: number,
  toleranceMinutes: number,
): number {
  return balance + applyTolerance(workedAtLeave - dailyMinutes, toleranceMinutes);
}

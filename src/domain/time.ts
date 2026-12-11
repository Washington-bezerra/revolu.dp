// Regras puras de ponto. Minutos desde 00:00. Sem React.

export type PunchType = "in" | "break_start" | "break_end" | "out";

export interface Punch {
  type: PunchType;
  minute: number;
}

export interface DaySchedule {
  dailyMinutes: number;
  maxDailyMinutes: number;
  breakMinutes: number;
  breakRequired: boolean;
}

export type Inconsistency =
  | { kind: "invalid_sequence"; index: number }
  | { kind: "missing_break" }
  | { kind: "over_limit" };

type State = "out" | "working" | "on_break";

// Máquina de estados: só transições válidas avançam; as demais viram inconsistência.
const NEXT: Record<State, Partial<Record<PunchType, State>>> = {
  out: { in: "working" },
  working: { break_start: "on_break", out: "out" },
  on_break: { break_end: "working" },
};

export type Segment = [start: number, end: number];

export interface DayState {
  state: State;
  workedMinutes: number;
  breakMinutes: number;
  segmentStart: number | null;
  breakStart: number | null;
  firstIn: number | null;
  lastOut: number | null;
  inconsistencies: Inconsistency[];
  work: Segment[];
  rest: Segment[];
}

export function computeDay(punches: Punch[], nowMinute?: number): DayState {
  const sorted = [...punches].sort((a, b) => a.minute - b.minute);
  const day: DayState = {
    state: "out",
    workedMinutes: 0,
    breakMinutes: 0,
    segmentStart: null,
    breakStart: null,
    firstIn: null,
    lastOut: null,
    inconsistencies: [],
    work: [],
    rest: [],
  };

  sorted.forEach((p, index) => {
    const next = NEXT[day.state][p.type];
    if (!next) {
      day.inconsistencies.push({ kind: "invalid_sequence", index });
      return;
    }
    if (p.type === "in") {
      day.firstIn ??= p.minute;
      day.segmentStart = p.minute;
    }
    if (p.type === "break_start") {
      const start = day.segmentStart ?? p.minute;
      day.workedMinutes += p.minute - start;
      day.work.push([start, p.minute]);
      day.segmentStart = null;
      day.breakStart = p.minute;
    }
    if (p.type === "break_end") {
      const start = day.breakStart ?? p.minute;
      day.breakMinutes += p.minute - start;
      day.rest.push([start, p.minute]);
      day.breakStart = null;
      day.segmentStart = p.minute;
    }
    if (p.type === "out") {
      const start = day.segmentStart ?? p.minute;
      day.workedMinutes += p.minute - start;
      day.work.push([start, p.minute]);
      day.segmentStart = null;
      day.lastOut = p.minute;
    }
    day.state = next;
  });

  // Trabalho ou intervalo em andamento contam até agora.
  if (nowMinute !== undefined && day.state === "working" && day.segmentStart !== null) {
    const elapsed = Math.max(0, nowMinute - day.segmentStart);
    day.workedMinutes += elapsed;
    day.work.push([day.segmentStart, Math.max(day.segmentStart, nowMinute)]);
  }
  if (nowMinute !== undefined && day.state === "on_break" && day.breakStart !== null) {
    day.rest.push([day.breakStart, Math.max(day.breakStart, nowMinute)]);
  }

  if (day.state === "out" && day.firstIn !== null && day.lastOut !== null) {
    const span = day.lastOut - day.firstIn;
    if (span > 360 && day.breakMinutes === 0) day.inconsistencies.push({ kind: "missing_break" });
  }

  return day;
}

// Hoje, o que sobrou para bater a jornada. Retorna o minuto previsto de saída.
export function expectedExit(
  punches: Punch[],
  schedule: DaySchedule,
  nowMinute: number,
): number | null {
  const day = computeDay(punches, nowMinute);
  if (day.state === "out") return null;

  const remaining = Math.max(0, schedule.dailyMinutes - day.workedMinutes);
  let extra = 0;
  if (day.state === "working" && schedule.breakRequired && day.breakMinutes === 0) {
    extra = schedule.breakMinutes;
  }
  if (day.state === "on_break" && day.breakStart !== null) {
    extra = Math.max(0, schedule.breakMinutes - (nowMinute - day.breakStart));
  }
  return nowMinute + remaining + extra;
}

// Saldo do dia com sinal: positivo = hora extra, negativo = falta.
export function dayBalance(worked: number, schedule: DaySchedule): number {
  return worked - schedule.dailyMinutes;
}

export function parseClock(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!match) throw new Error(`Horário inválido: ${hhmm}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatClock(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDuration(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

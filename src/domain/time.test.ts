import { describe, expect, it } from "vitest";
import {
  computeDay,
  dayBalance,
  expectedExit,
  formatClock,
  formatDuration,
  parseClock,
  type DaySchedule,
  type Punch,
} from "./time";

const schedule: DaySchedule = {
  dailyMinutes: 480,
  maxDailyMinutes: 600,
  breakMinutes: 60,
  breakRequired: true,
};

const at = (type: Punch["type"], hhmm: string): Punch => ({ type, minute: parseClock(hhmm) });

describe("computeDay", () => {
  it("soma trabalho e desconta intervalo", () => {
    const day = computeDay([
      at("in", "08:00"),
      at("break_start", "12:00"),
      at("break_end", "13:00"),
      at("out", "17:00"),
    ]);
    expect(day.workedMinutes).toBe(480);
    expect(day.breakMinutes).toBe(60);
    expect(day.inconsistencies).toEqual([]);
  });

  it("conta trabalho em andamento até o horário atual", () => {
    const day = computeDay([at("in", "08:00")], parseClock("10:30"));
    expect(day.workedMinutes).toBe(150);
    expect(day.state).toBe("working");
  });

  it("marca sequência inválida sem contar o tempo errado", () => {
    const day = computeDay([at("in", "08:00"), at("in", "09:00"), at("out", "10:00")]);
    expect(day.inconsistencies).toEqual([{ kind: "invalid_sequence", index: 1 }]);
    expect(day.workedMinutes).toBe(120);
  });

  it("detecta jornada longa sem intervalo", () => {
    const day = computeDay([at("in", "08:00"), at("out", "15:00")]);
    expect(day.inconsistencies).toContainEqual({ kind: "missing_break" });
  });

  it("entrega os segmentos de trabalho e de intervalo para a linha do dia", () => {
    const day = computeDay(
      [at("in", "08:00"), at("break_start", "12:00"), at("break_end", "13:00")],
      parseClock("15:00"),
    );
    expect(day.work).toEqual([
      [480, 720],
      [780, 900],
    ]);
    expect(day.rest).toEqual([[720, 780]]);
  });

  it("não exige intervalo para jornada de até 6h", () => {
    const day = computeDay([at("in", "08:00"), at("out", "14:00")]);
    expect(day.inconsistencies).toEqual([]);
  });
});

describe("expectedExit", () => {
  it("prevê saída somando o que falta e o intervalo ainda não feito", () => {
    // entrou 08:00, agora 10:00: faltam 360 min de trabalho + 60 de intervalo
    expect(formatClock(expectedExit([at("in", "08:00")], schedule, parseClock("10:00"))!)).toBe("17:00");
  });

  it("retorna null quando o dia já foi encerrado", () => {
    const punches = [at("in", "08:00"), at("out", "09:00")];
    expect(expectedExit(punches, schedule, parseClock("10:00"))).toBeNull();
  });
});

describe("saldo", () => {
  it("é positivo com hora extra e negativo com falta", () => {
    expect(formatDuration(dayBalance(560, schedule))).toBe("+01:20");
    expect(formatDuration(dayBalance(420, schedule))).toBe("-01:00");
  });
});

describe("formatação", () => {
  it("formata horário e duração", () => {
    expect(formatClock(parseClock("07:05"))).toBe("07:05");
    expect(formatDuration(0)).toBe("+00:00");
  });

  it("rejeita horário inválido", () => {
    expect(() => parseClock("25")).toThrow();
  });
});

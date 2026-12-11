import { describe, expect, it } from "vitest";
import { addMonths, applyTolerance, projectBalance, summarizeHourBank, type LedgerEntry } from "./hours-bank";

const RULES = { limitMinutes: 600, expiryMonths: 6 };
const TODAY = "2026-12-11";

describe("addMonths", () => {
  it("soma meses e fecha no último dia do mês quando preciso", () => {
    expect(addMonths("2026-08-14", 6)).toBe("2027-02-14");
    expect(addMonths("2026-08-31", 6)).toBe("2027-02-28");
  });
});

describe("saldo", () => {
  it("soma créditos válidos e desconta compensações", () => {
    const entries: LedgerEntry[] = [
      { id: "a", date: "2026-08-14", minutes: 240, origin: "punch" },
      { id: "b", date: "2026-10-03", minutes: 180, origin: "approval" },
      { id: "c", date: "2026-11-25", minutes: -40, origin: "compensation" },
    ];
    const s = summarizeHourBank(entries, TODAY, RULES);
    expect(s.balance).toBe(380);
    expect(s.overLimitMinutes).toBe(0);
  });

  it("compensação consome o lote mais antigo primeiro", () => {
    const entries: LedgerEntry[] = [
      { id: "a", date: "2026-08-14", minutes: 240, origin: "punch" },
      { id: "b", date: "2026-10-03", minutes: 180, origin: "punch" },
      { id: "c", date: "2026-11-25", minutes: -40, origin: "compensation" },
    ];
    const s = summarizeHourBank(entries, TODAY, RULES);
    expect(s.batches.find((b) => b.entryId === "a")!.remaining).toBe(200);
    expect(s.batches.find((b) => b.entryId === "b")!.remaining).toBe(180);
  });

  it("não compensa com lote que ainda não existia na data do débito", () => {
    const entries: LedgerEntry[] = [
      { id: "a", date: "2026-12-01", minutes: 60, origin: "punch" },
      { id: "c", date: "2026-11-01", minutes: -60, origin: "compensation" },
    ];
    const s = summarizeHourBank(entries, TODAY, RULES);
    expect(s.balance).toBe(0);
  });
});

describe("vencimento", () => {
  it("crédito vence em 6 meses e deixa de contar no saldo", () => {
    const entries: LedgerEntry[] = [
      { id: "old", date: "2026-05-20", minutes: 90, origin: "punch" },
      { id: "new", date: "2026-08-14", minutes: 240, origin: "punch" },
    ];
    const s = summarizeHourBank(entries, TODAY, RULES);
    expect(s.batches.find((b) => b.entryId === "old")!.status).toBe("expired");
    expect(s.balance).toBe(240);
  });

  it("marca como expirando quando faltam até 30 dias e mostra o próximo vencimento", () => {
    const entries: LedgerEntry[] = [
      { id: "a", date: "2026-06-20", minutes: 120, origin: "punch" }, // vence 2026-12-20
      { id: "b", date: "2026-08-14", minutes: 240, origin: "punch" }, // vence 2027-02-14
    ];
    const s = summarizeHourBank(entries, TODAY, RULES);
    expect(s.batches.find((b) => b.entryId === "a")!.status).toBe("expiring");
    expect(s.nextExpiry).toEqual({ expiresOn: "2026-12-20", minutes: 120 });
  });
});

describe("tolerância e projeção", () => {
  it("ignora diferença dentro da tolerância", () => {
    expect(applyTolerance(8, 10)).toBe(0);
    expect(applyTolerance(-10, 10)).toBe(0);
    expect(applyTolerance(11, 10)).toBe(11);
  });

  it("projeta o saldo de fechamento para o horário de saída", () => {
    // saldo 380; saindo com 560 min trabalhados e jornada de 480 -> +80
    expect(projectBalance(380, 560, 480, 10)).toBe(460);
    // saindo com 490 min: dentro da tolerância, não soma
    expect(projectBalance(380, 490, 480, 10)).toBe(380);
  });
});

describe("limite", () => {
  it("calcula o excesso sobre o limite de 10h", () => {
    const entries: LedgerEntry[] = [{ id: "a", date: "2026-10-01", minutes: 700, origin: "punch" }];
    const s = summarizeHourBank(entries, TODAY, RULES);
    expect(s.overLimitMinutes).toBe(100);
  });
});

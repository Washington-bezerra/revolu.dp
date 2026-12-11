import { describe, expect, it } from "vitest";
import { adjustmentRecord, cancel, canDecide, createAdjustment, decide, validateAdjustment } from "./requests";
import type { Person } from "./access";

const ana: Person = { id: "ana", companyId: "c1", managerId: "gabi", role: "employee" };
const gabi: Person = { id: "gabi", companyId: "c1", managerId: "rafa", role: "manager" };
const rafa: Person = { id: "rafa", companyId: "c1", managerId: null, role: "manager" };
const hrUser: Person = { id: "hr1", companyId: "c1", managerId: null, role: "hr" };
const bruno: Person = { id: "bruno", companyId: "c1", managerId: "rafa", role: "employee" };

const payload = { date: "2026-12-12", kind: "out" as const, minute: 18 * 60, reason: "Esqueci de bater a saída" };
const AT = "2026-12-12T18:30:00Z";

describe("validação", () => {
  it("exige motivo com pelo menos 10 caracteres", () => {
    expect(validateAdjustment({ ...payload, reason: "curto" })).not.toEqual([]);
  });

  it("recusa horário fora do dia", () => {
    expect(validateAdjustment({ ...payload, minute: 1440 })).not.toEqual([]);
  });

  it("não cria solicitação inválida", () => {
    expect(() => createAdjustment("r1", ana, { ...payload, reason: "" }, AT)).toThrow();
  });
});

describe("quem decide", () => {
  it("gestor direto aprova a equipe", () => {
    expect(canDecide(gabi, ana)).toBe(true);
  });

  it("RH aprova qualquer solicitação da empresa", () => {
    expect(canDecide(hrUser, ana)).toBe(true);
  });

  it("colaborador não aprova nem a própria solicitação", () => {
    expect(canDecide(ana, ana)).toBe(false);
    expect(canDecide(ana, bruno)).toBe(false);
  });

  it("gestor de outro time não aprova", () => {
    expect(canDecide(gabi, bruno)).toBe(false);
    expect(canDecide(rafa, ana)).toBe(false); // ana está na subequipe de gabi
  });
});

describe("fluxo", () => {
  it("aprovação gera registro de ajuste sem tocar na batida original", () => {
    const req = createAdjustment("r1", ana, payload, AT);
    const approved = decide(req, gabi, ana, "approved", AT);
    expect(approved.status).toBe("approved");
    expect(approved.payload).toEqual(req.payload);
    expect(adjustmentRecord(approved)).toEqual({
      requestId: "r1",
      date: "2026-12-12",
      kind: "out",
      minute: 1080,
      origin: "adjustment",
      approvedBy: "gabi",
    });
  });

  it("não decide duas vezes", () => {
    const req = createAdjustment("r1", ana, payload, AT);
    const approved = decide(req, gabi, ana, "approved", AT);
    expect(() => decide(approved, hrUser, ana, "rejected", AT)).toThrow(/já foi decidida/);
  });

  it("rejeição não gera registro", () => {
    const req = createAdjustment("r1", ana, payload, AT);
    const rejected = decide(req, gabi, ana, "rejected", AT, "Sem evidência");
    expect(adjustmentRecord(rejected)).toBeNull();
  });

  it("só o solicitante cancela, e só enquanto pendente", () => {
    const req = createAdjustment("r1", ana, payload, AT);
    expect(() => cancel(req, gabi, AT)).toThrow(/solicitante/);
    expect(cancel(req, ana, AT).status).toBe("cancelled");
  });
});

import { describe, expect, it } from "vitest";
import { countByState, teamStatus } from "./team";
import type { Person } from "./access";
import { parseClock, type Punch } from "./time";

const gabi: Person = { id: "gabi", companyId: "c1", managerId: "rafa", role: "manager" };
const ana: Person = { id: "ana", companyId: "c1", managerId: "gabi", role: "employee" };
const bruno: Person = { id: "bruno", companyId: "c1", managerId: "gabi", role: "employee" };
const lia: Person = { id: "lia", companyId: "c1", managerId: "rafa", role: "employee" };
const rafa: Person = { id: "rafa", companyId: "c1", managerId: null, role: "manager" };
const hr: Person = { id: "hr1", companyId: "c1", managerId: null, role: "hr" };
const everyone = [gabi, ana, bruno, lia, rafa, hr];

const punches: Record<string, Punch[]> = {
  ana: [{ type: "in", minute: parseClock("08:00") }],
  bruno: [
    { type: "in", minute: parseClock("08:05") },
    { type: "break_start", minute: parseClock("12:00") },
  ],
  lia: [{ type: "in", minute: parseClock("09:00") }],
};
const punchesOf = (id: string) => punches[id] ?? [];
const now = parseClock("14:00");

describe("visão de equipe", () => {
  it("gestor vê só os membros diretos, com estado atual", () => {
    const members = teamStatus(gabi, everyone, punchesOf, now);
    expect(members.map((m) => m.person.id).sort()).toEqual(["ana", "bruno"]);
    expect(members.find((m) => m.person.id === "bruno")!.state).toBe("on_break");
  });

  it("colaborador não vê ninguém da equipe", () => {
    expect(teamStatus(ana, everyone, punchesOf, now)).toEqual([]);
  });

  it("gestor de outro nível não vê subequipe", () => {
    expect(teamStatus(rafa, everyone, punchesOf, now).map((m) => m.person.id)).toEqual(["gabi", "lia"]);
  });

  it("RH vê todos da empresa, exceto a si mesmo", () => {
    expect(teamStatus(hr, everyone, punchesOf, now)).toHaveLength(5);
  });

  it("conta quem está trabalhando, em intervalo ou fora", () => {
    const counts = countByState(teamStatus(rafa, everyone, punchesOf, now));
    expect(counts).toEqual({ working: 1, onBreak: 0, out: 1 }); // lia trabalhando; gabi sem batida
  });
});

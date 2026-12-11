import { describe, expect, it } from "vitest";
import { canViewPunchesOf, visiblePeople, type Person } from "./access";

const ana: Person = { id: "ana", companyId: "c1", managerId: "gabi", role: "employee" };
const bruno: Person = { id: "bruno", companyId: "c1", managerId: "gabi", role: "employee" };
const gabi: Person = { id: "gabi", companyId: "c1", managerId: "rafa", role: "manager" };
const rafa: Person = { id: "rafa", companyId: "c1", managerId: null, role: "manager" };
const hrUser: Person = { id: "hr1", companyId: "c1", managerId: null, role: "hr" };
const outsider: Person = { id: "x", companyId: "c2", managerId: null, role: "hr" };
const subordinateOfLia: Person = { id: "sub", companyId: "c1", managerId: "lia", role: "employee" };

describe("colaborador", () => {
  it("vê só os próprios registros", () => {
    expect(canViewPunchesOf(ana, ana)).toBe(true);
    expect(canViewPunchesOf(ana, bruno)).toBe(false);
  });

  it("não vê se colegas estão trabalhando", () => {
    expect(visiblePeople(ana, [ana, bruno, gabi])).toEqual([ana]);
  });
});

describe("gestor", () => {
  it("vê os membros diretos do time", () => {
    expect(canViewPunchesOf(gabi, ana)).toBe(true);
    expect(canViewPunchesOf(gabi, bruno)).toBe(true);
  });

  it("não vê outros times nem subequipes", () => {
    expect(canViewPunchesOf(gabi, subordinateOfLia)).toBe(false);
    expect(canViewPunchesOf(rafa, ana)).toBe(false);
  });

  it("não vê outro gestor do mesmo nível", () => {
    expect(canViewPunchesOf(gabi, rafa)).toBe(false);
  });
});

describe("RH", () => {
  it("vê qualquer funcionário da própria empresa", () => {
    expect(canViewPunchesOf(hrUser, ana)).toBe(true);
    expect(canViewPunchesOf(hrUser, subordinateOfLia)).toBe(true);
  });

  it("não vê funcionários de outra empresa", () => {
    expect(canViewPunchesOf(outsider, ana)).toBe(false);
    expect(canViewPunchesOf(hrUser, { ...ana, companyId: "c2" })).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { modulesFor } from "./registry";

const ids = (role: Parameters<typeof modulesFor>[0]) => modulesFor(role).map((m) => m.id);

describe("registro de módulos por papel", () => {
  it("colaborador não vê módulos de gestão nem de RH", () => {
    expect(ids("employee")).not.toContain("equipe");
    expect(ids("employee")).not.toContain("pessoas");
    expect(ids("employee")).toContain("hoje");
  });

  it("gestor vê Equipe, mas não Pessoas nem Folha", () => {
    expect(ids("manager")).toContain("equipe");
    expect(ids("manager")).not.toContain("pessoas");
    expect(ids("manager")).not.toContain("folha");
  });

  it("RH vê todos os módulos", () => {
    expect(modulesFor("hr")).toHaveLength(10);
  });
});

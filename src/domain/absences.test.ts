import { describe, expect, it } from "vitest";
import { acquisitionPeriod } from "./absences";

describe("período aquisitivo", () => {
  it("é o primeiro ano desde a admissão enquanto não completa 12 meses", () => {
    expect(acquisitionPeriod("2025-03-01", "2026-02-15")).toEqual({ start: "2025-03-01", end: "2026-02-28" });
  });

  it("avança para o próximo ano depois de completar 12 meses", () => {
    expect(acquisitionPeriod("2025-03-01", "2026-03-05")).toEqual({ start: "2026-03-01", end: "2027-02-28" });
  });

  it("o último dia do período é o dia anterior ao aniversário de 12 meses", () => {
    expect(acquisitionPeriod("2026-01-10", "2026-06-01").end).toBe("2027-01-09");
  });
});

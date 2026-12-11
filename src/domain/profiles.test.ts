import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILES, maxDailyMinutes, resolveProfile, validateProfile } from "./profiles";

describe("perfis padrão", () => {
  it("estagiário vem com 6h e sem hora extra", () => {
    const intern = DEFAULT_PROFILES.intern;
    expect(intern.dailyMinutes).toBe(360);
    expect(intern.overtimeAllowed).toBe(false);
    expect(validateProfile(intern)).toEqual([]);
  });

  it("todos os perfis padrão são válidos", () => {
    for (const p of Object.values(DEFAULT_PROFILES)) {
      expect(validateProfile(p), p.id).toEqual([]);
    }
  });

  it("jornada máxima diária é 8h + 2h extras para quem faz hora extra", () => {
    expect(maxDailyMinutes(DEFAULT_PROFILES.collaborator)).toBe(600);
    expect(maxDailyMinutes(DEFAULT_PROFILES.intern)).toBe(360);
  });
});

describe("parametrização por empresa", () => {
  it("aplica sobrescrita válida", () => {
    const p = resolveProfile(DEFAULT_PROFILES.collaborator, { dailyMinutes: 360, breakMinutes: 15 });
    expect(p.dailyMinutes).toBe(360);
    expect(p.breakMinutes).toBe(15);
  });

  it("recusa estagiário com hora extra", () => {
    expect(() => resolveProfile(DEFAULT_PROFILES.intern, { overtimeAllowed: true, overtimeDailyLimitMinutes: 60 })).toThrow(
      /Estagiário não pode fazer hora extra/,
    );
  });

  it("recusa jornada acima de 10h por dia", () => {
    expect(() => resolveProfile(DEFAULT_PROFILES.collaborator, { overtimeDailyLimitMinutes: 180 })).toThrow(/10h/);
  });

  it("recusa estagiário acima de 6h por dia", () => {
    expect(() => resolveProfile(DEFAULT_PROFILES.intern, { dailyMinutes: 420 })).toThrow(/6h/);
  });
});

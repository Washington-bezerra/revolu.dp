// Perfis de jornada. Valores são parametrizáveis por empresa; os padrões vêm daqui.

export const LEGAL_MAX_DAILY_MINUTES = 600; // 10h: 8h + 2h extras (CLT art. 59)
export const INTERN_MAX_DAILY_MINUTES = 360; // 6h (Lei 11.788/2008)
export const INTERN_MAX_WEEKLY_MINUTES = 1800; // 30h

export interface WorkProfile {
  id: string;
  name: string;
  dailyMinutes: number;
  weeklyMinutes: number;
  breakMinutes: number;
  breakRequired: boolean;
  toleranceMinutes: number;
  overtimeAllowed: boolean;
  overtimeDailyLimitMinutes: number;
  hourBankLimitMinutes: number;
  hourBankExpiryMonths: number;
  isIntern: boolean;
}

export const DEFAULT_PROFILES: Record<string, WorkProfile> = {
  intern: {
    id: "intern",
    name: "Estagiário",
    dailyMinutes: 360,
    weeklyMinutes: 1800,
    breakMinutes: 0,
    breakRequired: false,
    toleranceMinutes: 10,
    overtimeAllowed: false,
    overtimeDailyLimitMinutes: 0,
    hourBankLimitMinutes: 600,
    hourBankExpiryMonths: 6,
    isIntern: true,
  },
  collaborator: {
    id: "collaborator",
    name: "Colaborador",
    dailyMinutes: 480,
    weeklyMinutes: 2640,
    breakMinutes: 60,
    breakRequired: true,
    toleranceMinutes: 10,
    overtimeAllowed: true,
    overtimeDailyLimitMinutes: 120,
    hourBankLimitMinutes: 600,
    hourBankExpiryMonths: 6,
    isIntern: false,
  },
  manager: {
    id: "manager",
    name: "Gestor",
    dailyMinutes: 480,
    weeklyMinutes: 2640,
    breakMinutes: 60,
    breakRequired: true,
    toleranceMinutes: 10,
    overtimeAllowed: true,
    overtimeDailyLimitMinutes: 120,
    hourBankLimitMinutes: 600,
    hourBankExpiryMonths: 6,
    isIntern: false,
  },
  hr: {
    id: "hr",
    name: "RH",
    dailyMinutes: 480,
    weeklyMinutes: 2640,
    breakMinutes: 60,
    breakRequired: true,
    toleranceMinutes: 10,
    overtimeAllowed: true,
    overtimeDailyLimitMinutes: 120,
    hourBankLimitMinutes: 600,
    hourBankExpiryMonths: 6,
    isIntern: false,
  },
};

export function maxDailyMinutes(profile: WorkProfile): number {
  return profile.overtimeAllowed
    ? profile.dailyMinutes + profile.overtimeDailyLimitMinutes
    : profile.dailyMinutes;
}

export function validateProfile(p: WorkProfile): string[] {
  const errors: string[] = [];
  if (p.dailyMinutes <= 0) errors.push("Jornada diária deve ser positiva.");
  if (maxDailyMinutes(p) > LEGAL_MAX_DAILY_MINUTES) {
    errors.push("Jornada máxima diária não pode passar de 10h.");
  }
  if (!p.overtimeAllowed && p.overtimeDailyLimitMinutes !== 0) {
    errors.push("Perfil sem hora extra não pode ter limite de hora extra.");
  }
  if (p.isIntern) {
    if (p.overtimeAllowed) errors.push("Estagiário não pode fazer hora extra.");
    if (p.dailyMinutes > INTERN_MAX_DAILY_MINUTES) errors.push("Estagiário: máximo de 6h por dia.");
    if (p.weeklyMinutes > INTERN_MAX_WEEKLY_MINUTES) errors.push("Estagiário: máximo de 30h por semana.");
  }
  if (p.hourBankLimitMinutes < 0) errors.push("Limite do banco não pode ser negativo.");
  if (p.hourBankExpiryMonths <= 0) errors.push("Prazo de vencimento deve ser positivo.");
  return errors;
}

// Aplica sobrescritas da empresa sobre um perfil padrão e valida o resultado.
export function resolveProfile(base: WorkProfile, overrides: Partial<WorkProfile> = {}): WorkProfile {
  const profile = { ...base, ...overrides };
  const errors = validateProfile(profile);
  if (errors.length > 0) throw new Error(errors.join(" "));
  return profile;
}

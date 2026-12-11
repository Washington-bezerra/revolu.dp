// Dados mock até o backend existir. Mesma forma que a API real vai devolver.
import type { Person } from "../domain/access";
import { DEFAULT_PROFILES, resolveProfile } from "../domain/profiles";
import { parseClock, type Punch } from "../domain/time";
import { summarizeHourBank, type LedgerEntry } from "../domain/hours-bank";
import type { AdjustmentRequest } from "../domain/requests";

export const currentPerson: Person & { name: string } = {
  id: "ana",
  name: "Ana Souza",
  companyId: "c1",
  managerId: "gabi",
  role: "employee",
};

export const currentProfile = resolveProfile(DEFAULT_PROFILES.collaborator);

export const todayPunches: Punch[] = [
  { type: "in", minute: parseClock("08:42") },
  { type: "break_start", minute: parseClock("12:10") },
  { type: "break_end", minute: parseClock("13:10") },
];

export const TODAY_ISO = "2026-12-11";

export const hourBankLedger: LedgerEntry[] = [
  { id: "l1", date: "2026-05-20", minutes: 90, origin: "punch" },
  { id: "l2", date: "2026-08-14", minutes: 240, origin: "punch" },
  { id: "l3", date: "2026-10-03", minutes: 180, origin: "approval" },
  { id: "l4", date: "2026-11-25", minutes: -40, origin: "compensation" },
];

export const hourBank = summarizeHourBank(hourBankLedger, TODAY_ISO, {
  limitMinutes: currentProfile.hourBankLimitMinutes,
  expiryMonths: currentProfile.hourBankExpiryMonths,
});

export const hourBankMinutes = hourBank.balance;

export const pendingItems = [{ id: "adj-1", label: "Ajuste de 11/12 aguardando aprovação" }];

// Diretório da empresa c1. Gabi lidera Ana e Bruno; Rafael lidera Gabi e Lia.
export const peopleDirectory: (Person & { name: string })[] = [
  { id: "ana", name: "Ana Souza", companyId: "c1", managerId: "gabi", role: "employee" },
  { id: "bruno", name: "Bruno Alves", companyId: "c1", managerId: "gabi", role: "employee" },
  { id: "gabi", name: "Gabi Ramos", companyId: "c1", managerId: "rafa", role: "manager" },
  { id: "lia", name: "Lia Torres", companyId: "c1", managerId: "rafa", role: "employee" },
  { id: "rafa", name: "Rafael Lima", companyId: "c1", managerId: null, role: "manager" },
  { id: "hr1", name: "RH Central", companyId: "c1", managerId: null, role: "hr" },
];

export const peopleNames: Record<string, string> = Object.fromEntries(
  peopleDirectory.map((p) => [p.id, p.name]),
);

// Batidas de hoje de cada pessoa (mock).
export const punchesByPerson: Record<string, Punch[]> = {
  ana: todayPunches,
  bruno: [
    { type: "in", minute: parseClock("08:05") },
    { type: "break_start", minute: parseClock("12:00") },
  ],
  lia: [{ type: "in", minute: parseClock("09:10") }],
  gabi: [{ type: "in", minute: parseClock("08:30") }],
  rafa: [],
  hr1: [],
};

export const requestsSeed: AdjustmentRequest[] = [
  {
    id: "r1",
    requesterId: "ana",
    payload: { date: "2026-12-11", kind: "out", minute: 18 * 60, reason: "Esqueci de bater a saída ao sair mais cedo" },
    status: "pending",
    events: [{ at: "2026-12-11T18:30:00", actorId: "ana", action: "created" }],
  },
  {
    id: "r2",
    requesterId: "ana",
    payload: { date: "2026-12-10", kind: "in", minute: parseClock("08:40"), reason: "A catraca não registrou minha entrada" },
    status: "approved",
    events: [
      { at: "2026-12-10T09:05:00", actorId: "ana", action: "created" },
      { at: "2026-12-10T16:20:00", actorId: "gabi", action: "approved" },
    ],
  },
  {
    id: "r3",
    requesterId: "ana",
    payload: { date: "2026-12-03", kind: "break_start", minute: parseClock("11:30"), reason: "Almoço antecipado por reunião" },
    status: "rejected",
    events: [
      { at: "2026-12-03T12:00:00", actorId: "ana", action: "created" },
      { at: "2026-12-04T10:15:00", actorId: "gabi", action: "rejected", note: "Intervalo não pode ser ajustado para antes do horário previsto." },
    ],
  },
];

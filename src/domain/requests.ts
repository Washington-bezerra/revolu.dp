// Solicitações. Ajuste de marcação nunca altera a batida original: aprovado, vira um registro novo
// com origem "ajuste" e referência à solicitação (Portaria 671/2021). Sem React.
import { canViewPunchesOf, type Person } from "./access";
import type { PunchType } from "./time";

export type RequestStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface TimeAdjustment {
  date: string; // YYYY-MM-DD
  kind: PunchType;
  minute: number; // minutos desde 00:00
  reason: string;
}

export interface RequestEvent {
  at: string;
  actorId: string;
  action: "created" | "approved" | "rejected" | "cancelled";
  note?: string;
}

export interface AdjustmentRequest {
  id: string;
  requesterId: string;
  payload: TimeAdjustment;
  status: RequestStatus;
  events: RequestEvent[];
}

export interface AdjustmentRecord {
  requestId: string;
  date: string;
  kind: PunchType;
  minute: number;
  origin: "adjustment";
  approvedBy: string;
}

const MIN_REASON = 10;

export function validateAdjustment(p: TimeAdjustment): string[] {
  const errors: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date)) errors.push("Data inválida.");
  if (!Number.isInteger(p.minute) || p.minute < 0 || p.minute > 1439) errors.push("Horário inválido.");
  if (p.reason.trim().length < MIN_REASON) errors.push(`Explique o motivo com pelo menos ${MIN_REASON} caracteres.`);
  return errors;
}

export function createAdjustment(
  id: string,
  requester: Person,
  payload: TimeAdjustment,
  at: string,
): AdjustmentRequest {
  const errors = validateAdjustment(payload);
  if (errors.length > 0) throw new Error(errors.join(" "));
  return {
    id,
    requesterId: requester.id,
    payload: { ...payload, reason: payload.reason.trim() },
    status: "pending",
    events: [{ at, actorId: requester.id, action: "created" }],
  };
}

// Aprovador: gestor direto do solicitante ou RH da mesma empresa. Ninguém aprova a própria solicitação.
export function canDecide(actor: Person, requester: Person): boolean {
  if (actor.id === requester.id) return false;
  return actor.role !== "employee" && canViewPunchesOf(actor, requester);
}

export function decide(
  request: AdjustmentRequest,
  actor: Person,
  requester: Person,
  decision: "approved" | "rejected",
  at: string,
  note?: string,
): AdjustmentRequest {
  if (request.status !== "pending") throw new Error("Solicitação já foi decidida.");
  if (!canDecide(actor, requester)) throw new Error("Sem permissão para decidir esta solicitação.");
  return {
    ...request,
    status: decision,
    events: [...request.events, { at, actorId: actor.id, action: decision, note }],
  };
}

export function cancel(request: AdjustmentRequest, actor: Person, at: string): AdjustmentRequest {
  if (request.status !== "pending") throw new Error("Só é possível cancelar solicitação pendente.");
  if (actor.id !== request.requesterId) throw new Error("Só o solicitante pode cancelar.");
  return {
    ...request,
    status: "cancelled",
    events: [...request.events, { at, actorId: actor.id, action: "cancelled" }],
  };
}

// Registro novo gerado pela aprovação. A batida original continua intacta.
export function adjustmentRecord(request: AdjustmentRequest): AdjustmentRecord | null {
  if (request.status !== "approved") return null;
  const approval = [...request.events].reverse().find((e) => e.action === "approved");
  if (!approval) return null;
  return {
    requestId: request.id,
    date: request.payload.date,
    kind: request.payload.kind,
    minute: request.payload.minute,
    origin: "adjustment",
    approvedBy: approval.actorId,
  };
}

// Estado compartilhado da aplicação: pessoa visualizando, solicitações e decisões.
// Hoje em memória, com a mesma forma que a API real vai devolver.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { peopleDirectory, requestsSeed } from "./fixtures";
import { cancel, createAdjustment, decide, type AdjustmentRequest, type TimeAdjustment } from "../domain/requests";
import type { Person } from "../domain/access";

export type NamedPerson = Person & { name: string };

interface StoreValue {
  people: NamedPerson[];
  person: NamedPerson;
  setViewerId: (id: string) => void;
  requests: AdjustmentRequest[];
  createRequest: (payload: TimeAdjustment) => AdjustmentRequest;
  cancelRequest: (id: string) => void;
  decideRequest: (id: string, decision: "approved" | "rejected", note?: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

const nowIso = () => new Date().toISOString();

export function StoreProvider({ children, initialViewerId = "ana" }: { children: ReactNode; initialViewerId?: string }) {
  const [viewerId, setViewerId] = useState(initialViewerId);
  const [requests, setRequests] = useState<AdjustmentRequest[]>(requestsSeed);

  const person = peopleDirectory.find((p) => p.id === viewerId) ?? peopleDirectory[0];
  const personOf = useCallback((id: string) => peopleDirectory.find((p) => p.id === id)!, []);

  const createRequest = useCallback(
    (payload: TimeAdjustment) => {
      const created = createAdjustment(`r${Date.now()}`, person, payload, nowIso());
      setRequests((list) => [created, ...list]);
      return created;
    },
    [person],
  );

  const cancelRequest = useCallback(
    (id: string) => setRequests((list) => list.map((r) => (r.id === id ? cancel(r, person, nowIso()) : r))),
    [person],
  );

  const decideRequest = useCallback(
    (id: string, decision: "approved" | "rejected", note?: string) =>
      setRequests((list) =>
        list.map((r) => (r.id === id ? decide(r, person, personOf(r.requesterId), decision, nowIso(), note) : r)),
      ),
    [person, personOf],
  );

  const value = useMemo<StoreValue>(
    () => ({ people: peopleDirectory, person, setViewerId, requests, createRequest, cancelRequest, decideRequest }),
    [person, requests, createRequest, cancelRequest, decideRequest],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore precisa de StoreProvider");
  return value;
}

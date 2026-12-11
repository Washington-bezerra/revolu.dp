// Visão de equipe: presença e inconsistências só dos membros que o visualizador pode ver.
// Sem React. Quem não tem vínculo não aparece, nem com contagem.
import { canViewPunchesOf, type Person } from "./access";
import { computeDay, type Punch } from "./time";

export interface TeamMemberStatus {
  person: Person;
  state: "out" | "working" | "on_break";
  workedMinutes: number;
  inconsistencies: number;
}

export function teamStatus(
  viewer: Person,
  people: Person[],
  punchesOf: (personId: string) => Punch[],
  now: number,
): TeamMemberStatus[] {
  return people
    .filter((p) => p.id !== viewer.id && canViewPunchesOf(viewer, p))
    .map((p) => {
      const day = computeDay(punchesOf(p.id), now);
      return {
        person: p,
        state: day.state,
        workedMinutes: day.workedMinutes,
        inconsistencies: day.inconsistencies.length,
      };
    });
}

export function countByState(members: TeamMemberStatus[]) {
  return {
    working: members.filter((m) => m.state === "working").length,
    onBreak: members.filter((m) => m.state === "on_break").length,
    out: members.filter((m) => m.state === "out").length,
  };
}

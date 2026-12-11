// Segregação de acesso. Regra: ninguém vê o ponto de outra pessoa sem vínculo.
// Aplicada na camada de dados; o backend deve repetir esta regra.

export type Role = "employee" | "manager" | "hr";

export interface Person {
  id: string;
  companyId: string;
  managerId: string | null;
  role: Role;
}

// Colaborador: só a si mesmo. Gestor: a si e aos membros diretos. RH: qualquer um da empresa.
export function canViewPunchesOf(viewer: Person, target: Person): boolean {
  if (viewer.companyId !== target.companyId) return false;
  if (viewer.id === target.id) return true;
  if (viewer.role === "hr") return true;
  if (viewer.role === "manager" && target.managerId === viewer.id) return true;
  return false;
}

export function visiblePeople(viewer: Person, people: Person[]): Person[] {
  return people.filter((p) => canViewPunchesOf(viewer, p));
}

// Registro de módulos. Cada módulo declara quem o vê; a navegação e as rotas leem daqui.
import type { Role } from "../domain/access";

export interface AppModule {
  id: string;
  label: string;
  path: string;
  roles: Role[];
  primary?: boolean;
}

const ALL: Role[] = ["employee", "manager", "hr"];

export const MODULES: AppModule[] = [
  { id: "hoje", label: "Hoje", path: "/", roles: ALL, primary: true },
  { id: "banco", label: "Banco de horas", path: "/banco", roles: ALL, primary: true },
  { id: "solicitacoes", label: "Solicitações", path: "/solicitacoes", roles: ALL, primary: true },
  { id: "equipe", label: "Equipe", path: "/equipe", roles: ["manager", "hr"] },
  { id: "ferias", label: "Férias", path: "/ferias", roles: ALL },
  { id: "pessoas", label: "Pessoas", path: "/pessoas", roles: ["hr"] },
  { id: "folha", label: "Folha", path: "/folha", roles: ["hr"] },
  { id: "beneficios", label: "Benefícios", path: "/beneficios", roles: ALL },
  { id: "documentos", label: "Documentos", path: "/documentos", roles: ALL },
  { id: "performance", label: "Performance", path: "/performance", roles: ["manager", "hr"] },
];

export function modulesFor(role: Role): AppModule[] {
  return MODULES.filter((m) => m.roles.includes(role));
}

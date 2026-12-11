import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { Shell } from "./Shell";
import { MaisPage, ModulePage } from "./ModulePage";
import { HojeScreen } from "../features/hoje/HojeScreen";
import { BancoScreen } from "../features/banco/BancoScreen";
import { SolicitacoesScreen } from "../features/solicitacoes/SolicitacoesScreen";
import { EquipeScreen } from "../features/equipe/EquipeScreen";
import { PessoasScreen } from "../features/pessoas/PessoasScreen";
import { MODULES } from "../modules/registry";

// Rotas nascem do registro de módulos: um módulo novo aparece sem tocar aqui.
const rootRoute = createRootRoute({ component: Shell });

const hojeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => <HojeScreen />,
});

const maisRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/mais",
  component: MaisPage,
});

const bancoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/banco",
  component: BancoScreen,
});

const solicitacoesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/solicitacoes",
  component: SolicitacoesScreen,
});

const equipeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/equipe",
  component: EquipeScreen,
});

const pessoasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pessoas",
  component: PessoasScreen,
});

// Módulos com tela própria saem daqui; o restante recebe a página "em construção".
const SCREENS = new Set(["hoje", "banco", "solicitacoes", "equipe", "pessoas"]);
const moduleRoutes = MODULES.filter((m) => !SCREENS.has(m.id)).map((m) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path: m.path,
    component: () => <ModulePage moduleId={m.id} />,
  }),
);

const routeTree = rootRoute.addChildren([
  hojeRoute,
  bancoRoute,
  solicitacoesRoute,
  equipeRoute,
  pessoasRoute,
  maisRoute,
  ...moduleRoutes,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

# revolu.dp

Plataforma moderna de controle de ponto, pensada para uso diário de colaboradores e gestores e preparada para evoluir para uma suíte completa de RH.

**Status:** planejamento aprovado. Aguardando instalação dos pré-requisitos (ver [Pré-requisitos](#pré-requisitos)). Nenhum código de aplicação foi escrito ainda.

## Objetivo

A tela principal responde, sem scroll, às cinco perguntas mais frequentes:

1. Quanto trabalhei hoje?
2. Quanto tenho no banco de horas?
3. Tenho alguma inconsistência?
4. Que horas posso sair?
5. Tenho alguma ação pendente?

Bater o ponto é a ação principal, mas não a única função da tela.

## Princípios

- Desktop-first: a maioria bate ponto no computador de trabalho. O mobile é adaptação completa, não versão reduzida.
- Arrojado e fora do padrão de mercado (ADP e similares). Animação e recurso novo são bem-vindos quando comunicam estado ou ajudam a decidir. Decoração sem função continua fora.
- Sem landing page e sem visual de ERP. Excesso de cards também fica fora.
- Dark mode nativo.
- Liquid Glass na web: menu e barra inferior são painéis de vidro flutuantes, com desfoque, borda de luz e fallback opaco quando o sistema pede menos transparência.
- Linha do dia acompanha as batidas: se alguém bate às 05:00, a janela abre antes das 06:00; se bate depois das 22:00, ela estende até 24:00.
- Design system consistente, com tokens únicos para cores, tipografia, espaçamento e movimento.
- Animações com sentido: cada movimento mostra uma mudança real de estado (um segmento que cresce, um saldo que muda). Respeitam `prefers-reduced-motion`.
- Regras de negócio como funções puras, testáveis sem interface.
- Parametrização: cada empresa e cada perfil define suas próprias regras.

## Perfis e parametrização

Cada colaborador pertence a um **perfil**. O perfil é um conjunto de regras de jornada e de permissões que a empresa pode criar, editar ou usar como base. Os valores vêm de configuração, nunca fixados no código.

Perfis que já vêm prontos:

| Perfil | Jornada padrão | Hora extra | Observação |
|---|---|---|---|
| Estagiário | 6h/dia, 30h/semana | Proibida | Padrão de estágio |
| Colaborador | 8h/dia, 44h/semana | Permitida, com limite | Perfil geral |
| Gestor | 8h/dia, 44h/semana | Permitida, com limite | Acesso à equipe (ver segregação) |
| RH | Configurável | Configurável | Acesso à empresa inteira |

Parâmetros que cada perfil ou empresa pode definir:

- Jornada diária e semanal, com dias da semana
- Intervalo obrigatório e sua duração
- Tolerância de entrada e saída (em minutos)
- Permissão de hora extra, limite diário e mensal, e percentual de adicional
- Limite de saldo do banco de horas (padrão: 10h) e prazo de vencimento (padrão: 6 meses)
- Escopo de visualização (ver segregação)

Um colaborador herda o perfil e pode ter exceções pontuais, sempre registradas com autor e data.

## Segregação de acesso

Regra central: **ninguém vê o ponto de outra pessoa sem vínculo de acesso.**

| Papel | Vê os próprios registros | Vê registros do time | Vê registros de qualquer funcionário | Vê se alguém está trabalhando agora |
|---|---|---|---|---|
| Colaborador | Sim | Não | Não | Não |
| Gestor | Sim | Sim, somente do seu time | Não | Somente do seu time |
| RH | Sim | Sim | Sim, da empresa | Sim, da empresa |

Implicações:

- O colaborador não vê a presença de colegas, nem no time, nem em listas de pessoas.
- O gestor vê somente os membros diretos do seu time. Sub-equipes ficam fora (decisão tomada; a empresa pode alterar por parametrização).
- O RH acessa qualquer funcionário da empresa, com registro de quem consultou.
- A regra é aplicada na camada de dados do frontend e precisa ser reforçada no backend quando ele existir. O frontend nunca é a barreira de segurança.
- Cada regra de escopo tem teste automatizado, incluindo tentativas de acesso indevido.

## Arquitetura

### Domínios

| Domínio | Responsabilidade | Fase |
|---|---|---|
| `core` | Tipos, datas, durações e regras puras | 1 |
| `identity` | Usuário, papel, perfil e escopo (self, team, company) | 1 |
| `time` | Batidas, jornada, marcações e inconsistências | 1 |
| `hours-bank` | Lançamentos, saldo e projeção | 2 |
| `requests` | Solicitações e aprovações genéricas | 3 |
| `absences` | Períodos e ausências (base para férias) | stub |
| `people` | Pessoas, equipes e cargos | stub |
| `payroll`, `benefits`, `documents`, `performance` | Registro de módulo | stub |

### Estrutura de pastas

```
src/
  app/        shell, rotas, providers
  modules/    registro de módulos (manifest: rota, ícone, papéis, badge)
  features/   hoje/, hours-bank/, requests/, team/, people/ ...
  domain/     funções puras e testes (sem React)
  data/       client de dados e fixtures mock (interface única)
  design/     tokens, primitives e ícones
```

### Navegação

- **Mobile:** barra inferior com 4 abas: Hoje, Banco de horas, Solicitações e Mais. "Mais" abre a grade com todos os módulos.
- **Desktop:** sidebar recolhível com os mesmos módulos.
- **Cmd/Ctrl+K:** busca em todas as telas.
- O papel define o que aparece em cada módulo. Telas não são duplicadas por papel.

### Stack

- React + Vite + TypeScript (estrito)
- Tailwind CSS v4
- TanStack Query (estado de servidor) e TanStack Router
- Vitest e Testing Library (testes)
- Playwright (verificação visual no navegador)

## Tela Hoje

Desktop-first (1280 px ou mais, sem scroll) e adaptada ao mobile. Os cinco indicadores aparecem sempre, na mesma ordem:

1. **Linha do dia:** barra de 06:00 às 22:00 com trabalho, intervalo, horário atual e a saída prevista. Cada batida anima o segmento correspondente.
2. **Trabalhado hoje:** número grande que conta até o valor atual, com a jornada do perfil como referência.
3. **Banco de horas, "posso sair às" e inconsistências:** lado a lado no desktop; empilhados no mobile.
4. **Ação do momento:** botão de entrada, intervalo, retorno ou saída. Atalho de teclado: `Espaço`.
5. **Pendências:** linha com a ação mais urgente.

## Direção visual

- Dark como padrão, light derivado dos mesmos tokens.
- Base escura e profunda, com uma cor de ação. Verde para saldo positivo, âmbar para atenção, vermelho só para erro.
- Números grandes com tabular-nums. Tipografia que contrasta escala, não cor.
- Movimento como linguagem: o dia se desenha na barra, o número muda com contagem, o botão troca de forma conforme o estado.
- Separação por linhas e espaço. Card só quando agrupa uma ação.
- Crítica final com a skill `impeccable`.

## Fases

Cada fase fecha com testes passando e verificação visual no navegador.

| Fase | Entrega | Status |
|---|---|---|
| 0 | Setup: Vite, TypeScript estrito, Tailwind, Vitest, ESLint | Concluída (`pnpm lint`; TypeScript fixado em 6 por compatibilidade com typescript-eslint) |
| 1 | Domínio: tipos, duração, trabalhado, saldo, saída prevista, inconsistências | Concluída (24 testes) |
| 1b | Perfis e parametrização: perfil padrão de estagiário (6h, sem hora extra) e de gestor, regras por empresa, exceções auditadas | Parcial: perfis e validação prontos; exceções auditadas e tolerância aplicada ao cálculo ficam para a fase 5 |
| 1c | Identidade e segregação: papéis, escopo self / team / company, testes de acesso indevido | Concluída no domínio; aplicação na camada de dados ao criar o backend |
| 2 | Design system: tokens dark e light, primitives, ícones | Parcial: tokens dark prontos; light e primitives pendentes |
| 3 | Shell e navegação: barra inferior, sidebar, grade "Mais", registro de módulos, rotas com estado vazio | Concluída (rotas e shell por papel) |
| 4 | Tela Hoje desktop-first: linha do dia animada, cinco indicadores, botão de ação e atalho Espaço | Concluída (crítica `impeccable` aplicada: kickers removidos, botões sem quebra de linha, detector sem achados) |
| 5 | Banco de horas: saldo, limite de 10h, lotes com vencimento em 6 meses, compensação FIFO e extrato com origem | Concluída, exceto a projeção de saldo ao fim do dia |
| 6 | Solicitações: ajuste de marcação, criação, cancelamento, aprovação por gestor ou RH e histórico. Aprovação gera registro novo; a batida original não muda | Concluída (aprovação na tela do gestor vem na fase 7) |
| 7 | Gestor: aprovações, presença do time e inconsistências da equipe | Concluída (`/equipe`; escopo de equipe direta; aprovação via store) |
| 8 | Stubs de férias, pessoas e demais módulos (modelo e rotas, sem UI completa) | Concluída (`/pessoas` só para RH; férias, benefícios, documentos e performance como módulos em construção) |
| 9 | Refinamento: acessibilidade (AA, foco, teclado), performance mobile e revisão de copy | Concluída (tema claro por tokens, foco visível, link de pular conteúdo, lint limpo) |

## Features por área

**Ponto**
- Registro de entrada, intervalo, retorno e saída, com um toque
- Detecção de inconsistências: batida ímpar, intervalo ausente, jornada excedida
- Batida original preservada; ajustes geram lançamento com origem e aprovador

**Banco de horas**
- Saldo calculado por jornada do perfil, com tolerância
- Extrato de lançamentos com origem
- Projeção de saída ("se sair às 18:10, fecha o dia com +0h40")

**Solicitações**
- Ajuste de marcação
- Fluxo genérico de criação, aprovação e histórico

**Gestor**
- Aprovações pendentes do time
- Presença do time (somente membros do time)
- Inconsistências da equipe antes do fechamento

**Plataforma**
- Perfis e parametrização por empresa
- Segregação por papel e escopo
- Navegação preparada para módulos futuros

## Pré-requisitos

Instale estas ferramentas antes de começarmos a codar. Os pacotes do projeto (React, Vite, Tailwind, TanStack, Vitest, Playwright e outros) serão declarados e instalados por mim na fase 0.

Versões já encontradas nesta máquina:
- Node.js v26.14.0 (instalado)
- npm 11.21.3 (instalado)
- git 2.56.1 (instalado)
- winget 1.30 (instalado)
- pnpm (não instalado)

Instalar o que falta:

```powershell
npm install -g pnpm
```

Para a verificação visual no navegador (fase 4 em diante):

```powershell
pnpm dlx playwright install chromium
```

Recomendado, para edição e revisão de código:

```powershell
winget install --id Microsoft.VisualStudioCode -e
```

Depois de instalar, confirme as versões:

```powershell
node -v; pnpm -v; git --version
```

## Como executar localmente

1. Clone o repositório e entre na pasta:

```powershell
git clone <url-do-repositorio> revolu.dp
cd revolu.dp
```

2. Instale as dependências (o projeto usa o `pnpm-lock.yaml`):

```powershell
pnpm install
```

3. Suba o servidor de desenvolvimento:

```powershell
pnpm dev
```

Abra no navegador o endereço que o Vite mostrar no terminal (normalmente `http://localhost:5173`).

Outros comandos:

```powershell
pnpm typecheck   # checagem de tipos (tsc --noEmit)
pnpm test        # testes uma vez (vitest run)
pnpm test:watch  # testes em modo observação
pnpm build       # checagem de tipos + build de produção
```

## Decisões tomadas

- **Gestor:** vê somente os membros diretos do time. Sub-equipes ficam fora.
- **Banco de horas:** todas as regras são parametrizáveis por empresa. Padrões:
  - Limite diário de jornada: 10h (8h normais + 2h extras, conforme o limite legal da CLT, art. 59)
  - Limite de saldo do banco: 10h
  - Prazo de compensação e vencimento: 6 meses (conforme art. 59 §5 da CLT, com acordo individual escrito)
- **Registro de ponto:** cumprir a Portaria 671/2021 estritamente. Requisitos que a plataforma deve atender:
  - Marcações originais nunca são alteradas nem apagadas.
  - Ajuste gera um registro separado, com autor, data, hora e motivo, e é comunicado ao colaborador.
  - Comprovante de cada registro disponível ao colaborador.
  - Exportação do AFD (Arquivo-Fonte de Dados) e do AEJ (Arquivo Eletrônico de Jornada) no layout definido pela portaria.
  - Antes de implementar a exportação, o layout será conferido no texto oficial da portaria, não de memória.
- **Estágio:** o perfil de estagiário segue a Lei 11.788/2008: 6h por dia, 30h por semana e sem hora extra.

## Decisões em aberto

Nenhuma no momento. A validação de uma consultoria jurídica continua recomendada antes de produção, mas não bloqueia o desenvolvimento.

## Riscos

| Risco | Gravidade | Mitigação |
|---|---|---|
| Regras de banco de horas variam por empresa | Alta | Parametrização por empresa; defaults documentados |
| Exigências legais de registro de ponto | Alta | Batida original nunca apagada; ajuste auditável; validação antes de produção |
| Vazamento de presença entre colaboradores | Alta | Escopo aplicado na camada de dados, com testes; backend deve reforçar |
| Escopo de RH completo cresce na fase 1 | Média | Módulos futuros só com registro e stub |
| Contraste no dark mode | Média | Tokens em AA e crítica com `impeccable` |

## Skills usadas no desenvolvimento

- `hairline-create`: direção criativa antes da fase 4
- `impeccable`: crítica do design após cada tela principal
- `unslop`: textos e código gerado
- `ponytail`: menor código possível em todas as fases
- `vercel-react-best-practices` e `web-design-guidelines`: revisão de React e UI

<div align="center">

# Planner Pessoal

**Projeto de um planner pessoal full-stack em TypeScript para organizar metas, hábitos, desejos e finanças em um só lugar.**

<br />

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=000000)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-18181B?style=for-the-badge&logo=betterauth&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## Sobre o Projeto

Este projeto é um **planner pessoal** full-stack desenvolvido para centralizar o acompanhamento da rotina em uma interface leve, responsiva e personalizável.

O projeto reúne front-end e back-end em uma única base **TypeScript** com **Next.js App Router**, persistência relacional em **PostgreSQL (Supabase)** via **Drizzle ORM** e autenticação própria com **Better Auth** — priorizando tipagem de ponta a ponta, respostas instantâneas na interface e segurança no tratamento de dados.

---

## Funcionalidades

- **Dashboard Hoje (`/hoje`)**: visão consolidada do dia e do mês atual, com check-in de hábitos em 1 clique, progresso das metas, termômetro do teto de gastos e desejos recentes.
- **Metas do Ano (`/planner`) e do Mês (`/metas-mensais`)**: metas organizadas por áreas personalizáveis, barra de progresso por categoria e geral, criação rápida e edição inline.
- **Habit Tracker (`/habitos`)**: grade mensal interativa com coluna fixa no scroll horizontal, seleção de emojis, edição de hábitos sem perda de histórico, percentual mensal e cálculo automático de sequência atual (*streak*) e melhor sequência.
- **Controle de Gastos (`/gastos`)**: gestão de entradas e gastos por mês/ano, saldo automático, filtros por tipo e categoria, edição de lançamentos, gráfico de distribuição por categoria (**Recharts**) e **Teto de gastos** mensal com alertas visuais ao atingir 80% e 100%.
- **Wishlist (`/wishlist`)**: lista de desejos com total pendente, filtros (*Todos*, *Pendentes*, *Conquistados*), edição de itens, links externos validados e integração **"Comprei! → Lançar em Gastos"**.
- **Personalização (`/ajustes`)**: nome do planner, teto mensal de gastos, editor de áreas de metas e categorias de gastos, além de preview ao vivo de **4 paletas em `oklch`** (**Rosé**, **Lavanda**, **Pêssego** e **Menta**) combinadas com modo **Sistema**, **Claro** e **Escuro**.
- **Autenticação (`/auth` e `/nova-senha`)**: cadastro, entrada, recuperação de senha com sessões `HttpOnly` e suporte integrado para login com Google OAuth.

---

## Tecnologias Utilizadas

| Camada | Tecnologias | Papel no projeto |
| --- | --- | --- |
| **Core Full-Stack** | Next.js 16 (App Router), React 19, TypeScript | Páginas com Partial Prerender, Route Handlers REST e Proxy de rotas em um único repositório |
| **Interface & Design** | Tailwind CSS v4, shadcn/ui, Lucide Icons, Recharts, Sonner, Fontsource | Design system com tokens `oklch`, fontes auto-hospedadas (*Playfair Display* e *Nunito*), modo escuro e gráficos |
| **Estado & Validação** | TanStack Query v5, Zod | Cache segmentado por período, *Optimistic Updates* com rollback e validação compartilhada front/back |
| **Banco de Dados** | PostgreSQL (Supabase), Drizzle ORM, `postgres` | Modelagem relacional tipada, migrations SQL versionadas, constraints e compatibilidade com pooler serverless |
| **Autenticação** | Better Auth | Sessões seguras em cookies `HttpOnly`, e-mail/senha, redefinição de senha e provedor Google OAuth |
| **Qualidade & Deploy** | Vitest, Playwright, ESLint, Vercel | Testes unitários de regras/segurança, testes E2E desktop/mobile e deploy contínuo |

---

## Destaques Técnicos e Arquitetura

- **Consultas filtradas no servidor:** metas, hábitos e lançamentos financeiros são filtrados diretamente no PostgreSQL por período utilizando índices compostos, evitando tráfego de histórico desnecessário.
- **Precisão financeira:** todos os valores monetários (orçamento, gastos, entradas e wishlist) são armazenados como inteiros em **centavos**, eliminando imprecisões de ponto flutuante.
- **Interface otimista e idempotente:** o check-in de hábitos e a conclusão de metas atualizam instantaneamente no navegador com rollback automático em erro; o endpoint `/api/habits/toggle` usa `UNIQUE (habit_id, day)` com `ON CONFLICT DO NOTHING` para evitar duplicatas em cliques rápidos.
- **Transações atômicas:** marcar um desejo como comprado com lançamento em Gastos ocorre dentro de uma única transação no banco, mantendo consistência entre `wishlist_items` e `expenses`.
- **Segurança por padrão:** validação estrita no servidor com Zod, bloqueio de URLs maliciosas (`javascript:`, `data:`) na Wishlist, proteção contra *open redirect* no login, isolamento por `userId` em todas as rotas e headers HTTP de segurança.
- **Compatibilidade Serverless:** cliente PostgreSQL configurado com `prepare: false` e `max_pipeline: 1` para operar com estabilidade sobre o Transaction Pooler do Supabase na Vercel.

---

## Estrutura da Aplicação

```text
src/
├── app/
│   ├── (auth)/          # Telas de entrada, cadastro e nova senha
│   ├── (planner)/       # Layout protegido e páginas do planner
│   └── api/             # Endpoints REST (auth, dashboard, settings, goals, habits, expenses, wishlist, health)
├── components/
│   ├── ui/              # Primitivos reutilizáveis (shadcn/ui)
│   └── planner/         # Componentes de domínio, tema, navegação e gráficos
├── db/
│   ├── index.ts         # Instância Drizzle + PostgreSQL
│   └── schema/          # Tabelas, enums, constraints, índices e relações
├── hooks/               # Hooks de dados e mutações otimistas (TanStack Query)
├── lib/                 # Autenticação, sessão, formatação, cálculo de streaks e schemas Zod
└── proxy.ts             # Proteção e redirecionamento de rotas
drizzle/                 # Migrations SQL
tests/                   # Testes unitários (Vitest) e E2E (Playwright)
```

<div align="center">

# TechSystems AI

**Site institucional + painel administrativo com CRM** da minha empresa de desenvolvimento de sites, sistemas, apps e agentes de IA.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel)](https://vercel.com)

🌐 **No ar:** [tech-systems-ai.vercel.app](https://tech-systems-ai.vercel.app)

</div>

---

## Sobre o projeto

Projeto real e em produção, desenvolvido para a minha empresa de tecnologia. Ele junta, em um único deploy:

- um **site institucional** rápido e responsivo, que apresenta os serviços e capta pedidos de orçamento;
- um **painel administrativo** protegido por login, onde gerencio leads, clientes, projetos e o conteúdo do site;
- um **CRM com funil de vendas** em kanban, para acompanhar cada negociação até o fechamento.

Foi o meu laboratório para praticar desenvolvimento **full stack**: front-end, back-end com server actions e rotas de API, modelagem de banco de dados, autenticação, segurança e publicação contínua em produção.

## Funcionalidades

### Site
- Página única em HTML, CSS e JavaScript puros, com **navegação por rotas** (hash routing), animações de entrada e tela de carregamento com a logo animada
- **Layout responsivo**, pensado primeiro para o celular
- **Formulário de orçamento** ligado à API, com proteção contra spam (honeypot) e funcionamento até sem JavaScript
- **Chat de atendimento** flutuante, com respostas automáticas e passagem da conversa para o WhatsApp
- **SEO:** dados estruturados (JSON-LD), Open Graph e Google Analytics

### Painel administrativo (`/admin`)
- **Login protegido por middleware**, com acesso por nome de usuário ou e-mail, troca de senha e recuperação de senha por e-mail
- **CRM em kanban:**
  - leads em etapas (Novo → Em contato → Proposta enviada → Ganho/Perdido), movidos arrastando e soltando, com atualização otimista;
  - prioridade, agenda de próximo contato e alerta de follow-ups atrasados;
  - histórico de contatos por lead (WhatsApp, ligação, e-mail, reunião, nota);
  - indicadores de valor em negociação, valor fechado e taxa de conversão.
- **Gestão de conteúdo:** cases do portfólio, serviços, stack, FAQ e configurações do site
- **Clientes e projetos:** etapas de entrega, links e notas técnicas
- Menu lateral com contadores em tempo real e layout adaptado ao celular

### Banco de dados
- **Row Level Security (RLS):**
  - visitantes só leem o que está publicado;
  - só o administrador logado lê e altera os dados.
- **Gatilhos (triggers) em PL/pgSQL:**
  - quando um lead é marcado como **Ganho**, o cliente e o projeto são criados automaticamente;
  - toda mudança de etapa é registrada no histórico do lead.
- Scripts SQL **idempotentes** (podem ser rodados mais de uma vez sem quebrar nada)

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Front-end do site | HTML5, CSS3, JavaScript (sem framework) |
| Painel | Next.js 15 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Banco e autenticação | Supabase (PostgreSQL, Auth, RLS, triggers) |
| Hospedagem | Vercel, com deploy automático a cada push no GitHub |
| Integrações | WhatsApp, Resend/webhook (aviso de novo lead), Google Analytics |

## Arquitetura

```mermaid
flowchart LR
    V[Visitante] -->|navega| S["Site<br/>public/index.html"]
    S -->|pedido de orçamento| A["/api/leads"]
    S -->|chat| W[WhatsApp]
    A -->|service role| DB[(Supabase<br/>PostgreSQL)]
    ADM[Administrador] -->|login| M{middleware}
    M -->|sessão válida| P["Painel /admin<br/>Server Components"]
    P -->|server actions + RLS| DB
    DB -->|trigger: lead ganho| DB
```

Alguns pontos de projeto:

- **Um projeto, um deploy:** o site estático é servido em `/` por um *rewrite* do Next.js, e o painel e a API vivem no mesmo projeto.
- **A chave secreta nunca vai para o navegador:** só as rotas de API no servidor usam a `service_role`. O painel usa a sessão do usuário e as regras de RLS.
- **O build não depende do banco:** as rotas que consultam o Supabase são dinâmicas e tratam a falta de configuração com mensagens claras, em vez de quebrar o deploy.
- **Diagnóstico:** `/api/status` mostra se cada parte da ligação com o Supabase está funcionando, sem expor nenhuma chave nem dado de cliente.

## Estrutura

```
public/index.html        site principal (HTML, CSS e JS em um arquivo)
app/
  admin/                 telas do painel + actions.ts (server actions)
    crm/                 funil de vendas em kanban
  login/                 login e recuperação de senha
  redefinir-senha/       criação de senha nova
  auth/confirm/          recebe o link de recuperação enviado por e-mail
  api/leads/             recebe o formulário do site
  api/conteudo/          conteúdo público (cases, serviços, FAQ)
  api/status/            diagnóstico da conexão
components/              menu lateral, kanban, logo e animação de carregamento
lib/                     conexão com o Supabase, tipos, constantes e login por usuário
middleware.ts            protege /admin e renova a sessão
supabase/
  schema.sql             banco completo (tabelas, RLS, gatilhos e dados iniciais)
  crm.sql                módulo de CRM (para quem já tinha o banco criado)
```

## Como rodar

### Pré-requisitos
- Node.js 18 ou superior
- Uma conta gratuita no [Supabase](https://supabase.com)

### Passo a passo

1. **Banco:** crie um projeto no Supabase. Em **SQL Editor**, rode o conteúdo de `supabase/schema.sql`.
2. **Usuário:** em **Authentication → Users → Add user**, crie o seu login e marque *Auto Confirm User*.
3. **Variáveis de ambiente:**

   ```bash
   cp .env.example .env.local
   ```

   | Variável | Onde encontrar |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API (ex.: `https://xxxx.supabase.co`) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API Keys (*publishable* ou *anon*) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API Keys (*secret* ou *service_role*) |

   Opcionais, para avisos de novo lead: `RESEND_API_KEY`, `NOTIFY_EMAIL_TO`, `NOTIFY_EMAIL_FROM`, `NOTIFY_WEBHOOK_URL`.

4. **Rodar:**

   ```bash
   npm install
   npm run dev
   ```

   Abra `http://localhost:3000` para o site e `http://localhost:3000/admin` para o painel.

### Publicar na Vercel

1. Importe o repositório em [vercel.com](https://vercel.com). O Next.js é reconhecido automaticamente.
2. Cadastre as mesmas variáveis em **Settings → Environment Variables** e faça o deploy.
3. No Supabase, em **Authentication → URL Configuration**, coloque o endereço do site em **Site URL** e `https://SEU-SITE/**` em **Redirect URLs**. Isso é o que faz a recuperação de senha funcionar.

## Próximos passos

- [ ] Módulos de propostas, financeiro e analytics no painel (a prévia navegável já está em `/painel-previa`)
- [ ] Agente de IA de verdade no chat do site, usando a API de um modelo de linguagem
- [ ] Testes automatizados das server actions
- [ ] Domínio próprio

## Autor

Desenvolvido por **[@phgramatico-sys](https://github.com/phgramatico-sys)**, estudante de Engenharia de Software e fundador da TechSystems AI.

📩 Orçamentos e contato: [WhatsApp (11) 92094-2077](https://wa.me/5511920942077) · [tech-systems-ai.vercel.app](https://tech-systems-ai.vercel.app)

# TechSystems AI — site + painel (pronto para a Vercel)

Um único projeto Next.js com tudo junto:

| Endereço | O que é |
|---|---|
| `/` | Site principal (`public/index.html`) |
| `/admin` | Painel administrativo (login obrigatório) |
| `/login` | Entrada do painel |
| `/api/leads` | Recebe o formulário de orçamento do site e grava em **Leads** |
| `/api/conteudo` | Entrega os cases, serviços e FAQ publicados (para usar no site no futuro) |

O formulário do site já aponta para `/api/leads`. Quando alguém pede um orçamento, o pedido aparece em **/admin/leads** como “Novo”.

---

## Passo a passo

### 1. Banco de dados (Supabase, grátis)

1. Crie uma conta e um projeto em [supabase.com](https://supabase.com).
2. Abra **SQL Editor → New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → Users → Add user**, crie o seu usuário (e-mail e senha). É com ele que você entra no painel.
4. Em **Authentication → Sign In / Providers**, desligue a opção de permitir novos cadastros, para ninguém mais criar conta.
5. Em **Project Settings → API**, copie:
   - Project URL
   - `anon` public key
   - `service_role` key (secreta)

### 2. GitHub

1. Crie um repositório **privado** no GitHub (ex.: `techsystems-ai`).
2. Envie todos os arquivos desta pasta para ele: no site do GitHub, **Add file → Upload files** e arraste o conteúdo da pasta (não envie a pasta `node_modules`, se existir).

### 3. Vercel

1. Entre em [vercel.com](https://vercel.com) com a sua conta do GitHub.
2. **Add New… → Project** e importe o repositório.
3. A Vercel reconhece o Next.js sozinha. Não precisa mudar nada em Build Settings.
4. Abra **Environment Variables** e cadastre:

   | Nome | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key |

   Opcionais (avisos de novo lead): `RESEND_API_KEY`, `NOTIFY_EMAIL_TO`, `NOTIFY_EMAIL_FROM`, `NOTIFY_WEBHOOK_URL`.
5. Clique em **Deploy**. Em 1 ou 2 minutos você recebe um endereço como `techsystems-ai.vercel.app`.

### 4. Testar

1. Abra o endereço: o site aparece.
2. Vá até **Orçamento**, envie um pedido de teste.
3. Abra `/admin`, entre com o usuário do passo 1 e veja o pedido em **Leads**.

### 5. Domínio próprio (opcional)

Na Vercel: **Settings → Domains → Add** e siga as instruções para apontar o seu domínio (ex.: `techsystemsai.com.br`).

---

## Rodar no computador (opcional)

```bash
npm install
cp .env.example .env.local   # preencha com os dados do Supabase
npm run dev
```

Abra `http://localhost:3000` (site) e `http://localhost:3000/admin` (painel).

## Antes de divulgar o site

Abra `public/index.html` e procure por `[` para preencher:

- números reais dos cases e depoimentos autorizados;
- forma de pagamento no FAQ;
- `SEU-USUARIO` (GitHub e LinkedIn), número do WhatsApp em `wa.me/55…` e e-mail;
- o endereço do site em `canonical` e nos dados estruturados (troque `https://SEU-USUARIO.github.io/` pelo seu domínio).

## O que tem no painel

- **Dashboard:** leads em 30 dias, propostas abertas, projetos ativos e cases publicados.
- **Leads:** filtros por status, busca e ficha do lead (status, valor da proposta, observações). Marcar como **Ganho** cria o cliente e o projeto sozinho.
- **Projetos & cases:** criar, editar, publicar e destacar na home.
- **Serviços, Stack e FAQ.**
- **Clientes & projetos:** etapas, links e notas técnicas.
- **Configurações:** textos, SEO, contatos e avisos de novo lead.
- Menu lateral completo com contadores, logo animada ao trocar de tela e visual branco e azul.

## Estrutura

```
public/index.html     site principal
app/admin/            telas do painel + actions.ts (gravações)
app/login/            entrada
app/api/leads/        recebe o formulário do site
app/api/conteudo/     conteúdo público
components/           menu lateral, logo e animação de carregamento
lib/                  conexão com o Supabase, tipos e constantes
middleware.ts         protege /admin
supabase/schema.sql   banco completo (rodar uma vez no Supabase)
next.config.mjs       faz "/" mostrar o site
```

-- =====================================================================
-- TechSystems AI — cobranças com o Asaas
-- Rode UMA vez no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem problema (não apaga nada).
-- =====================================================================

-- Dados de cobrança do cliente
alter table clientes_projeto add column if not exists cpf_cnpj text;
alter table clientes_projeto add column if not exists asaas_customer_id text;

-- Assinaturas e cobranças criadas no Asaas
create table if not exists cobrancas (
  id              bigint generated always as identity primary key,
  cliente_id      bigint references clientes_projeto (id) on delete set null,
  tipo            text not null check (tipo in ('assinatura', 'avulsa', 'parcela')),
  asaas_id        text not null unique,          -- sub_... (assinatura) ou pay_... (cobrança)
  assinatura_id   text,                          -- para parcelas geradas por uma assinatura
  descricao       text,
  valor           numeric(12, 2) not null,
  forma           text not null default 'UNDEFINED', -- UNDEFINED (cliente escolhe), PIX, BOLETO, CREDIT_CARD
  status          text not null default 'PENDING',
  vencimento      date,
  link            text,                          -- página de pagamento do Asaas
  pago_em         date,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index if not exists cobrancas_cliente_idx on cobrancas (cliente_id);
create index if not exists cobrancas_assinatura_idx on cobrancas (assinatura_id);
create index if not exists cobrancas_status_idx on cobrancas (status, vencimento);

alter table cobrancas enable row level security;
drop policy if exists admin_tudo on cobrancas;
create policy admin_tudo on cobrancas for all to authenticated using (true) with check (true);

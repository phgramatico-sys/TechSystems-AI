-- =====================================================================
-- TechSystems AI — módulo CRM
-- Rode este arquivo UMA vez no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem problema (não apaga nada).
-- =====================================================================

-- Novos campos no lead: prioridade e data do próximo contato
alter table leads_orcamento add column if not exists prioridade text not null default 'media';
alter table leads_orcamento add column if not exists proximo_contato date;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'leads_prioridade_chk') then
    alter table leads_orcamento
      add constraint leads_prioridade_chk check (prioridade in ('baixa', 'media', 'alta'));
  end if;
end $$;

create index if not exists leads_proximo_contato_idx on leads_orcamento (proximo_contato);

-- Histórico de contatos com cada lead
create table if not exists interacoes_lead (
  id        bigint generated always as identity primary key,
  lead_id   bigint not null references leads_orcamento (id) on delete cascade,
  tipo      text not null default 'nota'
            check (tipo in ('nota', 'whatsapp', 'ligacao', 'email', 'reuniao', 'status')),
  texto     text not null,
  criado_em timestamptz not null default now()
);

create index if not exists interacoes_lead_idx on interacoes_lead (lead_id, criado_em desc);

alter table interacoes_lead enable row level security;
drop policy if exists admin_tudo on interacoes_lead;
create policy admin_tudo on interacoes_lead for all to authenticated using (true) with check (true);

-- Registra sozinho no histórico quando o lead muda de etapa no funil
create or replace function registrar_mudanca_status() returns trigger
language plpgsql as $$
declare
  nomes jsonb := '{"novo":"Novo","em_contato":"Em contato","proposta_enviada":"Proposta enviada","ganho":"Ganho","perdido":"Perdido"}';
begin
  if new.status is distinct from old.status then
    insert into interacoes_lead (lead_id, tipo, texto)
    values (new.id, 'status',
            'Etapa alterada: ' || coalesce(nomes ->> old.status, old.status) || ' → ' || coalesce(nomes ->> new.status, new.status));
  end if;
  return new;
end $$;

drop trigger if exists leads_registrar_status on leads_orcamento;
create trigger leads_registrar_status
  after update of status on leads_orcamento
  for each row execute function registrar_mudanca_status();

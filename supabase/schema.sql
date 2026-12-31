-- =====================================================================
-- TechSystems AI — Painel admin (CRM + CMS)
-- Rode este arquivo inteiro no Supabase: SQL Editor → New query → Run
-- =====================================================================

-- ---------- Tabelas ----------

create table if not exists servicos (
  id                  bigint generated always as identity primary key,
  titulo              text not null,
  slug                text unique,
  categoria           text not null default 'sistema_web'
                      check (categoria in ('sistema_web', 'site_webapp', 'mobile', 'ia')),
  resumo              text,
  descricao_detalhada text,
  icone               text,
  ordem_exibicao      int not null default 0,
  ativo               boolean not null default true
);

create table if not exists projetos_case (
  id                bigint generated always as identity primary key,
  titulo            text not null,
  slug              text unique,
  segmento          text,
  tipo_solucao      text,
  problema          text,
  solucao           text,
  resultado_metrica text,
  stack_json        jsonb not null default '[]'::jsonb,
  imagem_capa_url   text,
  galeria_json      jsonb not null default '[]'::jsonb,
  url_demo          text,
  url_repo          text,
  destaque_home     boolean not null default false,
  publicado         boolean not null default false,
  ordem_exibicao    int not null default 0,
  criado_em         timestamptz not null default now()
);

create table if not exists leads_orcamento (
  id                    bigint generated always as identity primary key,
  nome                  text not null,
  email                 text,
  telefone_whatsapp     text,
  empresa               text,
  tipo_projeto          text not null default 'misto'
                        check (tipo_projeto in ('sistema', 'site', 'mobile', 'ia', 'misto')),
  faixa_orcamento       text,
  prazo_desejado        text,
  descricao_necessidade text,
  origem_pagina         text,
  status                text not null default 'novo'
                        check (status in ('novo', 'em_contato', 'proposta_enviada', 'ganho', 'perdido')),
  valor_proposta        numeric(12, 2),            -- extra: valor da proposta enviada (usado no dashboard)
  observacoes_internas  text,
  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now()
);

create table if not exists clientes_projeto (
  id           bigint generated always as identity primary key,
  lead_id      bigint unique references leads_orcamento (id) on delete set null,
  nome_cliente text not null,
  empresa      text,
  email        text,
  telefone     text,
  ativo        boolean not null default true,
  criado_em    timestamptz not null default now()
);

create table if not exists entregas_projeto (
  id                 bigint generated always as identity primary key,
  cliente_projeto_id bigint not null references clientes_projeto (id) on delete cascade,
  titulo_projeto     text not null,
  etapa_atual        text not null default 'descoberta'
                     check (etapa_atual in ('descoberta', 'prototipo', 'desenvolvimento', 'testes', 'entregue')),
  url_homologacao    text,
  url_producao       text,
  data_inicio        date,
  data_previsao      date,
  notas_tecnicas     text
);

create table if not exists faqs (
  id             bigint generated always as identity primary key,
  pergunta       text not null,
  resposta       text not null,
  ordem_exibicao int not null default 0,
  ativo          boolean not null default true
);

create table if not exists configuracoes_site (
  id            bigint generated always as identity primary key,
  chave         text not null unique,
  valor         text,
  atualizado_em timestamptz not null default now()
);

-- extra: tecnologias exibidas na seção "Stack & ferramentas"
create table if not exists stack_itens (
  id             bigint generated always as identity primary key,
  categoria      text not null,
  nome           text not null,
  ordem_exibicao int not null default 0
);

create index if not exists leads_status_idx on leads_orcamento (status, criado_em desc);
create index if not exists entregas_cliente_idx on entregas_projeto (cliente_projeto_id);

-- ---------- atualizado_em automático ----------

create or replace function set_atualizado_em() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists leads_atualizado_em on leads_orcamento;
create trigger leads_atualizado_em before update on leads_orcamento
  for each row execute function set_atualizado_em();

drop trigger if exists config_atualizado_em on configuracoes_site;
create trigger config_atualizado_em before update on configuracoes_site
  for each row execute function set_atualizado_em();

-- ---------- Regra: lead "ganho" vira cliente + projeto ativo ----------

create or replace function lead_ganho_vira_projeto() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  novo_cliente_id bigint;
begin
  if new.status = 'ganho' and old.status is distinct from 'ganho'
     and not exists (select 1 from clientes_projeto where lead_id = new.id) then

    insert into clientes_projeto (lead_id, nome_cliente, empresa, email, telefone)
    values (new.id, new.nome, new.empresa, new.email, new.telefone_whatsapp)
    returning id into novo_cliente_id;

    insert into entregas_projeto (cliente_projeto_id, titulo_projeto, etapa_atual, data_inicio, notas_tecnicas)
    values (
      novo_cliente_id,
      'Projeto ' || coalesce(new.empresa, new.nome) || ' (' || new.tipo_projeto || ')',
      'descoberta',
      current_date,
      new.descricao_necessidade
    );
  end if;
  return new;
end $$;

drop trigger if exists leads_ganho on leads_orcamento;
create trigger leads_ganho after update of status on leads_orcamento
  for each row execute function lead_ganho_vira_projeto();

-- ---------- Segurança (RLS) ----------
-- Usuário logado (você) pode tudo. Visitantes só leem o que está publicado/ativo.
-- Leads chegam pela API do painel, que usa a service role key no servidor.

alter table servicos           enable row level security;
alter table projetos_case      enable row level security;
alter table leads_orcamento    enable row level security;
alter table clientes_projeto   enable row level security;
alter table entregas_projeto   enable row level security;
alter table faqs               enable row level security;
alter table configuracoes_site enable row level security;
alter table stack_itens        enable row level security;

do $$
declare t text;
begin
  foreach t in array array['servicos','projetos_case','leads_orcamento','clientes_projeto',
                           'entregas_projeto','faqs','configuracoes_site','stack_itens'] loop
    execute format('drop policy if exists admin_tudo on %I', t);
    execute format('create policy admin_tudo on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

drop policy if exists publico_servicos on servicos;
create policy publico_servicos on servicos for select to anon using (ativo);

drop policy if exists publico_cases on projetos_case;
create policy publico_cases on projetos_case for select to anon using (publicado);

drop policy if exists publico_faqs on faqs;
create policy publico_faqs on faqs for select to anon using (ativo);

drop policy if exists publico_stack on stack_itens;
create policy publico_stack on stack_itens for select to anon using (true);

drop policy if exists publico_config on configuracoes_site;
create policy publico_config on configuracoes_site for select to anon using (true);

-- ---------- Dados iniciais (iguais ao site) ----------

insert into servicos (titulo, slug, categoria, resumo, ordem_exibicao) values
  ('Sistemas web & ERP/CRM', 'sistemas-web', 'sistema_web', 'Painéis administrativos, gestão de estoque e vendas, fluxos internos e integrações via API.', 1),
  ('Sites & aplicações web', 'sites-web', 'site_webapp', 'Landing pages de alta conversão, sites institucionais, catálogos e aplicações responsivas.', 2),
  ('Apps mobile', 'apps-mobile', 'mobile', 'Aplicativos nativos ou multiplataforma com foco em fluidez e uso no dia a dia.', 3),
  ('Desenvolvimento de IA', 'ia', 'ia', 'Chatbots com contexto do negócio, automação, extração e classificação de dados e integrações com LLMs.', 4)
on conflict (slug) do nothing;

insert into faqs (pergunta, resposta, ordem_exibicao)
select * from (values
  ('Quanto tempo leva um projeto?', 'Depende do escopo. Um site costuma levar [X semanas]; sistemas e apps são planejados em etapas.', 1),
  ('Como funciona a contratação?', 'Por escopo fechado (valor por projeto) ou por horas/mês para evolução contínua.', 2),
  ('Vocês dão suporte depois da entrega?', 'Sim. Há um período de garantia e planos de suporte e manutenção mensais.', 3),
  ('Posso acompanhar o andamento?', 'Sim. Você recebe links de homologação e atualizações a cada etapa concluída.', 4)
) v where not exists (select 1 from faqs);

insert into stack_itens (categoria, nome, ordem_exibicao)
select * from (values
  ('Linguagens', 'TypeScript', 1), ('Linguagens', 'Python', 2), ('Linguagens', 'SQL', 3),
  ('Frameworks', 'React', 1), ('Frameworks', 'Next.js', 2), ('Frameworks', 'Node.js', 3),
  ('Frameworks', 'React Native', 4), ('Frameworks', 'Flutter', 5),
  ('Bancos de dados', 'PostgreSQL', 1), ('Bancos de dados', 'MySQL', 2), ('Bancos de dados', 'Redis', 3),
  ('Nuvem & DevOps', 'Docker', 1), ('Nuvem & DevOps', 'AWS', 2), ('Nuvem & DevOps', 'Vercel', 3),
  ('Nuvem & DevOps', 'GitHub Actions', 4),
  ('IA', 'APIs de LLM', 1), ('IA', 'RAG', 2), ('IA', 'Embeddings', 3), ('IA', 'Automação', 4)
) v where not exists (select 1 from stack_itens);

insert into configuracoes_site (chave, valor) values
  ('hero_titulo', 'Transformo processos e ideias em sistemas, apps e soluções de IA prontas para produção.'),
  ('hero_subtitulo', 'Desenvolvimento sob medida com foco em performance, arquitetura limpa e escalabilidade real.'),
  ('cta_texto', 'Pedir orçamento'),
  ('seo_titulo', 'TechSystems AI — Sistemas, sites, apps e IA'),
  ('seo_descricao', 'Desenvolvimento de sistemas sob medida, sites, aplicativos e soluções com IA.'),
  ('seo_imagem_url', ''),
  ('contato_email', ''),
  ('contato_whatsapp', ''),
  ('github_url', ''),
  ('linkedin_url', ''),
  ('analytics_id', ''),
  ('notificar_email', 'true'),
  ('notificar_webhook', 'false')
on conflict (chave) do nothing;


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

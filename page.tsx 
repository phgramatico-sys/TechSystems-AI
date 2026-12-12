import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { ETAPAS, TIPO_PROJETO, brl, labelOf } from '@/lib/constants';
import type { Entrega, Lead } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const supabase = await createClient();
  const agora = Date.now();
  const d30 = new Date(agora - 30 * 864e5).toISOString();
  const d60 = new Date(agora - 60 * 864e5).toISOString();

  const [leads30, leadsAnt, propostas, entregas, casesPub, casesDest, recentes] = await Promise.all([
    supabase.from('leads_orcamento').select('id', { count: 'exact', head: true }).gte('criado_em', d30),
    supabase.from('leads_orcamento').select('id', { count: 'exact', head: true }).gte('criado_em', d60).lt('criado_em', d30),
    supabase.from('leads_orcamento').select('valor_proposta').eq('status', 'proposta_enviada'),
    supabase
      .from('entregas_projeto')
      .select('*, clientes_projeto(nome_cliente, empresa)')
      .neq('etapa_atual', 'entregue')
      .order('data_previsao', { ascending: true, nullsFirst: false }),
    supabase.from('projetos_case').select('id', { count: 'exact', head: true }).eq('publicado', true),
    supabase.from('projetos_case').select('id', { count: 'exact', head: true }).eq('publicado', true).eq('destaque_home', true),
    supabase.from('leads_orcamento').select('*').eq('status', 'novo').order('criado_em', { ascending: false }).limit(5),
  ]);

  const novos = leads30.count ?? 0;
  const anterior = leadsAnt.count ?? 0;
  const variacao = anterior > 0 ? Math.round(((novos - anterior) / anterior) * 100) : null;
  const props = (propostas.data ?? []) as { valor_proposta: number | null }[];
  const totalPropostas = props.reduce((s, p) => s + Number(p.valor_proposta ?? 0), 0);
  const ativas = (entregas.data ?? []) as Entrega[];
  const emTestes = ativas.filter((e) => e.etapa_atual === 'testes').length;
  const leads = (recentes.data ?? []) as Lead[];

  const kpis = [
    {
      label: 'Novos leads (30d)',
      value: `${novos} ${novos === 1 ? 'contato' : 'contatos'}`,
      sub: variacao === null ? 'sem base no mês anterior' : `${variacao >= 0 ? '+' : ''}${variacao}% vs. mês anterior`,
    },
    { label: 'Propostas abertas', value: brl(totalPropostas), sub: `${props.length} aguardando retorno` },
    { label: 'Projetos ativos', value: `${ativas.length} em andamento`, sub: `${emTestes} em homologação` },
    { label: 'Cases publicados', value: `${casesPub.count ?? 0} cases`, sub: `${casesDest.count ?? 0} em destaque na home` },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Painel do desenvolvedor</h1>
        <Link href="/admin/cases/novo" className="btn">
          + Novo case
        </Link>
      </div>

      <div className="grid g4">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi">
            <span className="label">{k.label}</span>
            <span className="value">{k.value}</span>
            <span className="sub">{k.sub}</span>
          </div>
        ))}
      </div>

      <div className="grid g2">
        <section className="card">
          <h2>Leads recentes que precisam de resposta</h2>
          {leads.length === 0 && <p className="empty">Nenhum lead novo. 🎉</p>}
          {leads.map((l) => (
            <div key={l.id} className="row">
              <div className="meta">
                <strong>{l.empresa ? `${l.nome} — ${l.empresa}` : l.nome}</strong>
                <small>
                  {labelOf(TIPO_PROJETO, l.tipo_projeto)}
                  {l.descricao_necessidade ? ` · ${l.descricao_necessidade.slice(0, 70)}` : ''}
                </small>
              </div>
              <Link href={`/admin/leads/${l.id}`} className="btn btn-ghost btn-sm">
                Responder
              </Link>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>Projetos em andamento</h2>
          {ativas.length === 0 && <p className="empty">Nenhum projeto ativo.</p>}
          {ativas.slice(0, 5).map((e) => {
            const etapa = ETAPAS.find((x) => x.id === e.etapa_atual) ?? ETAPAS[0];
            return (
              <div key={e.id} style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12, borderTop: '1px solid #eef3fb' }}>
                <div className="row" style={{ padding: 0, border: 0 }}>
                  <div className="meta">
                    <strong>{e.titulo_projeto}</strong>
                    <small>
                      {e.clientes_projeto?.nome_cliente ?? '—'} · Etapa: {etapa.label} ({etapa.progresso}%)
                    </small>
                  </div>
                  <Link href="/admin/clientes" className="btn btn-ghost btn-sm">
                    {e.etapa_atual === 'testes' ? 'Abrir links' : 'Atualizar etapa'}
                  </Link>
                </div>
                <div className="progress">
                  <span style={{ width: `${etapa.progresso}%` }} />
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}

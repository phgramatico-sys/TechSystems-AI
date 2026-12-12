import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LEAD_STATUS, TIPO_PROJETO, dataBR, labelOf } from '@/lib/constants';
import type { Lead } from '@/lib/types';
import { deleteLead, updateLead } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function LeadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ salvo?: string }>;
}) {
  const { id } = await params;
  const { salvo } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from('leads_orcamento').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const lead = data as Lead;

  const { data: cliente } = await supabase.from('clientes_projeto').select('id').eq('lead_id', lead.id).maybeSingle();

  const whats = lead.telefone_whatsapp?.replace(/\D/g, '');
  const info: [string, React.ReactNode][] = [
    ['E-mail', lead.email ? <a href={`mailto:${lead.email}`}>{lead.email}</a> : '—'],
    ['WhatsApp', whats ? <a href={`https://wa.me/${whats.length <= 11 ? '55' + whats : whats}`} target="_blank" rel="noreferrer">{lead.telefone_whatsapp}</a> : '—'],
    ['Empresa', lead.empresa ?? '—'],
    ['Tipo de projeto', labelOf(TIPO_PROJETO, lead.tipo_projeto)],
    ['Faixa de orçamento', lead.faixa_orcamento ?? '—'],
    ['Prazo desejado', lead.prazo_desejado ?? '—'],
    ['Origem', lead.origem_pagina ?? '—'],
    ['Recebido em', dataBR(lead.criado_em)],
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/admin/leads" style={{ fontSize: 14 }}>
            ← Leads
          </Link>
          <h1 style={{ marginTop: 6 }}>{lead.nome}</h1>
        </div>
        <span className={`pill pill-${lead.status}`}>{labelOf(LEAD_STATUS, lead.status)}</span>
      </div>

      {salvo && <p className="alert-ok">Lead atualizado.</p>}
      {cliente && (
        <p className="alert-ok">
          Este lead virou cliente. <Link href="/admin/clientes">Ver projeto ativo →</Link>
        </p>
      )}

      <div className="grid g2" style={{ alignItems: 'start' }}>
        <section className="card">
          <h2>Dados do pedido</h2>
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: '160px 1fr', gap: '10px 16px', fontSize: 15 }}>
            {info.map(([k, v]) => (
              <div key={k} style={{ display: 'contents' }}>
                <dt className="muted">{k}</dt>
                <dd style={{ margin: 0 }}>{v}</dd>
              </div>
            ))}
          </dl>
          <div>
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>Necessidade</h3>
            <p style={{ whiteSpace: 'pre-wrap', color: 'var(--soft)' }}>{lead.descricao_necessidade ?? '—'}</p>
          </div>
        </section>

        <form action={updateLead} className="card">
          <h2>Acompanhamento</h2>
          <input type="hidden" name="id" value={lead.id} />
          <label>
            Status
            <select name="status" defaultValue={lead.status}>
              {LEAD_STATUS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <span className="hint">Ao marcar “Ganho”, o cliente e o projeto ativo são criados automaticamente.</span>
          </label>
          <label>
            Valor da proposta (R$)
            <input name="valor_proposta" type="number" step="0.01" min="0" defaultValue={lead.valor_proposta ?? ''} />
          </label>
          <label>
            Observações internas
            <textarea name="observacoes_internas" rows={5} defaultValue={lead.observacoes_internas ?? ''} />
          </label>
          <div className="actions" style={{ justifyContent: 'space-between' }}>
            <button className="btn btn-danger" type="submit" formAction={deleteLead}>
              Excluir lead
            </button>
            <button className="btn" type="submit">
              Salvar
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

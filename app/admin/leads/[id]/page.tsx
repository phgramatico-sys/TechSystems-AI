import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LEAD_STATUS, PRIORIDADE, TIPO_INTERACAO, TIPO_PROJETO, dataBR, dataHoraBR, hojeISO, labelOf } from '@/lib/constants';
import type { Interacao, Lead } from '@/lib/types';
import { addInteracao, deleteInteracao, deleteLead, updateLead } from '../../actions';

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

  const [{ data: cliente }, hist] = await Promise.all([
    supabase.from('clientes_projeto').select('id').eq('lead_id', lead.id).maybeSingle(),
    supabase.from('interacoes_lead').select('*').eq('lead_id', lead.id).order('criado_em', { ascending: false }),
  ]);
  const crmAtivo = !hist.error; // false enquanto o supabase/crm.sql não for rodado
  const interacoes = (hist.data ?? []) as Interacao[];
  const hoje = hojeISO();
  const icone = (t: string) => TIPO_INTERACAO.find((x) => x.id === t)?.icone ?? '📝';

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
          <Link href="/admin/crm" style={{ fontSize: 14 }}>
            ← Funil (CRM)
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
          {crmAtivo && (
            <div className="row2">
              <label>
                Prioridade
                <select name="prioridade" defaultValue={lead.prioridade ?? 'media'}>
                  {PRIORIDADE.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Próximo contato
                <input name="proximo_contato" type="date" defaultValue={lead.proximo_contato ?? ''} />
              </label>
            </div>
          )}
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

      <section className="card" id="historico">
        <h2>Histórico de contatos</h2>
        {!crmAtivo ? (
          <p className="muted">
            Para usar o histórico, rode o arquivo <code>supabase/crm.sql</code> no SQL Editor do Supabase.
          </p>
        ) : (
          <>
            <form action={addInteracao} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="hidden" name="lead_id" value={lead.id} />
              <div className="row2">
                <label>
                  Tipo
                  <select name="tipo" defaultValue="whatsapp">
                    {TIPO_INTERACAO.filter((t) => t.id !== 'status').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.icone} {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Próximo contato
                  <input name="proximo_contato" type="date" min={hoje} defaultValue={lead.proximo_contato ?? ''} />
                </label>
              </div>
              <label>
                O que aconteceu?
                <textarea name="texto" rows={3} required placeholder="Ex.: Mandei a proposta pelo WhatsApp, ele vai ver com o sócio até sexta." />
              </label>
              <div className="actions">
                <button className="btn" type="submit">
                  Registrar contato
                </button>
              </div>
            </form>

            {interacoes.length === 0 ? (
              <p className="muted">Nenhum contato registrado ainda.</p>
            ) : (
              <ul className="timeline">
                {interacoes.map((i) => (
                  <li key={i.id} className={i.tipo === 'status' ? 'st' : undefined}>
                    <span className="ic">{icone(i.tipo)}</span>
                    <div>
                      <div className="tx">{i.texto}</div>
                      <div className="qd">
                        {labelOf(TIPO_INTERACAO, i.tipo)} · {dataHoraBR(i.criado_em)}
                      </div>
                    </div>
                    <form action={deleteInteracao}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="lead_id" value={lead.id} />
                      <button className="btn-x" type="submit" title="Apagar registro" aria-label="Apagar registro">
                        ×
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </>
  );
}

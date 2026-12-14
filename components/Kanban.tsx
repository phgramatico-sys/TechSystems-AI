'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { LEAD_STATUS, TIPO_PROJETO, brl, dataBR, labelOf } from '@/lib/constants';
import type { Lead } from '@/lib/types';
import { moverLead } from '@/app/admin/actions';

type Props = { leads: Lead[]; hoje: string; crmAtivo: boolean; filtroInicial: 'todos' | 'hoje' };

const ABERTAS = ['novo', 'em_contato', 'proposta_enviada'];

function linkWhats(tel: string | null) {
  const n = tel?.replace(/\D/g, '');
  if (!n) return null;
  return `https://wa.me/${n.length <= 11 ? '55' + n : n}`;
}

export default function Kanban({ leads: iniciais, hoje, crmAtivo, filtroInicial }: Props) {
  const [leads, setLeads] = useState(iniciais);
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const [filtro, setFiltro] = useState<'todos' | 'hoje'>(filtroInicial);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return leads.filter((l) => {
      if (tipo && l.tipo_projeto !== tipo) return false;
      if (filtro === 'hoje' && !(l.proximo_contato && l.proximo_contato <= hoje && ABERTAS.includes(l.status))) return false;
      if (!q) return true;
      return [l.nome, l.empresa, l.email, l.telefone_whatsapp].some((v) => v?.toLowerCase().includes(q));
    });
  }, [leads, busca, tipo, filtro, hoje]);

  // indicadores
  const abertos = leads.filter((l) => ABERTAS.includes(l.status));
  const pipeline = abertos.reduce((s, l) => s + Number(l.valor_proposta ?? 0), 0);
  const ganhos = leads.filter((l) => l.status === 'ganho');
  const perdidos = leads.filter((l) => l.status === 'perdido').length;
  const conversao = ganhos.length + perdidos > 0 ? Math.round((ganhos.length / (ganhos.length + perdidos)) * 100) : null;
  const faturado = ganhos.reduce((s, l) => s + Number(l.valor_proposta ?? 0), 0);
  const followups = abertos.filter((l) => l.proximo_contato && l.proximo_contato <= hoje).length;

  function mover(id: number, status: string) {
    const anterior = leads.find((l) => l.id === id);
    if (!anterior || anterior.status === status) return;
    setErro(null);
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)));
    startTransition(async () => {
      const r = await moverLead(id, status);
      if (!r.ok) {
        setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status: anterior.status } : l)));
        setErro(r.erro ?? 'Não foi possível mover o lead.');
      }
    });
  }

  return (
    <>
      <div className="grid g4 crm-kpis">
        <div className="card kpi">
          <span className="label">Em negociação</span>
          <span className="value">{brl(pipeline)}</span>
          <span className="sub">{abertos.length} {abertos.length === 1 ? 'lead aberto' : 'leads abertos'}</span>
        </div>
        <div className="card kpi">
          <span className="label">Fechado (ganhos)</span>
          <span className="value">{brl(faturado)}</span>
          <span className="sub">{ganhos.length} {ganhos.length === 1 ? 'projeto' : 'projetos'}</span>
        </div>
        <div className="card kpi">
          <span className="label">Conversão</span>
          <span className="value">{conversao === null ? '—' : `${conversao}%`}</span>
          <span className="sub">ganhos ÷ (ganhos + perdidos)</span>
        </div>
        <div className="card kpi">
          <span className="label">Follow-ups</span>
          <span className="value" style={{ color: followups ? '#b91c1c' : undefined }}>{crmAtivo ? followups : '—'}</span>
          <span className="sub">para hoje ou atrasados</span>
        </div>
      </div>

      <div className="crm-filtros">
        <input placeholder="Buscar nome, empresa, e-mail…" value={busca} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusca(e.target.value)} />
        <select value={tipo} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setTipo(e.target.value)}>
          <option value="">Todos os tipos</option>
          {TIPO_PROJETO.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        {crmAtivo && (
          <div className="seg">
            <button type="button" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>
              Todos
            </button>
            <button type="button" aria-pressed={filtro === 'hoje'} onClick={() => setFiltro('hoje')}>
              Contatar hoje {followups > 0 && <b>{followups}</b>}
            </button>
          </div>
        )}
      </div>

      {erro && <p className="alert-err">{erro}</p>}

      <div className="kanban">
        {LEAD_STATUS.map((col) => {
          const itens = visiveis.filter((l) => l.status === col.id);
          const soma = itens.reduce((s, l) => s + Number(l.valor_proposta ?? 0), 0);
          return (
            <section
              key={col.id}
              className={`kcol kcol-${col.id}${sobre === col.id ? ' sobre' : ''}`}
              onDragOver={(e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                setSobre(col.id);
              }}
              onDragLeave={() => setSobre((s) => (s === col.id ? null : s))}
              onDrop={(e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                setSobre(null);
                const id = Number(e.dataTransfer.getData('text/plain'));
                if (id) mover(id, col.id);
              }}
            >
              <header>
                <span className={`pill pill-${col.id}`}>{col.label}</span>
                <span className="muted">{itens.length}</span>
              </header>
              <div className="kcol-soma">{brl(soma)}</div>
              <div className="kcol-lista">
                {itens.length === 0 && <p className="kvazio">Arraste um lead para cá</p>}
                {itens.map((l) => {
                  const whats = linkWhats(l.telefone_whatsapp);
                  const atrasado = l.proximo_contato && l.proximo_contato < hoje && ABERTAS.includes(l.status);
                  const ehHoje = l.proximo_contato === hoje && ABERTAS.includes(l.status);
                  return (
                    <article
                      key={l.id}
                      className={`kcard${arrastando === l.id ? ' arrastando' : ''}`}
                      draggable
                      onDragStart={(e: React.DragEvent<HTMLElement>) => {
                        e.dataTransfer.setData('text/plain', String(l.id));
                        e.dataTransfer.effectAllowed = 'move';
                        setArrastando(l.id);
                      }}
                      onDragEnd={() => setArrastando(null)}
                    >
                      <div className="kcard-top">
                        {crmAtivo && l.prioridade && <span className={`prio prio-${l.prioridade}`} title={`Prioridade ${l.prioridade}`} />}
                        <Link href={`/admin/leads/${l.id}`} className="kcard-nome">
                          {l.nome}
                        </Link>
                      </div>
                      {l.empresa && <div className="muted kcard-emp">{l.empresa}</div>}
                      <div className="kcard-meta">
                        <span className="tag">{labelOf(TIPO_PROJETO, l.tipo_projeto)}</span>
                        {l.valor_proposta ? <b>{brl(Number(l.valor_proposta))}</b> : null}
                      </div>
                      {crmAtivo && l.proximo_contato && ABERTAS.includes(l.status) && (
                        <div className={`kcard-follow${atrasado ? ' atrasado' : ''}${ehHoje ? ' hoje' : ''}`}>
                          📅 {atrasado ? 'Atrasado: ' : ehHoje ? 'Hoje: ' : 'Contatar em '}
                          {dataBR(l.proximo_contato)}
                        </div>
                      )}
                      <div className="kcard-acoes">
                        <select
                          aria-label="Mover para"
                          value={l.status}
                          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => mover(l.id, e.target.value)}
                        >
                          {LEAD_STATUS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.id === l.status ? `Etapa: ${s.label}` : `Mover para ${s.label}`}
                            </option>
                          ))}
                        </select>
                        {whats && (
                          <a href={whats} target="_blank" rel="noreferrer" className="kbtn" title="Abrir WhatsApp">
                            💬
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

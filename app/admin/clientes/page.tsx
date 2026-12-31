import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { ETAPAS, dataBR } from '@/lib/constants';
import type { Cliente, Entrega } from '@/lib/types';
import { createCliente, moveEtapa, saveEntrega, toggleCliente } from '../actions';

export const dynamic = 'force-dynamic';

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ etapa?: string }> }) {
  const { etapa } = await searchParams;
  const supabase = await createClient();
  const [{ data: e }, { data: c }] = await Promise.all([
    supabase.from('entregas_projeto').select('*, clientes_projeto(nome_cliente, empresa)').order('id', { ascending: false }),
    supabase.from('clientes_projeto').select('*').order('criado_em', { ascending: false }),
  ]);
  const entregas = (e ?? []) as Entrega[];
  const clientes = (c ?? []) as Cliente[];
  const filtradas = etapa ? entregas.filter((x) => x.etapa_atual === etapa) : entregas;
  const ativas = etapa ? filtradas : filtradas.filter((x) => x.etapa_atual !== 'entregue');
  const entregues = etapa ? [] : filtradas.filter((x) => x.etapa_atual === 'entregue');
  const nomeEtapa = ETAPAS.find((x) => x.id === etapa)?.label;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Clientes &amp; projetos ativos</h1>
          <p>Acompanhe etapas, links e notas técnicas de cada entrega.</p>
        </div>
      </div>

      <nav className="filters" aria-label="Filtrar por etapa">
        <Link href="/admin/clientes" aria-current={!etapa ? 'true' : undefined}>
          Projetos ativos
        </Link>
        {ETAPAS.map((x) => (
          <Link key={x.id} href={`/admin/clientes?etapa=${x.id}`} aria-current={etapa === x.id ? 'true' : undefined}>
            {x.id === 'entregue' ? 'Entregues' : x.label}
          </Link>
        ))}
      </nav>

      {ativas.length === 0 && (
        <p className="empty">
          {etapa ? `Nenhum projeto na etapa ${nomeEtapa}.` : 'Nenhum projeto em andamento. Marque um lead como “Ganho” ou cadastre um cliente abaixo.'}
        </p>
      )}
      {ativas.map((p) => (
        <EntregaCard key={p.id} p={p} />
      ))}

      {entregues.length > 0 && (
        <details className="card">
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Projetos entregues ({entregues.length})</summary>
          {entregues.map((p) => (
            <EntregaCard key={p.id} p={p} />
          ))}
        </details>
      )}

      <section className="table-wrap" id="lista">
        <h2 style={{ padding: '20px 16px 6px' }}>Lista de clientes</h2>
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Empresa</th>
              <th>Contato</th>
              <th>Origem</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {clientes.map((cl) => (
              <tr key={cl.id}>
                <td>
                  <strong>{cl.nome_cliente}</strong>
                </td>
                <td>{cl.empresa ?? '—'}</td>
                <td className="muted">{cl.email ?? cl.telefone ?? '—'}</td>
                <td className="mono muted">{cl.lead_id ? `lead #${cl.lead_id}` : 'manual'}</td>
                <td>
                  <form action={toggleCliente}>
                    <input type="hidden" name="id" value={cl.id} />
                    <input type="hidden" name="valor" value={String(!cl.ativo)} />
                    <button type="submit" className={`pill ${cl.ativo ? 'pill-on' : 'pill-off'}`} style={{ cursor: 'pointer' }} aria-pressed={cl.ativo}>
                      {cl.ativo ? 'Ativo' : 'Inativo'}
                    </button>
                  </form>
                </td>
                <td>
                  <Link href={`/admin/cobrancas?cliente=${cl.id}#nova`} className="btn btn-ghost btn-sm">Cobrar</Link>
                </td>
              </tr>
            ))}
            {clientes.length === 0 && (
              <tr>
                <td colSpan={6} className="empty" style={{ textAlign: 'center', padding: 24 }}>
                  Nenhum cliente ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <form action={createCliente} className="card" id="novo">
        <h2>Novo cliente (sem passar pelo funil)</h2>
        <div className="grid g4">
          <label>
            Nome
            <input name="nome_cliente" required />
          </label>
          <label>
            Empresa
            <input name="empresa" />
          </label>
          <label>
            E-mail
            <input name="email" type="email" />
          </label>
          <label>
            Telefone
            <input name="telefone" />
          </label>
        </div>
        <label>
          Título do projeto (cria a entrega na etapa Descoberta)
          <input name="titulo_projeto" placeholder="Ex.: Sistema de agendamento" />
        </label>
        <button className="btn" type="submit" style={{ alignSelf: 'flex-start' }}>
          Cadastrar cliente
        </button>
      </form>
    </>
  );
}

function EntregaCard({ p }: { p: Entrega }) {
  const atual = ETAPAS.findIndex((x) => x.id === p.etapa_atual);
  return (
    <form action={saveEntrega} className="card">
      <input type="hidden" name="id" value={p.id} />
      <div className="page-head" style={{ alignItems: 'flex-start' }}>
        <div>
          <h2>{p.titulo_projeto}</h2>
          <p className="muted" style={{ fontSize: 14 }}>
            {p.clientes_projeto?.nome_cliente ?? '—'}
            {p.clientes_projeto?.empresa ? ` · ${p.clientes_projeto.empresa}` : ''} · início {dataBR(p.data_inicio)} · previsão {dataBR(p.data_previsao)}
          </p>
        </div>
        <div className="actions">
          <button className="btn btn-ghost btn-sm" type="submit" formAction={moveEtapa} formNoValidate name="dir" value="-1" disabled={atual <= 0}>
            ← Voltar etapa
          </button>
          <button className="btn btn-sm" type="submit" formAction={moveEtapa} formNoValidate name="dir" value="1" disabled={atual >= ETAPAS.length - 1}>
            Avançar etapa →
          </button>
        </div>
      </div>

      <ol className="steps" aria-label="Etapas">
        {ETAPAS.map((s, i) => (
          <li key={s.id} className={i < atual ? 'done' : i === atual ? 'current' : ''} aria-current={i === atual ? 'step' : undefined}>
            {s.label}
          </li>
        ))}
      </ol>

      <details>
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>Editar detalhes, links e notas</summary>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
          <div className="grid g3">
            <label>
              Título
              <input name="titulo_projeto" defaultValue={p.titulo_projeto} required />
            </label>
            <label>
              Etapa
              <select name="etapa_atual" defaultValue={p.etapa_atual}>
                {ETAPAS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <label>
                Início
                <input name="data_inicio" type="date" defaultValue={p.data_inicio ?? ''} />
              </label>
              <label>
                Previsão
                <input name="data_previsao" type="date" defaultValue={p.data_previsao ?? ''} />
              </label>
            </div>
          </div>
          <div className="grid g2">
            <label>
              URL de homologação
              <input name="url_homologacao" type="url" defaultValue={p.url_homologacao ?? ''} placeholder="https://" />
            </label>
            <label>
              URL de produção
              <input name="url_producao" type="url" defaultValue={p.url_producao ?? ''} placeholder="https://" />
            </label>
          </div>
          <label>
            Notas técnicas
            <textarea name="notas_tecnicas" rows={3} defaultValue={p.notas_tecnicas ?? ''} />
          </label>
          <button className="btn btn-sm" type="submit" style={{ alignSelf: 'flex-start' }}>
            Salvar
          </button>
        </div>
      </details>

      {(p.url_homologacao || p.url_producao) && (
        <div className="actions" style={{ fontSize: 14 }}>
          {p.url_homologacao && (
            <a href={p.url_homologacao} target="_blank" rel="noreferrer">
              Abrir homologação ↗
            </a>
          )}
          {p.url_producao && (
            <a href={p.url_producao} target="_blank" rel="noreferrer">
              Abrir produção ↗
            </a>
          )}
        </div>
      )}
    </form>
  );
}

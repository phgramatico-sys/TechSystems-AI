import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { brl, dataBR, hojeISO } from '@/lib/constants';
import { asaasAmbiente, asaasConfigurado, FORMAS, PLANOS_PRESET, STATUS_COBRANCA } from '@/lib/asaas';
import { atualizarAssinatura, cancelar, criarCobranca } from './actions';
import PresetPlano from '@/components/PresetPlano';

export const dynamic = 'force-dynamic';

type Cobranca = {
  id: number; cliente_id: number | null; tipo: string; asaas_id: string; assinatura_id: string | null;
  descricao: string | null; valor: number; forma: string; status: string; vencimento: string | null;
  link: string | null; pago_em: string | null; clientes_projeto?: { nome_cliente: string; empresa: string | null; telefone: string | null } | null;
};

const PAGO = ['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'];

function Status({ s }: { s: string }) {
  const st = STATUS_COBRANCA[s] ?? { label: s, classe: 'pill-perdido' };
  return <span className={`pill ${st.classe}`}>{st.label}</span>;
}

function whats(c: Cobranca) {
  const tel = c.clientes_projeto?.telefone?.replace(/\D/g, '');
  if (!tel || !c.link) return null;
  const n = tel.length <= 11 ? '55' + tel : tel;
  const msg = `Olá, ${c.clientes_projeto?.nome_cliente?.split(' ')[0] ?? ''}! Segue o link para pagamento de ${brl(Number(c.valor))}` +
    (c.vencimento ? `, com vencimento em ${dataBR(c.vencimento)}` : '') + `: ${c.link}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(msg)}`;
}

export default async function CobrancasPage({
  searchParams,
}: { searchParams: Promise<{ cliente?: string; ok?: string; erro?: string; cancelado?: string; atualizado?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: cl }, cob] = await Promise.all([
    supabase.from('clientes_projeto').select('*').eq('ativo', true).order('nome_cliente'),
    supabase.from('cobrancas').select('*, clientes_projeto(nome_cliente, empresa, telefone)').order('vencimento', { ascending: false }),
  ]);
  const clientes = (cl ?? []) as { id: number; nome_cliente: string; empresa: string | null; cpf_cnpj?: string | null }[];
  const tabelaOk = !cob.error;
  const todas = (cob.data ?? []) as Cobranca[];
  const assinaturas = todas.filter((c) => c.tipo === 'assinatura');
  const pagamentos = todas.filter((c) => c.tipo !== 'assinatura');
  const hoje = hojeISO();
  const mes = hoje.slice(0, 7);

  const recebidoMes = pagamentos.filter((c) => PAGO.includes(c.status) && (c.pago_em ?? c.vencimento ?? '').startsWith(mes)).reduce((s, c) => s + Number(c.valor), 0);
  const aReceber = pagamentos.filter((c) => c.status === 'PENDING').reduce((s, c) => s + Number(c.valor), 0);
  const vencidas = pagamentos.filter((c) => c.status === 'OVERDUE');
  const ativas = assinaturas.filter((c) => c.status === 'ACTIVE');
  const mrr = ativas.reduce((s, c) => s + Number(c.valor), 0);
  const configurado = asaasConfigurado();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Cobranças · Asaas</h1>
          <p>
            Crie assinaturas e cobranças pelo Asaas e acompanhe os pagamentos.{' '}
            {configurado && (
              <span className={`pill ${asaasAmbiente() === 'producao' ? 'pill-ganho' : 'pill-proposta_enviada'}`}>
                {asaasAmbiente() === 'producao' ? 'Produção' : 'Modo de teste (sandbox)'}
              </span>
            )}
          </p>
        </div>
      </div>

      {sp.erro && <p className="alert-err">{sp.erro}</p>}
      {sp.ok && <p className="alert-ok">Criado no Asaas ({sp.ok}). O link de pagamento já está na lista abaixo.</p>}
      {sp.cancelado && <p className="alert-ok">Cancelado no Asaas.</p>}
      {sp.atualizado && <p className="alert-ok">Parcelas atualizadas.</p>}

      {(!configurado || !tabelaOk) && (
        <div className="card">
          <h2>Falta configurar</h2>
          <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {!tabelaOk && (
              <li>No Supabase, rode o arquivo <code>supabase/asaas.sql</code> (SQL Editor → New query → Run).</li>
            )}
            {!configurado && (
              <>
                <li>No Asaas, gere uma chave em <b>Integrações → Chaves de API</b>.</li>
                <li>
                  Na Vercel, em <b>Settings → Environment Variables</b>, crie <code>ASAAS_API_KEY</code> com a chave e{' '}
                  <code>ASAAS_WEBHOOK_TOKEN</code> com uma senha qualquer, longa, inventada por você. Depois, faça Redeploy.
                </li>
              </>
            )}
          </ol>
        </div>
      )}

      <div className="grid g4">
        <div className="card kpi"><span className="label">Recebido no mês</span><span className="value">{brl(recebidoMes)}</span><span className="sub">pagamentos confirmados</span></div>
        <div className="card kpi"><span className="label">A receber</span><span className="value">{brl(aReceber)}</span><span className="sub">cobranças em aberto</span></div>
        <div className="card kpi"><span className="label">Vencidas</span><span className="value" style={{ color: vencidas.length ? '#b91c1c' : undefined }}>{vencidas.length}</span><span className="sub">{brl(vencidas.reduce((s, c) => s + Number(c.valor), 0))} em atraso</span></div>
        <div className="card kpi"><span className="label">Recorrente (MRR)</span><span className="value">{brl(mrr)}</span><span className="sub">{ativas.length} {ativas.length === 1 ? 'assinatura ativa' : 'assinaturas ativas'}</span></div>
      </div>

      <form action={criarCobranca} className="card" id="nova" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2>Nova cobrança</h2>
        {clientes.length === 0 ? (
          <p className="muted">Cadastre um cliente em <Link href="/admin/clientes#novo">Clientes</Link> ou marque um lead como “Ganho”.</p>
        ) : (
          <>
            <div className="row2">
              <label>Cliente
                <select name="cliente_id" defaultValue={sp.cliente ?? ''} required>
                  <option value="" disabled>Escolha…</option>
                  {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome_cliente}{c.empresa ? ` · ${c.empresa}` : ''}</option>)}
                </select>
              </label>
              <label>CPF ou CNPJ do cliente
                <input name="cpf_cnpj" inputMode="numeric" placeholder="Só números" required />
                <span className="hint">O Asaas exige para emitir a cobrança.</span>
              </label>
            </div>
            <PresetPlano planos={PLANOS_PRESET.map((p) => ({ ...p }))} />
            <div className="row2">
              <label>Tipo
                <select name="tipo" id="cob-tipo" defaultValue="assinatura">
                  <option value="assinatura">Assinatura mensal (cobra todo mês)</option>
                  <option value="avulsa">Cobrança única (entrada, projeto, adicional)</option>
                </select>
              </label>
              <label>Valor (R$)
                <input name="valor" id="cob-valor" inputMode="decimal" placeholder="Ex.: 820,00" required />
              </label>
            </div>
            <div className="row2">
              <label>Vencimento (primeiro, se for assinatura)
                <input name="vencimento" type="date" min={hoje} defaultValue={hoje} required />
              </label>
              <label>Forma de pagamento
                <select name="forma" defaultValue="UNDEFINED">
                  {FORMAS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </label>
            </div>
            <div className="row2">
              <label>Descrição (aparece para o cliente)
                <input name="descricao" id="cob-desc" placeholder="Ex.: Manutenção mensal · Site Profissional" />
              </label>
              <label>Quantidade de meses (só assinatura)
                <input name="meses" id="cob-meses" type="number" min={1} max={120} placeholder="Vazio = sem prazo" />
              </label>
            </div>
            <div className="actions">
              <button className="btn" type="submit" disabled={!configurado || !tabelaOk}>Criar no Asaas</button>
            </div>
          </>
        )}
      </form>

      <section className="table-wrap">
        <h2 style={{ padding: '20px 16px 6px' }}>Assinaturas</h2>
        {assinaturas.length === 0 ? <p className="empty" style={{ margin: 16 }}>Nenhuma assinatura ainda.</p> : (
          <table>
            <thead><tr><th>Cliente</th><th>Descrição</th><th>Valor/mês</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {assinaturas.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.clientes_projeto?.nome_cliente ?? '—'}</strong></td>
                  <td className="muted">{a.descricao ?? '—'}</td>
                  <td>{brl(Number(a.valor))}</td>
                  <td><Status s={a.status} /></td>
                  <td style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <form action={atualizarAssinatura}>
                      <input type="hidden" name="asaas_id" value={a.asaas_id} />
                      <input type="hidden" name="cliente_id" value={a.cliente_id ?? ''} />
                      <button className="btn btn-ghost btn-sm" type="submit">Atualizar</button>
                    </form>
                    {a.status === 'ACTIVE' && (
                      <form action={cancelar}>
                        <input type="hidden" name="asaas_id" value={a.asaas_id} />
                        <input type="hidden" name="tipo" value="assinatura" />
                        <button className="btn btn-ghost btn-sm" type="submit">Cancelar</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="table-wrap">
        <h2 style={{ padding: '20px 16px 6px' }}>Cobranças e parcelas</h2>
        {pagamentos.length === 0 ? <p className="empty" style={{ margin: 16 }}>Nenhuma cobrança ainda.</p> : (
          <table>
            <thead><tr><th>Vencimento</th><th>Cliente</th><th>Descrição</th><th>Valor</th><th>Status</th><th>Link</th></tr></thead>
            <tbody>
              {pagamentos.map((c) => {
                const w = whats(c);
                return (
                  <tr key={c.id}>
                    <td>{c.vencimento ? dataBR(c.vencimento) : '—'}</td>
                    <td><strong>{c.clientes_projeto?.nome_cliente ?? '—'}</strong></td>
                    <td className="muted">{c.descricao ?? (c.tipo === 'parcela' ? 'Parcela da assinatura' : '—')}</td>
                    <td>{brl(Number(c.valor))}</td>
                    <td><Status s={c.status} /></td>
                    <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {c.link && <a className="btn btn-ghost btn-sm" href={c.link} target="_blank" rel="noreferrer">Abrir</a>}
                      {w && !PAGO.includes(c.status) && <a className="btn btn-ghost btn-sm" href={w} target="_blank" rel="noreferrer">Enviar no WhatsApp</a>}
                      {c.tipo === 'avulsa' && ['PENDING', 'OVERDUE'].includes(c.status) && (
                        <form action={cancelar}>
                          <input type="hidden" name="asaas_id" value={c.asaas_id} />
                          <input type="hidden" name="tipo" value="avulsa" />
                          <button className="btn btn-ghost btn-sm" type="submit">Cancelar</button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

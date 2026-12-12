import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { LEAD_STATUS, TIPO_PROJETO, brl, dataBR, labelOf } from '@/lib/constants';
import type { Lead } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status, q } = await searchParams;
  const supabase = await createClient();

  const [{ data: todos }, lista] = await Promise.all([
    supabase.from('leads_orcamento').select('status'),
    (() => {
      let query = supabase.from('leads_orcamento').select('*').order('criado_em', { ascending: false }).limit(200);
      if (status) query = query.eq('status', status);
      const termo = q?.replace(/[,()%*]/g, ' ').trim();
      if (termo) query = query.or(`nome.ilike.%${termo}%,empresa.ilike.%${termo}%,email.ilike.%${termo}%`);
      return query;
    })(),
  ]);

  const contagem: Record<string, number> = {};
  for (const l of (todos ?? []) as { status: string }[]) contagem[l.status] = (contagem[l.status] ?? 0) + 1;
  const total = todos?.length ?? 0;
  const leads = (lista.data ?? []) as Lead[];

  const filtros = [{ id: '', label: 'Todos', n: total }, ...LEAD_STATUS.map((s) => ({ id: s.id, label: s.label, n: contagem[s.id] ?? 0 }))];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Leads e orçamentos</h1>
          <p>Pedidos que chegam pelo formulário do site entram aqui como “Novo”.</p>
        </div>
        <form style={{ display: 'flex', gap: 8 }}>
          {status && <input type="hidden" name="status" value={status} />}
          <label className="sr-only" htmlFor="q">
            Buscar
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Buscar nome, empresa ou e-mail" style={{ width: 280 }} />
          <button className="btn btn-ghost" type="submit">
            Buscar
          </button>
        </form>
      </div>

      <nav className="filters" aria-label="Filtrar por status">
        {filtros.map((f) => (
          <Link key={f.id || 'todos'} href={f.id ? `/admin/leads?status=${f.id}` : '/admin/leads'} aria-current={(status ?? '') === f.id ? 'true' : undefined}>
            {f.label} ({f.n})
          </Link>
        ))}
      </nav>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Lead / empresa</th>
              <th>Interesse</th>
              <th>Orçamento</th>
              <th>Status</th>
              <th>Recebido</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id}>
                <td>
                  <strong>{l.nome}</strong>
                  {l.empresa && <div className="muted" style={{ fontSize: 14 }}>{l.empresa}</div>}
                </td>
                <td>{labelOf(TIPO_PROJETO, l.tipo_projeto)}</td>
                <td className="mono">{l.valor_proposta ? brl(l.valor_proposta) : l.faixa_orcamento ?? 'A definir'}</td>
                <td>
                  <span className={`pill pill-${l.status}`}>{labelOf(LEAD_STATUS, l.status)}</span>
                </td>
                <td className="muted">{dataBR(l.criado_em)}</td>
                <td>
                  <Link href={`/admin/leads/${l.id}`} className="btn btn-ghost btn-sm">
                    Abrir lead
                  </Link>
                </td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr>
                <td colSpan={6} className="empty" style={{ textAlign: 'center', padding: 28 }}>
                  Nenhum lead encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

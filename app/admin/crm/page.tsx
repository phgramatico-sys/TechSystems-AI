import { createClient } from '@/lib/supabase/server';
import { hojeISO } from '@/lib/constants';
import type { Lead } from '@/lib/types';
import Kanban from '@/components/Kanban';

export const dynamic = 'force-dynamic';

export default async function CrmPage({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { filtro } = await searchParams;
  const supabase = await createClient();

  const [{ data, error }, teste] = await Promise.all([
    supabase.from('leads_orcamento').select('*').order('criado_em', { ascending: false }),
    // confere se o supabase/crm.sql já foi rodado
    supabase.from('interacoes_lead').select('id', { count: 'exact', head: true }),
  ]);

  const leads = (data ?? []) as Lead[];
  const crmAtivo = !teste.error;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>CRM · Funil de vendas</h1>
          <p>Arraste os cards entre as etapas. No celular, use o seletor “Mover para” em cada card.</p>
        </div>
      </div>

      {error && <p className="alert-err">Não foi possível carregar os leads: {error.message}</p>}

      {!crmAtivo && (
        <p className="alert-err">
          Falta ativar o CRM no banco: no Supabase, abra <b>SQL Editor → New query</b>, cole o arquivo{' '}
          <code>supabase/crm.sql</code> do GitHub e toque em <b>Run</b>. Sem isso, o funil funciona, mas a prioridade,
          o próximo contato e o histórico não aparecem.
        </p>
      )}

      <Kanban leads={leads} hoje={hojeISO()} crmAtivo={crmAtivo} filtroInicial={filtro === 'hoje' ? 'hoje' : 'todos'} />
    </>
  );
}

import { Suspense } from 'react';
import Sidebar, { type MenuCounts } from '@/components/Sidebar';
import { createClient } from '@/lib/supabase/server';
import { hojeISO } from '@/lib/constants';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const [{ data: auth }, leads, entregas, clientes, cases, servicos, stack, faqs, follow, venc] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('leads_orcamento').select('status'),
    supabase.from('entregas_projeto').select('etapa_atual'),
    supabase.from('clientes_projeto').select('id', { count: 'exact', head: true }),
    supabase.from('projetos_case').select('publicado, destaque_home'),
    supabase.from('servicos').select('id', { count: 'exact', head: true }),
    supabase.from('stack_itens').select('id', { count: 'exact', head: true }),
    supabase.from('faqs').select('id', { count: 'exact', head: true }),
    // follow-ups do CRM (dá erro, e vira 0, enquanto o supabase/crm.sql não for rodado)
    supabase
      .from('leads_orcamento')
      .select('id', { count: 'exact', head: true })
      .in('status', ['novo', 'em_contato', 'proposta_enviada'])
      .lte('proximo_contato', hojeISO()),
    // cobranças vencidas (dá erro, e vira 0, enquanto o supabase/asaas.sql não for rodado)
    supabase.from('cobrancas').select('id', { count: 'exact', head: true }).eq('status', 'OVERDUE'),
  ]);

  const contar = (rows: Record<string, string>[] | null, campo: string) => {
    const r: Record<string, number> = { total: rows?.length ?? 0 };
    for (const row of rows ?? []) r[row[campo]] = (r[row[campo]] ?? 0) + 1;
    return r;
  };
  const listaCases = (cases.data ?? []) as { publicado: boolean; destaque_home: boolean }[];

  const counts: MenuCounts = {
    followups: follow.error ? 0 : (follow.count ?? 0),
    vencidas: venc.error ? 0 : (venc.count ?? 0),
    leads: { novo: 0, em_contato: 0, proposta_enviada: 0, ganho: 0, perdido: 0, ...contar(leads.data as Record<string, string>[] | null, 'status') },
    etapas: { descoberta: 0, prototipo: 0, desenvolvimento: 0, testes: 0, entregue: 0, ...contar(entregas.data as Record<string, string>[] | null, 'etapa_atual') },
    clientes: clientes.count ?? 0,
    cases: {
      total: listaCases.length,
      publicados: listaCases.filter((c) => c.publicado).length,
      rascunhos: listaCases.filter((c) => !c.publicado).length,
      destaques: listaCases.filter((c) => c.publicado && c.destaque_home).length,
    },
    servicos: servicos.count ?? 0,
    stack: stack.count ?? 0,
    faqs: faqs.count ?? 0,
  };

  return (
    <div className="shell">
      <Suspense fallback={<aside className="sidebar" />}>
        <Sidebar counts={counts} email={auth.user?.email} />
      </Suspense>
      <div className="content">
        <main className="page">{children}</main>
      </div>
    </div>
  );
}

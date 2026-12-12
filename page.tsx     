import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { ProjetoCase } from '@/lib/types';
import { toggleCase } from '../actions';

export const dynamic = 'force-dynamic';

function Toggle({ id, campo, valor, label }: { id: number; campo: string; valor: boolean; label: string }) {
  return (
    <form action={toggleCase}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="campo" value={campo} />
      <input type="hidden" name="valor" value={String(!valor)} />
      <button type="submit" className={`pill ${valor ? 'pill-on' : 'pill-off'}`} style={{ cursor: 'pointer' }} aria-label={label} aria-pressed={valor}>
        {valor ? 'Sim' : 'Não'}
      </button>
    </form>
  );
}

const FILTROS = [
  { id: '', label: 'Todos' },
  { id: 'publicados', label: 'Publicados' },
  { id: 'rascunhos', label: 'Rascunhos' },
  { id: 'destaques', label: 'Destaques da home' },
];

export default async function CasesPage({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { filtro = '' } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from('projetos_case').select('*').order('ordem_exibicao').order('id');
  if (filtro === 'publicados') query = query.eq('publicado', true);
  if (filtro === 'rascunhos') query = query.eq('publicado', false);
  if (filtro === 'destaques') query = query.eq('publicado', true).eq('destaque_home', true);
  const { data } = await query;
  const cases = (data ?? []) as ProjetoCase[];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Projetos &amp; cases</h1>
          <p>Só aparece no site o que estiver publicado. Clique em Sim/Não para alternar.</p>
        </div>
        <Link href="/admin/cases/novo" className="btn">
          + Novo case
        </Link>
      </div>

      <nav className="filters" aria-label="Filtrar cases">
        {FILTROS.map((f) => (
          <Link key={f.id || 'todos'} href={f.id ? `/admin/cases?filtro=${f.id}` : '/admin/cases'} aria-current={filtro === f.id ? 'true' : undefined}>
            {f.label}
          </Link>
        ))}
      </nav>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Case</th>
              <th>Segmento</th>
              <th>Stack</th>
              <th>Publicado</th>
              <th>Destaque na home</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.titulo}</strong>
                  <div className="mono muted">/{c.slug}</div>
                </td>
                <td>{c.segmento ?? '—'}</td>
                <td className="mono">{(c.stack_json ?? []).join(' • ') || '—'}</td>
                <td>
                  <Toggle id={c.id} campo="publicado" valor={c.publicado} label={`Publicado: ${c.titulo}`} />
                </td>
                <td>
                  <Toggle id={c.id} campo="destaque_home" valor={c.destaque_home} label={`Destaque: ${c.titulo}`} />
                </td>
                <td>
                  <Link href={`/admin/cases/${c.id}`} className="btn btn-ghost btn-sm">
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
            {cases.length === 0 && (
              <tr>
                <td colSpan={6} className="empty" style={{ textAlign: 'center', padding: 28 }}>
                  {filtro ? 'Nenhum case neste filtro.' : 'Nenhum case ainda. Crie o primeiro em “+ Novo case”.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

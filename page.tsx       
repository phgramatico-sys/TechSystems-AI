import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { CATEGORIA_SERVICO } from '@/lib/constants';
import type { Faq, Servico, StackItem } from '@/lib/types';
import { addStack, deleteFaq, deleteServico, deleteStack, saveFaq, saveServico } from '../actions';

export const dynamic = 'force-dynamic';

const ABAS = [
  { id: 'servicos', label: 'Serviços' },
  { id: 'stack', label: 'Stack' },
  { id: 'faq', label: 'FAQ' },
];

function ServicoForm({ s }: { s?: Servico }) {
  return (
    <form action={saveServico} className="card">
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="grid" style={{ gridTemplateColumns: '1fr 140px 90px' }}>
        <label>
          Título
          <input name="titulo" defaultValue={s?.titulo ?? ''} required />
        </label>
        <label>
          Categoria
          <select name="categoria" defaultValue={s?.categoria ?? 'sistema_web'}>
            {CATEGORIA_SERVICO.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ordem
          <input name="ordem_exibicao" type="number" defaultValue={s?.ordem_exibicao ?? 0} />
        </label>
      </div>
      <label>
        Resumo
        <textarea name="resumo" rows={3} defaultValue={s?.resumo ?? ''} />
      </label>
      <div className="actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <label className="check">
          <input type="checkbox" name="ativo" defaultChecked={s?.ativo ?? true} /> Ativo no site
        </label>
        <div className="actions">
          {s && (
            <button className="btn btn-danger btn-sm" type="submit" formAction={deleteServico} formNoValidate>
              Excluir
            </button>
          )}
          <button className="btn btn-sm" type="submit">
            {s ? 'Salvar' : 'Adicionar serviço'}
          </button>
        </div>
      </div>
    </form>
  );
}

function FaqForm({ f }: { f?: Faq }) {
  return (
    <form action={saveFaq} className="card">
      {f && <input type="hidden" name="id" value={f.id} />}
      <div className="grid" style={{ gridTemplateColumns: '1fr 90px' }}>
        <label>
          Pergunta
          <input name="pergunta" defaultValue={f?.pergunta ?? ''} required />
        </label>
        <label>
          Ordem
          <input name="ordem_exibicao" type="number" defaultValue={f?.ordem_exibicao ?? 0} />
        </label>
      </div>
      <label>
        Resposta
        <textarea name="resposta" rows={3} defaultValue={f?.resposta ?? ''} required />
      </label>
      <div className="actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <label className="check">
          <input type="checkbox" name="ativo" defaultChecked={f?.ativo ?? true} /> Ativa no site
        </label>
        <div className="actions">
          {f && (
            <button className="btn btn-danger btn-sm" type="submit" formAction={deleteFaq} formNoValidate>
              Excluir
            </button>
          )}
          <button className="btn btn-sm" type="submit">
            {f ? 'Salvar' : 'Adicionar pergunta'}
          </button>
        </div>
      </div>
    </form>
  );
}

export default async function ServicosPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba = 'servicos' } = await searchParams;
  const supabase = await createClient();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Serviços, stack &amp; FAQ</h1>
          <p>Cards de serviços, tecnologias e perguntas exibidas no site.</p>
        </div>
        <nav className="tabs" aria-label="Seções">
          {ABAS.map((a) => (
            <Link key={a.id} href={`/admin/servicos?aba=${a.id}`} aria-current={aba === a.id ? 'page' : undefined}>
              {a.label}
            </Link>
          ))}
        </nav>
      </div>

      {aba === 'servicos' && <Servicos supabase={supabase} />}
      {aba === 'stack' && <Stack supabase={supabase} />}
      {aba === 'faq' && <Faqs supabase={supabase} />}
    </>
  );
}

type Db = Awaited<ReturnType<typeof createClient>>;

async function Servicos({ supabase }: { supabase: Db }) {
  const { data } = await supabase.from('servicos').select('*').order('ordem_exibicao').order('id');
  const servicos = (data ?? []) as Servico[];
  return (
    <>
      <div className="grid g2">
        {servicos.map((s) => (
          <ServicoForm key={s.id} s={s} />
        ))}
      </div>
      <h2>Novo serviço</h2>
      <ServicoForm />
    </>
  );
}

async function Stack({ supabase }: { supabase: Db }) {
  const { data } = await supabase.from('stack_itens').select('*').order('categoria').order('ordem_exibicao').order('id');
  const itens = (data ?? []) as StackItem[];
  const categorias = Array.from(new Set(itens.map((i) => i.categoria)));

  return (
    <>
      <div className="grid g3">
        {categorias.map((cat) => (
          <section key={cat} className="card">
            <h2 style={{ fontSize: 16 }}>{cat}</h2>
            <div className="actions" style={{ gap: 8 }}>
              {itens
                .filter((i) => i.categoria === cat)
                .map((i) => (
                  <form key={i.id} action={deleteStack} className="chip">
                    {i.nome}
                    <input type="hidden" name="id" value={i.id} />
                    <button type="submit" aria-label={`Remover ${i.nome}`}>
                      ×
                    </button>
                  </form>
                ))}
            </div>
            <form action={addStack} style={{ display: 'flex', gap: 8 }}>
              <input type="hidden" name="categoria" value={cat} />
              <label className="sr-only" htmlFor={`add-${cat}`}>
                Adicionar em {cat}
              </label>
              <input id={`add-${cat}`} name="nome" placeholder="Adicionar tecnologia" required />
              <button className="btn btn-sm" type="submit">
                +
              </button>
            </form>
          </section>
        ))}
      </div>

      <form action={addStack} className="card">
        <h2>Nova categoria</h2>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr auto', alignItems: 'end' }}>
          <label>
            Categoria
            <input name="categoria" placeholder="Ex.: Testes" required />
          </label>
          <label>
            Primeira tecnologia
            <input name="nome" placeholder="Ex.: Playwright" required />
          </label>
          <button className="btn" type="submit">
            Adicionar
          </button>
        </div>
      </form>
    </>
  );
}

async function Faqs({ supabase }: { supabase: Db }) {
  const { data } = await supabase.from('faqs').select('*').order('ordem_exibicao').order('id');
  const faqs = (data ?? []) as Faq[];
  return (
    <>
      <div className="grid g2">
        {faqs.map((f) => (
          <FaqForm key={f.id} f={f} />
        ))}
      </div>
      <h2>Nova pergunta</h2>
      <FaqForm />
    </>
  );
}

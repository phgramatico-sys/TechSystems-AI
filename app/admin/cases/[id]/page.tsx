import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { ProjetoCase } from '@/lib/types';
import { deleteCase, saveCase } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function CaseEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const novo = id === 'novo';
  let c: Partial<ProjetoCase> = { publicado: false, destaque_home: false, stack_json: [], galeria_json: [] };

  if (!novo) {
    const supabase = await createClient();
    const { data } = await supabase.from('projetos_case').select('*').eq('id', id).maybeSingle();
    if (!data) notFound();
    c = data as ProjetoCase;
  }

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/admin/cases" style={{ fontSize: 14 }}>
            ← Projetos &amp; cases
          </Link>
          <h1 style={{ marginTop: 6 }}>{novo ? 'Novo case' : `Editar: ${c.titulo}`}</h1>
        </div>
        {!novo && <span className={`pill ${c.publicado ? 'pill-on' : 'pill-off'}`}>{c.publicado ? 'Publicado' : 'Rascunho'}</span>}
      </div>

      <form action={saveCase} className="card" style={{ gap: 18 }}>
        {!novo && <input type="hidden" name="id" value={c.id} />}

        <div className="grid g3">
          <label>
            Título
            <input name="titulo" defaultValue={c.titulo ?? ''} required />
          </label>
          <label>
            Slug
            <input name="slug" defaultValue={c.slug ?? ''} placeholder="gerado a partir do título" className="mono" />
          </label>
          <label>
            Segmento
            <input name="segmento" defaultValue={c.segmento ?? ''} placeholder="Varejo, Saúde, Serviços…" />
          </label>
        </div>

        <div className="grid g3">
          <label>
            Problema
            <textarea name="problema" rows={4} defaultValue={c.problema ?? ''} />
          </label>
          <label>
            Solução
            <textarea name="solucao" rows={4} defaultValue={c.solucao ?? ''} />
          </label>
          <label>
            Resultado / métrica
            <textarea name="resultado_metrica" rows={4} defaultValue={c.resultado_metrica ?? ''} />
          </label>
        </div>

        <div className="grid g3">
          <label>
            Tipo de solução
            <input name="tipo_solucao" defaultValue={c.tipo_solucao ?? ''} placeholder="Sistema web, App, IA…" />
          </label>
          <label>
            Stack
            <input name="stack" defaultValue={(c.stack_json ?? []).join(' • ')} placeholder="Python • SQL • Web" />
            <span className="hint">Separe com • ou vírgula</span>
          </label>
          <label>
            Ordem de exibição
            <input name="ordem_exibicao" type="number" defaultValue={c.ordem_exibicao ?? 0} />
          </label>
        </div>

        <div className="grid g3">
          <label>
            URL da imagem de capa
            <input name="imagem_capa_url" type="url" defaultValue={c.imagem_capa_url ?? ''} placeholder="https://" />
          </label>
          <label>
            URL da demo
            <input name="url_demo" type="url" defaultValue={c.url_demo ?? ''} placeholder="https://" />
          </label>
          <label>
            URL do repositório
            <input name="url_repo" type="url" defaultValue={c.url_repo ?? ''} placeholder="https://github.com/…" />
          </label>
        </div>

        <label>
          Galeria (uma URL de imagem por linha)
          <textarea name="galeria" rows={3} defaultValue={(c.galeria_json ?? []).join('\n')} />
        </label>

        <div className="actions">
          <label className="check">
            <input type="checkbox" name="publicado" defaultChecked={c.publicado} /> Publicado no site
          </label>
          <label className="check">
            <input type="checkbox" name="destaque_home" defaultChecked={c.destaque_home} /> Destaque na home
          </label>
        </div>

        <div className="actions" style={{ justifyContent: 'space-between' }}>
          {!novo ? (
            <button className="btn btn-danger" type="submit" formAction={deleteCase} formNoValidate>
              Excluir case
            </button>
          ) : (
            <span />
          )}
          <button className="btn" type="submit">
            Salvar
          </button>
        </div>
      </form>
    </>
  );
}

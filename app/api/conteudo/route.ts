import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/supabase/admin';

/**
 * Conteúdo público para o site: só o que está publicado/ativo (garantido pelo RLS).
 * GET /api/conteudo → { servicos, cases, destaques, faqs, stack, config }
 */
// Roda a cada pedido (não na hora do build), para o deploy não depender do Supabase.
export const dynamic = 'force-dynamic';

const CHAVES_PUBLICAS = [
  'hero_titulo',
  'hero_subtitulo',
  'cta_texto',
  'seo_titulo',
  'seo_descricao',
  'seo_imagem_url',
  'contato_email',
  'contato_whatsapp',
  'github_url',
  'linkedin_url',
  'analytics_id',
];

export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json({ erro: 'Supabase não configurado' }, { status: 503 });
  }
  const supabase = createPublicClient();
  const [servicos, cases, faqs, stack, config] = await Promise.all([
    supabase.from('servicos').select('titulo, slug, categoria, resumo, descricao_detalhada, icone').order('ordem_exibicao'),
    supabase
      .from('projetos_case')
      .select('titulo, slug, segmento, tipo_solucao, problema, solucao, resultado_metrica, stack_json, imagem_capa_url, galeria_json, url_demo, url_repo, destaque_home')
      .order('ordem_exibicao'),
    supabase.from('faqs').select('pergunta, resposta').order('ordem_exibicao'),
    supabase.from('stack_itens').select('categoria, nome').order('categoria').order('ordem_exibicao'),
    supabase.from('configuracoes_site').select('chave, valor').in('chave', CHAVES_PUBLICAS),
  ]);

  const todosCases = cases.data ?? [];
  const body = {
    servicos: servicos.data ?? [],
    cases: todosCases,
    destaques: todosCases.filter((c: { destaque_home: boolean }) => c.destaque_home),
    faqs: faqs.data ?? [],
    stack: stack.data ?? [],
    config: Object.fromEntries((config.data ?? []).map((r: { chave: string; valor: string | null }) => [r.chave, r.valor])),
  };

  return NextResponse.json(body, {
    headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' },
  });
}

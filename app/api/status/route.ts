import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * Diagnóstico da ligação com o Supabase.
 * Não mostra nenhuma chave nem dado de cliente: só se cada parte está funcionando.
 * GET /api/status
 */
export const dynamic = 'force-dynamic';

function formato(v: string | undefined) {
  if (!v) return 'faltando';
  const t = v.trim();
  const espacos = t !== v ? ' (tem espaço antes/depois)' : '';
  if (t.startsWith('sb_publishable_')) return 'chave publishable' + espacos;
  if (t.startsWith('sb_secret_')) return 'chave secret' + espacos;
  if (t.startsWith('eyJ')) {
    try {
      const role = JSON.parse(Buffer.from(t.split('.')[1], 'base64').toString()).role;
      return `chave legacy (role: ${role})` + espacos;
    } catch {
      return 'chave legacy (ilegível)' + espacos;
    }
  }
  if (t.startsWith('http')) return 'parece um endereço, não uma chave' + espacos;
  return 'formato desconhecido' + espacos;
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const r: Record<string, unknown> = {
    url: !url ? 'faltando' : /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url.trim()) ? 'ok' : 'formato estranho (esperado https://xxxx.supabase.co)',
    chave_publica: formato(anon),
    chave_secreta: formato(service),
  };

  const opts = { auth: { persistSession: false, autoRefreshToken: false } };

  if (url && anon) {
    try {
      const pub = createClient(url.trim(), anon.trim(), opts);
      const { error, count } = await pub.from('servicos').select('id', { count: 'exact', head: true });
      r.conexao_publica = error ? `erro: ${error.message}` : `ok (${count ?? 0} serviços visíveis)`;
    } catch (e) {
      r.conexao_publica = `erro: ${(e as Error).message}`;
    }
  }

  if (url && service) {
    try {
      const adm = createClient(url.trim(), service.trim(), opts);
      const { data, error } = await adm.auth.admin.listUsers({ page: 1, perPage: 50 });
      r.conexao_admin = error ? `erro: ${error.message}` : 'ok';
      if (!error) {
        const users = (data?.users ?? []) as { email_confirmed_at?: string | null; user_metadata?: { usuario?: string } }[];
        r.usuarios = users.length;
        r.usuarios_confirmados = users.filter((u) => u.email_confirmed_at).length;
        r.usuarios_com_nome = users.filter((u) => u.user_metadata?.usuario).length;
      }
      const t = await adm.from('leads_orcamento').select('id', { count: 'exact', head: true });
      r.tabelas = t.error ? `erro: ${t.error.message}` : 'ok';
      const c = await adm.from('interacoes_lead').select('id', { count: 'exact', head: true });
      r.crm = c.error ? 'não ativado (rode supabase/crm.sql)' : 'ok';
    } catch (e) {
      r.conexao_admin = `erro: ${(e as Error).message}`;
    }
  }

  return NextResponse.json(r, { headers: { 'Cache-Control': 'no-store' } });
}

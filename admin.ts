import { createClient } from '@supabase/supabase-js';

/**
 * Cliente com a service role key: ignora o RLS.
 * Use SOMENTE em rotas de API no servidor (ex.: receber leads do site).
 */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Cliente anônimo: só enxerga o que o RLS libera ao público (publicado/ativo). */
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

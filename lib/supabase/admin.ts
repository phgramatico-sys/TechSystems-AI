import { createClient } from '@supabase/supabase-js';
import { supabaseUrl, anonKey, serviceKey } from './env';

/**
 * Cliente com a service role key: ignora o RLS.
 * Use SOMENTE em rotas de API no servidor (ex.: receber leads do site).
 */
export function createAdminClient() {
  return createClient(supabaseUrl(), serviceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Cliente anônimo: só enxerga o que o RLS libera ao público (publicado/ativo). */
export function createPublicClient() {
  return createClient(supabaseUrl(), anonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

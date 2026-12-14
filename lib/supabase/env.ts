/**
 * Endereço do Supabase limpo: aceita o valor colado com espaços ou com
 * pedaços a mais (ex.: https://xxxx.supabase.co/rest/v1/) e devolve só https://xxxx.supabase.co
 */
export function supabaseUrl(): string {
  const bruto = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
  try {
    return new URL(bruto.startsWith('http') ? bruto : `https://${bruto}`).origin;
  } catch {
    return bruto;
  }
}

export const anonKey = () => (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
export const serviceKey = () => (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

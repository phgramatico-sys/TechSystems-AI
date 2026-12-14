import { createAdminClient } from '@/lib/supabase/admin';

/** Formato aceito para o nome de usuário: letras minúsculas, números, ponto, hífen e _. */
export const USUARIO_REGEX = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export function normalizarUsuario(v: string) {
  return v.trim().toLowerCase();
}

type UsuarioAuth = { id: string; email?: string; user_metadata?: { usuario?: string } };

async function todosUsuarios(): Promise<UsuarioAuth[]> {
  const admin = createAdminClient();
  const lista: UsuarioAuth[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const users = (data?.users ?? []) as UsuarioAuth[];
    lista.push(...users);
    if (users.length < 200) break;
  }
  return lista;
}

/**
 * Recebe o que a pessoa digitou no login ("pedro.adm" ou um e-mail)
 * e devolve o e-mail da conta. O Supabase só entra por e-mail; o usuário
 * fica salvo nos dados da conta (user_metadata.usuario).
 */
export async function emailDoLogin(entrada: string): Promise<string | null> {
  const v = normalizarUsuario(entrada);
  if (!v) return null;
  if (v.includes('@')) return v;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const users = await todosUsuarios();
  const achado = users.find((u) => normalizarUsuario(u.user_metadata?.usuario ?? '') === v);
  return achado?.email ?? null;
}

/** true se o nome de usuário já pertence a outra conta. */
export async function usuarioEmUso(usuario: string, meuId: string): Promise<boolean> {
  const users = await todosUsuarios();
  return users.some((u) => u.id !== meuId && normalizarUsuario(u.user_metadata?.usuario ?? '') === usuario);
}

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Brand } from '@/components/Logo';

export const dynamic = 'force-dynamic';

async function salvarSenha(fd: FormData) {
  'use server';
  const nova = String(fd.get('senha_nova') ?? '');
  const confirma = String(fd.get('senha_confirma') ?? '');
  const erro = (m: string) => redirect('/redefinir-senha?erro=' + encodeURIComponent(m));

  if (nova.length < 8) erro('A senha precisa ter pelo menos 8 caracteres.');
  if (nova !== confirma) erro('As duas senhas não são iguais.');

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login?erro=link');

  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) erro('Não foi possível salvar: ' + error.message);

  // sai e pede o login com a senha nova, para confirmar que ela funciona
  await supabase.auth.signOut();
  redirect('/login?senha=ok');
}

export default async function RedefinirSenhaPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return (
    <main className="login">
      <form action={salvarSenha} className="card" style={{ gap: 18 }}>
        <div className="brand" style={{ padding: 0, fontSize: 24 }}>
          <Brand size={36} />
        </div>
        <h1 style={{ fontSize: 22 }}>Criar senha nova</h1>
        {!data.user ? (
          <>
            <p className="alert-err">Esse link expirou ou já foi usado.</p>
            <Link href="/login?esqueci=1" className="btn" style={{ justifyContent: 'center' }}>
              Pedir um link novo
            </Link>
          </>
        ) : (
          <>
            <p className="muted" style={{ margin: 0, fontSize: 15 }}>
              Conta: <b>{data.user.email}</b>
            </p>
            {erro && <p className="alert-err">{erro}</p>}
            <label>
              Senha nova
              <input type="password" name="senha_nova" autoComplete="new-password" minLength={8} required />
            </label>
            <label>
              Repita a senha nova
              <input type="password" name="senha_confirma" autoComplete="new-password" minLength={8} required />
            </label>
            <p className="hint" style={{ margin: 0 }}>
              Dica: use uma frase fácil de lembrar, como “cafe-com-pao-2026!”, e salve no gerenciador de senhas do celular.
            </p>
            <button className="btn" type="submit" style={{ justifyContent: 'center' }}>
              Salvar senha nova
            </button>
          </>
        )}
      </form>
    </main>
  );
}

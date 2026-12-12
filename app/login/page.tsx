import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Brand } from '@/components/Logo';

async function signIn(fd: FormData) {
  'use server';
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(fd.get('email') ?? ''),
    password: String(fd.get('password') ?? ''),
  });
  if (error) redirect('/login?erro=1');
  redirect('/admin');
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;

  return (
    <main className="login">
      <form action={signIn} className="card" style={{ gap: 18 }}>
        <div className="brand" style={{ padding: 0, fontSize: 24 }}>
          <Brand size={36} />
        </div>
        <h1 style={{ fontSize: 22 }}>Entrar no painel</h1>
        {erro && <p className="alert-err">E-mail ou senha incorretos.</p>}
        <label>
          E-mail
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Senha
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
        <button className="btn" type="submit" style={{ justifyContent: 'center' }}>
          Entrar
        </button>
      </form>
    </main>
  );
}

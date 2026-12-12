import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Brand } from '@/components/Logo';

async function signIn(fd: FormData) {
  'use server';
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(fd.get('email') ?? '').trim().toLowerCase(),
    password: String(fd.get('password') ?? ''),
  });
  if (error) {
    const m = error.message.toLowerCase();
    const codigo = m.includes('not confirmed')
      ? 'confirmar'
      : m.includes('invalid login')
        ? 'senha'
        : m.includes('api key') || m.includes('fetch') || m.includes('url')
          ? 'chaves'
          : 'outro';
    redirect('/login?erro=' + codigo + (codigo === 'outro' ? '&msg=' + encodeURIComponent(error.message) : ''));
  }
  redirect('/admin');
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erro?: string; msg?: string }> }) {
  const { erro, msg } = await searchParams;
  const mensagens: Record<string, string> = {
    senha: 'E-mail ou senha incorretos.',
    '1': 'E-mail ou senha incorretos.',
    confirmar: 'Esse usuário ainda não foi confirmado no Supabase (Authentication → Users).',
    chaves: 'O painel não conseguiu falar com o Supabase. Confira as chaves na Vercel e faça Redeploy.',
    outro: 'Erro do Supabase: ' + (msg ?? 'desconhecido'),
  };

  return (
    <main className="login">
      <form action={signIn} className="card" style={{ gap: 18 }}>
        <div className="brand" style={{ padding: 0, fontSize: 24 }}>
          <Brand size={36} />
        </div>
        <h1 style={{ fontSize: 22 }}>Entrar no painel</h1>
        {erro && <p className="alert-err">{mensagens[erro] ?? mensagens.senha}</p>}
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

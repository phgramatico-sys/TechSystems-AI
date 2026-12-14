import Link from 'next/link';
import { headers } from 'next/headers';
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

/** Envia o e-mail com o link para criar uma senha nova. */
async function enviarRecuperacao(fd: FormData) {
  'use server';
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  if (!email) redirect('/login?esqueci=1');

  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? 'https';
  const origem = `${proto}://${host}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origem}/auth/confirm?next=/redefinir-senha`,
  });
  if (error) {
    redirect('/login?esqueci=1&erro=outro&msg=' + encodeURIComponent(error.message));
  }
  // mesma mensagem exista ou não o e-mail, para não revelar quem tem conta
  redirect('/login?enviado=1');
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; msg?: string; esqueci?: string; enviado?: string; senha?: string }>;
}) {
  const { erro, msg, esqueci, enviado, senha } = await searchParams;
  const mensagens: Record<string, string> = {
    senha: 'E-mail ou senha incorretos.',
    '1': 'E-mail ou senha incorretos.',
    confirmar: 'Esse usuário ainda não foi confirmado no Supabase (Authentication → Users).',
    chaves: 'O painel não conseguiu falar com o Supabase. Confira as chaves na Vercel e faça Redeploy.',
    link: 'O link expirou ou já foi usado. Peça um novo abaixo, e abra o e-mail no mesmo navegador em que pediu.',
    outro: 'Erro do Supabase: ' + (msg ?? 'desconhecido'),
  };

  const brand = (
    <div className="brand" style={{ padding: 0, fontSize: 24 }}>
      <Brand size={36} />
    </div>
  );

  if (esqueci) {
    return (
      <main className="login">
        <form action={enviarRecuperacao} className="card" style={{ gap: 18 }}>
          {brand}
          <h1 style={{ fontSize: 22 }}>Recuperar senha</h1>
          <p className="muted" style={{ margin: 0, fontSize: 15 }}>
            Digite o e-mail do seu login. Vamos enviar um link para você criar uma senha nova.
          </p>
          {erro && <p className="alert-err">{mensagens[erro] ?? mensagens.outro}</p>}
          <label>
            E-mail
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <button className="btn" type="submit" style={{ justifyContent: 'center' }}>
            Enviar link
          </button>
          <Link href="/login" style={{ fontSize: 14, textAlign: 'center' }}>
            ← Voltar para o login
          </Link>
        </form>
      </main>
    );
  }

  return (
    <main className="login">
      <form action={signIn} className="card" style={{ gap: 18 }}>
        {brand}
        <h1 style={{ fontSize: 22 }}>Entrar no painel</h1>
        {enviado && (
          <p className="alert-ok">
            Se esse e-mail tiver acesso, o link chega em alguns minutos. Confira também o spam e abra o link neste mesmo
            navegador.
          </p>
        )}
        {senha === 'ok' && <p className="alert-ok">Senha nova salva. Entre com ela.</p>}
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
        <Link href="/login?esqueci=1" style={{ fontSize: 14, textAlign: 'center' }}>
          Esqueci minha senha
        </Link>
      </form>
    </main>
  );
}

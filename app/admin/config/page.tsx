import { createClient } from '@/lib/supabase/server';
import { CONFIG_GRUPOS } from '@/lib/constants';
import { saveConfig, changePassword } from '../actions';

export const dynamic = 'force-dynamic';

export default async function ConfigPage({ searchParams }: { searchParams: Promise<{ salvo?: string; senha?: string; senha_erro?: string }> }) {
  const { salvo, senha, senha_erro } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from('configuracoes_site').select('chave, valor');
  const valores: Record<string, string> = {};
  for (const row of (data ?? []) as { chave: string; valor: string | null }[]) valores[row.chave] = row.valor ?? '';

  const chaves = CONFIG_GRUPOS.flatMap((g) => g.campos.map((c) => c.chave)).join(',');

  return (
    <>
    <form action={saveConfig} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <input type="hidden" name="__chaves" value={chaves} />
      <div className="page-head">
        <div>
          <h1>Configurações do site</h1>
          <p>Textos, SEO, canais de contato e integrações.</p>
        </div>
        <button className="btn" type="submit">
          Salvar alterações
        </button>
      </div>

      {salvo && <p className="alert-ok">Alterações salvas.</p>}

      <div className="grid g2" style={{ alignItems: 'start' }}>
        {CONFIG_GRUPOS.map((g) => (
          <section key={g.titulo} className="card" id={g.id}>
            <h2>{g.titulo}</h2>
            {g.campos.map((c) =>
              c.tipo === 'bool' ? (
                <div key={c.chave}>
                  <input type="hidden" name={`bool:${c.chave}`} value="1" />
                  <label className="check">
                    <input type="checkbox" name={c.chave} defaultChecked={valores[c.chave] === 'true'} />
                    {c.label}
                  </label>
                  {c.dica && <span className="hint" style={{ marginLeft: 28 }}>{c.dica}</span>}
                </div>
              ) : (
                <label key={c.chave}>
                  {c.label}
                  {c.tipo === 'longo' ? (
                    <textarea name={c.chave} rows={2} defaultValue={valores[c.chave] ?? ''} />
                  ) : (
                    <input name={c.chave} defaultValue={valores[c.chave] ?? ''} />
                  )}
                  {c.dica && <span className="hint">{c.dica}</span>}
                </label>
              ),
            )}
          </section>
        ))}
      </div>
    </form>

    <form action={changePassword} className="card" id="senha" style={{ marginTop: 24, maxWidth: 520 }}>
      <h2>Trocar senha</h2>
      <p className="hint">A senha que você usa para entrar no painel. Use pelo menos 12 caracteres com letras, números e símbolos.</p>
      {senha === 'ok' && <p className="alert-ok">Senha alterada com sucesso.</p>}
      {senha_erro && <p className="alert-err">{senha_erro}</p>}
      <label>
        Senha atual
        <input type="password" name="senha_atual" autoComplete="current-password" required />
      </label>
      <label>
        Nova senha
        <input type="password" name="senha_nova" autoComplete="new-password" minLength={8} required />
      </label>
      <label>
        Confirmar nova senha
        <input type="password" name="senha_confirma" autoComplete="new-password" minLength={8} required />
      </label>
      <button className="btn" type="submit">Salvar nova senha</button>
    </form>
    </>
  );
}

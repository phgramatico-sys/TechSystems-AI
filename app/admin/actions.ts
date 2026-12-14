'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ETAPAS, slugify } from '@/lib/constants';
import { USUARIO_REGEX, normalizarUsuario, usuarioEmUso } from '@/lib/usuario';

// ---------- helpers ----------

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t === '' ? null : t;
}

function num(fd: FormData, key: string): number | null {
  const v = str(fd, key);
  if (v === null) return null;
  // aceita "1500.50" (campo numérico) e "1.500,50" (digitado no formato brasileiro)
  const n = Number(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v);
  return Number.isFinite(n) ? n : null;
}

function id(fd: FormData): number | null {
  const v = str(fd, 'id');
  return v ? Number(v) : null;
}

function lista(text: string | null, sep: RegExp): string[] {
  return (text ?? '').split(sep).map((s) => s.trim()).filter(Boolean);
}

async function db() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login');
  return supabase;
}

function falhou(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

// ---------- sessão ----------

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function changePassword(fd: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect('/login');

  const atual = (fd.get('senha_atual') as string) ?? '';
  const nova = (fd.get('senha_nova') as string) ?? '';
  const confirma = (fd.get('senha_confirma') as string) ?? '';
  const erro = (msg: string) => redirect('/admin/config?senha_erro=' + encodeURIComponent(msg) + '#senha');

  if (nova.length < 8) erro('A nova senha precisa ter pelo menos 8 caracteres.');
  if (nova !== confirma) erro('A confirmação não bate com a nova senha.');
  if (nova === atual) erro('A nova senha precisa ser diferente da atual.');

  // confere a senha atual antes de trocar
  const { error: errLogin } = await supabase.auth.signInWithPassword({ email: data.user.email, password: atual });
  if (errLogin) erro('Senha atual incorreta.');

  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) erro('Não foi possível trocar a senha: ' + error.message);
  redirect('/admin/config?senha=ok#senha');
}

export async function definirUsuario(fd: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login');

  const usuario = normalizarUsuario(String(fd.get('usuario') ?? ''));
  const erro = (msg: string) => redirect('/admin/config?usuario_erro=' + encodeURIComponent(msg) + '#usuario');

  if (!USUARIO_REGEX.test(usuario)) erro('Use de 3 a 30 caracteres: letras minúsculas, números, ponto, hífen ou _.');
  if (usuario.includes('@')) erro('O usuário não pode ter @.');

  let emUso = false;
  try {
    emUso = await usuarioEmUso(usuario, data.user.id);
  } catch {
    erro('Falta a chave SUPABASE_SERVICE_ROLE_KEY na Vercel.');
  }
  if (emUso) erro('Esse usuário já é de outra conta.');

  const { error } = await supabase.auth.updateUser({ data: { usuario } });
  if (error) erro('Não foi possível salvar: ' + error.message);
  redirect('/admin/config?usuario=ok#usuario');
}

// ---------- leads ----------

export async function updateLead(fd: FormData) {
  const supabase = await db();
  const leadId = id(fd);
  const { error } = await supabase
    .from('leads_orcamento')
    .update({
      status: str(fd, 'status') ?? 'novo',
      valor_proposta: num(fd, 'valor_proposta'),
      observacoes_internas: str(fd, 'observacoes_internas'),
      // campos do CRM só vão quando o formulário os mostra (depois de rodar supabase/crm.sql)
      ...(fd.has('prioridade') ? { prioridade: str(fd, 'prioridade') ?? 'media' } : {}),
      ...(fd.has('proximo_contato') ? { proximo_contato: str(fd, 'proximo_contato') } : {}),
    })
    .eq('id', leadId);
  falhou(error);
  revalidatePath('/admin', 'layout');
  redirect(`/admin/leads/${leadId}?salvo=1`);
}

export async function deleteLead(fd: FormData) {
  const supabase = await db();
  const { error } = await supabase.from('leads_orcamento').delete().eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin', 'layout');
  redirect('/admin/leads');
}

// ---------- CRM ----------

const STATUS_VALIDOS = ['novo', 'em_contato', 'proposta_enviada', 'ganho', 'perdido'];

/** Move o lead de etapa no funil (chamado pelo kanban, sem recarregar a página). */
export async function moverLead(leadId: number, status: string): Promise<{ ok: boolean; erro?: string }> {
  if (!STATUS_VALIDOS.includes(status)) return { ok: false, erro: 'Etapa inválida.' };
  const supabase = await db();
  const { error } = await supabase.from('leads_orcamento').update({ status }).eq('id', leadId);
  if (error) return { ok: false, erro: error.message };
  revalidatePath('/admin', 'layout');
  return { ok: true };
}

export async function addInteracao(fd: FormData) {
  const supabase = await db();
  const leadId = Number(str(fd, 'lead_id'));
  const texto = str(fd, 'texto');
  if (leadId && texto) {
    const { error } = await supabase
      .from('interacoes_lead')
      .insert({ lead_id: leadId, tipo: str(fd, 'tipo') ?? 'nota', texto });
    falhou(error);
  }
  // opcional: já marca a data do próximo contato
  if (leadId && fd.has('proximo_contato')) {
    const { error } = await supabase
      .from('leads_orcamento')
      .update({ proximo_contato: str(fd, 'proximo_contato') })
      .eq('id', leadId);
    falhou(error);
  }
  revalidatePath('/admin', 'layout');
  redirect(`/admin/leads/${leadId}#historico`);
}

export async function deleteInteracao(fd: FormData) {
  const supabase = await db();
  const leadId = str(fd, 'lead_id');
  const { error } = await supabase.from('interacoes_lead').delete().eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin', 'layout');
  redirect(`/admin/leads/${leadId}#historico`);
}

// ---------- cases ----------

export async function toggleCase(fd: FormData) {
  const supabase = await db();
  const campo = str(fd, 'campo');
  if (campo !== 'publicado' && campo !== 'destaque_home') return;
  const { error } = await supabase
    .from('projetos_case')
    .update({ [campo]: str(fd, 'valor') === 'true' })
    .eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin/cases');
  revalidatePath('/admin');
}

export async function saveCase(fd: FormData) {
  const supabase = await db();
  const titulo = str(fd, 'titulo') ?? 'Sem título';
  const row = {
    titulo,
    slug: str(fd, 'slug') ?? slugify(titulo),
    segmento: str(fd, 'segmento'),
    tipo_solucao: str(fd, 'tipo_solucao'),
    problema: str(fd, 'problema'),
    solucao: str(fd, 'solucao'),
    resultado_metrica: str(fd, 'resultado_metrica'),
    stack_json: lista(str(fd, 'stack'), /[•,]/),
    imagem_capa_url: str(fd, 'imagem_capa_url'),
    galeria_json: lista(str(fd, 'galeria'), /\n/),
    url_demo: str(fd, 'url_demo'),
    url_repo: str(fd, 'url_repo'),
    ordem_exibicao: num(fd, 'ordem_exibicao') ?? 0,
    publicado: fd.get('publicado') === 'on',
    destaque_home: fd.get('destaque_home') === 'on',
  };
  const caseId = id(fd);
  const { error } = caseId
    ? await supabase.from('projetos_case').update(row).eq('id', caseId)
    : await supabase.from('projetos_case').insert(row);
  falhou(error);
  revalidatePath('/admin', 'layout');
  redirect('/admin/cases');
}

export async function deleteCase(fd: FormData) {
  const supabase = await db();
  const { error } = await supabase.from('projetos_case').delete().eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin', 'layout');
  redirect('/admin/cases');
}

// ---------- serviços ----------

export async function saveServico(fd: FormData) {
  const supabase = await db();
  const titulo = str(fd, 'titulo') ?? 'Novo serviço';
  const row = {
    titulo,
    slug: str(fd, 'slug') ?? slugify(titulo),
    categoria: str(fd, 'categoria') ?? 'sistema_web',
    resumo: str(fd, 'resumo'),
    ordem_exibicao: num(fd, 'ordem_exibicao') ?? 0,
    ativo: fd.get('ativo') === 'on',
  };
  const servId = id(fd);
  const { error } = servId
    ? await supabase.from('servicos').update(row).eq('id', servId)
    : await supabase.from('servicos').insert(row);
  falhou(error);
  revalidatePath('/admin/servicos');
}

export async function deleteServico(fd: FormData) {
  const supabase = await db();
  const { error } = await supabase.from('servicos').delete().eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin/servicos');
}

// ---------- stack ----------

export async function addStack(fd: FormData) {
  const supabase = await db();
  const nome = str(fd, 'nome');
  const categoria = str(fd, 'categoria');
  if (!nome || !categoria) return;
  const { error } = await supabase.from('stack_itens').insert({ nome, categoria, ordem_exibicao: 99 });
  falhou(error);
  revalidatePath('/admin/servicos');
}

export async function deleteStack(fd: FormData) {
  const supabase = await db();
  const { error } = await supabase.from('stack_itens').delete().eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin/servicos');
}

// ---------- FAQ ----------

export async function saveFaq(fd: FormData) {
  const supabase = await db();
  const row = {
    pergunta: str(fd, 'pergunta') ?? '',
    resposta: str(fd, 'resposta') ?? '',
    ordem_exibicao: num(fd, 'ordem_exibicao') ?? 0,
    ativo: fd.get('ativo') === 'on',
  };
  if (!row.pergunta || !row.resposta) return;
  const faqId = id(fd);
  const { error } = faqId
    ? await supabase.from('faqs').update(row).eq('id', faqId)
    : await supabase.from('faqs').insert(row);
  falhou(error);
  revalidatePath('/admin/servicos');
}

export async function deleteFaq(fd: FormData) {
  const supabase = await db();
  const { error } = await supabase.from('faqs').delete().eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin/servicos');
}

// ---------- clientes & entregas ----------

export async function createCliente(fd: FormData) {
  const supabase = await db();
  const nome = str(fd, 'nome_cliente');
  if (!nome) return;
  const { data, error } = await supabase
    .from('clientes_projeto')
    .insert({ nome_cliente: nome, empresa: str(fd, 'empresa'), email: str(fd, 'email'), telefone: str(fd, 'telefone') })
    .select('id')
    .single();
  falhou(error);
  const titulo = str(fd, 'titulo_projeto');
  if (data && titulo) {
    const res = await supabase.from('entregas_projeto').insert({
      cliente_projeto_id: data.id,
      titulo_projeto: titulo,
      data_inicio: new Date().toISOString().slice(0, 10),
    });
    falhou(res.error);
  }
  revalidatePath('/admin', 'layout');
}

export async function toggleCliente(fd: FormData) {
  const supabase = await db();
  const { error } = await supabase
    .from('clientes_projeto')
    .update({ ativo: str(fd, 'valor') === 'true' })
    .eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin/clientes');
}

export async function moveEtapa(fd: FormData) {
  const supabase = await db();
  const entregaId = id(fd);
  const dir = Number(str(fd, 'dir') ?? '0');
  const { data, error } = await supabase.from('entregas_projeto').select('etapa_atual').eq('id', entregaId).single();
  falhou(error);
  const atual = ETAPAS.findIndex((e) => e.id === data?.etapa_atual);
  const nova = ETAPAS[Math.max(0, Math.min(ETAPAS.length - 1, atual + dir))].id;
  const res = await supabase.from('entregas_projeto').update({ etapa_atual: nova }).eq('id', entregaId);
  falhou(res.error);
  revalidatePath('/admin', 'layout');
}

export async function saveEntrega(fd: FormData) {
  const supabase = await db();
  const { error } = await supabase
    .from('entregas_projeto')
    .update({
      titulo_projeto: str(fd, 'titulo_projeto') ?? 'Projeto',
      etapa_atual: str(fd, 'etapa_atual') ?? 'descoberta',
      url_homologacao: str(fd, 'url_homologacao'),
      url_producao: str(fd, 'url_producao'),
      data_inicio: str(fd, 'data_inicio'),
      data_previsao: str(fd, 'data_previsao'),
      notas_tecnicas: str(fd, 'notas_tecnicas'),
    })
    .eq('id', id(fd));
  falhou(error);
  revalidatePath('/admin', 'layout');
}

// ---------- configurações ----------

export async function saveConfig(fd: FormData) {
  const supabase = await db();
  const chaves = lista(str(fd, '__chaves'), /,/);
  const rows = chaves.map((chave) => {
    const bool = fd.get(`bool:${chave}`);
    const valor = bool !== null ? (fd.get(chave) === 'on' ? 'true' : 'false') : (str(fd, chave) ?? '');
    return { chave, valor };
  });
  const { error } = await supabase.from('configuracoes_site').upsert(rows, { onConflict: 'chave' });
  falhou(error);
  revalidatePath('/admin/config');
  redirect('/admin/config?salvo=1');
}

import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Recebe o formulário de orçamento do site (GitHub Pages) e grava em leads_orcamento com status "novo".
 * Aceita FormData (form normal ou fetch) e JSON.
 * Campos: nome, contato (e-mail ou WhatsApp) ou email/telefone_whatsapp, empresa, tipo_projeto,
 *         faixa_orcamento, prazo_desejado, descricao (ou descricao_necessidade).
 */

const TIPOS: Record<string, string> = {
  sistema: 'sistema',
  site: 'site',
  'site / web app': 'site',
  'web app': 'site',
  mobile: 'mobile',
  'app mobile': 'mobile',
  ia: 'ia',
  misto: 'misto',
};

function origensPermitidas() {
  return (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

/** Mesmo domínio do projeto (site em "/") ou um endereço listado em ALLOWED_ORIGINS. */
function permitido(req: NextRequest, origin: string) {
  return origin === new URL(req.url).origin || origensPermitidas().includes(origin);
}

function cors(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const ok = permitido(req, origin);
  return ok
    ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Accept',
        Vary: 'Origin',
      }
    : { Vary: 'Origin' };
}

function limpa(v: unknown, max = 2000): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim().slice(0, max);
  return t === '' ? null : t;
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: cors(req) });
}

export async function POST(req: NextRequest) {
  const headers = cors(req);
  const origin = req.headers.get('origin');
  if (origin && !permitido(req, origin)) {
    return NextResponse.json({ ok: false, erro: 'Origem não permitida' }, { status: 403, headers });
  }

  let dados: Record<string, unknown> = {};
  const tipo = req.headers.get('content-type') ?? '';
  try {
    if (tipo.includes('application/json')) {
      dados = await req.json();
    } else {
      const fd = await req.formData();
      fd.forEach((v: FormDataEntryValue, k: string) => {
        if (typeof v === 'string') dados[k] = v;
      });
    }
  } catch {
    return NextResponse.json({ ok: false, erro: 'Dados inválidos' }, { status: 400, headers });
  }

  // Campo "armadilha" contra robôs: se vier preenchido, finge sucesso e descarta.
  if (limpa(dados.website)) return NextResponse.json({ ok: true }, { headers });

  const nome = limpa(dados.nome, 120);
  const contato = limpa(dados.contato, 160);
  let email = limpa(dados.email, 160);
  let telefone = limpa(dados.telefone_whatsapp, 40);
  if (contato) {
    if (contato.includes('@')) email = email ?? contato;
    else telefone = telefone ?? contato;
  }
  const descricao = limpa(dados.descricao ?? dados.descricao_necessidade, 4000);

  if (!nome || (!email && !telefone)) {
    return NextResponse.json({ ok: false, erro: 'Informe nome e um contato (e-mail ou WhatsApp).' }, { status: 422, headers });
  }

  const tipoProjeto = TIPOS[(limpa(dados.tipo_projeto, 40) ?? '').toLowerCase()] ?? 'misto';

  const lead = {
    nome,
    email,
    telefone_whatsapp: telefone,
    empresa: limpa(dados.empresa, 120),
    tipo_projeto: tipoProjeto,
    faixa_orcamento: limpa(dados.faixa_orcamento, 60),
    prazo_desejado: limpa(dados.prazo_desejado, 60),
    descricao_necessidade: descricao,
    origem_pagina: limpa(req.headers.get('referer'), 300),
    status: 'novo',
  };

  const supabase = createAdminClient();
  const { data, error } = await supabase.from('leads_orcamento').insert(lead).select('id').single();
  if (error) {
    console.error('Erro ao gravar lead', error);
    return NextResponse.json({ ok: false, erro: 'Não foi possível registrar agora.' }, { status: 500, headers });
  }

  await notificar(supabase, { ...lead, id: data.id });

  // Envio de formulário sem JavaScript: volta para o site.
  const aceita = req.headers.get('accept') ?? '';
  const referer = req.headers.get('referer');
  if (!aceita.includes('application/json') && referer) {
    const volta = new URL(referer);
    volta.searchParams.set('enviado', '1');
    volta.hash = 'orcamento';
    return NextResponse.redirect(volta.toString(), 303);
  }

  return NextResponse.json({ ok: true, id: data.id }, { status: 201, headers });
}

async function notificar(
  supabase: ReturnType<typeof createAdminClient>,
  lead: Record<string, unknown> & { id: number; nome: string },
) {
  const { data } = await supabase.from('configuracoes_site').select('chave, valor').in('chave', ['notificar_email', 'notificar_webhook']);
  const cfg = Object.fromEntries((data ?? []).map((r: { chave: string; valor: string | null }) => [r.chave, r.valor]));
  const tarefas: Promise<unknown>[] = [];

  if (cfg.notificar_email !== 'false' && process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL_TO) {
    const linhas = Object.entries(lead)
      .filter(([, v]) => v)
      .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#475569">${k}</td><td>${escapeHtml(String(v))}</td></tr>`)
      .join('');
    tarefas.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.NOTIFY_EMAIL_FROM ?? 'TechSystems AI <onboarding@resend.dev>',
          to: process.env.NOTIFY_EMAIL_TO,
          subject: `Novo lead: ${lead.nome}`,
          html: `<h2>Novo pedido de orçamento</h2><table>${linhas}</table>`,
        }),
      }),
    );
  }

  if (cfg.notificar_webhook === 'true' && process.env.NOTIFY_WEBHOOK_URL) {
    tarefas.push(
      fetch(process.env.NOTIFY_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evento: 'novo_lead', lead }),
      }),
    );
  }

  // Falha de notificação não impede o lead de ser salvo.
  const resultados = await Promise.allSettled(tarefas);
  resultados.forEach((r) => r.status === 'rejected' && console.error('Falha ao notificar', r.reason));
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { asaas, AsaasErro, type AsaasCobranca } from '@/lib/asaas';

async function db() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login');
  return supabase;
}

const txt = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? '').trim();
  return v === '' ? null : v;
};
const voltar = (q: string): never => redirect('/admin/cobrancas?' + q);
const erro = (m: string): never => voltar('erro=' + encodeURIComponent(m));

type Db = Awaited<ReturnType<typeof db>>;

/** Grava (ou atualiza) as parcelas que o Asaas gerou para uma assinatura. */
async function salvarParcelas(supabase: Db, clienteId: number | null, lista: AsaasCobranca[]) {
  for (const p of lista) {
    const linha = {
      cliente_id: clienteId,
      tipo: 'parcela',
      asaas_id: p.id,
      assinatura_id: p.subscription ?? null,
      descricao: p.description ?? null,
      valor: p.value,
      forma: p.billingType,
      status: p.status,
      vencimento: p.dueDate,
      link: p.invoiceUrl ?? null,
      pago_em: p.paymentDate ?? p.clientPaymentDate ?? null,
      atualizado_em: new Date().toISOString(),
    };
    await supabase.from('cobrancas').upsert(linha, { onConflict: 'asaas_id' });
  }
}

export async function criarCobranca(fd: FormData) {
  const supabase = await db();
  const clienteId = Number(txt(fd, 'cliente_id'));
  const tipo = txt(fd, 'tipo') === 'assinatura' ? 'assinatura' : 'avulsa';
  const valor = Number(String(txt(fd, 'valor') ?? '').replace(/\./g, '').replace(',', '.'));
  const vencimento = txt(fd, 'vencimento');
  const forma = txt(fd, 'forma') ?? 'UNDEFINED';
  const descricao = txt(fd, 'descricao') ?? undefined;
  const meses = Number(txt(fd, 'meses') ?? 0) || undefined;
  const cpf = (txt(fd, 'cpf_cnpj') ?? '').replace(/\D/g, '');

  if (!clienteId) erro('Escolha o cliente.');
  if (!(valor > 0)) erro('Informe um valor maior que zero.');
  if (!vencimento) erro('Informe a data do (primeiro) vencimento.');
  if (cpf.length !== 11 && cpf.length !== 14) erro('Informe um CPF (11 números) ou CNPJ (14 números) válido.');

  const { data: cliente, error: e1 } = await supabase.from('clientes_projeto').select('*').eq('id', clienteId).single();
  if (e1 || !cliente) erro('Cliente não encontrado. Rode o supabase/asaas.sql se ainda não rodou.');

  let novoId = '';
  try {
    // 1) cliente no Asaas (cria na primeira cobrança)
    let customer = cliente.asaas_customer_id as string | null;
    const telefone = (cliente.telefone ?? '').replace(/\D/g, '') || null;
    if (!customer) {
      const c = await asaas.criarCliente({
        name: cliente.empresa ? `${cliente.nome_cliente} (${cliente.empresa})` : cliente.nome_cliente,
        cpfCnpj: cpf,
        email: cliente.email,
        mobilePhone: telefone,
        externalReference: `cliente-${cliente.id}`,
      });
      customer = c.id;
    } else if (cliente.cpf_cnpj !== cpf) {
      await asaas.atualizarCliente(customer, { cpfCnpj: cpf });
    }
    await supabase.from('clientes_projeto').update({ asaas_customer_id: customer, cpf_cnpj: cpf }).eq('id', clienteId);

    // 2) assinatura mensal ou cobrança avulsa
    if (tipo === 'assinatura') {
      const s = await asaas.criarAssinatura({
        customer, billingType: forma, value: valor, nextDueDate: vencimento!, cycle: 'MONTHLY',
        description: descricao, maxPayments: meses, externalReference: `cliente-${clienteId}`,
      });
      novoId = s.id;
      const { error } = await supabase.from('cobrancas').insert({
        cliente_id: clienteId, tipo: 'assinatura', asaas_id: s.id, descricao, valor, forma,
        status: s.status ?? 'ACTIVE', vencimento,
      });
      if (error) throw new AsaasErro('Assinatura criada no Asaas, mas não foi salva no painel: ' + error.message);
      const parcelas = await asaas.cobrancasDaAssinatura(s.id);
      await salvarParcelas(supabase, clienteId, parcelas.data ?? []);
    } else {
      const p = await asaas.criarCobranca({
        customer, billingType: forma, value: valor, dueDate: vencimento!, description: descricao,
        externalReference: `cliente-${clienteId}`,
      });
      novoId = p.id;
      const { error } = await supabase.from('cobrancas').insert({
        cliente_id: clienteId, tipo: 'avulsa', asaas_id: p.id, descricao, valor, forma,
        status: p.status, vencimento: p.dueDate, link: p.invoiceUrl ?? null,
      });
      if (error) throw new AsaasErro('Cobrança criada no Asaas, mas não foi salva no painel: ' + error.message);
    }
  } catch (e) {
    erro(e instanceof Error ? e.message : 'Erro ao falar com o Asaas.');
  }
  revalidatePath('/admin', 'layout');
  voltar('ok=' + encodeURIComponent(novoId));
}

export async function atualizarAssinatura(fd: FormData) {
  const supabase = await db();
  const asaasId = txt(fd, 'asaas_id');
  const clienteId = Number(txt(fd, 'cliente_id')) || null;
  if (!asaasId) voltar('');
  try {
    const parcelas = await asaas.cobrancasDaAssinatura(asaasId!);
    await salvarParcelas(supabase, clienteId, parcelas.data ?? []);
  } catch (e) {
    erro(e instanceof Error ? e.message : 'Erro ao falar com o Asaas.');
  }
  revalidatePath('/admin/cobrancas');
  voltar('atualizado=1');
}

export async function cancelar(fd: FormData) {
  const supabase = await db();
  const asaasId = txt(fd, 'asaas_id');
  const tipo = txt(fd, 'tipo');
  if (!asaasId) voltar('');
  try {
    if (tipo === 'assinatura') {
      await asaas.cancelarAssinatura(asaasId!);
      await supabase.from('cobrancas').update({ status: 'INACTIVE', atualizado_em: new Date().toISOString() }).eq('asaas_id', asaasId!);
      // parcelas em aberto também são canceladas pelo Asaas
      await supabase.from('cobrancas').update({ status: 'DELETED' }).eq('assinatura_id', asaasId!).in('status', ['PENDING', 'OVERDUE']);
    } else {
      await asaas.cancelarCobranca(asaasId!);
      await supabase.from('cobrancas').update({ status: 'DELETED', atualizado_em: new Date().toISOString() }).eq('asaas_id', asaasId!);
    }
  } catch (e) {
    erro(e instanceof Error ? e.message : 'Erro ao falar com o Asaas.');
  }
  revalidatePath('/admin', 'layout');
  voltar('cancelado=1');
}

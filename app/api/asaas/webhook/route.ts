import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Webhook do Asaas: mantém o status das cobranças atualizado no painel.
 * No Asaas: Integrações → Webhooks → URL https://www.techsystemsai.com.br/api/asaas/webhook,
 * com o mesmo token da variável ASAAS_WEBHOOK_TOKEN (vai no cabeçalho asaas-access-token).
 */
export const dynamic = 'force-dynamic';

type Pagamento = {
  id: string; subscription?: string | null; value: number; billingType: string; status: string;
  dueDate: string; invoiceUrl?: string; description?: string | null; paymentDate?: string | null; clientPaymentDate?: string | null;
};

export async function POST(req: NextRequest) {
  const esperado = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  if (!esperado || req.headers.get('asaas-access-token') !== esperado) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let corpo: { event?: string; payment?: Pagamento };
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ ok: true });
  }
  const p = corpo.payment;
  if (!p?.id) return NextResponse.json({ ok: true }); // eventos que não são de cobrança

  const supabase = createAdminClient();
  const agora = new Date().toISOString();
  const status = corpo.event === 'PAYMENT_DELETED' ? 'DELETED' : p.status;
  const comum = {
    valor: p.value, forma: p.billingType, status, vencimento: p.dueDate,
    link: p.invoiceUrl ?? null, pago_em: p.paymentDate ?? p.clientPaymentDate ?? null, atualizado_em: agora,
  };

  const { data: existe } = await supabase.from('cobrancas').select('id').eq('asaas_id', p.id).maybeSingle();
  if (existe) {
    await supabase.from('cobrancas').update(comum).eq('id', existe.id);
  } else if (p.subscription) {
    // nova parcela gerada por uma assinatura: herda o cliente da assinatura
    const { data: sub } = await supabase.from('cobrancas').select('cliente_id').eq('asaas_id', p.subscription).maybeSingle();
    await supabase.from('cobrancas').insert({
      ...comum, cliente_id: sub?.cliente_id ?? null, tipo: 'parcela', asaas_id: p.id,
      assinatura_id: p.subscription, descricao: p.description ?? null,
    });
  }
  return NextResponse.json({ ok: true });
}

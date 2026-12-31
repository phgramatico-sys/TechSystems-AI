/**
 * Cliente mínimo da API do Asaas (v3). Só roda no servidor: a chave nunca vai para o navegador.
 * Variáveis: ASAAS_API_KEY (obrigatória), ASAAS_AMBIENTE = "sandbox" | "producao" (padrão: producao
 * se a chave começar com $aact_prod_, senão sandbox), ASAAS_WEBHOOK_TOKEN (para o webhook).
 */

export function asaasConfigurado() {
  return Boolean(process.env.ASAAS_API_KEY?.trim());
}

export function asaasAmbiente(): 'sandbox' | 'producao' {
  const env = process.env.ASAAS_AMBIENTE?.trim().toLowerCase();
  if (env === 'sandbox' || env === 'producao') return env;
  return process.env.ASAAS_API_KEY?.trim().startsWith('$aact_prod_') ? 'producao' : 'sandbox';
}

function base() {
  return asaasAmbiente() === 'producao' ? 'https://api.asaas.com/v3' : 'https://api-sandbox.asaas.com/v3';
}

export class AsaasErro extends Error {}

async function req<T>(metodo: 'GET' | 'POST' | 'DELETE', caminho: string, corpo?: unknown): Promise<T> {
  const chave = process.env.ASAAS_API_KEY?.trim();
  if (!chave) throw new AsaasErro('Falta a variável ASAAS_API_KEY na Vercel.');
  const r = await fetch(base() + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', access_token: chave, 'User-Agent': 'techsystems-ai' },
    body: corpo ? JSON.stringify(corpo) : undefined,
    cache: 'no-store',
  });
  const txt = await r.text();
  const json = txt ? JSON.parse(txt) : {};
  if (!r.ok) {
    const msg = (json?.errors as { description?: string }[] | undefined)?.map((e) => e.description).join(' ') || `Erro ${r.status} no Asaas.`;
    throw new AsaasErro(msg);
  }
  return json as T;
}

export type AsaasCobranca = {
  id: string;
  subscription?: string | null;
  customer: string;
  value: number;
  billingType: string;
  status: string;
  dueDate: string;
  invoiceUrl?: string;
  description?: string | null;
  paymentDate?: string | null;
  clientPaymentDate?: string | null;
};

export const asaas = {
  criarCliente: (d: { name: string; cpfCnpj: string; email?: string | null; mobilePhone?: string | null; externalReference?: string }) =>
    req<{ id: string }>('POST', '/customers', d),
  atualizarCliente: (id: string, d: { name?: string; cpfCnpj?: string; email?: string | null; mobilePhone?: string | null }) =>
    req<{ id: string }>('POST', `/customers/${id}`, d),
  criarCobranca: (d: { customer: string; billingType: string; value: number; dueDate: string; description?: string; externalReference?: string }) =>
    req<AsaasCobranca>('POST', '/payments', d),
  criarAssinatura: (d: { customer: string; billingType: string; value: number; nextDueDate: string; cycle: 'MONTHLY'; description?: string; maxPayments?: number; externalReference?: string }) =>
    req<{ id: string; status: string }>('POST', '/subscriptions', d),
  cobrancasDaAssinatura: (id: string) => req<{ data: AsaasCobranca[] }>('GET', `/subscriptions/${id}/payments`),
  cancelarAssinatura: (id: string) => req<{ deleted: boolean }>('DELETE', `/subscriptions/${id}`),
  cancelarCobranca: (id: string) => req<{ deleted: boolean }>('DELETE', `/payments/${id}`),
};

/** Status do Asaas em português, para a tela. */
export const STATUS_COBRANCA: Record<string, { label: string; classe: string }> = {
  PENDING: { label: 'Aguardando', classe: 'pill-proposta_enviada' },
  RECEIVED: { label: 'Pago', classe: 'pill-ganho' },
  CONFIRMED: { label: 'Pago (cartão)', classe: 'pill-ganho' },
  RECEIVED_IN_CASH: { label: 'Pago em dinheiro', classe: 'pill-ganho' },
  OVERDUE: { label: 'Vencido', classe: 'pill-vencido' },
  REFUNDED: { label: 'Estornado', classe: 'pill-perdido' },
  REFUND_REQUESTED: { label: 'Estorno pedido', classe: 'pill-perdido' },
  CHARGEBACK_REQUESTED: { label: 'Contestação', classe: 'pill-vencido' },
  DELETED: { label: 'Cancelado', classe: 'pill-perdido' },
  ACTIVE: { label: 'Ativa', classe: 'pill-on' },
  INACTIVE: { label: 'Cancelada', classe: 'pill-perdido' },
  EXPIRED: { label: 'Encerrada', classe: 'pill-perdido' },
};

export const FORMAS = [
  { id: 'UNDEFINED', label: 'Cliente escolhe (Pix, boleto ou cartão)' },
  { id: 'PIX', label: 'Pix' },
  { id: 'BOLETO', label: 'Boleto (com Pix no QR Code)' },
  { id: 'CREDIT_CARD', label: 'Cartão de crédito' },
] as const;

export const PLANOS_PRESET = [
  { id: 'essencial', label: 'Site Essencial', mensal: 490, assinatura: 780, projeto: 3900 },
  { id: 'profissional', label: 'Site Profissional', mensal: 820, assinatura: 1350, projeto: 7150 },
  { id: 'empresarial', label: 'Sistema Empresarial', mensal: 1130, assinatura: 1890, projeto: 10300 },
  { id: 'premium', label: 'App Premium', mensal: 1520, assinatura: 2570, projeto: 14200 },
] as const;

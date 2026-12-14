export const LEAD_STATUS = [
  { id: 'novo', label: 'Novo' },
  { id: 'em_contato', label: 'Em contato' },
  { id: 'proposta_enviada', label: 'Proposta enviada' },
  { id: 'ganho', label: 'Ganho' },
  { id: 'perdido', label: 'Perdido' },
] as const;

export const PRIORIDADE = [
  { id: 'alta', label: 'Alta' },
  { id: 'media', label: 'Média' },
  { id: 'baixa', label: 'Baixa' },
] as const;

export const TIPO_INTERACAO = [
  { id: 'nota', label: 'Nota', icone: '📝' },
  { id: 'whatsapp', label: 'WhatsApp', icone: '💬' },
  { id: 'ligacao', label: 'Ligação', icone: '📞' },
  { id: 'email', label: 'E-mail', icone: '✉️' },
  { id: 'reuniao', label: 'Reunião', icone: '🤝' },
  { id: 'status', label: 'Mudança de etapa', icone: '🔀' },
] as const;

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
export function hojeISO() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export const TIPO_PROJETO = [
  { id: 'sistema', label: 'Sistema' },
  { id: 'site', label: 'Site / Web app' },
  { id: 'mobile', label: 'App mobile' },
  { id: 'ia', label: 'IA' },
  { id: 'misto', label: 'Misto' },
] as const;

export const CATEGORIA_SERVICO = [
  { id: 'sistema_web', label: 'Sistemas web' },
  { id: 'site_webapp', label: 'Sites & web apps' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'ia', label: 'IA' },
] as const;

export const ETAPAS = [
  { id: 'descoberta', label: 'Descoberta', progresso: 10 },
  { id: 'prototipo', label: 'Protótipo', progresso: 30 },
  { id: 'desenvolvimento', label: 'Desenvolvimento', progresso: 60 },
  { id: 'testes', label: 'Testes', progresso: 85 },
  { id: 'entregue', label: 'Entregue', progresso: 100 },
] as const;

/** Campos editáveis em Configurações do site (tabela configuracoes_site). */
export const CONFIG_GRUPOS: {
  id: string;
  titulo: string;
  campos: { chave: string; label: string; tipo?: 'texto' | 'longo' | 'bool'; dica?: string }[];
}[] = [
  {
    id: 'textos',
    titulo: 'Textos principais',
    campos: [
      { chave: 'hero_titulo', label: 'Título do hero', tipo: 'longo' },
      { chave: 'hero_subtitulo', label: 'Subtítulo', tipo: 'longo' },
      { chave: 'cta_texto', label: 'Texto do botão principal' },
    ],
  },
  {
    id: 'seo',
    titulo: 'SEO',
    campos: [
      { chave: 'seo_titulo', label: 'Título da página' },
      { chave: 'seo_descricao', label: 'Descrição', tipo: 'longo' },
      { chave: 'seo_imagem_url', label: 'URL da imagem de compartilhamento', dica: '1200 × 630' },
    ],
  },
  {
    id: 'contatos',
    titulo: 'Canais de contato',
    campos: [
      { chave: 'contato_email', label: 'E-mail' },
      { chave: 'contato_whatsapp', label: 'WhatsApp' },
      { chave: 'github_url', label: 'GitHub' },
      { chave: 'linkedin_url', label: 'LinkedIn' },
    ],
  },
  {
    id: 'integracoes',
    titulo: 'Integrações',
    campos: [
      { chave: 'notificar_email', label: 'Avisar novos leads por e-mail', tipo: 'bool', dica: 'Usa RESEND_API_KEY do .env' },
      { chave: 'notificar_webhook', label: 'Enviar novos leads para webhook', tipo: 'bool', dica: 'Usa NOTIFY_WEBHOOK_URL do .env' },
      { chave: 'analytics_id', label: 'ID do analytics', dica: 'Ex.: G-XXXXXXXXXX' },
    ],
  },
];

export function labelOf(list: readonly { id: string; label: string }[], id: string | null | undefined) {
  return list.find((x) => x.id === id)?.label ?? id ?? '—';
}

export function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function brl(value: number | null | undefined) {
  return (value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function dataHoraBR(value: string | null | undefined) {
  if (!value) return '—';
  return new Date(value).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function dataBR(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return d.toLocaleDateString('pt-BR');
}

export type Servico = {
  id: number;
  titulo: string;
  slug: string | null;
  categoria: string;
  resumo: string | null;
  descricao_detalhada: string | null;
  icone: string | null;
  ordem_exibicao: number;
  ativo: boolean;
};

export type ProjetoCase = {
  id: number;
  titulo: string;
  slug: string | null;
  segmento: string | null;
  tipo_solucao: string | null;
  problema: string | null;
  solucao: string | null;
  resultado_metrica: string | null;
  stack_json: string[];
  imagem_capa_url: string | null;
  galeria_json: string[];
  url_demo: string | null;
  url_repo: string | null;
  destaque_home: boolean;
  publicado: boolean;
  ordem_exibicao: number;
};

export type Lead = {
  id: number;
  nome: string;
  email: string | null;
  telefone_whatsapp: string | null;
  empresa: string | null;
  tipo_projeto: string;
  faixa_orcamento: string | null;
  prazo_desejado: string | null;
  descricao_necessidade: string | null;
  origem_pagina: string | null;
  status: string;
  valor_proposta: number | null;
  observacoes_internas: string | null;
  prioridade?: string | null; // CRM (supabase/crm.sql)
  proximo_contato?: string | null; // CRM (supabase/crm.sql)
  criado_em: string;
  atualizado_em: string;
};

export type Interacao = {
  id: number;
  lead_id: number;
  tipo: string;
  texto: string;
  criado_em: string;
};

export type Cliente = {
  id: number;
  lead_id: number | null;
  nome_cliente: string;
  empresa: string | null;
  email: string | null;
  telefone: string | null;
  ativo: boolean;
};

export type Entrega = {
  id: number;
  cliente_projeto_id: number;
  titulo_projeto: string;
  etapa_atual: string;
  url_homologacao: string | null;
  url_producao: string | null;
  data_inicio: string | null;
  data_previsao: string | null;
  notas_tecnicas: string | null;
  clientes_projeto?: { nome_cliente: string; empresa: string | null } | null;
};

export type Faq = { id: number; pergunta: string; resposta: string; ordem_exibicao: number; ativo: boolean };

export type StackItem = { id: number; categoria: string; nome: string; ordem_exibicao: number };

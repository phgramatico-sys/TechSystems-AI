'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Brand } from './Logo';
import { signOut } from '@/app/admin/actions';

export type MenuCounts = {
  followups?: number; // leads abertos com próximo contato hoje ou atrasado
  vencidas?: number; // cobranças vencidas no Asaas
  leads: Record<string, number>; // total, novo, em_contato, proposta_enviada, ganho, perdido
  etapas: Record<string, number>; // total, descoberta, prototipo, desenvolvimento, testes, entregue
  clientes: number;
  cases: { total: number; publicados: number; rascunhos: number; destaques: number };
  servicos: number;
  stack: number;
  faqs: number;
};

type Sub = { label: string; href: string; n?: number; add?: boolean };
type Item =
  | { tipo: 'item'; id: string; label: string; href: string }
  | { tipo: 'grupo'; id: string; label: string; badge?: number; subs: Sub[] };

const ICONES: Record<string, string> = {
  dash: 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z',
  leads: 'M4 4h16v12H5.2L4 17.2zM8 9h8M8 12h5',
  clientes: 'M9 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3 20c.6-3.3 3-5 6-5s5.4 1.7 6 5M17 11.5a2.5 2.5 0 1 0 0-5M16 14.2c2.4.2 4.3 1.8 5 4.8',
  cases: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 9h18M8 4v5',
  servicos: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  config: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12h2M3 12h2M12 3v2M12 19v2M17 7l1.4-1.4M5.6 18.4L7 17M17 17l1.4 1.4M5.6 5.6L7 7',
  cobrancas: 'M3 7h18v10H3zM3 11h18M7 15h3',
  site: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  sair: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4',
};

function Icone({ id }: { id: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONES[id]} />
    </svg>
  );
}

function menu(c: MenuCounts): { rotulo: string; itens: Item[] }[] {
  return [
    { rotulo: 'Visão geral', itens: [{ tipo: 'item', id: 'dash', label: 'Dashboard', href: '/admin' }] },
    {
      rotulo: 'Comercial',
      itens: [
        {
          tipo: 'grupo', id: 'leads', label: 'Leads', badge: c.leads.novo,
          subs: [
            { label: 'Funil (CRM)', href: '/admin/crm' },
            { label: 'Contatar hoje', href: '/admin/crm?filtro=hoje', n: c.followups },
            { label: 'Todos', href: '/admin/leads', n: c.leads.total },
            { label: 'Novos', href: '/admin/leads?status=novo', n: c.leads.novo },
            { label: 'Em contato', href: '/admin/leads?status=em_contato', n: c.leads.em_contato },
            { label: 'Proposta enviada', href: '/admin/leads?status=proposta_enviada', n: c.leads.proposta_enviada },
            { label: 'Ganhos', href: '/admin/leads?status=ganho', n: c.leads.ganho },
            { label: 'Perdidos', href: '/admin/leads?status=perdido', n: c.leads.perdido },
          ],
        },
        {
          tipo: 'grupo', id: 'clientes', label: 'Clientes & projetos',
          subs: [
            { label: 'Projetos ativos', href: '/admin/clientes', n: c.etapas.total - (c.etapas.entregue ?? 0) },
            { label: 'Descoberta', href: '/admin/clientes?etapa=descoberta', n: c.etapas.descoberta },
            { label: 'Protótipo', href: '/admin/clientes?etapa=prototipo', n: c.etapas.prototipo },
            { label: 'Desenvolvimento', href: '/admin/clientes?etapa=desenvolvimento', n: c.etapas.desenvolvimento },
            { label: 'Testes', href: '/admin/clientes?etapa=testes', n: c.etapas.testes },
            { label: 'Entregues', href: '/admin/clientes?etapa=entregue', n: c.etapas.entregue },
            { label: 'Lista de clientes', href: '/admin/clientes#lista', n: c.clientes },
            { label: '+ Novo cliente', href: '/admin/clientes#novo', add: true },
          ],
        },
        {
          tipo: 'grupo', id: 'cobrancas', label: 'Cobranças', badge: c.vencidas,
          subs: [
            { label: 'Visão geral', href: '/admin/cobrancas' },
            { label: '+ Nova cobrança', href: '/admin/cobrancas#nova', add: true },
          ],
        },
      ],
    },
    {
      rotulo: 'Site & portfólio',
      itens: [
        {
          tipo: 'grupo', id: 'cases', label: 'Projetos & cases',
          subs: [
            { label: 'Todos os cases', href: '/admin/cases', n: c.cases.total },
            { label: 'Publicados', href: '/admin/cases?filtro=publicados', n: c.cases.publicados },
            { label: 'Rascunhos', href: '/admin/cases?filtro=rascunhos', n: c.cases.rascunhos },
            { label: 'Destaques da home', href: '/admin/cases?filtro=destaques', n: c.cases.destaques },
            { label: '+ Novo case', href: '/admin/cases/novo', add: true },
          ],
        },
        {
          tipo: 'grupo', id: 'servicos', label: 'Serviços & conteúdo',
          subs: [
            { label: 'Serviços', href: '/admin/servicos?aba=servicos', n: c.servicos },
            { label: 'Stack & tecnologias', href: '/admin/servicos?aba=stack', n: c.stack },
            { label: 'Perguntas frequentes', href: '/admin/servicos?aba=faq', n: c.faqs },
          ],
        },
      ],
    },
    {
      rotulo: 'Configurações',
      itens: [
        {
          tipo: 'grupo', id: 'config', label: 'Configurações do site',
          subs: [
            { label: 'Textos principais', href: '/admin/config#textos' },
            { label: 'SEO', href: '/admin/config#seo' },
            { label: 'Canais de contato', href: '/admin/config#contatos' },
            { label: 'Integrações', href: '/admin/config#integracoes' },
            { label: 'Usuário de acesso', href: '/admin/config#usuario' },
            { label: 'Trocar senha', href: '/admin/config#senha' },
          ],
        },
      ],
    },
  ];
}

/** O link combina com a página atual? Compara o caminho e os parâmetros do link. */
function combina(href: string, path: string, params: URLSearchParams) {
  if (href.includes('#')) return false;
  const url = new URL(href, 'http://x');
  if (url.pathname !== path) return false;
  const filtros = ['status', 'etapa', 'filtro', 'aba'];
  return filtros.every((k) => (url.searchParams.get(k) ?? '') === (params.get(k) ?? (k === 'aba' && path === '/admin/servicos' ? 'servicos' : '')));
}

export default function Sidebar({ counts, email }: { counts: MenuCounts; email?: string | null }) {
  const path = usePathname();
  const params = useSearchParams();
  const grupos = menu(counts);
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const [mobile, setMobile] = useState(false);
  const [busca, setBusca] = useState('');

  // grupo da página atual: aberto e destacado
  const grupoAtual = grupos
    .flatMap((g) => g.itens)
    .find((it) => it.tipo === 'grupo' && it.subs.some((s) => s.href.split(/[?#]/)[0] === path || path.startsWith(s.href.split(/[?#]/)[0] + '/')))?.id;

  useEffect(() => {
    if (grupoAtual) setAbertos((a) => ({ ...a, [grupoAtual]: true }));
    setMobile(false);
  }, [grupoAtual, path, params]);

  const q = busca.trim().toLowerCase();

  return (
    <aside className={`sidebar${mobile ? ' open' : ''}`}>
      <div className="sidebar-top">
        <Link href="/admin" className="brand" aria-label="TechSystems AI admin — Dashboard">
          <Brand />
        </Link>
        <button className="side-toggle" type="button" aria-expanded={mobile} onClick={() => setMobile(!mobile)}>
          Menu
        </button>
      </div>

      <div className="side-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <label className="sr-only" htmlFor="busca-menu">
          Buscar no menu
        </label>
        <input id="busca-menu" type="search" placeholder="Buscar no menu…" value={busca} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusca(e.target.value)} autoComplete="off" />
      </div>

      <nav className="side-nav" aria-label="Menu do painel">
        {grupos.map((g) => {
          const visiveis = g.itens.filter(
            (it) => !q || it.label.toLowerCase().includes(q) || (it.tipo === 'grupo' && it.subs.some((s) => s.label.toLowerCase().includes(q))),
          );
          if (visiveis.length === 0) return null;
          return (
            <div key={g.rotulo} style={{ display: 'contents' }}>
              <p className="nav-label">{g.rotulo}</p>
              {visiveis.map((it) => {
                if (it.tipo === 'item') {
                  return (
                    <Link key={it.id} href={it.href} className="nav-item" aria-current={path === it.href ? 'page' : undefined}>
                      <Icone id={it.id} />
                      {it.label}
                    </Link>
                  );
                }
                const aberto = !!q || !!abertos[it.id];
                const subs = q && !it.label.toLowerCase().includes(q) ? it.subs.filter((s) => s.label.toLowerCase().includes(q)) : it.subs;
                return (
                  <div key={it.id} className={`nav-group${aberto ? ' open' : ''}`}>
                    <button
                      type="button"
                      className={`nav-item nav-toggle${grupoAtual === it.id ? ' has-active' : ''}`}
                      aria-expanded={aberto}
                      aria-controls={`g-${it.id}`}
                      onClick={() => setAbertos((a) => ({ ...a, [it.id]: !a[it.id] }))}
                    >
                      <Icone id={it.id} />
                      {it.label}
                      {!!it.badge && <span className="count">{it.badge}</span>}
                      <svg className="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </button>
                    <div className="sub" id={`g-${it.id}`}>
                      {subs.map((s) => (
                        <Link key={s.href} href={s.href} className={s.add ? 'add' : undefined} aria-current={combina(s.href, path, params) ? 'page' : undefined}>
                          {s.label}
                          {s.n !== undefined && <span className="n">{s.n}</span>}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <a className="nav-item" href={process.env.NEXT_PUBLIC_SITE_URL || '/'} target="_blank" rel="noopener noreferrer">
          <Icone id="site" />
          Ver o site ↗
        </a>
        {email && (
          <div className="me">
            <i aria-hidden="true" />
            <span>{email}</span>
          </div>
        )}
        <form action={signOut}>
          <button className="nav-item" type="submit">
            <Icone id="sair" />
            Sair
          </button>
        </form>
      </div>
    </aside>
  );
}

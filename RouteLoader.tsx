'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import LogoLoader from './LogoLoader';

const DURACAO_MINIMA = 900; // ms em que a animação fica na tela
const LIMITE = 6000; // segurança: nunca prende a tela

/**
 * Mostra a logo animada ao abrir o painel e sempre que um link ou botão de acesso
 * leva para outra tela. Some quando a nova tela termina de abrir.
 */
export default function RouteLoader() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [visivel, setVisivel] = useState(true);
  const [ciclo, setCiclo] = useState(0);
  const inicio = useRef(Date.now());

  // a tela nova abriu: espera completar a animação e esconde
  useEffect(() => {
    const espera = Math.max(0, DURACAO_MINIMA - (Date.now() - inicio.current));
    const t = setTimeout(() => setVisivel(false), espera);
    return () => clearTimeout(t);
  }, [pathname, search]);

  // segurança
  useEffect(() => {
    if (!visivel) return;
    const t = setTimeout(() => setVisivel(false), LIMITE);
    return () => clearTimeout(t);
  }, [visivel, ciclo]);

  // cliques em links internos (captura: roda antes do <Link> do Next)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download') || !a.href) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      inicio.current = Date.now();
      setCiclo((c) => c + 1);
      setVisivel(true);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return <LogoLoader key={ciclo} hidden={!visivel} />;
}

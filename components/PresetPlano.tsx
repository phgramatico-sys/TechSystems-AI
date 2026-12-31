'use client';

type Plano = { id: string; label: string; mensal: number; assinatura: number; projeto: number };

/** Atalhos: preenche tipo, valor, descrição e meses com os valores dos planos do site. */
export default function PresetPlano({ planos }: { planos: Plano[] }) {
  const set = (id: string, v: string) => {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
    if (el) el.value = v;
  };
  const aplicar = (p: Plano, modo: 'assinatura' | 'mensal' | 'entrada') => {
    if (modo === 'assinatura') {
      set('cob-tipo', 'assinatura'); set('cob-valor', p.assinatura.toFixed(2).replace('.', ','));
      set('cob-desc', `Assinatura ${p.label} (12 meses)`); set('cob-meses', '12');
    } else if (modo === 'mensal') {
      set('cob-tipo', 'assinatura'); set('cob-valor', p.mensal.toFixed(2).replace('.', ','));
      set('cob-desc', `Manutenção e hospedagem · ${p.label}`); set('cob-meses', '');
    } else {
      set('cob-tipo', 'avulsa'); set('cob-valor', (p.projeto * 0.4).toFixed(2).replace('.', ','));
      set('cob-desc', `Entrada (40%) · ${p.label}`); set('cob-meses', '');
    }
  };
  return (
    <details className="preset">
      <summary>Preencher com um plano do site</summary>
      <div className="preset-grid">
        {planos.map((p) => (
          <div key={p.id} className="preset-item">
            <b>{p.label}</b>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => aplicar(p, 'assinatura')}>Assinatura R$ {p.assinatura}/mês</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => aplicar(p, 'entrada')}>Entrada R$ {(p.projeto * 0.4).toLocaleString('pt-BR')}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => aplicar(p, 'mensal')}>Manutenção R$ {p.mensal}/mês</button>
          </div>
        ))}
      </div>
    </details>
  );
}

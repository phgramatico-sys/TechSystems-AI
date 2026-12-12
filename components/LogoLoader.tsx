import { LogoMark } from './Logo';

/** Animação da logo: o quadrado entra, o "N" se desenha e o ponto aparece. */
export default function LogoLoader({ inline = false, hidden = false }: { inline?: boolean; hidden?: boolean }) {
  return (
    <div
      className={`loader run${inline ? ' inline' : ''}${hidden ? ' hide' : ''}`}
      role="status"
      aria-live="polite"
      aria-hidden={hidden}
    >
      <LogoMark size={inline ? 64 : 84} />
      <div className="ld-word">
        TechSystems <span>AI</span>
        <small>admin</small>
      </div>
      <div className="ld-bar">
        <i />
      </div>
      <span className="sr-only">Carregando…</span>
    </div>
  );
}

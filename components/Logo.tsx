/** Logo da TechSystems AI: hexágono em camadas com um "T" fino e três nós de conexão (linhas finas). */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path className="lg-hex" d="M24 3.5 41.8 13.75v20.5L24 44.5 6.2 34.25v-20.5Z" fill="#2563EB" fillOpacity=".06" stroke="#2563EB" strokeWidth="2" strokeLinejoin="round" />
      <path className="lg-hex2" d="M24 9.5 36.6 16.75v14.5L24 38.5 11.4 31.25v-14.5Z" stroke="#2563EB" strokeOpacity=".35" strokeWidth="1" strokeLinejoin="round" />
      <path className="lg-n" d="M14.5 17.5h19M24 17.5v16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle className="lg-dot" cx="14.5" cy="17.5" r="2.6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle className="lg-dot" cx="33.5" cy="17.5" r="2.6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle className="lg-dot" cx="24" cy="33.5" r="2.6" fill="#38BDF8" stroke="#2563EB" strokeWidth="1.8" />
    </svg>
  );
}

/** Logo completa (símbolo + nome) usada no menu lateral e no login. */
export function Brand({ size = 30, admin = true }: { size?: number; admin?: boolean }) {
  return (
    <>
      <LogoMark size={size} />
      <b>
        TechSystems <span>AI</span>
      </b>
      {admin && <small>admin</small>}
    </>
  );
}

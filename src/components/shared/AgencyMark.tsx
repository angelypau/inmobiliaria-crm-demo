/** Marca de la inmobiliaria: casa estilizada en un círculo — misma identidad
 * repetida por toda la app en vez de depender de un icono genérico suelto. */
export function AgencyMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center rounded-full bg-primary shrink-0 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" aria-hidden>
        <path
          d="M4 11 L12 4 L20 11"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M6 10.5 V19 H18 V10.5"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </span>
  );
}

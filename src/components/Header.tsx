import { FileText, RotateCcw } from 'lucide-react';

export function Header({ onReset }: { onReset: () => void }) {
  return (
    <header className="site-header">
      <a className="brand" href="#calculadora" aria-label="DECOKASA, ir a la calculadora">
        <img src="/brand/decokasa-logo.png" alt="" width="989" height="710" />
      </a>
      <span className="header-label">Cotizador de revestimientos</span>
      <div className="header-actions">
        <a className="icon-button" href="/documentos/Manual_Tecnico_Comercial_DECOKASA.pdf" target="_blank" rel="noreferrer" aria-label="Consultar manual técnico">
          <FileText size={18} />
        </a>
        <button className="button-quiet" onClick={onReset}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>Nuevo cálculo</span>
        </button>
      </div>
    </header>
  );
}

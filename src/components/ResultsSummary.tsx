import { Check, Download, FolderOpen, MessageCircle, Printer, ShoppingBag } from 'lucide-react';
import type { CalculationResult, Product, QuoteLine } from '../types/calculator';
import { formatPhone, whatsappUrl, type Advisor } from '../data/advisors';
import { formatCurrency, formatNumber, quoteMessage, quoteTotals, unitLabel } from '../utils/calculator';
import { SectionHeading } from './SectionHeading';
import { MaterialThumbnail } from './MaterialThumbnail';

interface Props {
  product: Product;
  result: CalculationResult;
  lines: QuoteLine[];
  advisor: Advisor;
  budgetCount: number;
  added: boolean;
  onAdd: () => void;
  onPrint: () => void;
  onExport: () => void;
  onBudget: () => void;
}

export function ResultsSummary({ product, result, lines, advisor, budgetCount, added, onAdd, onPrint, onExport, onBudget }: Props) {
  const total = quoteTotals(lines);
  const extras = lines.filter(line => line.kind === 'extra');
  const firstName = advisor.name.split(' ')[0]!;
  return (
    <aside className="results-sidebar" id="cotizacion" aria-label="Resumen de cotización" tabIndex={-1}>
      <SectionHeading number="5" title="Cotización" id="quote-title" detail={<span>USD</span>} />
      <div className="estimate-header">
        <p className="estimate-label">Total precio almacén</p>
        <strong className="estimate-total">{result.isValid ? formatCurrency(total.amount) : '—'}</strong>
        {result.isValid && total.pendingPriceCount > 0 && (
          <p className="quote-status"><span className="status-dot" />
            {total.pendingPriceCount === 1 ? '1 artículo' : `${total.pendingPriceCount} artículos`} con precio por consultar
          </p>
        )}
      </div>
      <div className="estimate-body">
        {result.isValid ? (
          <>
            <div className="main-material-result">
              <MaterialThumbnail family={product.family} />
              <div>
                <h3>{product.name}</h3>
                <span className="material-unit-price">{product.measureLabel} · {formatCurrency(product.priceUSD)} / {product.saleUnit}</span>
              </div>
              <div className="material-quantity">
                <strong>{result.unitsToBuy}</strong>
                <span>{unitLabel(product.saleUnit, result.unitsToBuy)}</span>
              </div>
            </div>
            <dl className="coverage-grid">
              <div><dt>Área neta</dt><dd>{formatNumber(result.netAreaM2)} <span>m²</span></dd></div>
              <div><dt>Cobertura comprada</dt><dd>{formatNumber(result.purchasedCoverageM2)} <span>m²</span></dd></div>
            </dl>
            <dl className="waste-breakdown">
              <div><dt>Desperdicio · 10%</dt><dd>+{formatNumber(result.wasteAreaM2)} m²</dd></div>
              <div><dt>Excedente por redondeo</dt><dd>+{formatNumber(result.roundingExcessM2)} m²</dd></div>
              {result.cutExcessM2 > 0 && <div><dt>Recortes del despiece</dt><dd>+{formatNumber(result.cutExcessM2)} m²</dd></div>}
            </dl>
            {extras.length > 0 && (
              <div className="summary-extras">
                <h3>Venta adicional</h3>
                {extras.map(line => (
                  <div key={line.id}>
                    <span>{line.name}<small>{line.quantity} {unitLabel(line.unit, line.quantity)}</small></span>
                    <b className={line.subtotalUSD === null ? 'pending-text' : ''}>{line.subtotalUSD === null ? 'Consultar' : formatCurrency(line.subtotalUSD)}</b>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="empty-summary">
            <h3>Revisa las medidas</h3>
            <p>Usa valores mayores a cero. Las aberturas deben ocupar menos que la superficie.</p>
          </div>
        )}
        <div className="summary-actions">
          <button className={`button-primary full-width ${added ? 'just-added' : ''}`} disabled={!result.isValid} onClick={onAdd}>
            {added ? <Check size={17} aria-hidden="true" /> : <ShoppingBag size={17} aria-hidden="true" />}
            {added ? 'Añadido al presupuesto' : 'Añadir al presupuesto'}
          </button>
          <button className="button-secondary full-width" disabled={!result.isValid} onClick={onPrint}>
            <Printer size={16} aria-hidden="true" /> Imprimir o guardar PDF
          </button>
          <div className="summary-secondary-actions">
            <button className="text-button" disabled={!result.isValid} onClick={onExport}><Download size={15} aria-hidden="true" /> CSV</button>
            <button className="text-button" onClick={onBudget}><FolderOpen size={15} aria-hidden="true" /> Guardados <span className="count-badge">{budgetCount}</span></button>
          </div>
        </div>
        <div className="summary-advisor">
          <span className="advisor-avatar" aria-hidden="true">{advisor.initials}</span>
          <div>
            <small>Tu asesor</small>
            <strong>{advisor.name}</strong>
            <span>{formatPhone(advisor.phone)}</span>
          </div>
          <a
            className="icon-button advisor-whatsapp"
            href={whatsappUrl(advisor, quoteMessage(lines, firstName))}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Escribir a ${advisor.name} por WhatsApp`}
          >
            <MessageCircle size={19} aria-hidden="true" />
          </a>
        </div>
        <p className="estimate-footnote">Precios de almacén referenciales. Confirma stock y precio vigente con tu asesor.</p>
      </div>
    </aside>
  );
}

import type { QuoteLine } from '../types/calculator';
import { formatCurrency, quoteTotals, unitLabel } from '../utils/calculator';

export function QuoteTable({ lines }: { lines: QuoteLine[] }) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Partidas de la cotización">
      <table className="quote-table">
        <thead>
          <tr>
            <th scope="col">Material</th>
            <th scope="col">Cantidad</th>
            <th scope="col">Precio almacén</th>
            <th scope="col">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(line => (
            <tr key={line.id}>
              <th scope="row">
                <strong>{line.name}</strong>
                {line.measure && <small>Medida: {line.measure}</small>}
                <small>{line.kind === 'main' ? 'Material principal · 10% de desperdicio incluido' : 'Venta adicional'}</small>
              </th>
              <td>{line.quantity}<small>{unitLabel(line.unit, line.quantity)}</small></td>
              <td>{line.unitPriceUSD === null ? <span className="pending-text">Consultar</span> : formatCurrency(line.unitPriceUSD)}</td>
              <td>{line.subtotalUSD === null ? <span className="pending-text">Consultar con tu asesor</span> : formatCurrency(line.subtotalUSD)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function QuoteTotals({ lines }: { lines: QuoteLine[] }) {
  const total = quoteTotals(lines);
  return (
    <div className="quote-totals">
      <div>
        <span>Total precio almacén · USD</span>
        <strong>{total.hasPrices ? formatCurrency(total.amount) : '—'}</strong>
      </div>
      {total.pendingPriceCount > 0 && (
        <p className="pending-text">
          {total.pendingPriceCount === 1 ? '1 artículo' : `${total.pendingPriceCount} artículos`} con precio por consultar con tu asesor.
        </p>
      )}
      <p>Precios de almacén referenciales. Confirma stock y precio vigente con tu asesor. No incluye flete ni instalación.</p>
    </div>
  );
}

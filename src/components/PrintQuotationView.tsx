import type { BudgetItem, QuoteLine } from '../types/calculator';
import { formatPhone, type Advisor } from '../data/advisors';
import { formatNumber, unitLabel } from '../utils/calculator';
import { QuoteTable, QuoteTotals } from './QuoteTable';

/** Hoja impresa con el membrete corporativo DECOKASA. */
export function PrintQuotationView({ items, lines, scope, advisor }: { items: BudgetItem[]; lines: QuoteLine[]; scope: 'current' | 'budget'; advisor: Advisor }) {
  return (
    <div className="print-sheet">
      <header className="print-heading">
        <div className="print-logo"><img src="/brand/decokasa-logo-blanco.png" alt="DECOKASA" /></div>
        <div>
          <h1>{scope === 'current' ? 'Cotización de materiales' : 'Presupuesto consolidado'}</h1>
          <p>{new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </header>

      {items.map(item => (
        <section className="print-project" key={item.id}>
          <h2>{item.product.name} · {item.product.measureLabel}</h2>
          <p>
            {item.result.unitsToBuy} {unitLabel(item.product.saleUnit, item.result.unitsToBuy)} · Área neta: {formatNumber(item.result.netAreaM2)} m² · Cobertura comprada: {formatNumber(item.result.purchasedCoverageM2)} m²
          </p>
          <p>
            10% de desperdicio incluido: {formatNumber(item.result.wasteAreaM2)} m² · Excedente por redondeo: {formatNumber(item.result.roundingExcessM2)} m²
            {item.result.cutExcessM2 > 0 && ` · Recortes del despiece: ${formatNumber(item.result.cutExcessM2)} m²`}
          </p>
          {item.result.installation.length > 0 && (
            <p>
              Instalación aproximada: {item.result.installation.map(i => `${i.alternative ? 'o ' : ''}${i.quantity} ${i.label}`).join(' · ')} ({item.product.installationQuantity})
            </p>
          )}
          <table>
            <thead><tr><th scope="col">Superficie</th><th scope="col">Medidas o área bruta</th><th scope="col">Aberturas</th></tr></thead>
            <tbody>
              {item.input.surfaces.map(s => (
                <tr key={s.id}>
                  <th scope="row">{s.name}</th>
                  <td>{s.measurementMode === 'area' ? `${formatNumber(s.areaM2!)} m²` : `${formatNumber(s.widthM)} × ${formatNumber(s.heightM)} m`}</td>
                  <td>{formatNumber(s.openings.reduce((n, o) => n + o.widthM * o.heightM * o.quantity, 0))} m²</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}

      <h2>Partidas de la cotización</h2>
      <QuoteTable lines={lines} />
      <QuoteTotals lines={lines} />

      <div className="print-advisor">
        <strong>Tu asesor DECOKASA: {advisor.name}</strong>
        <span>WhatsApp y teléfono: {formatPhone(advisor.phone)}</span>
        <span>Accede a descuentos adicionales comunicándote con tu asesor.</span>
      </div>

      <footer className="print-footer">
        <div><strong>Quito</strong><span>Luis Mosquera Narváez y 10 de Agosto</span></div>
        <div><strong>Guayaquil</strong><span>Av. Quito y Luque, esquina</span></div>
        <div><strong>Más sucursales</strong><span>Ibarra, Ambato, Riobamba, Cuenca, Machala y Santo Domingo</span></div>
        <div><strong>Celular</strong><span>0990296957</span><span>www.decokasaecuador.com</span></div>
      </footer>
      <p className="print-disclaimer">
        Estimación referencial. Confirma medidas, cortes, compatibilidad, stock y precio vigente antes de comprar. No incluye flete ni instalación.
      </p>
    </div>
  );
}

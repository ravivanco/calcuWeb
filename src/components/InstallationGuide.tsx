import { Lightbulb, Package, TriangleAlert, Wrench } from 'lucide-react';
import type { CalculationResult, Product } from '../types/calculator';
import { unitLabel } from '../utils/calculator';
import { SectionHeading } from './SectionHeading';

export const RECOMMENDATION_NOTE = 'Los complementos y combinaciones indicados son recomendaciones opcionales para facilitar la instalación y lograr diferentes acabados decorativos. La cantidad y selección de materiales dependerá de las características del espacio, el diseño elegido y el método de instalación. Los complementos no están incluidos en el producto, salvo que se indique expresamente.';

/** «Gorillax» es nombre propio; el resto se escribe en minúscula dentro de la frase. */
const itemLabel = (label: string) => (label === 'Gorillax' ? label : label.toLowerCase());

export function InstallationGuide({ product, result }: { product: Product; result: CalculationResult }) {
  const unavailable = /no disponible/i.test(product.installation);
  const noMaterial = /no requiere|autoadhesiv/i.test(product.installation) || product.installationQuantity === 'No requiere';
  const hasRecommendations = product.complements.length > 0 || product.combinations.length > 0;
  return (
    <section className="workspace-section installation-guide" id="instalacion" aria-labelledby="installation-title">
      <SectionHeading number="3" title="Instalación" id="installation-title" />

      <div className={`install-method ${unavailable ? 'pending' : ''}`}>
        <span className="installation-icon" aria-hidden="true">
          {unavailable ? <TriangleAlert size={20} /> : noMaterial ? <Package size={20} /> : <Wrench size={20} />}
        </span>
        <div>
          <h3>{product.installation}</h3>
          <p>
            Cantidad aproximada: <strong>{product.installationQuantity === '—' ? 'según instalación' : product.installationQuantity}</strong>
          </p>
        </div>
      </div>

      {result.isValid && result.installation.length > 0 && (
        <div className="install-estimate">
          <p className="install-estimate-label">
            Para tus {result.basePieces} {unitLabel(product.saleUnit, result.basePieces)} necesitarás aprox.:
          </p>
          <ul>
            {result.installation.map(item => (
              <li key={item.label} className={item.alternative ? 'is-alternative' : ''}>
                {item.alternative && <span className="install-or">o</span>}
                <strong>{item.quantity}</strong> {itemLabel(item.label)}
              </li>
            ))}
          </ul>
          <p className="install-footnote">Cantidades referenciales; pueden variar según la superficie y las condiciones de instalación.</p>
        </div>
      )}

      {hasRecommendations && (
        <div className="recommendations">
          <div className="recommendations-heading">
            <Lightbulb size={15} aria-hidden="true" />
            <h3>Recomendaciones para tu instalación</h3>
          </div>
          {product.complements.length > 0 && (
            <div className="recommendation-group">
              <span>Complementos</span>
              <ul>{product.complements.map(item => <li key={item}>{item}</li>)}</ul>
            </div>
          )}
          {product.combinations.length > 0 && (
            <div className="recommendation-group">
              <span>Combina con</span>
              <ul>{product.combinations.map(item => <li key={item}>{item}</li>)}</ul>
            </div>
          )}
          <p className="recommendation-note">{RECOMMENDATION_NOTE}</p>
        </div>
      )}

      {product.technicalNotes.length > 0 && (
        <details className="installation-details">
          <summary>Notas técnicas del material</summary>
          <p>{product.installation} · {product.environment}</p>
          {product.technicalNotes.map(note => <p key={note}>{note}</p>)}
        </details>
      )}
    </section>
  );
}

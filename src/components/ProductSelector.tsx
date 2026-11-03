import { Check, Image, Sun, House } from 'lucide-react';
import { PRODUCTS, getProduct } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { formatCurrency, formatNumber } from '../utils/calculator';
import { MaterialThumbnail } from './MaterialThumbnail';
import { SectionHeading } from './SectionHeading';

export function ProductSelector({ selectedProductId, onSelectProduct }: { selectedProductId: string; onSelectProduct: (id: string) => void }) {
  const product = getProduct(selectedProductId);
  const options = PRODUCTS.filter(p => p.family === product.family);
  const sameMeasure = options.filter(p => p.measureLabel === product.measureLabel).length > 1;
  return (
    <section className="workspace-section material-section" id="materiales" aria-labelledby="materials-title">
      <SectionHeading number="1" title="Material" id="materials-title" detail={<><Image size={13} aria-hidden="true" /> Imágenes ilustrativas</>} />
      <div className="family-grid" role="group" aria-label="Familia de material">
        {CATEGORIES.map(category => (
          <button
            key={category.id}
            aria-label={category.name}
            className={`family-button ${product.family === category.id ? 'selected' : ''}`}
            onClick={() => onSelectProduct(PRODUCTS.find(p => p.family === category.id)!.id)}
            aria-pressed={product.family === category.id}
          >
            <MaterialThumbnail family={category.id} />
            <span>{category.name}</span>
            {product.family === category.id && <Check className="family-check" size={13} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="presentation-label">
        Presentación
        <span>{options.length} {options.length === 1 ? 'opción' : 'opciones'}{sameMeasure && ' · misma medida, distinto acabado y precio'}</span>
      </div>
      <div className="presentation-grid" role="group" aria-label="Presentación de material">
        {options.map(p => (
          <button
            className={`product-card ${p.id === product.id ? 'selected' : ''}`}
            aria-pressed={p.id === product.id}
            aria-label={`Seleccionar ${p.name}, ${formatCurrency(p.priceUSD)} por ${p.saleUnit}`}
            key={p.id}
            onClick={() => onSelectProduct(p.id)}
          >
            <MaterialThumbnail family={p.family} />
            <span className="product-info">
              <strong>{p.name}</strong>
              <span>{p.measureLabel}</span>
              <span>
                {formatNumber(p.publishedCoverageM2)} m² · {p.environment === 'Exterior' ? <Sun size={11} aria-hidden="true" /> : <House size={11} aria-hidden="true" />} {p.environment}
              </span>
              <span className="product-price">{formatCurrency(p.priceUSD)} <small>/ {p.saleUnit}</small></span>
            </span>
            <span className="product-check" aria-hidden="true">{p.id === product.id && <Check size={13} />}</span>
          </button>
        ))}
      </div>
      <div className="material-price">
        <span>
          Venta por {product.saleUnit}
          <small>{product.measureLabel} · cobertura de cálculo {formatNumber(product.coverageM2, 4)} m²</small>
        </span>
        <span className="store-price">
          <small>Precio almacén</small>
          <strong>{formatCurrency(product.priceUSD)}</strong>
          <small>por {product.saleUnit}</small>
        </span>
      </div>
    </section>
  );
}

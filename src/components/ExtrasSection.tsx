import { PackagePlus } from 'lucide-react';
import type { CalculationResult, Product, ProjectInput } from '../types/calculator';
import { getExtra } from '../data/extras';
import { ceilQuantity, formatCurrency, parseUserNumber, ruleQuantity, unitLabel } from '../utils/calculator';
import { NumericInput } from './NumericInput';
import { SectionHeading } from './SectionHeading';

export function ExtrasSection({ product, input, result, onChangeInput }: { product: Product; input: ProjectInput; result: CalculationResult; onChangeInput: (input: ProjectInput) => void }) {
  const selection = input.extraSelection;
  const sectionErrors = result.errors.filter(error => !input.surfaces.some(surface => error.startsWith(`${surface.name}:`)));
  return (
    <section className="workspace-section extras-section" id="adicionales" aria-labelledby="extras-title">
      <SectionHeading number="4" title="Venta adicional" id="extras-title" detail={product.extras.length > 0 ? <span>Marca lo que quieras sumar</span> : undefined} />
      {product.extras.length === 0 ? (
        <div className="extras-empty">
          <PackagePlus size={17} aria-hidden="true" />
          {/no disponible/i.test(product.installation)
            ? 'Consulta con tu asesor el material de instalación para esta presentación.'
            : 'Esta presentación no requiere materiales adicionales.'}
        </div>
      ) : (
        <div className="extras-list">
          {product.extras.map(rule => {
            const extra = getExtra(rule.id)!;
            const selected = selection.find(s => s.id === rule.id);
            const automatic = ruleQuantity(rule, result.basePieces);
            const quantity = automatic === null ? selected?.quantity ?? 1 : ceilQuantity(automatic);
            const subtotal = extra.priceUSD === null || !Number.isFinite(quantity) ? null : Math.round(quantity * extra.priceUSD * 100) / 100;
            const toggle = (checked: boolean) => onChangeInput({
              ...input,
              extraSelection: checked
                ? [...selection, { id: rule.id, ...(automatic === null ? { quantity: 1 } : {}) }]
                : selection.filter(s => s.id !== rule.id),
            });
            return (
              <div className={`extra-row ${selected ? 'is-included' : ''}`} key={rule.id}>
                <label className="extra-choice">
                  <input type="checkbox" aria-label={`Sumar ${extra.name}`} checked={!!selected} onChange={event => toggle(event.target.checked)} />
                  <span>
                    <strong>{extra.name}</strong>
                    <small>
                      {automatic === null
                        ? 'Indica la cantidad que necesitas'
                        : `${quantity} ${unitLabel(extra.unit, quantity)} · según rendimiento`}
                    </small>
                  </span>
                </label>
                <div className="extra-meta">
                  {selected && automatic === null && (
                    <label className="extra-quantity">
                      Cantidad
                      <NumericInput
                        integer
                        value={selected.quantity}
                        aria-label={`Cantidad de ${extra.name}`}
                        onValue={value => {
                          const n = parseUserNumber(value);
                          onChangeInput({ ...input, extraSelection: selection.map(s => s.id === rule.id ? { ...s, quantity: Number.isFinite(n) ? n : 0 } : s) });
                        }}
                      />
                    </label>
                  )}
                  <span className="extra-price">
                    {extra.priceUSD === null
                      ? <span className="pending-text">Precio con tu asesor</span>
                      : <span>{formatCurrency(extra.priceUSD)} <small>c/u</small></span>}
                    {selected && subtotal !== null && <b>{formatCurrency(subtotal)}</b>}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {sectionErrors.length > 0 && <ul className="validation-errors" role="alert">{sectionErrors.map(error => <li key={error}>{error}</li>)}</ul>}
    </section>
  );
}

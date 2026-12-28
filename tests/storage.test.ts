import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_VERSION, getProduct } from '../src/data/catalog';
import { buildQuote, calculateProject, quoteTotals } from '../src/utils/calculator';
import { decodeWorkspace, encodeWorkspace, getDefaultInput, isProjectInput, withMeasurement } from '../src/utils/storage';

const snapshot = () => {
  const input = getDefaultInput('wpc-ranurado');
  input.extraSelection = [{ id: 'gorilax' }, { id: 'perfiles-wpc', quantity: 2 }];
  const product = getProduct(input.productId);
  return { id: 'saved', createdAt: '2026-11-03T12:00:00.000Z', input: structuredClone(input), product, result: calculateProject(product, input) };
};

test('guarda y restaura entrada, adicionales y presupuesto recalculado', () => {
  const saved = snapshot();
  const encoded = JSON.parse(encodeWorkspace({ input: saved.input, items: [saved] }));
  assert.equal(encoded.version, CATALOG_VERSION);
  assert.ok(!('product' in encoded.items[0]), 'no guarda copias del catálogo');
  const restored = decodeWorkspace(encoded);
  assert.deepEqual(restored.input.extraSelection, [{ id: 'gorilax' }, { id: 'perfiles-wpc', quantity: 2 }]);
  assert.equal(restored.items.length, 1);
  assert.equal(restored.items[0]!.result.unitsToBuy, 24);
  assert.equal(restored.items[0]!.product.priceUSD, 17.25);
  assert.equal(restored.notice, '');
});

test('rules v1 conserva cotizaciones, recalcula adicionales y muestra aviso', () => {
  const saved = snapshot();
  saved.input.extraSelection = [{ id: 'gorilax' }, { id: 'perfiles-wpc', quantity: 2 }];
  const restored = decodeWorkspace({
    version: CATALOG_VERSION,
    rulesVersion: 'base-maestra-extras-v1',
    input: saved.input,
    items: [{ id: saved.id, createdAt: saved.createdAt, input: saved.input }],
  });
  assert.equal(restored.items.length, 1);
  assert.equal(restored.items[0]!.id, saved.id);
  assert.equal(restored.items[0]!.result.isValid, true);
  assert.equal(restored.items[0]!.product.name, saved.product.name);
  assert.equal(restored.items[0]!.input.extraSelection.length, 2);
  assert.equal(restored.items[0]!.result.extras.find(e => e.id === 'perfiles-wpc')!.quantity, 2);
  assert.equal(quoteTotals(buildQuote(restored.items)).amount, 525.01);
  assert.equal(restored.notice, 'Actualizamos tus cotizaciones con el catálogo y los precios de almacén vigentes.');
});

test('migra el espacio anterior: quita vendedor, precios manuales y complementos antiguos', () => {
  const legacyInput = { ...getDefaultInput(), productId: 'wpc-290', sellerId: 'marlon-quishpe', accessorySelection: [{ id: 'vinchas' }], wastePercent: 5 };
  const restored = decodeWorkspace({
    version: 'decokasa-manual-2026-10-v1',
    input: legacyInput,
    items: [
      { id: 'a', createdAt: '2026-10-25', input: legacyInput },
      { id: 'b', createdAt: '2026-10-25', input: { ...legacyInput, productId: 'adhesiva-satin' } },
    ],
    prices: { 'wpc-290': 99 },
  });
  assert.equal(restored.input.productId, 'wpc-ranurado');
  assert.deepEqual(restored.input.extraSelection, []);
  assert.ok(!('sellerId' in restored.input));
  assert.ok(!('wastePercent' in restored.input));
  assert.equal(restored.items.length, 1, 'la presentación retirada se omite');
  assert.equal(restored.items[0]!.product.priceUSD, 17.25, 'usa el precio almacén, no el precio manual');
  assert.ok(restored.notice.includes('precios de almacén'));
});

test('medidas actuales dañadas no eliminan el presupuesto', () => {
  const saved = snapshot();
  const restored = decodeWorkspace({ version: CATALOG_VERSION, input: { productId: 'piso-pvc' }, items: [saved] });
  assert.equal(restored.items.length, 1);
  assert.ok(restored.notice);
});

test('datos no compatibles y entradas inválidas no se restauran', () => {
  assert.equal(decodeWorkspace({ version: 'otro' }).items.length, 0);
  assert.ok(decodeWorkspace({ version: 'otro' }).notice.includes('no son compatibles'));
  const v = getDefaultInput();
  assert.equal(isProjectInput({ ...v, extraSelection: 'gorilax' }), false);
  assert.equal(isProjectInput({ ...v, productId: 'wpc-290' }), false);
  v.surfaces[0]!.measurementMode = 'area';
  assert.equal(isProjectInput(v), false);
  v.surfaces[0]!.areaM2 = 12;
  assert.equal(isProjectInput(v), true);
  v.surfaces[0]!.areaM2 = NaN;
  assert.equal(isProjectInput(v), false);
});

test('cambiar a área directa conserva adicionales y cambia el método de cálculo', () => {
  const saved = snapshot();
  const v = withMeasurement({ ...saved.input, mode: 'layout' }, saved.input.surfaces[0]!.id, { measurementMode: 'area', areaM2: 12 });
  assert.equal(v.mode, 'area');
  assert.deepEqual(v.extraSelection, saved.input.extraSelection);
  assert.equal(v.surfaces[0]!.areaM2, 12);
});

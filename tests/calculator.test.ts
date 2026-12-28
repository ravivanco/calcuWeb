import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, findProduct, getProduct } from '../src/data/catalog';
import { EXTRAS } from '../src/data/extras';
import { buildQuote, calculateProject, parseUserNumber, quoteMessage, quoteToCsv, quoteTotals, WASTE_PERCENT } from '../src/utils/calculator';
import { getDefaultInput } from '../src/utils/storage';
import type { BudgetItem, ProjectInput } from '../src/types/calculator';

const input = (id = 'wpc-ranurado', changes: Partial<ProjectInput> = {}): ProjectInput => ({ ...getDefaultInput(id), ...changes });
const run = (v: ProjectInput) => calculateProject(getProduct(v.productId), v);
const snapshot = (v: ProjectInput, id = '1'): BudgetItem => ({ id, createdAt: '2026-11-03', input: structuredClone(v), product: getProduct(v.productId), result: run(v) });
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`);

test('las 25 presentaciones de la Base Maestra tienen precio almacén, medida y cobertura geométrica', () => {
  assert.equal(PRODUCTS.length, 25);
  assert.equal(new Set(PRODUCTS.map(p => p.id)).size, 25);
  for (const p of PRODUCTS) {
    if (p.widthM && p.heightM) near(p.coverageM2, p.widthM * p.heightM);
    assert.ok(p.priceUSD > 0, p.name);
    assert.ok(p.measureLabel, p.name);
    assert.equal(run(input(p.id)).isValid, true, p.name);
  }
  assert.deepEqual(PRODUCTS.filter(p => p.family === 'wpet').map(p => p.widthM), [.16, .20, .30]);
});

test('variantes con la misma medida conservan su propio precio almacén', () => {
  const pvc = PRODUCTS.filter(p => p.family === 'pvc');
  assert.deepEqual(pvc.map(p => [p.name, p.measureLabel, p.priceUSD]), [
    ['Lámina PVC Prime', '1,22 × 2,44 m', 43.7],
    ['Lámina PVC Deluxe', '1,22 × 2,44 m', 34.5],
    ['Lámina PVC Premium', '1,22 × 2,44 m', 43.7],
    ['Lámina PVC Bambú', '1,22 × 2,44 m', 17.25],
  ]);
  const adhesives = PRODUCTS.filter(p => p.family === 'adhesivas' && p.id !== 'adhesiva-3m');
  assert.deepEqual(adhesives.map(p => [p.measureLabel, p.priceUSD]), [
    ['1,20 × 2,60 m', 33.93],
    ['1,20 × 2,60 m', 32.2],
    ['1,20 × 2,60 m', 46],
    ['1,20 × 2,60 m', 29.9],
  ]);
  assert.deepEqual(adhesives.map(p => [p.widthM, p.heightM, p.publishedCoverageM2]), [
    [1.2, 2.6, 3.12], [1.2, 2.6, 3.12], [1.2, 2.6, 3.12], [1.2, 2.6, 3.12],
  ]);
  assert.equal(getProduct('adhesiva-3m').measureLabel, '1,20 × 3,00 m');
  assert.deepEqual(adhesives.map(p => run(input(p.id)).unitsToBuy), [4, 4, 4, 4]);
  assert.deepEqual(adhesives.map(p => quoteTotals(buildQuote([snapshot(input(p.id))])).amount), [135.72, 128.8, 184, 119.6]);
  assert.deepEqual(PRODUCTS.filter(p => p.family === 'wpc').map(p => p.priceUSD), [17.25, 20.7, 12.65]);
  const same = buildQuote([snapshot(input('pvc-prime')), snapshot(input('pvc-bambu'), '2')]);
  assert.equal(same.length, 2, 'misma medida, partidas separadas');
  assert.deepEqual(same.map(l => l.unitPriceUSD), [43.7, 17.25]);
});

test('el desperdicio es siempre 10% y las cajas se compran completas', () => {
  assert.equal(WASTE_PERCENT, 10);
  const v = input('piso-pvc');
  v.surfaces[0]!.measurementMode = 'area';
  v.surfaces[0]!.areaM2 = 12;
  v.surfaces[0]!.openings = [{ id: 'o', name: 'Puerta', widthM: 1, heightM: 2, quantity: 1 }];
  const r = run(v);
  assert.equal(r.netAreaM2, 10);
  assert.equal(r.unitsToBuy, 3);
  assert.equal(r.purchasedCoverageM2, 15);
  near(r.wasteAreaM2 + r.roundingExcessM2, r.leftoverAreaM2);
});

test('no usa coberturas publicadas redondeadas ni añade una pieza por errores flotantes', () => {
  const v = input('pvc-prime');
  v.surfaces[0]!.measurementMode = 'area';
  v.surfaces[0]!.areaM2 = getProduct(v.productId).coverageM2 / 1.1;
  assert.equal(run(v).unitsToBuy, 1);
  v.surfaces[0]!.areaM2! += .001;
  assert.equal(run(v).unitsToBuy, 2);
});

test('la cantidad aproximada de instalación sigue la Base Maestra sobre piezas base', () => {
  const pvc = run(input('pvc-prime'));
  assert.equal(pvc.basePieces, 4);
  assert.deepEqual(pvc.installation, [{ label: 'Gorillax', unit: 'unidad', quantity: 4, alternative: false }]);
  const wpc = run(input('wpc-ranurado'));
  assert.equal(wpc.basePieces, 21);
  assert.deepEqual(wpc.installation.map(i => [i.label, i.quantity, i.alternative]), [['Gorillax', 7, false], ['Vinchas', 63, true]]);
  const exterior = run(input('wpc-exterior'));
  assert.deepEqual(exterior.installation.map(i => [i.label, i.quantity]), [['Vinchas', exterior.basePieces * 4], ['Tornillos', exterior.basePieces * 4]]);
  for (const id of ['geometrico-ax', 'geometrico-clasico']) assert.equal(run(input(id)).installation[0]!.quantity, Math.ceil(run(input(id)).basePieces / 8));
  for (const id of ['adhesiva-3m', 'piso-pvc', 'cielo-pvc', 'metal-siding', 'piedra-traslucida']) assert.deepEqual(run(input(id)).installation, [], id);
});

test('la venta adicional solo se suma cuando el cliente la marca', () => {
  const plain = run(input());
  assert.equal(plain.unitsToBuy, 24);
  assert.deepEqual(plain.extras, []);
  assert.equal(quoteTotals(buildQuote([snapshot(input())])).amount, 414);

  const withGorillax = input('wpc-ranurado', { extraSelection: [{ id: 'gorilax' }] });
  assert.deepEqual(run(withGorillax).extras.map(e => [e.id, e.quantity]), [['gorilax', 7]]);
  assert.equal(quoteTotals(buildQuote([snapshot(withGorillax)])).amount, 506.61);

  const both = input('wpc-ranurado', { extraSelection: [{ id: 'gorilax' }, { id: 'vinchas-wpc' }] });
  const lines = buildQuote([snapshot(both)]);
  assert.equal(lines.find(l => l.id === 'extra:vinchas-wpc')!.subtotalUSD, 44.1);
  assert.equal(quoteTotals(lines).amount, 550.71);
  assert.equal(quoteTotals(lines).incomplete, false);
});

test('un adicional con precio null queda «por consultar»; el camino pendiente conserva cobertura', () => {
  const extra = EXTRAS.find(e => e.id === 'perfiles-wpc')!;
  const originalPrice = extra.priceUSD;
  try {
    extra.priceUSD = null;
    const v = input('wpc-ranurado', { extraSelection: [{ id: 'perfiles-wpc', quantity: 3 }] });
    const r = run(v);
    assert.equal(r.isValid, true);
    assert.deepEqual(r.extras.map(e => [e.id, e.quantity, e.manual]), [['perfiles-wpc', 3, true]]);
    const lines = buildQuote([snapshot(v)]);
    const line = lines.find(l => l.id === 'extra:perfiles-wpc')!;
    assert.equal(line.unitPriceUSD, null);
    assert.equal(line.subtotalUSD, null);
    const totals = quoteTotals(lines);
    assert.equal(totals.amount, 414);
    assert.equal(totals.pendingPriceCount, 1);
    for (const n of [0, -1, 1.5, NaN, Infinity, 1_000_001]) {
      v.extraSelection[0]!.quantity = n;
      assert.equal(run(v).isValid, false, String(n));
    }
  } finally {
    extra.priceUSD = originalPrice;
  }
});

test('rechaza adicionales incompatibles, duplicados o con cantidad manipulada', () => {
  for (const extraSelection of [
    [{ id: 'zocalo', quantity: 2 }],
    [{ id: 'gorilax', quantity: 999 }],
    [{ id: 'gorilax' }, { id: 'gorilax' }],
    [{ id: 'inventado' }],
  ]) assert.equal(run(input('wpc-ranurado', { extraSelection })).isValid, false, JSON.stringify(extraSelection));
  assert.equal(run(input('adhesiva-clasica', { extraSelection: [{ id: 'gorilax' }] })).isValid, false, 'autoadhesiva sin adicionales');
});

test('todos los adicionales referenciados existen y los precios son PVP', () => {
  const ids = new Set(EXTRAS.map(e => e.id));
  for (const p of PRODUCTS) for (const rule of p.extras) assert.ok(ids.has(rule.id), `${p.name}: ${rule.id}`);
  assert.equal(EXTRAS.find(e => e.id === 'gorilax')!.priceUSD, 13.23);
  assert.equal(EXTRAS.find(e => e.id === 'zocalo')!.priceUSD, 6.33);
  assert.deepEqual(['vinchas-ext', 'perfiles-ext', 'perfil-inicio-cielo', 'perfiles-wpc'].map(id => {
    const { name, priceUSD } = EXTRAS.find(e => e.id === id)!;
    return [id, name, priceUSD];
  }), [
    ['vinchas-ext', 'Vinchas EXT', 0.51],
    ['perfiles-ext', 'Perfiles de exterior', 14.95],
    ['perfil-inicio-cielo', 'Ángulo', 6.9],
    ['perfiles-wpc', 'Filo WPC', 9.2],
  ]);
  assert.ok(PRODUCTS.filter(p => p.family === 'wpc').every(p => p.complements.includes('Filo WPC')));
});

test('el presupuesto consolida consumos exactos antes de redondear adicionales', () => {
  const v = input('geometrico-clasico', { extraSelection: [{ id: 'gorilax' }] });
  v.surfaces[0]!.measurementMode = 'area';
  v.surfaces[0]!.areaM2 = .36;
  const q = buildQuote([snapshot(v), snapshot(v, '2')]);
  assert.equal(q.find(l => l.id === 'extra:gorilax')!.quantity, 1);
  assert.equal(q.find(l => l.id === v.productId)!.quantity, 4);
});

test('despiece conservador mantiene orientación y explica recortes separados', () => {
  const v = input('wpc-ranurado', { mode: 'layout' });
  const r = run(v);
  assert.equal(r.basePieces, 24);
  assert.equal(r.unitsToBuy, 27);
  near(r.wasteAreaM2 + r.roundingExcessM2 + r.cutExcessM2, r.leftoverAreaM2);
  v.surfaces[0]!.orientation = 'horizontal';
  assert.equal(run(v).basePieces, 36);
});

test('área directa combina varias superficies y no acepta despiece sin dimensiones', () => {
  const v = input('piso-pvc');
  v.surfaces.push({ id: 's2', name: 'Suelo', widthM: 0, heightM: 0, measurementMode: 'area', areaM2: 10, orientation: 'vertical', openings: [] });
  near(run(v).netAreaM2, 19.1);
  assert.equal(run(v).unitsToBuy, 5);
  v.mode = 'layout';
  assert.equal(run(v).isValid, false);
});

test('rechaza medidas inválidas, aberturas fuera de límites y superficies ausentes', () => {
  for (const n of [0, -1, Infinity, NaN, 1001]) { const v = input(); v.surfaces[0]!.widthM = n; assert.equal(run(v).isValid, false); }
  assert.equal(run({ ...input(), surfaces: undefined } as unknown as ProjectInput).isValid, false);
  const v = input();
  for (const o of [{ widthM: 5, heightM: 1, quantity: 1 }, { widthM: 1, heightM: 1, quantity: 1.5 }, { widthM: 3.5, heightM: 2.6, quantity: 1 }]) {
    v.surfaces[0]!.openings = [{ id: 'o', name: 'Puerta', ...o }];
    assert.equal(run(v).isValid, false);
  }
});

test('números con coma decimal y texto parcial se tratan correctamente', () => {
  assert.equal(parseUserNumber('2,5'), 2.5);
  for (const s of ['2abc', '1.234,56', 'Infinity', '']) assert.ok(Number.isNaN(parseUserNumber(s)));
});

test('CSV incluye medida, precio almacén y estado sin fabricar subtotales', () => {
  const q = buildQuote([snapshot(input('wpc-ranurado', { extraSelection: [{ id: 'perfiles-wpc', quantity: 2 }] }))]);
  assert.ok(quoteToCsv(q).includes('"9.2"'));
  const line = q.find(l => l.id === 'extra:perfiles-wpc')!;
  const csv = quoteToCsv(q.map(l => l === line ? { ...l, unitPriceUSD: null, subtotalUSD: null } : l));
  assert.ok(csv.startsWith('﻿'));
  assert.ok(csv.includes('"Medida"'));
  assert.ok(csv.includes('"15 cm × 2,90 m"'));
  assert.ok(csv.includes('"17.25"'));
  assert.ok(csv.includes('Consultar con tu asesor'));
  assert.ok(!csv.includes('undefined'));
  assert.ok(!/vendedor/i.test(csv));
});

test('CSV neutraliza fórmulas y escapa comillas en campos de texto', () => {
  const q = buildQuote([snapshot(input())]);
  q[0]!.name = '=SUM(1,2)"';
  assert.ok(quoteToCsv(q).includes('"\'=SUM(1,2)"""'));
});

test('el mensaje de WhatsApp resume material, medida, cantidades y total', () => {
  const q = buildQuote([snapshot(input('pvc-prime', { extraSelection: [{ id: 'gorilax' }] }))]);
  const message = quoteMessage(q, 'Wendy');
  assert.ok(message.startsWith('Hola Wendy, quiero obtener un descuento'));
  assert.ok(message.includes('Lámina PVC Prime (1,22 × 2,44 m): 4 piezas'));
  assert.ok(message.includes('Gorillax · silicón estructural: 4 unidades'));
  assert.match(message, /Total a precio almacén: .*227,72/);
});

test('identificadores antiguos se resuelven a la presentación renombrada', () => {
  assert.equal(findProduct('wpc-290')!.id, 'wpc-ranurado');
  assert.equal(findProduct('geometrico-design')!.id, 'geometrico-premium');
  assert.equal(findProduct('adhesiva-satin'), undefined);
});

import type { BudgetItem, CalculationResult, ExtraRule, InstallationRule, Product, ProjectInput, QuoteLine } from '../types/calculator';
import { getExtra } from '../data/extras';

export const WASTE_PERCENT = 10 as const;
export const RULES_VERSION = 'base-maestra-extras-v1';

export function parseUserNumber(value: string | number): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (typeof value !== 'string' || !/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(value.trim())) return NaN;
  const number = Number(value.trim().replace(',', '.'));
  return Number.isFinite(number) ? number : NaN;
}

export const formatNumber = (value: number, decimals = 2): string =>
  Number.isFinite(value) ? new Intl.NumberFormat('es-EC', { maximumFractionDigits: decimals }).format(value) : '—';
export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(value);
export const unitLabel = (unit: string, quantity: number | null): string =>
  quantity === 1 ? unit : ({ unidad: 'unidades', envase: 'envases', pieza: 'piezas', caja: 'cajas' }[unit] ?? unit + 's');
export const ceilQuantity = (value: number): number => Math.ceil(value - 1e-9);

const validNumber = (value: number, max = 1000) => Number.isFinite(value) && value > 0 && value <= max;

/** Cantidad exacta según el rendimiento por pieza; `null` si el artículo no tiene rendimiento (cantidad manual). */
export function ruleQuantity(rule: Pick<ExtraRule | InstallationRule, 'panelsPerUnit' | 'unitsPerPanel'>, basePieces: number): number | null {
  if (rule.panelsPerUnit) return basePieces / rule.panelsPerUnit;
  if (rule.unitsPerPanel) return basePieces * rule.unitsPerPanel;
  return null;
}

export function emptyResult(): CalculationResult {
  return {
    isValid: false, errors: [], grossAreaM2: 0, openingsAreaM2: 0, netAreaM2: 0, targetAreaM2: 0, basePieces: 0,
    unitsToBuy: 0, reserveUnits: 0, purchasedCoverageM2: 0, leftoverAreaM2: 0, wasteAreaM2: 0, roundingExcessM2: 0,
    cutExcessM2: 0, layout: [], installation: [], extras: [], warnings: [],
  };
}

export function calculateProject(product: Product, input: ProjectInput): CalculationResult {
  const result = emptyResult();
  const errors = result.errors;
  if (input.productId !== product.id) errors.push('Selecciona una presentación válida.');
  if (!['area', 'layout'].includes(input.mode)) errors.push('Selecciona un método de cálculo válido.');
  if (input.mode === 'layout' && (!product.widthM || !product.heightM)) errors.push('Esta presentación se calcula por área.');
  if (!validNumber(product.coverageM2, 1_000_000)) errors.push('La cobertura del material no está configurada.');
  if (!Array.isArray(input.surfaces) || !input.surfaces.length || input.surfaces.length > 50) errors.push('Agrega entre 1 y 50 superficies.');
  if (errors.length) return result;

  const ids = new Set<string>();
  let layoutPieces = 0;
  for (const [index, surface] of input.surfaces.entries()) {
    const label = surface?.name || `Superficie ${index + 1}`;
    if (!surface || !surface.id || ids.has(surface.id)) { errors.push('Cada superficie debe tener un identificador único.'); continue; }
    ids.add(surface.id);
    const direct = surface.measurementMode === 'area';
    if (surface.measurementMode && !['dimensions', 'area'].includes(surface.measurementMode)) { errors.push(`${label}: selecciona cómo ingresar las medidas.`); continue; }
    if (direct ? !validNumber(surface.areaM2!, 1_000_000) : !validNumber(surface.widthM) || !validNumber(surface.heightM)) { errors.push(`${label}: ingresa medidas mayores a cero.`); continue; }
    if (direct && input.mode === 'layout') { errors.push(`${label}: el despiece requiere ancho y alto.`); continue; }
    if (!['vertical', 'horizontal'].includes(surface.orientation)) { errors.push(`${label}: selecciona una orientación válida.`); continue; }
    if (!Array.isArray(surface.openings) || surface.openings.length > 50) { errors.push(`${label}: revisa las puertas y ventanas.`); continue; }
    const gross = direct ? surface.areaM2! : surface.widthM * surface.heightM;
    let openings = 0;
    for (const opening of surface.openings) {
      if (!opening || !validNumber(opening.widthM) || !validNumber(opening.heightM) || !Number.isInteger(opening.quantity) || !validNumber(opening.quantity)) {
        errors.push(`${label}: ingresa medidas positivas y una cantidad entera de aberturas.`);
        continue;
      }
      if (!direct && (opening.widthM > surface.widthM || opening.heightM > surface.heightM)) errors.push(`${label}: una abertura supera el ancho o alto disponible.`);
      openings += opening.widthM * opening.heightM * opening.quantity;
    }
    if (openings >= gross - 1e-9) errors.push(`${label}: las puertas y ventanas deben ocupar menos que la superficie.`);
    result.grossAreaM2 += gross;
    result.openingsAreaM2 += openings;
    if (input.mode === 'layout') {
      const horizontal = surface.orientation === 'horizontal';
      const columns = ceilQuantity(surface.widthM / (horizontal ? product.heightM! : product.widthM!));
      const rows = ceilQuantity(surface.heightM / (horizontal ? product.widthM! : product.heightM!));
      layoutPieces += columns * rows;
      result.layout.push({ surfaceId: surface.id, columns, rows });
    }
  }
  if (errors.length) return result;

  result.netAreaM2 = result.grossAreaM2 - result.openingsAreaM2;
  result.basePieces = input.mode === 'layout' ? layoutPieces : ceilQuantity(result.netAreaM2 / product.coverageM2);
  const baseCoverage = input.mode === 'layout' ? result.basePieces * product.coverageM2 : result.netAreaM2;
  result.wasteAreaM2 = baseCoverage * WASTE_PERCENT / 100;
  result.targetAreaM2 = baseCoverage + result.wasteAreaM2;
  result.unitsToBuy = input.mode === 'layout' ? ceilQuantity(result.basePieces * 1.1) : ceilQuantity(result.targetAreaM2 / product.coverageM2);
  result.reserveUnits = Math.max(0, result.unitsToBuy - result.basePieces);
  result.purchasedCoverageM2 = result.unitsToBuy * product.coverageM2;
  result.roundingExcessM2 = Math.max(0, result.purchasedCoverageM2 - result.targetAreaM2);
  result.cutExcessM2 = Math.max(0, baseCoverage - result.netAreaM2);
  result.leftoverAreaM2 = result.purchasedCoverageM2 - result.netAreaM2;

  // Cantidad aproximada de instalación: informativa, sobre piezas base (sin reserva).
  result.installation = product.installationRules.map(rule => ({
    label: rule.label,
    unit: rule.unit,
    quantity: ceilQuantity(ruleQuantity(rule, result.basePieces) ?? 0),
    alternative: !!rule.alternative,
  }));

  // Venta adicional: solo lo que el cliente marca, y se suma a la cotización.
  const selection = input.extraSelection ?? [];
  if (!Array.isArray(selection) || selection.length > product.extras.length) { errors.push('Revisa los materiales adicionales seleccionados.'); return result; }
  const selected = new Set<string>();
  for (const item of selection) {
    const rule = item && product.extras.find(extra => extra.id === item.id);
    const extra = rule && getExtra(rule.id);
    if (!rule || !extra || selected.has(item.id)) { errors.push('Selecciona materiales adicionales compatibles con esta presentación.'); continue; }
    selected.add(item.id);
    const automatic = ruleQuantity(rule, result.basePieces);
    if (automatic === null && (!Number.isSafeInteger(item.quantity) || !validNumber(item.quantity!, 1_000_000))) { errors.push(`${extra.name}: ingresa una cantidad entera mayor a cero.`); continue; }
    if (automatic !== null && item.quantity !== undefined) { errors.push(`${extra.name}: su cantidad es automática.`); continue; }
    const exact = automatic ?? item.quantity!;
    result.extras.push({ id: extra.id, name: extra.name, unit: extra.unit, exactQuantity: exact, quantity: ceilQuantity(exact), manual: automatic === null });
  }
  if (errors.length) return result;

  result.warnings = [...product.technicalNotes];
  result.warnings.push(input.mode === 'layout'
    ? 'Despiece conservador: las aberturas reducen el área, no las piezas; no se reutilizan recortes.'
    : 'Estimación por área. Confirma el despiece con instalación.');
  if (result.openingsAreaM2) result.warnings.push('Confirma que las aberturas no se solapen.');
  result.isValid = Number.isSafeInteger(result.unitsToBuy) && result.unitsToBuy > 0;
  if (!result.isValid) errors.push('Las medidas superan el rango de cálculo.');
  return result;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Partidas consolidadas: suma consumos exactos de varios cálculos antes de redondear los adicionales automáticos. */
export function buildQuote(items: BudgetItem[]): QuoteLine[] {
  type Entry = Omit<QuoteLine, 'quantity' | 'subtotalUSD'> & { exact: number };
  const entries = new Map<string, Entry>();
  for (const item of items.filter(item => item.result.isValid)) {
    const { product, result } = item;
    const previous = entries.get(product.id);
    entries.set(product.id, {
      id: product.id,
      name: product.name,
      measure: product.measureLabel,
      unit: product.saleUnit,
      exact: (previous?.exact ?? 0) + result.unitsToBuy,
      unitPriceUSD: product.priceUSD,
      kind: 'main',
      note: '10% de desperdicio incluido.',
      netAreaM2: (previous?.netAreaM2 ?? 0) + result.netAreaM2,
      purchasedCoverageM2: (previous?.purchasedCoverageM2 ?? 0) + result.purchasedCoverageM2,
      wasteAreaM2: (previous?.wasteAreaM2 ?? 0) + result.wasteAreaM2,
      roundingExcessM2: (previous?.roundingExcessM2 ?? 0) + result.roundingExcessM2,
    });
    for (const extra of result.extras) {
      const info = getExtra(extra.id);
      const key = `extra:${extra.id}`;
      const existing = entries.get(key);
      entries.set(key, {
        id: key,
        name: extra.name,
        unit: extra.unit,
        exact: (existing?.exact ?? 0) + extra.exactQuantity,
        unitPriceUSD: info?.priceUSD ?? null,
        kind: 'extra',
        note: extra.manual ? 'Cantidad indicada por el cliente.' : 'Cantidad referencial según rendimiento.',
      });
    }
  }
  return [...entries.values()].map(({ exact, ...entry }) => {
    const quantity = ceilQuantity(exact);
    return { ...entry, quantity, subtotalUSD: entry.unitPriceUSD === null ? null : round2(quantity * entry.unitPriceUSD) };
  });
}

export function quoteTotals(lines: QuoteLine[]) {
  const priced = lines.filter(line => line.subtotalUSD !== null);
  const pendingPrice = lines.filter(line => line.unitPriceUSD === null);
  return {
    amount: round2(priced.reduce((sum, line) => sum + line.subtotalUSD!, 0)),
    hasPrices: priced.length > 0,
    pendingPriceCount: pendingPrice.length,
    incomplete: !lines.length || pendingPrice.length > 0,
  };
}

/** Mensaje de WhatsApp para el asesor con el resumen de la cotización. */
export function quoteMessage(lines: QuoteLine[], advisorFirstName: string): string {
  const total = quoteTotals(lines);
  const netArea = lines.reduce((sum, line) => sum + (line.netAreaM2 ?? 0), 0);
  const rows = lines.map(line => `• ${line.name}${line.measure ? ` (${line.measure})` : ''}: ${line.quantity} ${unitLabel(line.unit, line.quantity)}`);
  return [
    `Hola ${advisorFirstName}, quiero obtener un descuento en mi cotización DECOKASA:`,
    ...rows,
    ...(netArea > 0 ? [`Área neta: ${formatNumber(netArea)} m²`] : []),
    ...(total.hasPrices ? [`Total a precio almacén: ${formatCurrency(total.amount)}${total.pendingPriceCount ? ' (sin artículos por consultar)' : ''}`] : []),
    '¿Me ayudas con el precio especial?',
  ].join('\n');
}

export function quoteToCsv(lines: QuoteLine[]): string {
  const escape = (value: unknown) => '"' + String(value ?? '').replace(/^[\s]*[=+@\-]/, "'$&").replace(/"/g, '""') + '"';
  const header = ['Material', 'Medida', 'Cantidad', 'Unidad', 'Precio almacén USD', 'Subtotal USD', 'Estado', 'Desperdicio %', 'Área neta m²', 'Cobertura comprada m²', 'Desperdicio m²', 'Excedente por redondeo m²', 'Observaciones'];
  const rows: unknown[][] = [header, ...lines.map(line => [
    line.name, line.measure, line.quantity, line.unit, line.unitPriceUSD, line.subtotalUSD,
    line.unitPriceUSD === null ? 'Consultar con tu asesor' : 'Con precio',
    line.kind === 'main' ? WASTE_PERCENT : '', line.netAreaM2, line.purchasedCoverageM2, line.wasteAreaM2, line.roundingExcessM2, line.note,
  ])];
  return '﻿' + rows.map(row => row.map(escape).join(';')).join('\r\n');
}

export function exportQuoteCsv(lines: QuoteLine[]): void {
  const url = URL.createObjectURL(new Blob([quoteToCsv(lines)], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cotizacion-decokasa.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

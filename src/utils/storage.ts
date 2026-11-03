import { CATALOG_VERSION, LEGACY_CATALOG_VERSIONS, PRODUCTS, findProduct } from '../data/catalog';
import { calculateProject, RULES_VERSION } from './calculator';
import type { BudgetItem, ExtraSelection, ProjectInput, ProjectSurface } from '../types/calculator';

export const STORAGE_KEY = 'decokasa_workspace_v2';
export const newId = () => globalThis.crypto?.randomUUID?.() ?? `dk-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const getDefaultInput = (productId = PRODUCTS[0]!.id): ProjectInput => ({
  productId,
  mode: 'area',
  extraSelection: [],
  surfaces: [{ id: newId(), name: 'Superficie 1', widthM: 3.5, heightM: 2.6, orientation: 'vertical', measurementMode: 'dimensions', openings: [] }],
});

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

export function isProjectInput(value: unknown): value is ProjectInput {
  if (!record(value) || !PRODUCTS.some(p => p.id === value.productId) || !['area', 'layout'].includes(String(value.mode))) return false;
  if (!Array.isArray(value.surfaces) || !value.surfaces.length || value.surfaces.length > 50) return false;
  if (!Array.isArray(value.extraSelection) || value.extraSelection.length > 20) return false;
  if (!value.extraSelection.every(s => record(s) && typeof s.id === 'string' && (s.quantity === undefined || finite(s.quantity)))) return false;
  return value.surfaces.every(s => record(s)
    && typeof s.id === 'string' && typeof s.name === 'string' && finite(s.widthM) && finite(s.heightM)
    && [undefined, 'dimensions', 'area'].includes(s.measurementMode as undefined | string)
    && (s.areaM2 === undefined || finite(s.areaM2)) && (s.measurementMode !== 'area' || finite(s.areaM2))
    && ['vertical', 'horizontal'].includes(String(s.orientation))
    && Array.isArray(s.openings) && s.openings.length <= 50
    && s.openings.every(o => record(o) && typeof o.id === 'string' && typeof o.name === 'string' && finite(o.widthM) && finite(o.heightM) && finite(o.quantity)));
}

/** Restaura una entrada guardada; descarta vendedor, precios y complementos de versiones anteriores. */
function normalizeInput(value: unknown): ProjectInput | null {
  if (!record(value) || typeof value.productId !== 'string') return null;
  const product = findProduct(value.productId);
  if (!product) return null;
  const selection: ExtraSelection[] = [];
  if (Array.isArray(value.extraSelection)) for (const item of value.extraSelection) {
    if (!record(item) || typeof item.id !== 'string') return null;
    const rule = product.extras.find(extra => extra.id === item.id);
    if (!rule || selection.some(s => s.id === item.id)) continue;
    const manual = !rule.panelsPerUnit && !rule.unitsPerPanel;
    selection.push({ id: item.id, ...(manual ? { quantity: finite(item.quantity) ? item.quantity : 1 } : {}) });
  }
  const input = { productId: product.id, mode: value.mode === 'layout' ? 'layout' : 'area', surfaces: value.surfaces, extraSelection: selection };
  return isProjectInput(input) ? structuredClone(input) : null;
}

export interface WorkspaceState { input: ProjectInput; items: BudgetItem[]; notice: string }

export function decodeWorkspace(value: unknown): WorkspaceState {
  const fallback: WorkspaceState = { input: getDefaultInput(), items: [], notice: '' };
  if (value === null) return fallback;
  const legacy = record(value) && LEGACY_CATALOG_VERSIONS.includes(String(value.version));
  if (!record(value) || (value.version !== CATALOG_VERSION && !legacy)) return { ...fallback, notice: 'Los datos guardados no son compatibles con este catálogo.' };
  const restored = normalizeInput(value.input);
  const items: BudgetItem[] = [];
  let skipped = 0;
  if (Array.isArray(value.items)) for (const item of value.items.slice(0, 100)) {
    if (!record(item) || typeof item.id !== 'string' || typeof item.createdAt !== 'string') { skipped++; continue; }
    const input = normalizeInput(item.input);
    if (!input) { skipped++; continue; }
    const product = findProduct(input.productId)!;
    const result = calculateProject(product, input);
    if (result.isValid) items.push({ id: item.id, createdAt: item.createdAt, input, product, result });
    else skipped++;
  }
  const migrated = legacy || value.rulesVersion !== RULES_VERSION;
  const notice = !restored
    ? 'Recuperamos tus cotizaciones guardadas. Ingresa nuevamente las medidas.'
    : migrated && (items.length || skipped)
      ? 'Actualizamos tus cotizaciones con el catálogo y los precios de almacén vigentes.'
      : skipped ? 'Se omitieron cálculos guardados con medidas incompletas.' : '';
  return { input: restored ?? fallback.input, items, notice };
}

export function encodeWorkspace(state: Pick<WorkspaceState, 'input' | 'items'>): string {
  const items = state.items.map(({ id, createdAt, input }) => ({ id, createdAt, input }));
  return JSON.stringify({ version: CATALOG_VERSION, schemaVersion: 4, rulesVersion: RULES_VERSION, input: state.input, items });
}

export function withMeasurement(input: ProjectInput, surfaceId: string, changes: Partial<ProjectSurface>): ProjectInput {
  return {
    ...input,
    ...(changes.measurementMode === 'area' ? { mode: 'area' as const } : {}),
    surfaces: input.surfaces.map(surface => surface.id === surfaceId ? { ...surface, ...changes } : surface),
  };
}

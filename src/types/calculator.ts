export type CalculationMode = 'area' | 'layout';
export type FamilyId = 'pvc' | 'adhesivas' | 'geometricos' | 'wpet' | 'exteriores' | 'pisos' | 'cielos' | 'piedras' | 'wpc';
export type Texture = 'marble' | 'marble-dark' | 'bamboo' | 'wood' | 'slats' | 'slats-dark' | 'geometric' | 'stone' | 'onyx' | 'siding' | 'ceiling';

export interface Category { id: FamilyId; name: string; icon: string }

/** Artículo de venta adicional con su precio almacén (PVP). `null` = precio por consultar con el asesor. */
export interface ExtraItem {
  id: string;
  name: string;
  unit: string;
  priceUSD: number | null;
  /** Código del sistema DECOKASA, cuando consta en la lista de precios. */
  code?: string;
}

/**
 * Cómo se cuantifica un artículo adicional para una presentación.
 * `panelsPerUnit`: 1 unidad cada N piezas. `unitsPerPanel`: N unidades por pieza.
 * Sin ninguno de los dos, la cantidad la indica el cliente.
 */
export interface ExtraRule { id: string; panelsPerUnit?: number; unitsPerPanel?: number }

/**
 * Línea cuantificable de la cantidad aproximada de instalación.
 * `alternative`: se usa en lugar de la línea anterior (p. ej. Gorillax «o» vinchas).
 */
export interface InstallationRule { label: string; unit: string; panelsPerUnit?: number; unitsPerPanel?: number; alternative?: boolean }

export interface Product {
  id: string;
  name: string;
  family: FamilyId;
  description: string;
  widthM?: number;
  heightM?: number;
  /** Medida tal como figura en la Base Maestra. */
  measureLabel: string;
  coverageM2: number;
  publishedCoverageM2: number;
  saleUnit: 'pieza' | 'caja';
  /** Precio almacén (PVP) por unidad de venta, en USD. */
  priceUSD: number;
  environment: 'Interior' | 'Exterior' | 'Interior y exterior';
  installation: string;
  /** Texto de la columna «Cantidad aprox.» de la Base Maestra. */
  installationQuantity: string;
  installationRules: InstallationRule[];
  extras: ExtraRule[];
  complements: string[];
  combinations: string[];
  technicalNotes: string[];
  texture: Texture;
}

export interface SurfaceOpening { id: string; name: string; widthM: number; heightM: number; quantity: number }
export interface ProjectSurface {
  id: string;
  name: string;
  widthM: number;
  heightM: number;
  measurementMode?: 'dimensions' | 'area';
  areaM2?: number;
  orientation: 'vertical' | 'horizontal';
  openings: SurfaceOpening[];
}
export interface ExtraSelection { id: string; quantity?: number }
export interface ProjectInput { productId: string; mode: CalculationMode; surfaces: ProjectSurface[]; extraSelection: ExtraSelection[] }

export type MaterialKind = 'main' | 'extra';
export interface ExtraQuantity { id: string; name: string; unit: string; quantity: number; exactQuantity: number; manual: boolean }
export interface InstallationEstimate { label: string; unit: string; quantity: number; alternative: boolean }

export interface CalculationResult {
  isValid: boolean;
  errors: string[];
  grossAreaM2: number;
  openingsAreaM2: number;
  netAreaM2: number;
  targetAreaM2: number;
  basePieces: number;
  unitsToBuy: number;
  reserveUnits: number;
  purchasedCoverageM2: number;
  leftoverAreaM2: number;
  wasteAreaM2: number;
  roundingExcessM2: number;
  cutExcessM2: number;
  layout: { surfaceId: string; columns: number; rows: number }[];
  installation: InstallationEstimate[];
  extras: ExtraQuantity[];
  warnings: string[];
}

export interface BudgetItem { id: string; createdAt: string; input: ProjectInput; product: Product; result: CalculationResult }

export interface QuoteLine {
  id: string;
  name: string;
  measure?: string;
  unit: string;
  quantity: number;
  unitPriceUSD: number | null;
  subtotalUSD: number | null;
  kind: MaterialKind;
  note: string;
  netAreaM2?: number;
  purchasedCoverageM2?: number;
  wasteAreaM2?: number;
  roundingExcessM2?: number;
}

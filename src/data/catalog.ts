import type { ExtraRule, FamilyId, InstallationRule, Product, Texture } from '../types/calculator';

/** Fuente: «Base_Maestra_Productos_Decokasa (BORRADOR 2) (1).xlsx». Precio = PVP (precio almacén). Medida de las cuatro adhesivas actualizada por indicaciones del cliente (2026-12-28), prevalece sobre el Excel. */
export const CATALOG_VERSION = 'decokasa-base-maestra-2026-11-v1';
/** Versiones anteriores cuyos cálculos guardados se pueden migrar. */
export const LEGACY_CATALOG_VERSIONS = ['decokasa-manual-2026-10-v1'];
/** Presentaciones renombradas respecto al catálogo anterior. */
export const LEGACY_PRODUCT_IDS: Record<string, string> = { 'geometrico-design': 'geometrico-premium', 'wpc-290': 'wpc-ranurado' };

const gorillax = (panelsPerUnit: number): InstallationRule => ({ label: 'Gorillax', unit: 'unidad', panelsPerUnit });
const gorillaxExtra = (panelsPerUnit: number): ExtraRule => ({ id: 'gorilax', panelsPerUnit });

interface PanelSpec {
  id: string;
  name: string;
  family: FamilyId;
  widthM: number;
  heightM: number;
  measureLabel: string;
  published: number;
  priceUSD: number;
  texture: Texture;
  description: string;
}

function panel(spec: PanelSpec, details: Partial<Product>): Product {
  const { published, ...rest } = spec;
  return {
    ...rest,
    coverageM2: Number((spec.widthM * spec.heightM).toFixed(6)),
    publishedCoverageM2: published,
    saleUnit: 'pieza',
    environment: 'Interior',
    installation: 'Gorillax',
    installationQuantity: '—',
    installationRules: [],
    extras: [],
    complements: [],
    combinations: [],
    technicalNotes: [],
    ...details,
  };
}

const pvc = (id: string, name: string, priceUSD: number, texture: Texture, description: string) => panel(
  { id, name, family: 'pvc', widthM: 1.22, heightM: 2.44, measureLabel: '1,22 × 2,44 m', published: 2.98, priceUSD, texture, description },
  {
    installationQuantity: '1 Gorillax × lámina',
    installationRules: [gorillax(1)],
    extras: [gorillaxExtra(1)],
    complements: ['Perfiles de acabado', 'Perfil de luz'],
    combinations: ['WPET', 'WPC', 'Luz LED'],
  },
);

const adhesive = (id: string, name: string, widthM: number, heightM: number, measureLabel: string, published: number, priceUSD: number, texture: Texture, description: string) => panel(
  { id, name, family: 'adhesivas', widthM, heightM, measureLabel, published, priceUSD, texture, description },
  {
    installation: 'Autoadhesiva',
    installationQuantity: 'No requiere',
    complements: ['Cinta metálica para uniones'],
    combinations: ['WPET', 'WPC'],
  },
);

const geometric = (id: string, name: string, widthM: number, heightM: number, measureLabel: string, published: number, priceUSD: number, perGorillax: number, combinations: string[], description: string) => panel(
  { id, name, family: 'geometricos', widthM, heightM, measureLabel, published, priceUSD, texture: 'geometric', description },
  {
    installation: 'Gorillax o tornillos',
    installationQuantity: `1 Gorillax × ${perGorillax} paneles`,
    installationRules: [gorillax(perGorillax)],
    extras: [gorillaxExtra(perGorillax)],
    combinations,
  },
);

const wpet = (size: 'S' | 'M' | 'L', widthCm: number, published: number, priceUSD: number) => panel(
  { id: `wpet-${size.toLowerCase()}`, name: `WPET ${size}`, family: 'wpet', widthM: widthCm / 100, heightM: 2.9, measureLabel: `2,90 × ${widthCm} cm`, published, priceUSD, texture: 'slats', description: `Panel decorativo WPET de ${widthCm} cm de ancho.` },
  {
    installationQuantity: '1 Gorillax × 3 paneles',
    installationRules: [gorillax(3)],
    extras: [gorillaxExtra(3)],
    combinations: ['Láminas PVC', 'Luz LED'],
  },
);

const wpc = (id: string, name: string, heightM: number, measureLabel: string, published: number, priceUSD: number, texture: Texture, description: string) => panel(
  { id, name, family: 'wpc', widthM: 0.15, heightM, measureLabel, published, priceUSD, texture, description },
  {
    installation: 'Gorillax / silicona estructural o vinchas',
    installationQuantity: '1 Gorillax × 3 paneles / 3 vinchas',
    installationRules: [gorillax(3), { label: 'Vinchas', unit: 'unidad', unitsPerPanel: 3, alternative: true }],
    extras: [gorillaxExtra(3), { id: 'vinchas-wpc', unitsPerPanel: 3 }, { id: 'perfiles-wpc' }],
    complements: ['Filo WPC', 'Perfil de luz', 'Luces LED'],
    combinations: ['Láminas PVC', 'Perfiles de luz', 'Luz LED'],
  },
);

const stone = (id: string, name: string, priceUSD: number, texture: Texture, details: Partial<Product>, description: string) => panel(
  { id, name, family: 'piedras', widthM: 0.6, heightM: 1.2, measureLabel: '60 × 1,20 m', published: 0.72, priceUSD, texture, description },
  { complements: ['Luz LED'], ...details },
);

export const PRODUCTS: Product[] = [
  pvc('pvc-prime', 'Lámina PVC Prime', 43.7, 'marble', 'Línea Prime de revestimiento PVC para interiores.'),
  pvc('pvc-delux', 'Lámina PVC Deluxe', 34.5, 'marble-dark', 'Línea Deluxe de revestimiento PVC para interiores.'),
  pvc('pvc-premium', 'Lámina PVC Premium', 43.7, 'marble', 'Línea Premium de revestimiento PVC para interiores.'),
  pvc('pvc-bambu', 'Lámina PVC Bambú', 17.25, 'bamboo', 'Lámina decorativa PVC Bambú para interiores.'),

  adhesive('adhesiva-3m', 'Lámina Adhesiva 3M', 1.2, 3, '1,20 × 3,00 m', 3.6, 29.9, 'wood', 'Formato de tres metros con instalación autoadhesiva.'),
  adhesive('adhesiva-monocromatica', 'Lámina Adhesiva Monocromática', 1.2, 2.6, '1,20 × 2,60 m', 3.12, 33.93, 'marble', 'Lámina autoadhesiva de un solo tono.'),
  adhesive('adhesiva-maderada', 'Lámina Adhesiva Maderada', 1.2, 2.6, '1,20 × 2,60 m', 3.12, 32.2, 'wood', 'Lámina autoadhesiva con acabado de madera.'),
  adhesive('adhesiva-figuras', 'Lámina Adhesiva de Figuras', 1.2, 2.6, '1,20 × 2,60 m', 3.12, 46, 'geometric', 'Lámina autoadhesiva con diseños de figuras.'),
  adhesive('adhesiva-clasica', 'Lámina Adhesiva Clásica', 1.2, 2.6, '1,20 × 2,60 m', 3.12, 29.9, 'marble', 'Lámina autoadhesiva de línea clásica.'),

  geometric('geometrico-ax', 'Panel Geométrico Design AX', 0.6, 0.6, '60 × 60 cm', 0.36, 38.61, 8, ['PVC', 'WPET', 'WPC', 'Luz LED'], 'Módulo geométrico Design AX de 60 × 60 cm.'),
  geometric('geometrico-clasico', 'Panel Geométrico Clásico', 0.6, 0.6, '60 × 60 cm', 0.36, 12.65, 8, ['PVC', 'WPET', 'WPC', 'Luz LED'], 'Módulo geométrico clásico de 60 × 60 cm.'),
  geometric('geometrico-premium', 'Panel Geométrico Premium', 0.6, 2.6, '60 × 2,60 m', 1.56, 46, 2, ['PVC', 'WPET', 'Luz LED'], 'Panel geométrico de gran formato para interiores.'),

  wpet('S', 16, 0.46, 16.1),
  wpet('M', 20, 0.58, 20.7),
  wpet('L', 30, 0.87, 32.2),

  panel(
    { id: 'wpc-exterior', name: 'WPC Exterior', family: 'exteriores', widthM: 0.22, heightM: 2.9, measureLabel: '2,90 × 22 cm', published: 0.63, priceUSD: 46, texture: 'slats-dark', description: 'Panel WPC para revestimientos exteriores.' },
    {
      environment: 'Exterior',
      installation: '4 vinchas, tornillos y tacos',
      installationQuantity: '4 vinchas × panel + 1 tornillo × vincha',
      installationRules: [{ label: 'Vinchas', unit: 'unidad', unitsPerPanel: 4 }, { label: 'Tornillos', unit: 'unidad', unitsPerPanel: 4 }],
      extras: [{ id: 'vinchas-ext', unitsPerPanel: 4 }, { id: 'perfiles-ext' }],
      complements: ['Perfiles de exterior'],
      combinations: ['Piedra PU', 'Luz LED'],
    },
  ),
  panel(
    { id: 'metal-siding', name: 'Metal Siding', family: 'exteriores', widthM: 0.39, heightM: 2.9, measureLabel: '2,90 × 39 cm', published: 1.13, priceUSD: 32.2, texture: 'siding', description: 'Revestimiento metálico para fachadas.' },
    {
      environment: 'Exterior',
      installation: 'Tornillos y tacos',
      installationQuantity: '15 tacos + 15 tornillos',
      extras: [{ id: 'perfil-siding' }, { id: 'recubrimiento-siding' }],
      complements: ['Perfil de unión', 'Perfil de inicio', 'Perfil de fin', 'Esquinas', 'Tapamarcos', 'Recubrimientos'],
    },
  ),
  {
    id: 'piso-pvc',
    name: 'Piso PVC Adhesivo',
    family: 'pisos',
    description: 'Piso autoadhesivo vendido en cajas completas de 5 m².',
    measureLabel: 'Caja de 5 m²',
    coverageM2: 5,
    publishedCoverageM2: 5,
    saleUnit: 'caja',
    priceUSD: 41.4,
    environment: 'Interior',
    installation: 'No requiere material adicional',
    installationQuantity: 'No requiere',
    installationRules: [],
    extras: [{ id: 'zocalo' }],
    complements: ['Zócalos'],
    combinations: [],
    technicalNotes: [],
    texture: 'wood',
  },
  panel(
    { id: 'cielo-pvc', name: 'Cielo Raso PVC', family: 'cielos', widthM: 0.25, heightM: 5.95, measureLabel: '25 cm × 5,95 m', published: 1.48, priceUSD: 19.44, texture: 'ceiling', description: 'Panel de PVC de 5,95 m de largo para cielo raso.' },
    {
      installation: 'Tornillos',
      installationQuantity: 'Según instalación',
      extras: [{ id: 'perfil-inicio-cielo' }, { id: 'perfil-union-cielo' }, { id: 'cornisa-cielo' }],
      technicalNotes: ['La estructura de soporte se define con el instalador. Esta estimación no constituye un diseño estructural.'],
    },
  ),

  stone('piedra-flexible', 'Piedra Flexible', 34.5, 'stone', { installationQuantity: '1 Gorillax × 4 paneles', installationRules: [gorillax(4)], extras: [gorillaxExtra(4)] }, 'Revestimiento de piedra flexible en formato de 60 × 120 cm.'),
  stone('piedra-pu', 'Piedra PU', 55.2, 'stone', { environment: 'Interior y exterior', installationQuantity: '1 Gorillax × 4 paneles', installationRules: [gorillax(4)], extras: [gorillaxExtra(4)] }, 'Panel de piedra PU para interiores y exteriores.'),
  stone('piedra-traslucida', 'Piedra Translúcida', 74.75, 'onyx', {
    installation: 'Material de instalación no disponible actualmente',
    installationQuantity: '—',
    technicalNotes: ['El material de instalación indicado no está disponible actualmente en DECOKASA. Consulta alternativas con tu asesor.'],
  }, 'Revestimiento translúcido para composiciones con iluminación.'),

  wpc('wpc-ranurado', 'WPC Ranurado', 2.9, '15 cm × 2,90 m', 0.43, 17.25, 'slats', 'Panel ranurado de 15 cm de ancho y 2,90 m de largo.'),
  wpc('wpc-golden', 'WPC Ranurado Golden Trim', 2.9, '15 cm × 2,90 m', 0.43, 20.7, 'slats-dark', 'Panel ranurado con detalle Golden Trim.'),
  wpc('wpc-small', 'WPC Small', 2.6, '15 cm × 2,60 m', 0.39, 12.65, 'slats-dark', 'Panel ranurado en formato de 2,60 m de largo.'),
];

export const findProduct = (id: string): Product | undefined => PRODUCTS.find(p => p.id === (LEGACY_PRODUCT_IDS[id] ?? id));
export const getProduct = (id: string): Product => findProduct(id) ?? PRODUCTS[0]!;

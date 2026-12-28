import type { ExtraItem } from '../types/calculator';

/**
 * Artículos de venta adicional (columna «VENTA ADICIONAL» de la Base Maestra).
 * Precio almacén = PVP de «COMISION ACTUALIZADO 2026», solo cuando el nombre coincide sin ambigüedad.
 * Los cuatro cambios de nombre/precio indicados por el cliente (2026-12-28) prevalecen sobre el Excel.
 * `priceUSD: null` se muestra como «Consultar con tu asesor» y no se inventa.
 */
export const EXTRAS: ExtraItem[] = [
  { id: 'gorilax', name: 'Gorillax · silicón estructural', unit: 'unidad', priceUSD: 13.23, code: 'GORILAX' },
  { id: 'vinchas-wpc', name: 'Vinchas para WPC', unit: 'unidad', priceUSD: 0.7, code: 'VINCHAS-WPC' },
  { id: 'perfiles-wpc', name: 'Filo WPC', unit: 'unidad', priceUSD: 9.2 },
  { id: 'vinchas-ext', name: 'Vinchas EXT', unit: 'unidad', priceUSD: 0.51 },
  { id: 'perfiles-ext', name: 'Perfiles de exterior', unit: 'unidad', priceUSD: 14.95 },
  { id: 'perfil-siding', name: 'Perfil Metal Siding (unión, inicio, fin, esquina y tapamarcos)', unit: 'unidad', priceUSD: 11.5, code: 'P-SD' },
  { id: 'recubrimiento-siding', name: 'Recubrimiento perfil Metal Siding', unit: 'unidad', priceUSD: 11.5, code: 'SDXX-REC-X' },
  { id: 'zocalo', name: 'Zócalo decorativo', unit: 'unidad', priceUSD: 6.33, code: 'WS' },
  { id: 'perfil-inicio-cielo', name: 'Ángulo', unit: 'unidad', priceUSD: 6.9 },
  { id: 'perfil-union-cielo', name: 'Perfil de unión para cielo raso', unit: 'unidad', priceUSD: 10.87, code: 'PUN-CR' },
  { id: 'cornisa-cielo', name: 'Cornisa para cielo raso', unit: 'unidad', priceUSD: 11.96, code: 'COR-CR' },
];

export const getExtra = (id: string): ExtraItem | undefined => EXTRAS.find(extra => extra.id === id);

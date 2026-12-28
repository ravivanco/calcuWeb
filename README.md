# Cotizador DECOKASA

Herramienta web para que los **clientes** calculen y coticen revestimientos DECOKASA a **precio almacén** y contacten a un asesor para obtener un descuento. React, TypeScript y Vite; sin servidor.

## Ejecutar

Requiere Node.js 22.12 o posterior.

```powershell
npm ci
npm run dev        # http://localhost:3000
npm test           # pruebas unitarias
npm run test:e2e   # pruebas de navegador (Chrome instalado)
npm run build      # compilación en dist/
```

## Flujo

Material → Medidas → Instalación → Venta adicional → Cotización.

- **Material**: 25 presentaciones con medida, cobertura y precio almacén (PVP). Las variantes con la misma medida y distinto precio son opciones separadas.
- **Medidas**: ancho × alto o m², varias superficies y descuento de puertas o ventanas. Desperdicio fijo del 10% y compra de piezas o cajas completas.
- **Instalación**: cantidad aproximada de la Base Maestra y su cálculo para las piezas del cliente (p. ej. «7 Gorillax o 63 vinchas»), más complementos y combinaciones recomendados con la nota del borrador.
- **Venta adicional**: Gorillax, vinchas, perfiles, zócalos… Solo se suman si el cliente los marca. Sin precio confirmado: «Precio con tu asesor».
- **Cotización**: total a precio almacén, presupuesto acumulado, CSV e impresión con membrete.
- **Obtén un descuento**: oferta flotante con el asesor asignado y WhatsApp con la cotización ya escrita.

## Asesores y rotación

`src/data/advisors.ts`: 22 asesores con grupo y teléfono empresarial (sin cédulas). Ciclo de 33 turnos por round-robin ponderado: Wendy Chicaiza y Nataly Franco 3 turnos, demás CRM 2, Freelance 1. El turno avanza cada 5 minutos, así que clientes que llegan en momentos distintos reciben asesores sucesivos; cada navegador conserva su asesor 30 días (`src/hooks/useAdvisor.ts`). Sin servidor no existe un contador compartido: el reparto es estadístico, no exacto.

## Fuentes de datos

| Archivo | Uso |
|---|---|
| `src/data/catalog.ts` | Base Maestra «(BORRADOR 2) (1)»: precios PVP, medidas, instalación, recomendaciones. La medida de cuatro adhesivas (1,20 × 2,60 m) es indicación del cliente del 2026-12-28 y prevalece sobre el Excel. |
| `src/data/extras.ts` | Venta adicional con PVP de «COMISION ACTUALIZADO 2026» cuando el nombre coincide; Vinchas EXT, Perfiles de exterior, Ángulo y Filo WPC, por indicación del cliente (2026-12-28). |
| `src/data/advisors.ts` | Asesores y rotación. |

Para cambiar precios o asesores se editan estos archivos y se vuelve a compilar.

## Persistencia

`localStorage['decokasa_workspace_v2']` guarda medidas, adicionales y presupuesto (los precios siempre se leen del catálogo). Los datos de la versión anterior se migran: se descartan vendedor, precios manuales y complementos antiguos, y las presentaciones renombradas se resuelven. `localStorage['decokasa_asesor_v1']` guarda el asesor asignado.

## Privacidad

La aplicación se ejecuta en el navegador del cliente: todo lo que está en `src/` es público. No incluir precio asesor, precio local, comisiones ni cédulas. Los documentos internos de `documentos/` con esos datos están excluidos de git.

## Diseño y evidencias

`PRODUCT.md`, `DESIGN.md`, `design-tokens.json`, `src/styles/tokens.css`. Capturas en `artifacts/capturas/` y PDF de prueba en `artifacts/cotizacion-verificada.pdf`.

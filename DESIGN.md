# Diseño DECOKASA

Cotizador para clientes finales. Prioriza elegir, medir y cotizar; la única pieza promocional es la oferta flotante del asesor.

## Dirección aplicada
Catálogo compacto de muestras, formulario continuo y cotización lateral fija (composición A, conservada). Cada presentación muestra medida, cobertura, uso y **precio almacén**; las variantes de igual medida se distinguen por acabado y precio. En móvil la cotización queda debajo del formulario.

## Paleta (documentos/paletaColores.jpeg)
- **#FFD100 amarillo**: acción principal, selección, avatar del asesor, insignia de la oferta.
- **#515151 gris oscuro**: texto principal, chips de selección, botón flotante, enlace de WhatsApp, bloque del logo impreso.
- **#6C6B6D gris medio**: texto secundario (5,3:1 sobre blanco).
- Fondos neutros (#F4F4F3, #F2F2F2), tinte amarillo #FFF6CC para estados seleccionados, #8A6A00 para texto ocre accesible.
Los tokens están en `src/styles/tokens.css` y `design-tokens.json`; los colores fijos anteriores de tono verdoso o beige se sustituyeron por tokens.

## Oferta flotante
Píldora gris oscuro con insignia amarilla, abajo a la derecha. Un solo momento de movimiento: entra deslizándose (700 ms, ease-out expo) y un brillo la recorre tres veces con pausa. Al pulsarla se abre una tarjeta no modal (Escape o clic fuera la cierran; el foco vuelve al botón) con el asesor asignado y el botón de WhatsApp. Movimiento reducido: sin entrada ni brillo. En escritorio la cotización fija termina por encima de la píldora.

## Impresión
Membrete: bloque gris oscuro con el logo blanco y eslogan, filete amarillo, partidas con medida, recuadro del asesor y pie con sucursales, celular y web.

## Recursos
- `public/brand/decokasa-logo.png` y `decokasa-logo-blanco.png`: logos oficiales recortados a su contenido.
- `public/images/materiales-ilustrativos.png`: atlas ilustrativo de nueve familias (sin acabados oficiales).

## Movimiento general
Transiciones CSS de 120–200 ms para selección y detalles. Sin animar cifras al escribir. Foco visible y movimiento reducido respetados.

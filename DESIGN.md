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
Hasta 1000 px, una barra inferior de fondo sólido reúne el total del cálculo actual y el botón «Obtén un descuento». El total enlaza con la cotización y muestra «—» si el cálculo es inválido. La barra mide unos 64 px más el área segura inferior. La página reserva ese espacio al pie y al desplazar campos enfocados. Con una altura de 450 px o menos, la barra pasa al flujo de la página.

Desde 1001 px, la píldora gris oscuro con insignia amarilla queda abajo a la derecha, debajo del aviso de precios referenciales al cargar. Entra deslizándose durante 700 ms con la curva ease-out expo y un brillo la recorre tres veces. En ambos tamaños, el botón abre una tarjeta con el asesor asignado y su enlace a WhatsApp. Se cierra con Escape, el botón de cierre o un clic fuera. El foco vuelve al botón al cerrar, salvo si el clic ya movió el foco a otro control. Se desactivan la entrada y el brillo con movimiento reducido. La oferta se oculta al imprimir.

## Impresión
Membrete: bloque gris oscuro con el logo blanco y eslogan, filete amarillo, partidas con medida, recuadro del asesor y pie con sucursales, celular y web.

## Recursos
- `public/brand/decokasa-logo.png` y `decokasa-logo-blanco.png`: logos oficiales recortados a su contenido.
- `public/images/materiales-ilustrativos.png`: atlas ilustrativo de nueve familias (sin acabados oficiales).

## Movimiento general
Transiciones CSS de 120–200 ms para selección y detalles. Sin animar cifras al escribir. Foco visible y movimiento reducido respetados.

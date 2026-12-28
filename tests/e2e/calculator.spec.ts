import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const summary = (page: Page) => page.getByRole('complementary', { name: 'Resumen de cotización' });
const total = (page: Page) => summary(page).locator('.estimate-total');
async function noOverflow(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true); }

// Asesor fijo para que las pruebas no dependan del turno de la rotación.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('decokasa_asesor_v1')) localStorage.setItem('decokasa_asesor_v1', JSON.stringify({ id: 'wendy-chicaiza', assignedAt: new Date().toISOString() }));
  });
});

test('precio almacén por variante, sin selector de vendedor ni campos eliminados', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.site-footer>span').first()).toHaveText('DECOKASA · Decoración de interiores');
  await expect(page.getByRole('combobox', { name: 'Vendedor' })).toHaveCount(0);
  await expect(page.getByText('misma medida, distinto acabado y precio')).toBeVisible();
  const cards = page.getByRole('group', { name: 'Presentación de material' }).getByRole('button');
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0)).toContainText(/43[,.]70/);
  await expect(cards.nth(3)).toContainText(/17[,.]25/);
  await expect(total(page)).toHaveText(/174[,.]80/);
  await page.getByRole('button', { name: /Seleccionar Lámina PVC Bambú/ }).click();
  await expect(total(page)).toHaveText(/69[,.]00/);
  await expect(page.locator('.store-price')).toContainText(/17[,.]25/);
  await expect(page.getByRole('spinbutton')).toHaveCount(0);
  await expect(page.getByPlaceholder('Por cotizar')).toHaveCount(0);
  for (const text of ['Calculadora de materiales', 'Mi presupuesto', 'Parámetros de cálculo', 'Cómo se calculó']) await expect(page.getByText(text, { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Piedras', exact: true }).click();
  await page.getByRole('button', { name: /Seleccionar Piedra Translúcida/ }).click();
  await expect(page.locator('.extras-empty')).toContainText('Consulta con tu asesor');
});

test('instalación, recomendaciones y venta adicional que solo se suma al marcarla', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Paneles WPC', exact: true }).click();
  await expect(total(page)).toHaveText(/414[,.]00/);
  await expect(page.locator('.install-estimate')).toContainText('7 Gorillax');
  await expect(page.locator('.install-estimate')).toContainText('63 vinchas');
  await expect(page.locator('.recommendation-note')).toContainText('recomendaciones opcionales');
  await expect(summary(page).getByText('Venta adicional')).toHaveCount(0);

  await page.getByRole('checkbox', { name: 'Sumar Gorillax · silicón estructural' }).check();
  await expect(total(page)).toHaveText(/506[,.]61/);
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Sumar Gorillax · silicón estructural' })).toBeChecked();
  await expect(total(page)).toHaveText(/506[,.]61/);

  await page.getByRole('checkbox', { name: 'Sumar Filo WPC' }).check();
  await page.getByLabel('Cantidad de Filo WPC', { exact: true }).fill('3');
  await expect(summary(page).getByText('precio por consultar')).toHaveCount(0);
  await expect(total(page)).toHaveText(/534[,.]21/);

  await page.getByRole('checkbox', { name: 'Sumar Gorillax · silicón estructural' }).uncheck();
  await expect(total(page)).toHaveText(/441[,.]60/);
  await page.getByRole('button', { name: 'Descontar puerta o ventana' }).click();
  await expect(page.locator('.install-estimate')).toContainText('6 Gorillax');
});

test('oferta flotante con el asesor recomendado y WhatsApp con la cotización', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: /Obtén un descuento/ });
  await expect(trigger).toBeVisible();
  await expect(page.locator('.discount-offer')).toHaveClass(/is-shown/);
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Obtén un descuento adicional' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Wendy Chicaiza');
  const href = await dialog.getByRole('link', { name: 'Escribir a Wendy por WhatsApp' }).getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\/593939139253\?text=/);
  expect(decodeURIComponent(href!.split('text=')[1]!)).toContain('Lámina PVC Prime (1,22 × 2,44 m): 4 piezas');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(summary(page).locator('.summary-advisor')).toContainText('Wendy Chicaiza');
  await expect(summary(page).locator('.summary-advisor')).toContainText('093 913 9253');
});

test('presupuesto, CSV e impresión con membrete, medidas y asesor', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { document.documentElement.dataset.printRequested = 'true'; }; });
  await page.goto('/');
  await page.getByRole('checkbox', { name: 'Sumar Gorillax · silicón estructural' }).check();
  await summary(page).getByRole('button', { name: 'Añadir al presupuesto' }).click();
  await expect(summary(page).getByRole('button', { name: 'Añadido al presupuesto' })).toBeVisible();
  await summary(page).getByRole('button', { name: /Guardados/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Presupuesto guardado' });
  await expect(dialog).toContainText('1,22 × 2,44 m');
  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Descargar CSV' }).click();
  const csv = await readFile((await (await downloadPromise).path())!, 'utf8');
  expect(csv).toContain('"Medida"');
  expect(csv).toContain('"1,22 × 2,44 m"');
  expect(csv).toContain('"43.7"');
  expect(csv).toContain('"52.92"');
  await dialog.getByRole('button', { name: 'Imprimir o guardar PDF' }).click();
  await expect(dialog).not.toBeVisible();
  expect(await page.locator('html').getAttribute('data-print-requested')).toBe('true');
  await page.emulateMedia({ media: 'print' });
  const sheet = page.locator('.print-sheet');
  await expect(page.locator('.screen-app')).not.toBeVisible();
  await expect(sheet.locator('.print-logo img')).toBeVisible();
  await expect(sheet).toContainText('Tu asesor DECOKASA: Wendy Chicaiza');
  await expect(sheet).toContainText('Medida: 1,22 × 2,44 m');
  await expect(sheet).toContainText('www.decokasaecuador.com');
  await expect(sheet).toContainText(/227[,.]72/);
  await page.pdf({ path: 'artifacts/cotizacion-verificada.pdf', format: 'A4', printBackground: true });
});

test('área directa, superficies múltiples, errores y decimales con coma', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Ancho superficie 1', { exact: true })).toHaveValue('3,5');
  await page.getByRole('button', { name: 'Pisos', exact: true }).click();
  await page.getByRole('button', { name: 'Superficie m²', exact: true }).click();
  await page.getByLabel('Área total superficie 1', { exact: true }).fill('12,5');
  await expect(summary(page).locator('.coverage-grid')).toContainText(/12[,.]5/);
  await page.getByRole('button', { name: 'Agregar superficie' }).click();
  await page.getByLabel('Ancho superficie 2', { exact: true }).fill('0');
  await expect(summary(page).getByRole('button', { name: 'Añadir al presupuesto' })).toBeDisabled();
  await expect(page.getByText('ingresa medidas mayores a cero.')).toBeVisible();
  await page.getByLabel('Ancho superficie 2', { exact: true }).fill('3');
  await expect(summary(page).getByRole('button', { name: 'Añadir al presupuesto' })).toBeEnabled();
});

for (const width of [320, 390]) {
  test(`barra inferior y etiquetas de familias a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const totalLink = page.getByRole('link', { name: /Total de la cotización/ });
    await expect(totalLink).toHaveAttribute('href', '#cotizacion');
    const initialTotal = await total(page).innerText();
    await expect(totalLink.locator('strong')).toHaveText(initialTotal);

    // Un presupuesto guardado no reemplaza el total del cálculo actual.
    await summary(page).getByRole('button', { name: 'Añadir al presupuesto' }).click();
    await page.getByRole('button', { name: 'Autoadhesivos', exact: true }).click();
    await expect(total(page)).not.toHaveText(initialTotal);
    await expect(totalLink.locator('strong')).toHaveText(await total(page).innerText());
    await page.getByLabel('Ancho superficie 1', { exact: true }).fill('0');
    await expect(total(page)).toHaveText('—');
    await expect(totalLink.locator('strong')).toHaveText('—');

    const overflowing = await page.locator('.family-button > span:not(.material-thumbnail)').evaluateAll(labels =>
      labels.filter(label => {
        const button = label.parentElement!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(label);
        return Array.from(range.getClientRects()).some(rect =>
          rect.left < button.left || rect.right > button.right || rect.top < button.top || rect.bottom > button.bottom
        );
      }).map(label => label.textContent)
    );
    expect(overflowing).toEqual([]);
    await noOverflow(page);
  });
}

test('la barra deja visible el pie de página al llegar al final a 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  const footer = (await page.locator('.site-footer').boundingBox())!;
  const offer = page.locator('.discount-offer');
  await expect(offer).toHaveCSS('position', 'fixed');
  const bar = (await offer.boundingBox())!;
  expect(footer.y).toBeGreaterThanOrEqual(0);
  expect(footer.y + footer.height).toBeLessThanOrEqual(bar.y + 1);
});

test('la oferta deja visible el aviso de precios al cargar a 1440 × 1000', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.discount-offer')).toHaveClass(/is-shown/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  const note = page.locator('.estimate-footnote');
  await expect(note).toBeInViewport({ ratio: 1 });
  const footnote = (await note.boundingBox())!;
  const offer = (await page.locator('.discount-trigger').boundingBox())!;
  const overlaps = offer.x < footnote.x + footnote.width && footnote.x < offer.x + offer.width
    && offer.y < footnote.y + footnote.height && footnote.y < offer.y + offer.height;
  expect(overlaps).toBe(false);
});

test('los precios de venta adicional llegan al borde derecho a 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const prices = page.locator('.extra-row .extra-price');
  expect(await prices.count()).toBeGreaterThan(0);
  const offsets = await prices.evaluateAll(elements => elements.map(price =>
    Math.abs(price.getBoundingClientRect().right - price.closest('.extra-row')!.getBoundingClientRect().right)
  ));
  for (const offset of offsets) expect(offset).toBeLessThanOrEqual(2);
});

test('accesibilidad, escritorio y móvil sin desbordamiento; capturas', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Paneles WPC', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Sumar Gorillax · silicón estructural' }).check();
  await expect(page.locator('.discount-offer')).toHaveClass(/is-shown/);
  await noOverflow(page);
  const desktopAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(desktopAudit.violations).toEqual([]);
  await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); window.scrollTo(0, 0); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'artifacts/capturas/decokasa-escritorio.png', fullPage: true });

  // Con la cotización ya fija (tras desplazarse), la oferta flotante no la tapa.
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(100);
  const sidebar = await summary(page).boundingBox();
  const offer = await page.locator('.discount-trigger').boundingBox();
  expect(sidebar!.y + sidebar!.height).toBeLessThanOrEqual(offer!.y + 1);

  await page.getByRole('button', { name: /Obtén un descuento/ }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'artifacts/capturas/decokasa-oferta.png' });
  await page.keyboard.press('Escape');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await noOverflow(page);
  const targets = await page.locator('button:visible, a.icon-button:visible').evaluateAll(elements => elements
    .map(el => ({ name: el.getAttribute('aria-label') || el.textContent, width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height }))
    .filter(el => el.width < 43 || el.height < 43));
  expect(targets).toEqual([]);
  const mobileAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(mobileAudit.violations).toEqual([]);
  await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); window.scrollTo(0, 0); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'artifacts/capturas/decokasa-movil.png', fullPage: true });
  for (const width of [320, 768]) { await page.setViewportSize({ width, height: 844 }); await noOverflow(page); }
  await page.setViewportSize({ width: 844, height: 390 });
  await noOverflow(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.locator('.product-card').first().evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s');
  expect(errors).toEqual([]);
});

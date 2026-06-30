import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

/**
 * Two happy-path journeys against a real build with a fresh in-memory DB
 * (see playwright.config.ts). Each test starts from a clean demo dashboard:
 * beforeEach deletes any widgets left by a prior test via the real CRUD API,
 * so the suite is order-independent despite sharing one server process.
 */

interface WidgetDTO {
  id: string;
}

/** Wipe the demo user's widgets through the public API → every test starts empty. */
async function resetDemoDashboard(request: APIRequestContext): Promise<void> {
  const login = await request.post('/api/auth/login', {
    data: { username: 'demo', password: 'demo' },
  });
  expect(login.ok()).toBeTruthy();
  const widgets = (await (await request.get('/api/widgets')).json()) as WidgetDTO[];
  for (const w of widgets) {
    await request.delete(`/api/widgets/${w.id}`);
  }
}

/** UI login as demo/demo and land on the dashboard. */
async function login(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByLabel('Username').fill('demo');
  await page.getByLabel('Password').fill('demo');
  await page.getByRole('button', { name: 'Sign in' }).click();
  // The header's add button only exists once the dashboard has rendered.
  await expect(addWidgetButton(page)).toBeVisible();
}

/** The header (banner) add button — unambiguous even when the empty-state CTA is also present. */
function addWidgetButton(page: Page) {
  return page.getByRole('banner').getByRole('button', { name: '+ Add widget' });
}

/** A mosaic tile's title — react-mosaic echoes the text in a few nodes, the heading is the single one. */
function widgetTitle(page: Page, title: string) {
  return page.getByRole('heading', { name: title });
}

/** Open the Add-widget modal, pick a type (+ optional symbols), confirm. */
async function addWidget(page: Page, typeLabel: string, symbols: string[] = []): Promise<void> {
  await addWidgetButton(page).click();
  await expect(page.getByRole('heading', { name: 'Add widget' })).toBeVisible();
  await page.getByRole('button', { name: typeLabel }).click();
  for (const symbol of symbols) {
    await page.getByRole('button', { name: symbol, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Add widget' })).toBeHidden();
}

test.beforeEach(async ({ request }) => {
  await resetDemoDashboard(request);
});

test('login → add widget → see live data → edit notes → reload persists', async ({ page }) => {
  await login(page);
  await expect(page.getByText('Your dashboard is empty')).toBeVisible();

  // A datagrid on AAPL: history loads (synthetic), then WS ticks fill in a live price.
  await addWidget(page, 'Data grid', ['AAPL']);
  await expect(widgetTitle(page, 'DATAGRID · AAPL')).toBeVisible();
  // ▲/▼ + a percentage only renders once a real tick has set the price → proves realtime.
  await expect(page.getByText(/[▲▼]\s*\d+\.\d{2}%/).first()).toBeVisible({ timeout: 15_000 });

  // A text widget whose notes we edit, save, and expect to survive a reload.
  await addWidget(page, 'Trade notes');
  await expect(widgetTitle(page, 'TEXT · notes')).toBeVisible();

  const note = 'E2E persisted note';
  await page.getByText('No notes yet — click Edit.').hover();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('textbox', { name: 'Notes' }).fill(note);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(note)).toBeVisible();

  // Reload: cookie keeps us signed in, dashboard rehydrates from the DB.
  await page.reload();
  await expect(widgetTitle(page, 'TEXT · notes')).toBeVisible();
  await expect(page.getByText(note)).toBeVisible();
  await expect(widgetTitle(page, 'DATAGRID · AAPL')).toBeVisible();
});

test('login → delete widget → reload keeps it gone', async ({ page }) => {
  await login(page);
  await expect(page.getByText('Your dashboard is empty')).toBeVisible();

  await addWidget(page, 'Data grid', ['AAPL']);
  await expect(widgetTitle(page, 'DATAGRID · AAPL')).toBeVisible();

  await page.getByRole('button', { name: 'Remove widget' }).click();
  await expect(widgetTitle(page, 'DATAGRID · AAPL')).toHaveCount(0);
  await expect(page.getByText('Your dashboard is empty')).toBeVisible();

  // Reload: the deletion was persisted, so the dashboard is still empty.
  await page.reload();
  await expect(page.getByText('Your dashboard is empty')).toBeVisible();
  await expect(widgetTitle(page, 'DATAGRID · AAPL')).toHaveCount(0);
});

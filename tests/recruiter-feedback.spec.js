import { test, expect } from './fixtures.js';
import { caseHighlights } from '../src/case-narratives.js';
import { caseFeatureEvidence } from '../src/case-feature-evidence.js';
import { explainCaseScreen } from '../src/case-screen-context.js';

test('selected feature previews retain authored context within a short scan', () => {
  for (const id of [...Object.keys(caseFeatureEvidence), 'crosstab']) {
    const copy = caseHighlights[id];
    for (const key of ['problem', 'role', 'decision', 'evidence']) {
      const text = `${copy[key]}${key === 'evidence' && copy.source ? ` ${copy.source.label}` : ''}`;
      expect(text.trim().split(/\s+/).length, `${id}: ${key}`).toBeLessThanOrEqual(14);
    }
    const words = ['purpose', 'problem', 'role', 'decision', 'evidence', 'screen']
      .filter(key => copy[key]).map(key => copy[key]).concat(copy.source?.label || []).join(' ').split(/\s+/).length;
    expect(words, id).toBeLessThanOrEqual(65);
    if (caseFeatureEvidence[id]) expect(explainCaseScreen(caseFeatureEvidence[id].src)).not.toBe('');
  }
});

test('Analytics+ keeps end-to-end ownership while showing only selected features', async ({ page }) => {
  await page.goto('/analytics-plus.html');
  await expect(page.locator('.case-hero')).toContainText('End-to-end Analytics+ UX/UI');
  await expect(page.locator('.case-fast-read')).toContainText('selected features shown');
  await expect(page.locator('.case-fast-read')).toContainText('Live product: Chart Wizard, KPI presets, Storyboard and Gantt publicly documented.');
  await expect(page.locator('.case-summary')).toContainText('I owned end-to-end Analytics+ UX/UI');
  await expect(page.locator('#recommended-story')).not.toContainText('Sources verify');
  await page.getByRole('button', { name: 'Walkthrough', exact: true }).first().click();
  const player = page.getByRole('dialog');
  await expect(player.locator('.cod-film-captions')).toContainText('I worked on Analytics Plus');
  await expect(player.locator('.cod-film-captions')).toContainText('end to end');
  await expect(player.locator('.cod-film-captions')).not.toContainText("I didn't design the whole product");
  await expect(player.locator('.case-player-error')).toHaveCount(0);
});

test('Storyboard and both Gantt products show complete design ownership without expanding Cross-tab scope', async ({ page }) => {
  for (const [route, ownership] of [
    ['storyboard', 'Complete Storyboard UX/UI ownership'],
    ['gantt', 'Complete Analytics+ Gantt UX/UI ownership'],
    ['powertable', 'Complete Gantt and Resource Gantt UX/UI ownership']
  ]) {
    await page.goto(`/${route}.html`);
    await expect(page.locator('.case-fast-read')).toContainText(ownership);
  }
  await expect(page.locator('.case-fast-read')).toContainText('Cross-tab contribution');
  await page.goto('/analytics-plus.html');
  for (const [feature, ownership] of [
    ['storyboard', 'Complete Storyboard UX/UI ownership'],
    ['gantt', 'Complete Analytics+ Gantt UX/UI ownership']
  ]) {
    await expect(page.locator(`[data-feature="${feature}"] .case-feature-story`)).toContainText(ownership);
  }
});

test('Backlog explains its purpose without repeating the full case narrative', async ({ page }) => {
  await page.goto('/powertable.html#product-tasks');
  const feature = page.locator('[data-feature="backlog"]');
  await expect(feature.locator('.case-feature-purpose')).toContainText('tasks without dates');
  await expect(feature.locator('.case-feature-story')).toContainText(caseHighlights.backlog.decision);
  await expect(feature.locator('.case-screen-explanation')).toHaveText(caseHighlights.backlog.screen);
  await feature.getByRole('link', { name: 'View screens' }).click();
  await expect(page.locator('.case-fast-read')).toContainText(caseHighlights.backlog.problem);
  await expect(page.locator('.case-fast-read')).toContainText('production persistence is unverified');
  await expect(page.locator('main details,.case-chapter')).toHaveCount(0);
});

test('flagship cases lead with original work and keep official context and company recognition separate', async ({ page }) => {
  for (const [route, original, source, story] of [
    ['powertable', '/assets/fabric-mapping-time-entries.png', '/assets/powertable-official-gantt.webp', '/column-mapping.html'],
    ['analytics-plus', '/assets/wizard-chart-family.png', '/assets/analytics-plus-official-dashboard.webp', '/analytics.html']
  ]) {
    await page.goto(`/${route}.html`);
    const hero = page.locator('.case-hero-preview');
    await expect(hero.locator('img')).toHaveAttribute('src', original);
    await expect(hero.locator('figcaption')).toContainText('Original design');
    await expect(hero.locator('.case-product-context-link a')).toHaveAttribute('href', source);
    await expect(hero.locator('.case-product-context-link')).toContainText('product context only');
    const recommended = page.locator('#recommended-story');
    await expect(recommended).toContainText('Start here');
    await expect(recommended.locator('dt')).toHaveText(['Constraint', 'Decision', 'Trade-off']);
    await expect(recommended.locator('.case-delivery-evidence')).not.toContainText(/not authorship|not supplied|unmeasured/);
    await expect(page.locator('.case-summary')).toContainText('I owned end-to-end');
    await expect(recommended.getByRole('link')).toHaveAttribute('href', story);
    const recognition = page.locator('.case-recognition-note:not(.case-product-recognition)');
    await expect(recognition).toContainText('Lumel');
    await expect(recognition).toContainText('2025');
    await expect(recognition).toContainText('not an individual design award');
    await expect(recognition.getByRole('link')).toHaveAttribute('href', 'https://lumel.com/best-overall-epm-vendor-2025/');
  }
});

test('public evidence links accompany feature points on product and dedicated cases without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const [product, features] of [
    ['powertable', [['mapping', 'column-mapping'], ['ganttPanel', 'gantt-configuration'], ['resourcePanel', 'resource-configuration']]],
    ['analytics-plus', [['wizard', 'analytics'], ['storyboard', 'storyboard'], ['gantt', 'gantt'], ['presentation', 'presentation'], ['kpi', 'kpi']]]
  ]) {
    await page.goto(`/${product}.html`);
    for (const [id] of features) {
      const source = caseHighlights[id].source;
      const link = page.locator(`[data-feature="${id}"] .case-public-source`);
      await expect(link).toHaveAttribute('href', source.url);
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    if (product === 'powertable') {
      await expect(page.locator('[data-feature="baselines"] .case-public-source')).toHaveCount(0);
      await expect(page.locator('[data-feature="baselines"]')).toContainText('not a confirmed release');
    } else {
      await expect(page.locator('#recommended-story')).toContainText('v4.2, November 2024');
      const recognition = page.locator('.case-product-recognition');
      await expect(recognition).toContainText('Product recognition');
      await expect(recognition).toContainText('#1 in Comparison · 9.1');
      await expect(recognition).toContainText('Snapshot shared 30 Nov 2026');
      await expect(recognition.getByRole('link')).toHaveAttribute('href', 'https://okviz.com/index/best/');
      await expect(recognition).not.toContainText(/#1.*all Power BI|individual award/);
    }
    for (const [id, route] of features) {
      await page.goto(`/${route}.html`);
      const brief = page.locator('.case-fast-read');
      await expect(brief).toContainText(caseHighlights[id].evidence);
      await expect(brief.getByRole('link')).toHaveAttribute('href', caseHighlights[id].source.url);
    }
  }
  await context.close();
});

test('home recommends one story per enterprise product without requiring cover motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-introduction')).toContainText('end-to-end enterprise UX/UI for live');
  await expect(page.locator('#project-planning')).toContainText('connect tasks, time and people');
  await expect(page.locator('#project-planning .product-my-work')).toContainText('End-to-end Gantt & Resource Gantt UX/UI; Cross-tab contribution.');
  await expect(page.locator('#project-analytics')).toContainText('only their question');
  await expect(page.locator('#project-analytics .product-my-work')).toContainText('End-to-end Analytics+ UX/UI ownership');
  await expect(page.locator('.product-story-start')).toHaveText(['Start with column mapping →', 'Start with Chart Wizard →']);
  for (const card of await page.locator('#project-planning, #project-analytics').all()) {
    const image = card.locator('.cover-screen img');
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(node => node.decode());
    await expect(image).toBeVisible();
  }
  await page.goto('/about.html');
  await expect(page.locator('.about-reference-copy')).toContainText('owned end-to-end');
  await expect(page.locator('.about-reference-copy')).toContainText('Gantt and Resource Gantt UX/UI');
  await expect(page.locator('.about-reference-copy')).toContainText('Cross-tab contribution');
});

test('exploration and contribution boundaries stay visible in the brief, not behind a disclosure', async ({ page }) => {
  for (const [route, note] of [
    ['gantt-baselines', 'exploration, not a confirmed release'],
    ['crosstab', 'no dedicated interface supplied'],
    ['cod-shield', 'no active protection or user testing'],
    ['bikecare', 'outcomes remain untested'],
    ['analytics-spatial', 'usability remain unvalidated']
  ]) {
    await page.goto(`/${route}.html`);
    await expect(page.locator('.case-fast-read dd').last()).toContainText(note);
    await expect(page.locator('.case-fast-read')).toBeVisible();
    await expect(page.locator('main details')).toHaveCount(0);
  }
});

test('conditional formatting keeps the original editor without implying an after-Apply result', async ({ page }) => {
  await page.goto('/powertable.html#product-resources');
  const feature = page.locator('[data-feature="formatting"]');
  const image = feature.locator('img');
  await image.scrollIntoViewIfNeeded();
  await image.evaluate(node => node.decode());
  await expect(image).toHaveAttribute('src', '/assets/fabric-conditional-rule.png');
  await expect(image).toHaveAttribute('alt', /Schedule Hours greater than zero/);
  expect(await image.evaluate(node => [node.naturalWidth, node.naturalHeight])).toEqual([612, 823]);
  await expect(feature.locator('.case-screen-explanation')).toContainText('not overload');
  await expect(feature.locator('.case-feature-story')).toContainText('an after-Apply result is not shown');
  await feature.getByRole('link', { name: 'View screens' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/gantt-conditional-formatting\.html$/);
  await expect(page.locator('.case-fast-read')).toContainText(caseHighlights.formatting.role);
});

for (const width of [320, 390, 768, 1440]) {
  test(`compact invitations remain in the opening viewport at ${width}px`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of ['powertable', 'analytics-plus', 'column-mapping', 'resource-configuration',
      'gantt-conditional-formatting', 'analytics', 'bikecare', 'cod-shield', 'analytics-spatial']) {
      await page.goto(`/${route}.html`);
      const entry = page.locator('.case-watch-entry');
      const button = entry.getByRole('button', { name: 'Walkthrough', exact: true });
      await expect(button).toBeInViewport();
      expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(48);
      await expect(entry.locator('.walkthrough-entry-note')).toHaveCount(0);
      await expect(entry).not.toContainText(/under\s+3\s+minutes/i);
      await expect(button).toHaveAccessibleDescription(/recorded narration.*captions/);
      await expect(entry.locator('.walkthrough-guide')).toHaveCount(0);
      const alternate = entry.locator('.case-read-link,.case-prototype-trigger');
      await expect(alternate).toHaveCount(1);
      await expect(alternate).toBeInViewport();
      const hero = await page.locator('main > .case-hero').boundingBox();
      const entryBox = await entry.boundingBox();
      expect(entryBox.y).toBeGreaterThanOrEqual(hero.y);
      if (width > 900) {
        const preview = await page.locator('.case-presentation-hero').boundingBox();
        expect(entryBox.x + entryBox.width).toBeLessThanOrEqual(preview.x);
      }
    }
  });
}

for (const width of [320, 1440]) {
  test(`COD prototype keeps all four app-specific editable flows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/cod-shield.html#prototype');
    const dialog = page.getByRole('dialog', { name: 'COD Shield simulation', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Choose a proposed partner app' }).getByRole('button')).toHaveCount(4);
    await dialog.getByRole('button', { name: 'Try working flow', exact: true }).click();
    await dialog.getByRole('button', { name: 'Report without an order', exact: true }).click();
    const prototype = dialog.getByRole('region', { name: 'Amazon working COD Shield prototype', exact: true });
    const address = prototype.getByLabel('Affected home and unit', { exact: true });
    await expect(address).toBeEditable();
    await address.fill('Example home / Unit 7C');
    await prototype.getByRole('button', { name: 'Request support', exact: true }).click();
    await expect(prototype.getByRole('button', { name: 'Continue to residence review', exact: true })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Try prototype', exact: false })).toBeFocused();
    await expect(page.locator('main details')).toHaveCount(0);
  });
}

test('main-case endings retain the product-to-concept sequence', async ({ page }) => {
  await page.goto('/powertable.html');
  for (const route of ['analytics-plus', 'cod-shield', 'bikecare']) {
    const next = page.locator('.case-endcap-next');
    await expect(next).toHaveAttribute('href', `/${route}.html`);
    await next.click();
    await expect(page).toHaveURL(new RegExp(`/${route}\\.html$`));
  }
  await page.locator('.case-endcap-back').click();
  await expect(page).toHaveURL(/\/#work$/);
  await expect(page.locator('#work')).toBeInViewport();
});

import type { Locator, Page } from '@playwright/test'

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { mockServices } from './fixtures'

/** WCAG levels A and AA up to WCAG 2.2, as checked by axe-core. */
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * Opens the page and the heatmap panel. On desktops, the panel is open initially;
 * on phones, it has to be opened via the icon menu.
 *
 * @param page - Playwright page.
 * @returns The heatmap panel.
 */
async function openPanel (page: Page): Promise<Locator> {
	await page.goto('./')
	const panel = page.locator('.polar-plugin-heatmap')
	const button = page.getByRole('button', { name: 'Heatmap', exact: true })
	await expect(button).toBeVisible()
	if (!await panel.isVisible()) {
		await button.click()
	}
	await expect(panel).toBeVisible()
	// Wait until the (mocked) WFS has been loaded and the heatmap has been computed.
	await expect(panel.getByText(/densest spot/iu)).toBeVisible()
	await expect(panel.locator('dd').first()).not.toHaveText('0')
	return panel
}

/**
 * Counts red and blue pixels of the heatmap canvas inside POLAR's Shadow DOM.
 *
 * @param page - Playwright page.
 * @returns Number of red and blue pixels.
 */
function countHeatmapColours (page: Page): Promise<{ blue: number, red: number }> {
	return page.evaluate(() => {
		const host = document.querySelector('polar-map')
		const canvas = host?.shadowRoot?.querySelector('.polar-plugin-heatmap-layer canvas')
		if (!(canvas instanceof HTMLCanvasElement)) {
			return { blue: 0, red: 0 }
		}
		const context = canvas.getContext('2d')
		if (!context) {
			return { blue: 0, red: 0 }
		}
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
		let red = 0
		let blue = 0
		for (let i = 0; i < data.length; i += 4) {
			const [r = 0, g = 0, b = 0, a = 0] = data.subarray(i, i + 4)
			if (a > 0 && r > 180 && g < 90 && b < 90) {
				red++
			} else if (a > 0 && b > 150 && r < 90) {
				blue++
			}
		}
		return { blue, red }
	})
}

test.beforeEach(async ({ page }) => {
	await mockServices(page)
})

test('has no detectable WCAG 2.2 AA violations', async ({ page }) => {
	const panel = await openPanel(page)
	await panel.getByText('More options').click()

	const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
	expect(results.violations).toEqual([])
})

test('uses landmarks and a logical heading structure', async ({ page }) => {
	await openPanel(page)

	await expect(page.getByRole('banner')).toBeVisible()
	await expect(page.getByRole('main')).toBeVisible()
	await expect(page.getByRole('contentinfo')).toBeVisible()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Where does Hamburg charge?')
	// The panel sits inside the map section ("Interactive map", h2), so its headings start at h3.
	await expect(page.getByRole('heading', { level: 3, name: 'Heatmap', exact: true })).toBeVisible()
	await expect(page.getByRole('heading', { level: 4, name: 'Current map view' })).toBeVisible()
	await expect(page.getByRole('group', { name: 'Thresholds' })).toBeVisible()
})

test('colours dense areas red and sparse areas blue', async ({ page }) => {
	await openPanel(page)

	await expect.poll(async () => (await countHeatmapColours(page)).red).toBeGreaterThan(100)
	await expect.poll(async () => (await countHeatmapColours(page)).blue).toBeGreaterThan(1000)
})

test('describes the result in words and announces changes', async ({ page }) => {
	const panel = await openPanel(page)

	await expect(panel.getByText(/within 500 m \((few|moderate|many)\)/u)).toBeVisible()

	await panel.getByLabel('Radius').press('ArrowRight')
	await expect(panel.getByRole('status')).toHaveText(
		/^Heatmap updated: \d+ features in view, densest spot [\d.]+ within 550 m \((few|moderate|many)\)\.$/u,
	)
})

test('keeps "few" below "many"', async ({ page }) => {
	const panel = await openPanel(page)
	const few = panel.getByLabel('Blue ("few") up to')
	const many = panel.getByLabel('Red ("many") from')

	await few.press('End')
	await expect(few).toHaveValue('49')
	await expect(many).toHaveValue('50')
	await expect(panel.getByText('≤ 49')).toBeVisible()
	await expect(panel.getByText('≥ 50')).toBeVisible()
})

test('can be operated with the keyboard only', async ({ isMobile, page }) => {
	test.skip(isMobile, 'Phones are operated by touch.')
	await openPanel(page)

	await page.keyboard.press('Tab')
	await expect(page.getByRole('link', { name: 'Skip to the map' })).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(page.locator('#map')).toBeFocused()

	const few = page.getByLabel('Blue ("few") up to')
	for (let i = 0; i < 20 && !await few.evaluate((element) => element.matches(':focus')); i++) {
		await page.keyboard.press('Tab')
	}
	await expect(few).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(few).toHaveValue('3')
	await expect(page.getByText('≤ 3')).toBeVisible()
})

test('keeps the lower part of the map visible on phones in portrait orientation', async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== 'phone-portrait', 'Only relevant for phones in portrait orientation.')
	const panel = await openPanel(page)

	const map = await page.locator('polar-map').boundingBox()
	const box = await panel.boundingBox()
	expect(map).not.toBeNull()
	expect(box).not.toBeNull()
	if (map && box) {
		expect(box.y + box.height).toBeLessThanOrEqual(map.y + map.height * 0.6)
	}
})

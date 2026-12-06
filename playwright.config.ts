import { defineConfig, devices } from '@playwright/test'

const port = 4173
const isCi = Boolean(process.env.CI)

/*
 * Optional path to a locally installed Chrome/Chromium (e.g. `CHROME_PATH=/usr/bin/google-chrome`).
 * Without it, the browser installed by `npx playwright install chromium` is used.
 */
const executablePath = process.env.CHROME_PATH

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	forbidOnly: isCi,
	retries: isCi ? 1 : 0,
	reporter: isCi ? [['list'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: `http://localhost:${String(port)}/`,
		launchOptions: executablePath ? { executablePath } : {},
		trace: 'retain-on-failure',
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
		{ name: 'phone-portrait', use: { ...devices['Pixel 7'] } },
		{ name: 'phone-landscape', use: { ...devices['Pixel 7 landscape'] } },
	],
	webServer: {
		command: `npx vite build && npx vite preview --port ${String(port)} --strictPort`,
		url: `http://localhost:${String(port)}/`,
		reuseExistingServer: !isCi,
		timeout: 120_000,
	},
})

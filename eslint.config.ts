import mainConfig from '@dataport/eslint-config-geodev'
import browserConfig from '@dataport/eslint-config-geodev/browser'
import htmlConfig from '@dataport/eslint-config-geodev/html'
import jsonConfig from '@dataport/eslint-config-geodev/json'
import markdownConfig from '@dataport/eslint-config-geodev/markdown'
import nodeConfig from '@dataport/eslint-config-geodev/node'
import tsConfig from '@dataport/eslint-config-geodev/typescript'
import tsVueConfig from '@dataport/eslint-config-geodev/typescript-vue'
import vueConfig from '@dataport/eslint-config-geodev/vue'
import { defineConfig } from 'eslint/config'

/**
 * Project-specific additions on top of the shared Dataport configuration.
 * They mainly enforce the course requirements (tabs, consistent self-closing tags, no `any`).
 */
const projectVueRules = defineConfig({
	rules: {
		'@typescript-eslint/no-explicit-any': 'error',
		'vue/block-lang': ['error', { script: { lang: 'ts' } }],
		'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
		'vue/component-api-style': ['error', ['script-setup']],
		'vue/html-indent': ['error', 'tab'],
		'vue/html-self-closing': [
			'error',
			{
				html: { component: 'always', normal: 'always', void: 'always' },
				math: 'always',
				svg: 'always',
			},
		],
	},
})

const projectHtmlRules = defineConfig({
	rules: {
		'@html-eslint/no-extra-spacing-tags': ['error', { enforceBeforeSelfClose: true }],
		'@html-eslint/require-closing-tags': ['error', { selfClosing: 'always' }],
	},
})

export default defineConfig([
	{
		ignores: [
			'.lighthouseci/',
			'.npm/',
			'coverage/',
			'dist/',
			'lighthouse-reports/',
			'node_modules/',
			'package-lock.json',
			'playwright-report/',
			'test-results/',
		],
	},
	{
		files: ['**/*.ts'],
		extends: [mainConfig, browserConfig, tsConfig, tsVueConfig],
		rules: {
			'@typescript-eslint/no-explicit-any': 'error',
		},
	},
	{
		files: ['*.config.ts'],
		extends: [nodeConfig],
		rules: {
			// ESLint rule names (e.g. `vue/html-indent`) cannot follow the naming convention.
			'@typescript-eslint/naming-convention': 'off',
		},
	},
	{
		files: ['**/*.vue'],
		extends: [mainConfig, browserConfig, tsConfig, tsVueConfig, vueConfig, projectVueRules],
	},
	{
		files: ['**/*.html'],
		extends: [htmlConfig, projectHtmlRules],
	},
	{
		files: ['**/*.json'],
		extends: [jsonConfig],
	},
	{
		files: ['**/*.md'],
		extends: [markdownConfig],
	},
])

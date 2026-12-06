import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	// Relative base so that the build also works in sub-directories (e.g. GitHub/GitLab Pages).
	base: './',
	plugins: [
		vue({
			features: {
				/*
				 * POLAR renders plugins inside the Shadow DOM of its custom element `<polar-map>`.
				 * Compiling the plugin's components in custom element mode makes Vue inject their
				 * styles into that Shadow DOM instead of the document head.
				 */
				customElement: /[\\/]src[\\/]plugins[\\/].*\.vue$/,
			},
			template: {
				compilerOptions: {
					isCustomElement: (tag) => tag === 'polar-map',
				},
			},
		}),
	],
	resolve: {
		// POLAR expects exactly one instance of its peer dependencies.
		dedupe: ['i18next', 'i18next-vue', 'ol', 'pinia', 'vue'],
	},
	build: {
		target: 'es2022',
		// POLAR (incl. OpenLayers and the MasterportalAPI) is a large dependency by nature.
		chunkSizeWarningLimit: 3000,
	},
	test: {
		include: ['src/**/*.spec.ts'],
		environment: 'node',
		server: {
			deps: {
				// POLAR imports OpenLayers modules without file extension, which only bundlers resolve.
				inline: ['@polar/polar'],
			},
		},
	},
})

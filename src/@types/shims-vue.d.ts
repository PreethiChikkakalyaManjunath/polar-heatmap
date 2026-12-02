/**
 * Fallback declaration for `.vue` imports in plain TypeScript tooling (e.g. type-aware ESLint).
 * `vue-tsc` resolves the real single file components and ignores this declaration.
 */
declare module '*.vue' {
	import type { Component } from 'vue'

	const component: Component
	export default component
}

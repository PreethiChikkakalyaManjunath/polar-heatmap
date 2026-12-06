import type { Icon, PluginContainer, PolarPluginStore } from '@polar/polar'

import type { HeatmapPluginOptions } from './types'

import HeatmapControl from './components/HeatmapControl.vue'
import locales from './locales'
import { useHeatmapStore } from './store'
import { PluginId } from './types'

/**
 * Icon used for the plugin's button in POLAR's icon menu.
 */
export const heatmapIcon: Icon = 'kern-icon--brightness-medium'

/**
 * Creates the heatmap plugin for POLAR.
 *
 * The plugin renders a density heatmap (blue = few features, red = many features)
 * for a configurable vector layer. Two thresholds define up to which density a
 * location counts as "few" and from which density it counts as "many"; both are
 * configurable and can be changed by the user at runtime.
 *
 * @example
 * ```ts
 * addPlugins(map, [
 * 	pluginHeatmap({
 * 		layerId: 'chargingStations',
 * 		fewThreshold: 2,
 * 		manyThreshold: 10,
 * 		radius: 500,
 * 	}),
 * ])
 * ```
 *
 * @param options - Plugin configuration, see {@link HeatmapPluginOptions}.
 * @returns Plugin for use with POLAR's `addPlugins`.
 */
export default function pluginHeatmap (options: HeatmapPluginOptions): PluginContainer {
	return {
		id: PluginId,
		component: HeatmapControl,
		icon: heatmapIcon,
		locales,
		options,
		/*
		 * POLAR's store type only knows `setupPlugin` and `teardownPlugin`. Stores with
		 * state are not assignable due to Pinia's `$patch` signature, hence the upcast
		 * (POLAR's bundled plugins do the same).
		 */
		storeModule: useHeatmapStore as PolarPluginStore,
	}
}

export { useHeatmapStore } from './store'
export * from './types'

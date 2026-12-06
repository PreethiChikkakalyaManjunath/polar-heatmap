import type { LocaleResources } from '@polar/polar'

import type { resourcesEn as heatmapResources } from '../plugins/heatmap/locales'
import type { PluginId as HeatmapPluginId } from '../plugins/heatmap/types'

import 'i18next'

/**
 * Typed translations: `t(($) => $.key)` is checked against the
 * namespaces of POLAR and of the heatmap plugin.
 */
declare module 'i18next' {
	interface CustomTypeOptions {
		enableSelector: true
		resources: LocaleResources & Record<typeof HeatmapPluginId, typeof heatmapResources>
	}
}

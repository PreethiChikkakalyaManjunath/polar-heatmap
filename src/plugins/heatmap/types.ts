import type { ExternalPluginId, PluginOptions } from '@polar/polar'

/**
 * Technical ID of the heatmap plugin.
 * External POLAR plugins have to use the prefix `external-`.
 */
export const PluginId = 'external-heatmap' satisfies ExternalPluginId

/**
 * Configuration of the heatmap plugin.
 *
 * All values may be given to the plugin factory {@link pluginHeatmap} and can be
 * overridden at runtime through the plugin store.
 */
export interface HeatmapPluginOptions extends PluginOptions {
	/**
	 * ID of the vector layer whose features are visualised. The ID has to be
	 * configured in `mapConfiguration.layers` and refer to a vector service
	 * (e.g. WFS, OAF or GeoJSON) of the service register.
	 */
	layerId: string

	/**
	 * Whether the heatmap is shown initially.
	 *
	 * @defaultValue `true`
	 */
	active?: boolean

	/**
	 * Number of features within {@link radius} up to which a location counts as
	 * "few" and is coloured with the first colour of the {@link gradient} (blue).
	 * Has to be lower than {@link manyThreshold}.
	 *
	 * @defaultValue `2`
	 */
	fewThreshold?: number

	/**
	 * Colours of the heatmap from "few" (first entry) to "many" (last entry).
	 * Any CSS colour notation is allowed. The colours are distributed evenly.
	 *
	 * @defaultValue blue → light blue → yellow → orange → red
	 */
	gradient?: string[]

	/**
	 * Number of features within {@link radius} from which a location counts as
	 * "many" and is coloured with the last colour of the {@link gradient} (red).
	 * Densities between {@link fewThreshold} and this value are coloured along the gradient.
	 *
	 * @defaultValue `10`
	 */
	manyThreshold?: number

	/**
	 * Opacity of the heatmap layer between 0 and 1.
	 *
	 * @defaultValue `0.8`
	 */
	opacity?: number

	/**
	 * Search radius in map units (metres for UTM projections such as EPSG:25832).
	 * Every feature contributes to the density of all points within this radius.
	 *
	 * @defaultValue `500`
	 */
	radius?: number

	/**
	 * Minimum and maximum value of the radius slider in the user interface.
	 *
	 * @defaultValue `[100, 2000]`
	 */
	radiusRange?: [number, number]

	/**
	 * IDs of layers the user may choose from in the plugin's user interface.
	 * If fewer than two layers are given, no selection is shown.
	 *
	 * @defaultValue `[]`
	 */
	selectableLayerIds?: string[]

	/**
	 * Whether the original features stay visible while the heatmap is shown.
	 *
	 * @defaultValue `false`
	 */
	showFeatures?: boolean

	/**
	 * Minimum and maximum value of both threshold sliders in the user interface.
	 *
	 * @defaultValue `[0, 50]`
	 */
	thresholdRange?: [number, number]
}

/**
 * The two thresholds that define "few" and "many".
 */
export interface Thresholds {
	fewThreshold: number
	manyThreshold: number
}

/**
 * Plugin configuration with all defaults applied.
 */
export type ResolvedHeatmapOptions = Required<Omit<HeatmapPluginOptions, keyof PluginOptions>>

/**
 * Layer that may be chosen as data source for the heatmap.
 */
export interface SelectableLayer {
	id: string
	name: string
}

/**
 * Qualitative classification of a density relative to both thresholds.
 */
export type DensityLevel = 'few' | 'many' | 'moderate' | 'none'

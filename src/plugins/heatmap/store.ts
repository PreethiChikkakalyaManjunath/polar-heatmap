import type { EventsKey } from 'ol/events'
import type { Extent } from 'ol/extent'
import type Layer from 'ol/layer/Layer'
import type { Size } from 'ol/size'
import type VectorSource from 'ol/source/Vector'

import { findLayer } from '@polar/polar/lib/findLayer'
import { getVectorSource } from '@polar/polar/lib/getVectorSource'
import { useCoreStore } from '@polar/polar/store'
import i18next from 'i18next'
import { buffer } from 'ol/extent'
import ImageLayer from 'ol/layer/Image'
import { unByKey } from 'ol/Observable'
import ImageCanvasSource from 'ol/source/ImageCanvas'
import { acceptHMRUpdate, defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import type { DensityLevel, SelectableLayer, Thresholds } from './types'

import { iconMenuHints } from './locales'
import { PluginId } from './types'
import { createColorRamp, gradientToCss } from './utils/colorRamp'
import { classifyDensity, normaliseThresholds, readPluginConfiguration, resolveOptions } from './utils/options'
import { renderHeatmap } from './utils/renderHeatmap'

/**
 * Delay in milliseconds to collect feature changes (e.g. while a WFS is loading)
 * before the heatmap is rendered again.
 */
const REFRESH_DELAY = 100

/**
 * Plugin store of the heatmap plugin.
 *
 * It owns an OpenLayers image layer whose canvas is computed from the features
 * of the configured vector layer. All values returned from the store can be read
 * (and the writable ones changed) with POLAR's `getStore`, `subscribe` and `updateState`.
 */
export const useHeatmapStore = defineStore(`plugins/${PluginId}`, () => {
	const coreStore = useCoreStore()
	const options = resolveOptions(readPluginConfiguration(coreStore.configuration))

	/* ---------- state that may be changed by the user or by the client ---------- */

	/** ID of the visualised layer. */
	const layerId = ref(options.layerId)
	/** Whether the heatmap is switched on. */
	const active = ref(options.active)
	/** Whether the original features remain visible below the heatmap. */
	const showFeatures = ref(options.showFeatures)
	/** Density (features within the radius) up to which a location is blue ("few"). */
	const fewThreshold = ref(options.fewThreshold)
	/** Density (features within the radius) from which a location is red ("many"). */
	const manyThreshold = ref(options.manyThreshold)
	/** Kernel radius in map units. */
	const radius = ref(options.radius)
	/** Opacity of the heatmap layer. */
	const opacity = ref(options.opacity)

	/* ---------- read-only state ---------- */

	const sourceLayerFound = ref(false)
	const sourceLayerVisible = ref(false)
	const featuresInView = ref(0)
	const maxDensityInView = ref(0)

	const gradient = options.gradient
	const thresholdRange = options.thresholdRange
	const radiusRange = options.radiusRange

	const heatmapShown = computed(
		() => active.value && sourceLayerFound.value && sourceLayerVisible.value,
	)
	const gradientCss = computed(() => gradientToCss(gradient))
	const thresholds = computed<Thresholds>(() => ({
		fewThreshold: fewThreshold.value,
		manyThreshold: manyThreshold.value,
	}))
	const densityLevel = computed<DensityLevel>(() =>
		classifyDensity(maxDensityInView.value, thresholds.value),
	)
	const layerName = computed(() => getLayerName(layerId.value))
	const selectableLayers = computed<SelectableLayer[]>(() =>
		options.selectableLayerIds.map((id) => ({ id, name: getLayerName(id) })),
	)

	/* ---------- OpenLayers objects (deliberately not reactive) ---------- */

	let colorRamp: Uint8ClampedArray | null = null
	let sourceLayer: Layer | null = null
	let vectorSource: VectorSource | null = null
	let sourceLayerOpacity = 1
	let sourceListeners: EventsKey[] = []
	let layerGroupListener: EventsKey | null = null
	let refreshTimeout: ReturnType<typeof setTimeout> | null = null

	const imageSource = new ImageCanvasSource({
		canvasFunction: renderCanvas,
		// Render exactly the visible extent; the statistics refer to it.
		ratio: 1,
	})
	const heatmapLayer = new ImageLayer({
		className: 'polar-plugin-heatmap-layer',
		opacity: opacity.value,
		properties: { id: `${PluginId}-layer` },
		source: imageSource,
		visible: false,
	})

	function getLayerName (id: string): string {
		return coreStore.configuration.layers.find((layer) => layer.id === id)?.name ?? id
	}

	function renderCanvas (extent: Extent, resolution: number, pixelRatio: number, size: Size) {
		colorRamp ??= createColorRamp(gradient)
		const features = vectorSource && heatmapShown.value
			? vectorSource.getFeaturesInExtent(buffer(extent, radius.value))
			: []
		const { canvas, statistics } = renderHeatmap(
			features,
			{ extent, pixelRatio, resolution, size },
			{ colorRamp, radius: radius.value, ...thresholds.value },
		)
		featuresInView.value = statistics.featuresInView
		maxDensityInView.value = statistics.maxDensityInView
		return canvas
	}

	function refresh () {
		if (refreshTimeout !== null) {
			clearTimeout(refreshTimeout)
			refreshTimeout = null
		}
		imageSource.changed()
	}

	function scheduleRefresh () {
		if (refreshTimeout === null) {
			refreshTimeout = setTimeout(refresh, REFRESH_DELAY)
		}
	}

	function updateSourceLayerOpacity () {
		if (sourceLayer) {
			sourceLayer.setOpacity(heatmapShown.value && !showFeatures.value ? 0 : sourceLayerOpacity)
		}
	}

	function detachSourceLayer () {
		unByKey(sourceListeners)
		sourceListeners = []
		if (sourceLayer) {
			sourceLayer.setOpacity(sourceLayerOpacity)
		}
		sourceLayer = null
		vectorSource = null
		sourceLayerFound.value = false
		sourceLayerVisible.value = false
	}

	function attachSourceLayer (id: string) {
		detachSourceLayer()
		const layer = id ? findLayer(coreStore.map, id) : undefined
		if (!layer) {
			return
		}
		let source: VectorSource
		try {
			source = getVectorSource(layer)
		} catch {
			console.error(`[${PluginId}] Layer "${id}" does not contain vector data.`)
			return
		}

		sourceLayer = layer
		vectorSource = source
		sourceLayerOpacity = layer.getOpacity()
		sourceLayerFound.value = true
		sourceLayerVisible.value = layer.getVisible()
		heatmapLayer.setMinZoom(layer.getMinZoom())
		heatmapLayer.setMaxZoom(layer.getMaxZoom())

		sourceListeners = [
			layer.on('change:visible', () => {
				sourceLayerVisible.value = layer.getVisible()
				// Not left to the watcher of `heatmapShown`, which misses a change back to the same value.
				updateSourceLayerOpacity()
			}),
			source.on('addfeature', scheduleRefresh),
			source.on('changefeature', scheduleRefresh),
			source.on('clear', scheduleRefresh),
			source.on('removefeature', scheduleRefresh),
		]
		updateSourceLayerOpacity()
		refresh()
	}

	/**
	 * Layers may be added to the map after the plugin. Until the configured
	 * layer has been found, every change of the map's layers triggers a new search.
	 */
	function onLayersChanged () {
		if (!sourceLayerFound.value) {
			attachSourceLayer(layerId.value)
		}
	}

	function addIconMenuHints () {
		for (const [language, hint] of Object.entries(iconMenuHints)) {
			// Neither deep-overwrite hints configured by the client nor other plugins' hints.
			i18next.addResourceBundle(language, 'iconMenu', { hints: { [PluginId]: hint } }, true, false)
		}
	}

	/**
	 * Switches a layer on or off. If POLAR's layer chooser is in use, its state is
	 * updated instead, so that the layer chooser's checkboxes stay in sync.
	 *
	 * @param id - ID of the layer.
	 * @param visible - Target visibility.
	 */
	function setLayerVisibility (id: string, visible: boolean) {
		const layerChooserStore = coreStore.getPluginStore('layerChooser')
		if (layerChooserStore) {
			const others = layerChooserStore.activeMaskIds.filter((maskId) => maskId !== id)
			layerChooserStore.activeMaskIds = visible ? [...others, id] : others
		} else {
			findLayer(coreStore.map, id)?.setVisible(visible)
		}
	}

	/**
	 * Switches on the source layer of the heatmap.
	 */
	function showSourceLayer () {
		setLayerVisibility(layerId.value, true)
	}

	function setupPlugin () {
		addIconMenuHints()
		coreStore.map.addLayer(heatmapLayer)
		layerGroupListener = coreStore.map.getLayerGroup().on('change', onLayersChanged)
		attachSourceLayer(layerId.value)
	}

	function teardownPlugin () {
		if (refreshTimeout !== null) {
			clearTimeout(refreshTimeout)
			refreshTimeout = null
		}
		if (layerGroupListener) {
			unByKey(layerGroupListener)
			layerGroupListener = null
		}
		detachSourceLayer()
		coreStore.map.removeLayer(heatmapLayer)
	}

	watch(heatmapShown, (shown) => {
		heatmapLayer.setVisible(shown)
		updateSourceLayerOpacity()
		refresh()
	})
	watch(showFeatures, updateSourceLayerOpacity)
	watch([fewThreshold, manyThreshold, radius], refresh)
	/*
	 * "Few" has to stay below "many". If one threshold is moved past the other one
	 * (by the user or via `updateState`), the other one is pushed along.
	 */
	function enforceThresholdOrder (changed: keyof Thresholds) {
		const valid = normaliseThresholds(thresholds.value, changed, thresholdRange)
		fewThreshold.value = valid.fewThreshold
		manyThreshold.value = valid.manyThreshold
	}
	watch(fewThreshold, () => {
		enforceThresholdOrder('fewThreshold')
	})
	watch(manyThreshold, () => {
		enforceThresholdOrder('manyThreshold')
	})
	watch(opacity, (value) => {
		heatmapLayer.setOpacity(value)
	})
	/*
	 * The data layer chosen in the plugin replaces the previous one: the previous layer is
	 * switched off (otherwise its features would show as points on top of the new heatmap),
	 * and a hidden layer is switched on automatically.
	 */
	watch(layerId, (id, previousId) => {
		if (previousId && previousId !== id) {
			setLayerVisibility(previousId, false)
		}
		attachSourceLayer(id)
		if (sourceLayerFound.value && !sourceLayerVisible.value) {
			showSourceLayer()
		}
	})

	return {
		/** Whether the heatmap is switched on. */
		active,
		/** Classification of {@link maxDensityInView} relative to the thresholds. */
		densityLevel,
		/** Number of features in the current map view. */
		featuresInView,
		/** Density up to which a location is coloured blue ("few"). */
		fewThreshold,
		/** Configured colours as CSS gradient, e.g. for legends. */
		gradientCss,
		/** Whether the heatmap is actually displayed. */
		heatmapShown,
		/** ID of the visualised layer. */
		layerId,
		/** Name of the visualised layer. */
		layerName,
		/** Density from which a location is coloured red ("many"). */
		manyThreshold,
		/** Highest density in the current map view. */
		maxDensityInView,
		/** Opacity of the heatmap. */
		opacity,
		/** Kernel radius in map units. */
		radius,
		/** Range of the radius slider. */
		radiusRange,
		/** Layers the user may choose from. */
		selectableLayers,
		/** Whether the original features are shown below the heatmap. */
		showFeatures,
		/** Whether the configured layer exists and contains vector data. */
		sourceLayerFound,
		/** Whether the configured layer is switched on. */
		sourceLayerVisible,
		/** Range of both threshold sliders. */
		thresholdRange,
		setupPlugin,
		showSourceLayer,
		teardownPlugin,
	}
})

if (import.meta.hot) {
	import.meta.hot.accept(acceptHMRUpdate(useHeatmapStore, import.meta.hot))
}

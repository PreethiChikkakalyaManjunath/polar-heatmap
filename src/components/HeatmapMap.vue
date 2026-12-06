<template>
	<polar-map
		ref="map"
		class="heatmap-map"
		:map-configuration="mapConfiguration"
		:service-register="serviceRegister"
	/>
</template>

<script setup lang="ts">
import type { PolarMapInstance } from '@polar/polar'

import { addPlugins, register } from '@polar/polar'
import pluginAttributions from '@polar/polar/plugins/attributions'
import pluginFullscreen from '@polar/polar/plugins/fullscreen'
import pluginIconMenu from '@polar/polar/plugins/iconMenu'
import pluginLayerChooser from '@polar/polar/plugins/layerChooser'
import pluginLoadingIndicator from '@polar/polar/plugins/loadingIndicator'
import pluginScale from '@polar/polar/plugins/scale'
import pluginToast from '@polar/polar/plugins/toast'
import pluginZoom from '@polar/polar/plugins/zoom'
import { useTemplateRef, watch } from 'vue'

import { mapConfiguration } from '../config/mapConfiguration'
import { ServiceIds, serviceRegister } from '../config/services'
import pluginHeatmap, { heatmapIcon, PluginId as HeatmapPluginId } from '../plugins/heatmap'

/*
 * Defines the custom element <polar-map>. This has to happen before the element is
 * rendered; the guard keeps hot module replacement from defining it twice.
 */
if (!customElements.get('polar-map')) {
	register()
}

const map = useTemplateRef<PolarMapInstance>('map')

/**
 * Adds all plugins as soon as the `<polar-map>` element has been mounted.
 *
 * @param element - The POLAR map element.
 */
function setupPlugins (element: PolarMapInstance) {
	addPlugins(element, [
		pluginIconMenu({
			displayComponent: true,
			layoutTag: 'TOP_RIGHT',
			initiallyOpen: HeatmapPluginId,
			menus: [
				[
					{ plugin: pluginZoom({ renderType: 'iconMenu' }) },
					{ plugin: pluginFullscreen({ renderType: 'iconMenu' }) },
					{ plugin: pluginLayerChooser(), icon: 'kern-icon-fill--layers' },
					{
						plugin: pluginHeatmap({
							layerId: ServiceIds.chargingStations,
							selectableLayerIds: [ServiceIds.chargingStations, ServiceIds.citizenReports],
							fewThreshold: 2,
							manyThreshold: 10,
							radius: 500,
						}),
						icon: heatmapIcon,
					},
				],
			],
		}),
		pluginAttributions({ displayComponent: true, layoutTag: 'BOTTOM_RIGHT' }),
		pluginScale({ displayComponent: true, layoutTag: 'BOTTOM_RIGHT' }),
		pluginLoadingIndicator({ displayComponent: true, layoutTag: 'MIDDLE_MIDDLE' }),
		pluginToast({ displayComponent: true, layoutTag: 'BOTTOM_MIDDLE' }),
	])
}

watch(map, (element) => {
	if (element) {
		setupPlugins(element)
	}
}, { once: true })
</script>

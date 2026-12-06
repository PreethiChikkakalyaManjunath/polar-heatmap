import type Layer from 'ol/layer/Layer'

import i18next from 'i18next'
import VectorLayer from 'ol/layer/Vector'
import OlMap from 'ol/Map'
import VectorSource from 'ol/source/Vector'
import View from 'ol/View'

import { resourcesEn } from '../locales'
import { PluginId } from '../types'

/**
 * Minimal stand-in for the state of POLAR's layer chooser.
 */
export interface FakeLayerChooserStore {
	activeMaskIds: string[]
}

/**
 * The parts of POLAR's core store that the heatmap plugin uses.
 */
export interface FakeCoreStore {
	configuration: {
		layers: { id: string, name: string }[]
		[PluginId]: Record<string, unknown>
	}
	getPluginStore: (id: string) => FakeLayerChooserStore | undefined
	language: string
	map: OlMap
}

/**
 * Creates a vector layer with the given ID, as POLAR does for WFS, OAF and GeoJSON services.
 *
 * @param id - Layer ID.
 * @param visible - Initial visibility.
 * @returns OpenLayers vector layer.
 */
export function createVectorLayer (id: string, visible = true): VectorLayer {
	return new VectorLayer({ properties: { id }, source: new VectorSource(), visible })
}

/**
 * Creates a fake core store with an OpenLayers map and the given layers.
 *
 * @param pluginConfiguration - Configuration of the heatmap plugin.
 * @param layers - Layers to add to the map.
 * @returns Fake core store.
 */
export function createCoreStore (
	pluginConfiguration: Record<string, unknown>,
	layers: Layer[] = [],
): FakeCoreStore {
	return {
		configuration: {
			layers: [
				{ id: 'stations', name: 'Charging stations' },
				{ id: 'reports', name: 'Citizen reports' },
			],
			[PluginId]: pluginConfiguration,
		},
		getPluginStore: () => undefined,
		language: 'en',
		map: new OlMap({ layers, view: new View({ center: [0, 0], resolution: 1 }) }),
	}
}

/**
 * Initialises i18next with the plugin's English texts, as POLAR does when adding the plugin.
 */
export async function initI18next (): Promise<void> {
	if (!i18next.isInitialized) {
		await i18next.init({ lng: 'en', resources: {} })
	}
	i18next.addResourceBundle('en', PluginId, resourcesEn, true, true)
}

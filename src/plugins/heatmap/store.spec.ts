// @vitest-environment happy-dom
import type Layer from 'ol/layer/Layer'

import TileLayer from 'ol/layer/Tile'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'

import type { FakeCoreStore } from './test/setup'

import { useHeatmapStore } from './store'
import { createCoreStore, createVectorLayer, initI18next } from './test/setup'
import { PluginId } from './types'

const mocks = vi.hoisted(() => ({ coreStore: null as FakeCoreStore | null }))

vi.mock('@polar/polar/store', () => ({
	useCoreStore: () => mocks.coreStore,
}))

function setup (pluginConfiguration: Record<string, unknown>, layers: Layer[] = [createVectorLayer('stations')]) {
	const coreStore = createCoreStore(pluginConfiguration, layers)
	mocks.coreStore = coreStore
	const store = useHeatmapStore()
	store.setupPlugin()
	return { coreStore, store }
}

function findHeatmapLayer (coreStore: FakeCoreStore) {
	return coreStore.map.getAllLayers().find((layer) => layer.get('id') === `${PluginId}-layer`)
}

beforeAll(initI18next)

beforeEach(() => {
	setActivePinia(createPinia())
})

afterEach(() => {
	mocks.coreStore = null
})

describe('heatmap store', () => {
	it('adds the heatmap layer and hides the features of the source layer', async () => {
		const { coreStore, store } = setup({ layerId: 'stations' })
		const heatmapLayer = findHeatmapLayer(coreStore)
		await nextTick()

		expect(store.sourceLayerFound).toBe(true)
		expect(store.heatmapShown).toBe(true)
		expect(heatmapLayer?.getVisible()).toBe(true)
		expect(coreStore.map.getAllLayers()[0]?.getOpacity()).toBe(0)
	})

	it('shows the original features again on request or when switched off', async () => {
		const { coreStore, store } = setup({ layerId: 'stations' })
		const sourceLayer = coreStore.map.getAllLayers()[0]

		store.showFeatures = true
		await nextTick()
		expect(sourceLayer?.getOpacity()).toBe(1)

		store.showFeatures = false
		store.active = false
		await nextTick()
		expect(sourceLayer?.getOpacity()).toBe(1)
		expect(findHeatmapLayer(coreStore)?.getVisible()).toBe(false)
	})

	it('finds a layer that is added to the map after the plugin', () => {
		const { coreStore, store } = setup({ layerId: 'stations' }, [])
		expect(store.sourceLayerFound).toBe(false)

		coreStore.map.addLayer(createVectorLayer('stations'))
		expect(store.sourceLayerFound).toBe(true)
	})

	it('rejects layers without vector data', () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		const tiles = new TileLayer({ properties: { id: 'stations' } })
		const { store } = setup({ layerId: 'stations' }, [tiles])

		expect(store.sourceLayerFound).toBe(false)
		expect(error).toHaveBeenCalledOnce()
		error.mockRestore()
	})

	it('switches on a hidden layer when it is chosen, and off again when moving on', async () => {
		const reports = createVectorLayer('reports', false)
		const { store } = setup(
			{ layerId: 'stations', selectableLayerIds: ['reports'] },
			[createVectorLayer('stations'), reports],
		)

		store.layerId = 'reports'
		await nextTick()
		expect(reports.getVisible()).toBe(true)
		expect(store.layerName).toBe('Citizen reports')

		store.layerId = 'stations'
		await nextTick()
		expect(reports.getVisible()).toBe(false)
	})

	it('switches off the previous layer, so that its features do not show on top of the new heatmap', async () => {
		const stations = createVectorLayer('stations')
		const reports = createVectorLayer('reports', false)
		const { store } = setup({ layerId: 'stations', selectableLayerIds: ['reports'] }, [stations, reports])

		store.layerId = 'reports'
		await nextTick()
		expect(stations.getVisible()).toBe(false)
		expect(reports.getVisible()).toBe(true)
		expect(reports.getOpacity()).toBe(0)

		store.layerId = 'stations'
		await nextTick()
		expect(stations.getVisible()).toBe(true)
		expect(stations.getOpacity()).toBe(0)
		expect(reports.getVisible()).toBe(false)
		expect(reports.getOpacity()).toBe(1)
	})

	it('keeps POLAR\'s layer chooser in sync', async () => {
		const layerChooser = reactive({ activeMaskIds: ['stations'] })
		const coreStore = createCoreStore(
			{ layerId: 'stations', selectableLayerIds: ['reports'] },
			[createVectorLayer('stations'), createVectorLayer('reports', false)],
		)
		coreStore.getPluginStore = () => layerChooser
		mocks.coreStore = coreStore
		const store = useHeatmapStore()
		store.setupPlugin()

		store.layerId = 'reports'
		await nextTick()
		expect(layerChooser.activeMaskIds).toEqual(['reports'])
	})

	it('keeps "few" below "many"', async () => {
		const { store } = setup({ layerId: 'stations', fewThreshold: 2, manyThreshold: 10 })

		store.fewThreshold = 20
		await nextTick()
		expect(store.manyThreshold).toBe(21)

		store.manyThreshold = 5
		await nextTick()
		expect(store.fewThreshold).toBe(4)
	})

	it('classifies the densest spot relative to both thresholds', () => {
		const { store } = setup({ layerId: 'stations', fewThreshold: 2, manyThreshold: 10 })

		store.maxDensityInView = 1
		expect(store.densityLevel).toBe('few')
		store.maxDensityInView = 6
		expect(store.densityLevel).toBe('moderate')
		store.maxDensityInView = 12
		expect(store.densityLevel).toBe('many')
	})

	it('removes the heatmap layer and restores the source layer on teardown', () => {
		const { coreStore, store } = setup({ layerId: 'stations' })

		store.teardownPlugin()
		expect(findHeatmapLayer(coreStore)).toBeUndefined()
		expect(coreStore.map.getAllLayers()[0]?.getOpacity()).toBe(1)
	})
})

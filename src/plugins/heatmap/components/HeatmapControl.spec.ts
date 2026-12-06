import { mount } from '@vue/test-utils'
import i18next from 'i18next'
import I18NextVue from 'i18next-vue'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

// @vitest-environment happy-dom
import type { FakeCoreStore } from '../test/setup'

import { useHeatmapStore } from '../store'
import { createCoreStore, createVectorLayer, initI18next } from '../test/setup'
import HeatmapControl from './HeatmapControl.vue'

const mocks = vi.hoisted(() => ({ coreStore: null as FakeCoreStore | null }))

vi.mock('@polar/polar/store', () => ({
	useCoreStore: () => mocks.coreStore,
}))

function mountControl () {
	const pinia = createPinia()
	setActivePinia(pinia)
	mocks.coreStore = createCoreStore(
		{ layerId: 'stations', selectableLayerIds: ['reports'], fewThreshold: 2, manyThreshold: 10 },
		[createVectorLayer('stations'), createVectorLayer('reports', false)],
	)
	const store = useHeatmapStore()
	store.setupPlugin()
	const wrapper = mount(HeatmapControl, {
		global: { plugins: [pinia, [I18NextVue, { i18next }]] },
	})
	return { store, wrapper }
}

beforeAll(initI18next)

afterEach(() => {
	vi.useRealTimers()
	mocks.coreStore = null
})

describe('HeatmapControl', () => {
	it('structures the panel with a region, headings and a group for the thresholds', () => {
		const { wrapper } = mountControl()

		expect(wrapper.get('section').attributes('aria-labelledby')).toBe(wrapper.get('h3').attributes('id'))
		expect(wrapper.get('h3').text()).toBe('Heatmap')
		expect(wrapper.get('h4').text()).toBe('Current map view')
		expect(wrapper.get('fieldset legend').text()).toBe('Thresholds')
		expect(wrapper.findAll('fieldset input[type="range"]')).toHaveLength(2)
	})

	it('labels every form control', () => {
		const { wrapper } = mountControl()
		const controls = wrapper.findAll('input, select')

		expect(controls.length).toBeGreaterThanOrEqual(7)
		for (const control of controls) {
			const id = control.attributes('id') ?? ''
			expect(wrapper.find(`label[for="${id}"]`).text()).not.toBe('')
		}
	})

	it('describes the thresholds in words', () => {
		const { wrapper } = mountControl()
		const [few, many] = wrapper.findAll('input[type="range"]')

		expect(few?.attributes('aria-valuetext')).toBe('2 within 500 m')
		expect(many?.attributes('aria-valuetext')).toBe('10 within 500 m')
		expect(wrapper.text()).toContain('Blue: up to 2 features within 500 m. Red: 10 or more.')
	})

	it('pushes "many" up when "few" is moved past it', async () => {
		const { wrapper } = mountControl()
		const [few, many] = wrapper.findAll<HTMLInputElement>('input[type="range"]')

		await few?.setValue('30')
		await nextTick()
		expect(many?.element.value).toBe('31')
		expect(wrapper.text()).toContain('≥ 31')
	})

	it('announces the result to screen readers once the map has settled', async () => {
		vi.useFakeTimers()
		const { store, wrapper } = mountControl()
		const status = wrapper.get('[role="status"]')

		store.featuresInView = 120
		store.maxDensityInView = 12
		await nextTick()
		expect(status.text()).toBe('')

		vi.advanceTimersByTime(1000)
		await nextTick()
		expect(status.text()).toBe('Heatmap updated: 120 features in view, densest spot 12 within 500 m (many).')
	})
})

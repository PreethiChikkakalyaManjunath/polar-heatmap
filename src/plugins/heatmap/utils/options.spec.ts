import { describe, expect, it, vi } from 'vitest'

import { PluginId } from '../types'
import {
	classifyDensity,
	DEFAULT_OPTIONS,
	normaliseThresholds,
	readPluginConfiguration,
	resolveOptions,
} from './options'

describe('resolveOptions', () => {
	it('applies defaults', () => {
		expect(resolveOptions({ layerId: 'wfs' })).toEqual({ ...DEFAULT_OPTIONS, layerId: 'wfs' })
	})

	it('keeps valid values', () => {
		const options = resolveOptions({
			layerId: 'wfs',
			fewThreshold: 5,
			manyThreshold: 25,
			radius: 1000,
			opacity: 0.5,
			active: false,
			gradient: ['blue', 'red'],
		})
		expect(options.fewThreshold).toBe(5)
		expect(options.manyThreshold).toBe(25)
		expect(options.radius).toBe(1000)
		expect(options.opacity).toBe(0.5)
		expect(options.active).toBe(false)
		expect(options.gradient).toEqual(['blue', 'red'])
	})

	it('replaces or clamps invalid values', () => {
		const options = resolveOptions({
			layerId: 'wfs',
			manyThreshold: -4,
			radius: 'far',
			opacity: 3,
			gradient: ['red'],
			thresholdRange: [10, 5],
		})
		expect(options.manyThreshold).toBe(1)
		expect(options.fewThreshold).toBe(0)
		expect(options.radius).toBe(DEFAULT_OPTIONS.radius)
		expect(options.opacity).toBe(1)
		expect(options.gradient).toEqual(DEFAULT_OPTIONS.gradient)
		expect(options.thresholdRange).toEqual(DEFAULT_OPTIONS.thresholdRange)
	})

	it('keeps "few" below "many" when both are configured', () => {
		const options = resolveOptions({ layerId: 'wfs', fewThreshold: 20, manyThreshold: 8 })
		expect(options.manyThreshold).toBe(8)
		expect(options.fewThreshold).toBe(7)
	})

	it('adds the configured layer to the selectable layers', () => {
		expect(resolveOptions({ layerId: 'a', selectableLayerIds: ['b'] }).selectableLayerIds).toEqual(['a', 'b'])
	})

	it('reports a missing layer ID', () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		expect(resolveOptions(undefined).layerId).toBe('')
		expect(error).toHaveBeenCalledOnce()
		error.mockRestore()
	})
})

describe('readPluginConfiguration', () => {
	it('reads the entry stored under the plugin ID', () => {
		expect(readPluginConfiguration({ [PluginId]: { layerId: 'x' } })).toEqual({ layerId: 'x' })
		expect(readPluginConfiguration({})).toBeUndefined()
	})
})

describe('normaliseThresholds', () => {
	const range: [number, number] = [0, 50]

	it('keeps valid thresholds', () => {
		expect(normaliseThresholds({ fewThreshold: 2, manyThreshold: 10 }, 'fewThreshold', range))
			.toEqual({ fewThreshold: 2, manyThreshold: 10 })
	})

	it('pushes "many" up when "few" is moved past it', () => {
		expect(normaliseThresholds({ fewThreshold: 12, manyThreshold: 10 }, 'fewThreshold', range))
			.toEqual({ fewThreshold: 12, manyThreshold: 13 })
	})

	it('pushes "few" down when "many" is moved below it', () => {
		expect(normaliseThresholds({ fewThreshold: 5, manyThreshold: 3 }, 'manyThreshold', range))
			.toEqual({ fewThreshold: 2, manyThreshold: 3 })
	})

	it('keeps both thresholds within the range', () => {
		expect(normaliseThresholds({ fewThreshold: 50, manyThreshold: 50 }, 'fewThreshold', range))
			.toEqual({ fewThreshold: 49, manyThreshold: 50 })
		expect(normaliseThresholds({ fewThreshold: 0, manyThreshold: 0 }, 'manyThreshold', range))
			.toEqual({ fewThreshold: 0, manyThreshold: 1 })
	})
})

describe('classifyDensity', () => {
	const thresholds = { fewThreshold: 2, manyThreshold: 10 }

	it('classifies densities relative to both thresholds', () => {
		expect(classifyDensity(0, thresholds)).toBe('none')
		expect(classifyDensity(1.5, thresholds)).toBe('few')
		expect(classifyDensity(2, thresholds)).toBe('few')
		expect(classifyDensity(5, thresholds)).toBe('moderate')
		expect(classifyDensity(10, thresholds)).toBe('many')
		expect(classifyDensity(42, thresholds)).toBe('many')
	})
})

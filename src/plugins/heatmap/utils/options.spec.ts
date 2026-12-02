import { describe, expect, it, vi } from 'vitest'

import { PluginId } from '../types'
import { classifyDensity, DEFAULT_OPTIONS, readPluginConfiguration, resolveOptions } from './options'

describe('resolveOptions', () => {
	it('applies defaults', () => {
		expect(resolveOptions({ layerId: 'wfs' })).toEqual({ ...DEFAULT_OPTIONS, layerId: 'wfs' })
	})

	it('keeps valid values', () => {
		const options = resolveOptions({
			layerId: 'wfs',
			threshold: 25,
			radius: 1000,
			opacity: 0.5,
			active: false,
			gradient: ['blue', 'red'],
		})
		expect(options.threshold).toBe(25)
		expect(options.radius).toBe(1000)
		expect(options.opacity).toBe(0.5)
		expect(options.active).toBe(false)
		expect(options.gradient).toEqual(['blue', 'red'])
	})

	it('replaces or clamps invalid values', () => {
		const options = resolveOptions({
			layerId: 'wfs',
			threshold: 0,
			radius: 'far',
			opacity: 3,
			gradient: ['red'],
			thresholdRange: [10, 5],
		})
		expect(options.threshold).toBe(1)
		expect(options.radius).toBe(DEFAULT_OPTIONS.radius)
		expect(options.opacity).toBe(1)
		expect(options.gradient).toEqual(DEFAULT_OPTIONS.gradient)
		expect(options.thresholdRange).toEqual(DEFAULT_OPTIONS.thresholdRange)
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

describe('classifyDensity', () => {
	it('classifies densities relative to the threshold', () => {
		expect(classifyDensity(0, 10)).toBe('none')
		expect(classifyDensity(2, 10)).toBe('few')
		expect(classifyDensity(5, 10)).toBe('moderate')
		expect(classifyDensity(10, 10)).toBe('many')
		expect(classifyDensity(42, 10)).toBe('many')
	})
})

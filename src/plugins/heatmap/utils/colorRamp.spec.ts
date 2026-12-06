import { describe, expect, it } from 'vitest'

import { colorizeDensities, FULL_OPACITY_DENSITY, gradientToCss, RAMP_SIZE } from './colorRamp'

/**
 * Simple ramp for tests: pure blue at the start, pure red at the end.
 */
function createBlueToRedRamp (): Uint8ClampedArray {
	const ramp = new Uint8ClampedArray(RAMP_SIZE * 4)
	for (let i = 0; i < RAMP_SIZE; i++) {
		ramp[i * 4] = i
		ramp[i * 4 + 2] = RAMP_SIZE - 1 - i
		ramp[i * 4 + 3] = 255
	}
	return ramp
}

function colorize (densities: number[], manyThreshold: number, fewThreshold = 0): number[][] {
	const target = new Uint8ClampedArray(densities.length * 4)
	colorizeDensities(new Float32Array(densities), { fewThreshold, manyThreshold }, createBlueToRedRamp(), target)
	return densities.map((_, i) => Array.from(target.slice(i * 4, i * 4 + 4)))
}

describe('colorizeDensities', () => {
	it('keeps empty cells transparent', () => {
		expect(colorize([0], 10)[0]?.[3]).toBe(0)
	})

	it('colours low densities blue and densities at the "many" threshold red', () => {
		const [few, many] = colorize([1, 10], 10)
		expect(few?.[2]).toBeGreaterThan(few?.[0] ?? 0)
		expect(many).toEqual([255, 0, 0, 255])
	})

	it('treats every density above the "many" threshold as "many"', () => {
		const [atThreshold, aboveThreshold] = colorize([5, 50], 5)
		expect(aboveThreshold).toEqual(atThreshold)
	})

	it('moves the colour towards red when the "many" threshold is lowered', () => {
		const [highThreshold] = colorize([4], 20)
		const [lowThreshold] = colorize([4], 5)
		expect(lowThreshold?.[0]).toBeGreaterThan(highThreshold?.[0] ?? 0)
	})

	it('colours every density up to the "few" threshold with the first colour', () => {
		const [zero, atFew, belowFew] = colorize([0.6, 3, 2], 10, 3)
		expect(atFew?.slice(0, 3)).toEqual([0, 0, 255])
		expect(belowFew?.slice(0, 3)).toEqual([0, 0, 255])
		expect(zero?.slice(0, 3)).toEqual([0, 0, 255])
	})

	it('spreads the gradient between the "few" and the "many" threshold', () => {
		const [middle] = colorize([6.5], 10, 3)
		expect(middle?.[0]).toBeGreaterThan(120)
		expect(middle?.[0]).toBeLessThan(136)
	})

	it('fades out very low densities', () => {
		const [faint] = colorize([FULL_OPACITY_DENSITY / 2], 10)
		expect(faint?.[3]).toBeGreaterThan(0)
		expect(faint?.[3]).toBeLessThan(255)
	})
})

describe('gradientToCss', () => {
	it('creates a CSS linear gradient', () => {
		expect(gradientToCss(['blue', 'red'])).toBe('linear-gradient(to right, blue, red)')
	})
})

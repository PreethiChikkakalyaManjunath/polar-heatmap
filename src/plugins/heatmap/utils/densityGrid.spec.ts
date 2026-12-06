import { describe, expect, it } from 'vitest'

import {
	addFeatureToGrid,
	createDensityGrid,
	getMaximumDensity,
	MAX_KERNEL_CELLS,
	MIN_CELL_SIZE,
	quarticKernel,
} from './densityGrid'

describe('quarticKernel', () => {
	it('is 1 at the feature and 0 at and beyond the radius', () => {
		expect(quarticKernel(0, 100)).toBe(1)
		expect(quarticKernel(100, 100)).toBe(0)
		expect(quarticKernel(400, 100)).toBe(0)
	})

	it('decreases monotonically with the distance', () => {
		const values = [0, 10, 25, 50, 75, 99].map((d2) => quarticKernel(d2, 100))
		const sorted = [...values].sort((a, b) => b - a)
		expect(values).toEqual(sorted)
	})
})

describe('createDensityGrid', () => {
	it('uses the minimum cell size for small radii', () => {
		const grid = createDensityGrid(100, 50, 5)
		expect(grid.cellSize).toBe(MIN_CELL_SIZE)
		expect(grid.width).toBe(50)
		expect(grid.height).toBe(25)
	})

	it('coarsens the cells for large radii to bound the effort per feature', () => {
		const radius = 600
		const grid = createDensityGrid(1200, 600, radius)
		expect(grid.cellSize).toBe(radius / MAX_KERNEL_CELLS)
		expect(grid.values).toHaveLength(grid.width * grid.height)
	})
})

describe('addFeatureToGrid', () => {
	it('adds roughly 1 per feature at the feature position', () => {
		const grid = createDensityGrid(100, 100, 20)
		addFeatureToGrid(grid, 51, 51, 20)
		expect(getMaximumDensity(grid)).toBeGreaterThan(0.99)
	})

	it('sums up the contributions of features at the same position', () => {
		const grid = createDensityGrid(100, 100, 20)
		for (let i = 0; i < 10; i++) {
			addFeatureToGrid(grid, 51, 51, 20)
		}
		expect(getMaximumDensity(grid)).toBeCloseTo(10 * getMaximumDensityOfSingleFeature(), 4)
	})

	it('has no influence beyond the radius', () => {
		const grid = createDensityGrid(200, 100, 10)
		addFeatureToGrid(grid, 20, 50, 10)
		expect(getMaximumDensity(grid, [100, 0, 200, 100])).toBe(0)
	})

	it('ignores parts of the kernel outside the grid', () => {
		const grid = createDensityGrid(40, 40, 20)
		expect(() => {
			addFeatureToGrid(grid, -5, -5, 20)
		}).not.toThrow()
		expect(getMaximumDensity(grid)).toBeGreaterThan(0)
	})
})

function getMaximumDensityOfSingleFeature (): number {
	const grid = createDensityGrid(100, 100, 20)
	addFeatureToGrid(grid, 51, 51, 20)
	return getMaximumDensity(grid)
}

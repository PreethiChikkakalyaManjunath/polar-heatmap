/**
 * Raster of density values in screen space.
 *
 * Each cell covers `cellSize × cellSize` canvas pixels. The value of a cell is the
 * sum of the kernel contributions of all features at the cell's centre.
 */
export interface DensityGrid {
	cellSize: number
	height: number
	values: Float32Array
	width: number
}

/**
 * The kernel of a feature spans at most this many cells in each direction.
 * Larger radii are handled by coarser cells, which keeps the effort per
 * feature constant at roughly `(2 · MAX_KERNEL_CELLS + 1)²` operations.
 */
export const MAX_KERNEL_CELLS = 12

/**
 * Smallest cell size in canvas pixels.
 */
export const MIN_CELL_SIZE = 2

/**
 * Creates an empty density grid that covers a canvas of the given size.
 *
 * @param canvasWidth - Width of the target canvas in pixels.
 * @param canvasHeight - Height of the target canvas in pixels.
 * @param radiusPx - Kernel radius in canvas pixels.
 * @returns Empty density grid.
 */
export function createDensityGrid (
	canvasWidth: number,
	canvasHeight: number,
	radiusPx: number,
): DensityGrid {
	const cellSize = Math.max(MIN_CELL_SIZE, radiusPx / MAX_KERNEL_CELLS)
	const width = Math.max(1, Math.ceil(canvasWidth / cellSize))
	const height = Math.max(1, Math.ceil(canvasHeight / cellSize))
	return {
		cellSize,
		height,
		values: new Float32Array(width * height),
		width,
	}
}

/**
 * Quartic (biweight) kernel, as used e.g. by the QGIS heatmap renderer.
 * It is 1 at the feature's position and falls smoothly to 0 at the radius.
 * Hence, a density of `n` at a position means "roughly n features close by".
 *
 * @param squaredDistance - Squared distance between feature and evaluated position.
 * @param squaredRadius - Squared kernel radius.
 * @returns Kernel weight in the interval [0, 1].
 */
export function quarticKernel (squaredDistance: number, squaredRadius: number): number {
	if (squaredDistance >= squaredRadius) {
		return 0
	}
	const t = 1 - squaredDistance / squaredRadius
	return t * t
}

/**
 * Adds the kernel of a single feature to the grid.
 *
 * @param grid - Grid to modify.
 * @param x - Horizontal position of the feature in canvas pixels.
 * @param y - Vertical position of the feature in canvas pixels.
 * @param radiusPx - Kernel radius in canvas pixels.
 */
export function addFeatureToGrid (grid: DensityGrid, x: number, y: number, radiusPx: number): void {
	const { cellSize, height, values, width } = grid
	const gx = x / cellSize
	const gy = y / cellSize
	const radius = radiusPx / cellSize
	const squaredRadius = radius * radius

	const minColumn = Math.max(0, Math.floor(gx - radius))
	const maxColumn = Math.min(width - 1, Math.ceil(gx + radius))
	const minRow = Math.max(0, Math.floor(gy - radius))
	const maxRow = Math.min(height - 1, Math.ceil(gy + radius))

	for (let row = minRow; row <= maxRow; row++) {
		const dy = row + 0.5 - gy
		const rowOffset = row * width
		for (let column = minColumn; column <= maxColumn; column++) {
			const dx = column + 0.5 - gx
			const weight = quarticKernel(dx * dx + dy * dy, squaredRadius)
			if (weight > 0) {
				values[rowOffset + column] = (values[rowOffset + column] ?? 0) + weight
			}
		}
	}
}

/**
 * Returns the highest density within a rectangular region of the grid.
 *
 * @param grid - Grid to inspect.
 * @param region - Region as `[minX, minY, maxX, maxY]` in canvas pixels.
 * @returns Highest density in the region, 0 for an empty region.
 */
export function getMaximumDensity (
	grid: DensityGrid,
	region: [number, number, number, number] = [0, 0, Infinity, Infinity],
): number {
	const { cellSize, height, values, width } = grid
	const minColumn = Math.max(0, Math.floor(region[0] / cellSize))
	const minRow = Math.max(0, Math.floor(region[1] / cellSize))
	const maxColumn = Math.min(width - 1, Math.floor(region[2] / cellSize))
	const maxRow = Math.min(height - 1, Math.floor(region[3] / cellSize))

	let maximum = 0
	for (let row = minRow; row <= maxRow; row++) {
		for (let column = minColumn; column <= maxColumn; column++) {
			maximum = Math.max(maximum, values[row * width + column] ?? 0)
		}
	}
	return maximum
}

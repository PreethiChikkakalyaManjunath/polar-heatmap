/**
 * Number of entries of a colour ramp lookup table.
 */
export const RAMP_SIZE = 256

/**
 * Densities below this value are fully transparent.
 */
export const MIN_VISIBLE_DENSITY = 0.02

/**
 * Densities from this value on are fully opaque. Below, the alpha channel
 * fades out linearly so that the edges of the heatmap blend into the map.
 */
export const FULL_OPACITY_DENSITY = 0.5

/**
 * Creates a lookup table with {@link RAMP_SIZE} RGBA entries from a list of CSS colours.
 * The browser's canvas implementation is used to parse and interpolate the colours.
 *
 * @param gradient - CSS colours from "few" to "many".
 * @returns RGBA values, four bytes per entry.
 */
export function createColorRamp (gradient: readonly string[]): Uint8ClampedArray {
	const canvas = document.createElement('canvas')
	canvas.width = RAMP_SIZE
	canvas.height = 1
	const context = canvas.getContext('2d', { willReadFrequently: true })
	if (!context) {
		throw new Error('Canvas 2D context is not available.')
	}
	const linearGradient = context.createLinearGradient(0, 0, RAMP_SIZE, 0)
	const step = 1 / Math.max(1, gradient.length - 1)
	gradient.forEach((color, index) => {
		linearGradient.addColorStop(Math.min(1, index * step), color)
	})
	context.fillStyle = linearGradient
	context.fillRect(0, 0, RAMP_SIZE, 1)
	return context.getImageData(0, 0, RAMP_SIZE, 1).data
}

/**
 * Converts a gradient into a CSS `linear-gradient`, e.g. for a legend.
 *
 * @param gradient - CSS colours from "few" to "many".
 * @returns CSS image value.
 */
export function gradientToCss (gradient: readonly string[]): string {
	return `linear-gradient(to right, ${gradient.join(', ')})`
}

/**
 * Writes the colours of all grid cells into an RGBA pixel buffer.
 *
 * The colour position is `density / threshold`, i.e. a density of 0 maps to the
 * first colour ("few", blue) and every density from the threshold on maps to
 * the last colour ("many", red).
 *
 * @param densities - Density value per cell.
 * @param threshold - Density from which the last colour is used.
 * @param ramp - Lookup table created by {@link createColorRamp}.
 * @param target - RGBA pixel buffer with four bytes per density value.
 */
export function colorizeDensities (
	densities: Float32Array,
	threshold: number,
	ramp: Uint8ClampedArray,
	target: Uint8ClampedArray,
): void {
	const lastIndex = RAMP_SIZE - 1
	for (let i = 0; i < densities.length; i++) {
		const density = densities[i] ?? 0
		const offset = i * 4
		if (density < MIN_VISIBLE_DENSITY) {
			target[offset + 3] = 0
			continue
		}
		const position = Math.min(1, density / threshold)
		const rampOffset = Math.round(position * lastIndex) * 4
		target[offset] = ramp[rampOffset] ?? 0
		target[offset + 1] = ramp[rampOffset + 1] ?? 0
		target[offset + 2] = ramp[rampOffset + 2] ?? 0
		target[offset + 3] = Math.round(255 * Math.min(1, density / FULL_OPACITY_DENSITY))
	}
}

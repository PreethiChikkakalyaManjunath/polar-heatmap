import type { Coordinate } from 'ol/coordinate'
import type { Extent } from 'ol/extent'
import type Feature from 'ol/Feature'
import type { Size } from 'ol/size'

import { isInvisible } from '@polar/polar/lib/invisibleStyle'
import { containsCoordinate, getCenter } from 'ol/extent'
import MultiPoint from 'ol/geom/MultiPoint'
import Point from 'ol/geom/Point'

import type { Thresholds } from '../types'

import { colorizeDensities } from './colorRamp'
import { addFeatureToGrid, createDensityGrid, getMaximumDensity } from './densityGrid'

/**
 * Smallest kernel radius in CSS pixels. Keeps single features visible when zoomed out far.
 */
export const MIN_RADIUS_CSS_PX = 3

export interface HeatmapFrame {
	extent: Extent
	pixelRatio: number
	resolution: number
	size: Size
}

export interface HeatmapSettings extends Thresholds {
	colorRamp: Uint8ClampedArray
	radius: number
}

export interface HeatmapStatistics {
	featuresInView: number
	maxDensityInView: number
}

export interface HeatmapRenderResult {
	canvas: HTMLCanvasElement
	statistics: HeatmapStatistics
}

/**
 * Returns the coordinates that represent a feature in the heatmap.
 * Points and multi-points are used as they are, all other geometries
 * are represented by the centre of their extent.
 *
 * @param feature - OpenLayers feature.
 * @returns Representative coordinates; empty if the feature has no geometry.
 */
export function getRepresentativeCoordinates (feature: Feature): Coordinate[] {
	const geometry = feature.getGeometry()
	if (!geometry) {
		return []
	}
	if (geometry instanceof Point) {
		return [geometry.getCoordinates()]
	}
	if (geometry instanceof MultiPoint) {
		return geometry.getCoordinates()
	}
	return [getCenter(geometry.getExtent())]
}

/**
 * Renders the heatmap of the given features for one map frame.
 *
 * Features hidden by POLAR (e.g. by the filter plugin) are skipped.
 *
 * @param features - Candidate features, should cover the frame's extent plus the radius.
 * @param frame - Extent, resolution, pixel ratio and canvas size of the frame.
 * @param settings - Radius (in map units), thresholds and colour ramp.
 * @returns The rendered canvas and statistics about the frame.
 */
export function renderHeatmap (
	features: Feature[],
	frame: HeatmapFrame,
	settings: HeatmapSettings,
): HeatmapRenderResult {
	const width = Math.max(1, Math.round(frame.size[0] ?? 0))
	const height = Math.max(1, Math.round(frame.size[1] ?? 0))
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height

	const unitsPerPixel = frame.resolution / frame.pixelRatio
	const radiusPx = Math.max(settings.radius / unitsPerPixel, MIN_RADIUS_CSS_PX * frame.pixelRatio)
	const grid = createDensityGrid(width, height, radiusPx)
	const [minX = 0, , , maxY = 0] = frame.extent

	let featuresInView = 0
	for (const feature of features) {
		if (isInvisible(feature)) {
			continue
		}
		for (const coordinate of getRepresentativeCoordinates(feature)) {
			const [x = 0, y = 0] = coordinate
			addFeatureToGrid(grid, (x - minX) / unitsPerPixel, (maxY - y) / unitsPerPixel, radiusPx)
			if (containsCoordinate(frame.extent, coordinate)) {
				featuresInView++
			}
		}
	}

	const gridCanvas = document.createElement('canvas')
	gridCanvas.width = grid.width
	gridCanvas.height = grid.height
	const gridContext = gridCanvas.getContext('2d')
	const context = canvas.getContext('2d')
	if (gridContext && context) {
		const image = gridContext.createImageData(grid.width, grid.height)
		colorizeDensities(grid.values, settings, settings.colorRamp, image.data)
		gridContext.putImageData(image, 0, 0)
		context.imageSmoothingEnabled = true
		context.imageSmoothingQuality = 'high'
		context.drawImage(gridCanvas, 0, 0, grid.width * grid.cellSize, grid.height * grid.cellSize)
	}

	return {
		canvas,
		statistics: {
			featuresInView,
			maxDensityInView: getMaximumDensity(grid, [0, 0, width, height]),
		},
	}
}

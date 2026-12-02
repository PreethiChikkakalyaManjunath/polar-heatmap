import type { DensityLevel, ResolvedHeatmapOptions } from '../types'

import { PluginId } from '../types'

/**
 * Default colours from "few" to "many".
 * Based on the ColorBrewer scheme "RdYlBu" (reversed), which is safe for
 * the most common forms of colour vision deficiency.
 */
export const DEFAULT_GRADIENT = ['#2c7bb6', '#abd9e9', '#ffffbf', '#fdae61', '#d7191c']

export const DEFAULT_OPTIONS: Omit<ResolvedHeatmapOptions, 'layerId'> = {
	active: true,
	gradient: DEFAULT_GRADIENT,
	opacity: 0.8,
	radius: 500,
	radiusRange: [100, 2000],
	selectableLayerIds: [],
	showFeatures: false,
	threshold: 10,
	thresholdRange: [1, 50],
}

type UnknownRecord = Record<string, unknown>

function isRecord (value: unknown): value is UnknownRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readBoolean (record: UnknownRecord, key: string, fallback: boolean): boolean {
	const value = record[key]
	return typeof value === 'boolean' ? value : fallback
}

function readNumber (
	record: UnknownRecord,
	key: string,
	fallback: number,
	min: number,
	max: number,
): number {
	const value = record[key]
	if (typeof value !== 'number' || !Number.isFinite(value)) {
		return fallback
	}
	return Math.min(Math.max(value, min), max)
}

function readRange (
	record: UnknownRecord,
	key: string,
	fallback: [number, number],
): [number, number] {
	const value = record[key]
	if (
		Array.isArray(value) &&
		value.length === 2 &&
		typeof value[0] === 'number' &&
		typeof value[1] === 'number' &&
		value[0] > 0 &&
		value[0] < value[1]
	) {
		return [value[0], value[1]]
	}
	return fallback
}

function readStringArray (record: UnknownRecord, key: string, fallback: string[]): string[] {
	const value = record[key]
	if (Array.isArray(value) && value.every((entry) => typeof entry === 'string')) {
		return value
	}
	return fallback
}

/**
 * Reads the raw plugin configuration from POLAR's map configuration.
 *
 * POLAR merges the options passed to the plugin factory with an optional entry
 * in `mapConfiguration` and stores the result under the plugin's ID.
 *
 * @param configuration - The map configuration as returned by the core store.
 * @returns The raw (unvalidated) configuration of this plugin.
 */
export function readPluginConfiguration (configuration: object): unknown {
	return PluginId in configuration ? configuration[PluginId] : undefined
}

/**
 * Validates a raw configuration object and fills in default values.
 * Invalid values are replaced by their defaults, numbers are clamped to sensible ranges.
 *
 * @param raw - Configuration of unknown shape.
 * @returns Complete and valid configuration.
 */
export function resolveOptions (raw: unknown): ResolvedHeatmapOptions {
	const record = isRecord(raw) ? raw : {}
	const layerId = typeof record.layerId === 'string' ? record.layerId : ''
	if (!layerId) {
		console.error(`[${PluginId}] The option "layerId" is required.`)
	}

	const thresholdRange = readRange(record, 'thresholdRange', DEFAULT_OPTIONS.thresholdRange)
	const radiusRange = readRange(record, 'radiusRange', DEFAULT_OPTIONS.radiusRange)
	const gradient = readStringArray(record, 'gradient', DEFAULT_OPTIONS.gradient)
	const selectableLayerIds = readStringArray(record, 'selectableLayerIds', [])

	return {
		active: readBoolean(record, 'active', DEFAULT_OPTIONS.active),
		gradient: gradient.length >= 2 ? gradient : DEFAULT_OPTIONS.gradient,
		layerId,
		opacity: readNumber(record, 'opacity', DEFAULT_OPTIONS.opacity, 0, 1),
		radius: readNumber(record, 'radius', DEFAULT_OPTIONS.radius, 1, Number.MAX_SAFE_INTEGER),
		radiusRange,
		selectableLayerIds:
			layerId && !selectableLayerIds.includes(layerId) && selectableLayerIds.length > 0
				? [layerId, ...selectableLayerIds]
				: selectableLayerIds,
		showFeatures: readBoolean(record, 'showFeatures', DEFAULT_OPTIONS.showFeatures),
		threshold: readNumber(record, 'threshold', DEFAULT_OPTIONS.threshold, 1, Number.MAX_SAFE_INTEGER),
		thresholdRange,
	}
}

/**
 * Classifies a density relative to the threshold, e.g. for textual descriptions.
 *
 * @param density - Density value (number of features within the radius).
 * @param threshold - Density from which a location counts as "many".
 * @returns Classification of the density.
 */
export function classifyDensity (density: number, threshold: number): DensityLevel {
	if (density <= 0) {
		return 'none'
	}
	if (density >= threshold) {
		return 'many'
	}
	return density >= threshold / 2 ? 'moderate' : 'few'
}

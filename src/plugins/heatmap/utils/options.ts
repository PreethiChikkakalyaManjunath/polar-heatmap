import type { DensityLevel, ResolvedHeatmapOptions, Thresholds } from '../types'

import { PluginId } from '../types'

/**
 * Default colours from "few" to "many".
 * Based on the ColorBrewer scheme "RdYlBu" (reversed), which is safe for
 * the most common forms of colour vision deficiency.
 */
export const DEFAULT_GRADIENT = ['#2c7bb6', '#abd9e9', '#ffffbf', '#fdae61', '#d7191c']

export const DEFAULT_OPTIONS: Omit<ResolvedHeatmapOptions, 'layerId'> = {
	active: true,
	fewThreshold: 2,
	gradient: DEFAULT_GRADIENT,
	manyThreshold: 10,
	opacity: 0.8,
	radius: 500,
	radiusRange: [100, 2000],
	selectableLayerIds: [],
	showFeatures: false,
	thresholdRange: [0, 50],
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
	minimum: number,
): [number, number] {
	const value = record[key]
	if (
		Array.isArray(value) &&
		value.length === 2 &&
		typeof value[0] === 'number' &&
		typeof value[1] === 'number' &&
		value[0] >= minimum &&
		value[1] - value[0] >= 1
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

	const thresholdRange = readRange(record, 'thresholdRange', DEFAULT_OPTIONS.thresholdRange, 0)
	const radiusRange = readRange(record, 'radiusRange', DEFAULT_OPTIONS.radiusRange, 1)
	const gradient = readStringArray(record, 'gradient', DEFAULT_OPTIONS.gradient)
	const selectableLayerIds = readStringArray(record, 'selectableLayerIds', [])

	// If both thresholds are invalid in combination, "many" wins, since it defines the red areas.
	const { fewThreshold, manyThreshold } = normaliseThresholds(
		{
			fewThreshold: readNumber(record, 'fewThreshold', DEFAULT_OPTIONS.fewThreshold, 0, Number.MAX_SAFE_INTEGER),
			manyThreshold: readNumber(record, 'manyThreshold', DEFAULT_OPTIONS.manyThreshold, 0, Number.MAX_SAFE_INTEGER),
		},
		'manyThreshold',
		thresholdRange,
	)

	return {
		active: readBoolean(record, 'active', DEFAULT_OPTIONS.active),
		fewThreshold,
		gradient: gradient.length >= 2 ? gradient : DEFAULT_OPTIONS.gradient,
		layerId,
		manyThreshold,
		opacity: readNumber(record, 'opacity', DEFAULT_OPTIONS.opacity, 0, 1),
		radius: readNumber(record, 'radius', DEFAULT_OPTIONS.radius, 1, Number.MAX_SAFE_INTEGER),
		radiusRange,
		selectableLayerIds:
			layerId && !selectableLayerIds.includes(layerId) && selectableLayerIds.length > 0
				? [layerId, ...selectableLayerIds]
				: selectableLayerIds,
		showFeatures: readBoolean(record, 'showFeatures', DEFAULT_OPTIONS.showFeatures),
		thresholdRange,
	}
}

/**
 * Keeps the thresholds within the slider range and "few" below "many".
 *
 * If the user moves one threshold past the other one, the other threshold is
 * pushed along, so that the value the user has just chosen is kept.
 *
 * @param thresholds - Current thresholds.
 * @param changed - The threshold that has just been changed and should be kept if possible.
 * @param range - Minimum and maximum of both thresholds.
 * @returns Valid thresholds with `fewThreshold < manyThreshold`.
 */
export function normaliseThresholds (
	thresholds: Thresholds,
	changed: keyof Thresholds,
	range: readonly [number, number],
): Thresholds {
	const [min, max] = range
	let fewThreshold = Math.min(Math.max(thresholds.fewThreshold, min), max - 1)
	let manyThreshold = Math.min(Math.max(thresholds.manyThreshold, min + 1), max)
	if (fewThreshold >= manyThreshold) {
		if (changed === 'fewThreshold') {
			manyThreshold = fewThreshold + 1
		} else {
			fewThreshold = manyThreshold - 1
		}
	}
	return { fewThreshold, manyThreshold }
}

/**
 * Classifies a density relative to the thresholds, e.g. for textual descriptions.
 *
 * @param density - Density value (roughly the number of features within the radius).
 * @param thresholds - Thresholds for "few" and "many".
 * @returns Classification of the density.
 */
export function classifyDensity (density: number, { fewThreshold, manyThreshold }: Thresholds): DensityLevel {
	if (density <= 0) {
		return 'none'
	}
	if (density >= manyThreshold) {
		return 'many'
	}
	return density <= fewThreshold ? 'few' : 'moderate'
}

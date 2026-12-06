<template>
	<section
		class="kern-card kern-card--small polar-plugin-heatmap"
		:aria-labelledby="ids.title"
		tabindex="-1"
	>
		<div class="kern-card__container polar-plugin-heatmap__container">
			<h3
				:id="ids.title"
				class="kern-title polar-plugin-heatmap__title"
			>
				{{ t(($) => $.title) }}
			</h3>

			<p
				v-if="!layerId"
				class="kern-body polar-plugin-heatmap__notice"
			>
				{{ t(($) => $.layerNotConfigured) }}
			</p>
			<p
				v-else-if="!sourceLayerFound"
				class="kern-body polar-plugin-heatmap__notice"
			>
				{{ t(($) => $.layerNotFound, { name: layerName }) }}
			</p>

			<div class="kern-form-check">
				<input
					:id="ids.active"
					v-model="active"
					class="kern-form-check__checkbox"
					type="checkbox"
				/>
				<label
					class="kern-label"
					:for="ids.active"
				>
					{{ t(($) => $.toggle) }}
				</label>
			</div>

			<div
				v-if="selectableLayers.length > 1"
				class="kern-form-input"
			>
				<label
					class="kern-label"
					:for="ids.layer"
				>
					{{ t(($) => $.layer) }}
				</label>
				<div class="kern-form-input__select-wrapper">
					<select
						:id="ids.layer"
						v-model="layerId"
						class="kern-form-input__select"
					>
						<option
							v-for="layer of selectableLayers"
							:key="layer.id"
							:value="layer.id"
						>
							{{ layer.name }}
						</option>
					</select>
				</div>
			</div>

			<div
				v-if="active && sourceLayerFound && !sourceLayerVisible"
				class="polar-plugin-heatmap__notice"
			>
				<p class="kern-body">
					{{ t(($) => $.layerHidden, { name: layerName }) }}
				</p>
				<button
					class="kern-btn kern-btn--secondary kern-btn--small"
					type="button"
					@click="heatmapStore.showSourceLayer"
				>
					<span class="kern-label">{{ t(($) => $.showLayer) }}</span>
				</button>
			</div>

			<fieldset class="polar-plugin-heatmap__fieldset">
				<legend class="kern-label polar-plugin-heatmap__fieldset-legend">
					{{ t(($) => $.thresholds) }}
				</legend>
				<div class="polar-plugin-heatmap__slider">
					<label
						class="kern-label"
						:for="ids.fewThreshold"
					>
						{{ t(($) => $.fewThreshold) }}
					</label>
					<div class="polar-plugin-heatmap__slider-row">
						<input
							:id="ids.fewThreshold"
							v-model.number="fewThreshold"
							type="range"
							:min="thresholdRange[0]"
							:max="thresholdRange[1]"
							step="1"
							:aria-valuetext="thresholdText(fewThreshold)"
							:aria-describedby="ids.legendDescription"
						/>
						<span
							class="kern-body polar-plugin-heatmap__value"
							aria-hidden="true"
						>
							{{ formatNumber(fewThreshold) }}
						</span>
					</div>
				</div>

				<div class="polar-plugin-heatmap__slider">
					<label
						class="kern-label"
						:for="ids.manyThreshold"
					>
						{{ t(($) => $.manyThreshold) }}
					</label>
					<div class="polar-plugin-heatmap__slider-row">
						<input
							:id="ids.manyThreshold"
							v-model.number="manyThreshold"
							type="range"
							:min="thresholdRange[0]"
							:max="thresholdRange[1]"
							step="1"
							:aria-valuetext="thresholdText(manyThreshold)"
							:aria-describedby="ids.legendDescription"
						/>
						<span
							class="kern-body polar-plugin-heatmap__value"
							aria-hidden="true"
						>
							{{ formatNumber(manyThreshold) }}
						</span>
					</div>
				</div>
			</fieldset>

			<div class="polar-plugin-heatmap__slider">
				<label
					class="kern-label"
					:for="ids.radius"
				>
					{{ t(($) => $.radius) }}
				</label>
				<div class="polar-plugin-heatmap__slider-row">
					<input
						:id="ids.radius"
						v-model.number="radius"
						type="range"
						:min="radiusRange[0]"
						:max="radiusRange[1]"
						step="50"
						:aria-valuetext="radiusText"
					/>
					<span
						class="kern-body polar-plugin-heatmap__value"
						aria-hidden="true"
					>
						{{ radiusText }}
					</span>
				</div>
			</div>

			<figure
				class="polar-plugin-heatmap__legend"
				:aria-labelledby="ids.legend"
			>
				<figcaption
					:id="ids.legend"
					class="kern-label"
				>
					{{ t(($) => $.legend) }}
				</figcaption>
				<div class="polar-plugin-heatmap__ramp" />
				<div
					class="kern-body kern-body--small polar-plugin-heatmap__ramp-labels"
					aria-hidden="true"
				>
					<span>{{ t(($) => $.legendFew, { count: fewThreshold }) }}</span>
					<span>{{ t(($) => $.legendMany, { count: manyThreshold }) }}</span>
				</div>
				<p
					:id="ids.legendDescription"
					class="kern-hint"
				>
					{{
						t(($) => $.legendDescription, {
							few: formatNumber(fewThreshold),
							many: formatNumber(manyThreshold),
							radius: formattedRadius,
						})
					}}
				</p>
			</figure>

			<section
				v-if="heatmapShown"
				class="polar-plugin-heatmap__statistics"
				:aria-labelledby="ids.statistics"
			>
				<h4
					:id="ids.statistics"
					class="kern-label"
				>
					{{ t(($) => $.statistics) }}
				</h4>
				<dl class="kern-body kern-body--small">
					<div>
						<dt>{{ t(($) => $.featuresInView) }}</dt>
						<dd>{{ formatNumber(featuresInView) }}</dd>
					</div>
					<div>
						<dt>{{ t(($) => $.densestSpot) }}</dt>
						<dd>
							{{
								t(($) => $.densestSpotValue, {
									value: formatNumber(maxDensityInView, 1),
									radius: formattedRadius,
									level: t(($) => $.levels[densityLevel]),
								})
							}}
						</dd>
					</div>
				</dl>
			</section>

			<details class="polar-plugin-heatmap__more">
				<summary class="kern-label">
					{{ t(($) => $.moreOptions) }}
				</summary>
				<div class="polar-plugin-heatmap__more-content">
					<div class="kern-form-check">
						<input
							:id="ids.showFeatures"
							v-model="showFeatures"
							class="kern-form-check__checkbox"
							type="checkbox"
							:disabled="!active"
						/>
						<label
							class="kern-label"
							:for="ids.showFeatures"
						>
							{{ t(($) => $.showFeatures) }}
						</label>
					</div>

					<div class="polar-plugin-heatmap__slider">
						<label
							class="kern-label"
							:for="ids.opacity"
						>
							{{ t(($) => $.opacity) }}
						</label>
						<div class="polar-plugin-heatmap__slider-row">
							<input
								:id="ids.opacity"
								v-model.number="opacityPercent"
								type="range"
								min="10"
								max="100"
								step="5"
								:aria-valuetext="opacityText"
							/>
							<span
								class="kern-body polar-plugin-heatmap__value"
								aria-hidden="true"
							>
								{{ opacityText }}
							</span>
						</div>
					</div>
				</div>
			</details>

			<p
				class="polar-plugin-heatmap__visually-hidden"
				role="status"
			>
				{{ announcement }}
			</p>
		</div>
	</section>
</template>

<script setup lang="ts">
import { useCoreStore } from '@polar/polar/store'
import { useTranslation } from 'i18next-vue'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'

import { useHeatmapStore } from '../store'
import { PluginId } from '../types'

/**
 * Time in milliseconds the map and the settings have to stay unchanged before
 * the new result is announced to screen readers. Avoids announcements while panning.
 */
const ANNOUNCEMENT_DELAY = 1000

const coreStore = useCoreStore()
const { t } = useTranslation(PluginId)
const heatmapStore = useHeatmapStore()
const {
	active,
	densityLevel,
	featuresInView,
	fewThreshold,
	gradientCss,
	heatmapShown,
	layerId,
	layerName,
	manyThreshold,
	maxDensityInView,
	opacity,
	radius,
	selectableLayers,
	showFeatures,
	sourceLayerFound,
	sourceLayerVisible,
} = storeToRefs(heatmapStore)
const { radiusRange, thresholdRange } = heatmapStore

const prefix = useId()
const ids = {
	active: `${prefix}-active`,
	fewThreshold: `${prefix}-few-threshold`,
	layer: `${prefix}-layer`,
	legend: `${prefix}-legend`,
	legendDescription: `${prefix}-legend-description`,
	manyThreshold: `${prefix}-many-threshold`,
	opacity: `${prefix}-opacity`,
	radius: `${prefix}-radius`,
	showFeatures: `${prefix}-show-features`,
	statistics: `${prefix}-statistics`,
	title: `${prefix}-title`,
}

function formatNumber (value: number, maximumFractionDigits = 0): string {
	return new Intl.NumberFormat(coreStore.language, { maximumFractionDigits }).format(value)
}

const formattedRadius = computed(() => formatNumber(radius.value))

/**
 * Text read by screen readers for a threshold slider, e.g. "10 within 500 m".
 * Together with the label, this reads as "Red ("many") from, 10 within 500 m".
 *
 * @param value - Value of the threshold.
 * @returns Value including the radius.
 */
function thresholdText (value: number): string {
	return t(($) => $.thresholdValue, { value: formatNumber(value), radius: formattedRadius.value })
}
const radiusText = computed(() => `${formattedRadius.value} m`)

const opacityPercent = computed({
	get: () => Math.round(opacity.value * 100),
	set: (value: number) => {
		opacity.value = value / 100
	},
})
const opacityText = computed(() => `${formatNumber(opacityPercent.value)} %`)

/*
 * Screen reader users do not see the colours change. Once the map view and the settings
 * have settled, a polite live region (role="status") summarises the current result.
 */
const summary = computed(() =>
	heatmapShown.value
		? t(($) => $.announcement, {
			features: formatNumber(featuresInView.value),
			value: formatNumber(maxDensityInView.value, 1),
			radius: formattedRadius.value,
			level: t(($) => $.levels[densityLevel.value]),
		})
		: '',
)
const announcement = ref('')
let announcementTimeout: ReturnType<typeof setTimeout> | undefined

watch(summary, (text) => {
	clearTimeout(announcementTimeout)
	announcementTimeout = setTimeout(() => {
		announcement.value = text
	}, ANNOUNCEMENT_DELAY)
})

onBeforeUnmount(() => {
	clearTimeout(announcementTimeout)
})
</script>

<style scoped>
/* Two classes: the icon menu adds its own (equally specific) classes to this element. */
.kern-card.polar-plugin-heatmap {
	box-sizing: border-box;
	width: min(22rem, calc(100vw - 6rem));
	max-width: 100%;
	height: auto;
	white-space: normal;
	border-radius: var(--kern-metric-border-radius-large);
	box-shadow: var(--polar-shadow);
	background: var(--kern-color-layout-background-default);
	color: var(--kern-color-layout-text-default);
}

.polar-plugin-heatmap__container {
	display: flex;
	flex-direction: column;
	align-items: stretch;
	gap: var(--kern-metric-space-small);
	min-width: 0;
	padding: var(--kern-metric-space-default);
	white-space: normal;
	overflow-wrap: break-word;
}

.polar-plugin-heatmap__title {
	margin: 0;
}

/* Groups both threshold sliders for screen readers, without a visible frame. */
.polar-plugin-heatmap__fieldset {
	display: flex;
	flex-direction: column;
	gap: var(--kern-metric-space-small);
	min-width: 0;
	margin: 0;
	padding: 0;
	border: 0;
}

.polar-plugin-heatmap__fieldset-legend {
	margin-bottom: var(--kern-metric-space-small);
	padding: 0;
}

/*
 * Phones in portrait orientation: the panel covers only about the upper half of the map,
 * so that the effect of the sliders can be seen while adjusting them. POLAR's icon menu sets
 * the panel's max-height as inline style (map height), which only `!important` can override.
 */
@media (max-width: 40rem) and (orientation: portrait) {
	.kern-card.polar-plugin-heatmap {
		max-height: 40vh !important;
		max-height: 40dvh !important;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
}

.polar-plugin-heatmap__notice {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: var(--kern-metric-space-x-small);
	margin: 0;
	padding: var(--kern-metric-space-small);
	border-left: var(--kern-metric-border-width-heavy) solid var(--kern-color-feedback-warning);
	background: var(--kern-color-feedback-warning-background);

	p {
		margin: 0;
	}
}

.polar-plugin-heatmap__slider {
	display: flex;
	flex-direction: column;
	gap: var(--kern-metric-space-2x-small);

	.kern-hint {
		margin: 0;
	}
}

.polar-plugin-heatmap__slider-row {
	display: flex;
	align-items: center;
	gap: var(--kern-metric-space-small);

	input[type='range'] {
		flex: 1;
		min-width: 0;
		margin: 0;
		accent-color: var(--kern-color-action-default);
	}

	input[type='range']:focus-visible {
		outline: 2px solid var(--kern-color-action-focus-default);
		outline-offset: 4px;
	}
}

.polar-plugin-heatmap__value {
	min-width: 5ch;
	text-align: right;
	font-variant-numeric: tabular-nums;
}

.polar-plugin-heatmap__legend {
	margin: 0;

	.kern-hint {
		margin: var(--kern-metric-space-2x-small) 0 0;
	}
}

.polar-plugin-heatmap__ramp {
	height: 0.75rem;
	margin-top: var(--kern-metric-space-2x-small);
	border-radius: var(--kern-metric-border-radius-small);
	border: 1px solid var(--kern-color-layout-border);
	background: v-bind(gradientCss);
}

.polar-plugin-heatmap__ramp-labels {
	display: flex;
	justify-content: space-between;
}

.polar-plugin-heatmap__statistics {
	padding-top: var(--kern-metric-space-small);
	border-top: 1px solid var(--kern-color-layout-border);

	h4 {
		margin: 0;
	}

	dl {
		display: grid;
		gap: var(--kern-metric-space-2x-small);
		margin: var(--kern-metric-space-2x-small) 0 0;
	}

	dl > div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 var(--kern-metric-space-small);
	}

	dt {
		color: var(--kern-color-layout-text-muted);
	}

	dd {
		margin: 0;
		font-weight: 600;
	}
}

.polar-plugin-heatmap__more {
	padding-top: var(--kern-metric-space-small);
	border-top: 1px solid var(--kern-color-layout-border);

	summary {
		cursor: pointer;
		padding: var(--kern-metric-space-2x-small) 0;
	}

	summary:focus-visible {
		outline: 2px solid var(--kern-color-action-focus-default);
		outline-offset: 2px;
	}
}

.polar-plugin-heatmap__more-content {
	display: flex;
	flex-direction: column;
	gap: var(--kern-metric-space-small);
	padding-top: var(--kern-metric-space-small);
}

/* Global styles do not reach into POLAR's Shadow DOM, hence a local copy. */
.polar-plugin-heatmap__visually-hidden {
	position: absolute;
	width: 1px;
	height: 1px;
	margin: -1px;
	padding: 0;
	overflow: hidden;
	clip-path: inset(50%);
	white-space: nowrap;
	border: 0;
}
</style>

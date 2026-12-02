<template>
	<article
		class="kern-card kern-card--small polar-plugin-heatmap"
		:aria-labelledby="ids.title"
		tabindex="-1"
	>
		<div class="kern-card__container polar-plugin-heatmap__container">
			<p
				:id="ids.title"
				class="kern-title polar-plugin-heatmap__title"
			>
				{{ t(($) => $.title) }}
			</p>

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

			<div class="polar-plugin-heatmap__slider">
				<label
					class="kern-label"
					:for="ids.threshold"
				>
					{{ t(($) => $.threshold) }}
				</label>
				<div class="polar-plugin-heatmap__slider-row">
					<input
						:id="ids.threshold"
						v-model.number="threshold"
						type="range"
						:min="thresholdRange[0]"
						:max="thresholdRange[1]"
						step="1"
						:aria-describedby="ids.thresholdHint"
					/>
					<span
						class="kern-body polar-plugin-heatmap__value"
						aria-hidden="true"
					>
						{{ formatNumber(threshold) }}
					</span>
				</div>
				<p
					:id="ids.thresholdHint"
					class="kern-hint"
				>
					{{ t(($) => $.thresholdHint, { count: threshold, radius: formattedRadius }) }}
				</p>
			</div>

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
					<span>{{ t(($) => $.legendFew) }}</span>
					<span>{{ t(($) => $.legendMany, { count: threshold }) }}</span>
				</div>
				<p class="kern-hint">
					{{ t(($) => $.legendDescription, { count: threshold, radius: formattedRadius }) }}
				</p>
			</figure>

			<section
				v-if="heatmapShown"
				class="polar-plugin-heatmap__statistics"
				:aria-labelledby="ids.statistics"
			>
				<p
					:id="ids.statistics"
					class="kern-label"
				>
					{{ t(($) => $.statistics) }}
				</p>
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
		</div>
	</article>
</template>

<script setup lang="ts">
import { useCoreStore } from '@polar/polar/store'
import { useTranslation } from 'i18next-vue'
import { storeToRefs } from 'pinia'
import { computed, useId } from 'vue'

import { useHeatmapStore } from '../store'
import { PluginId } from '../types'

const coreStore = useCoreStore()
const { t } = useTranslation(PluginId)
const heatmapStore = useHeatmapStore()
const {
	active,
	densityLevel,
	featuresInView,
	gradientCss,
	heatmapShown,
	layerId,
	layerName,
	maxDensityInView,
	opacity,
	radius,
	selectableLayers,
	showFeatures,
	sourceLayerFound,
	sourceLayerVisible,
	threshold,
} = storeToRefs(heatmapStore)
const { radiusRange, thresholdRange } = heatmapStore

const prefix = useId()
const ids = {
	active: `${prefix}-active`,
	layer: `${prefix}-layer`,
	legend: `${prefix}-legend`,
	opacity: `${prefix}-opacity`,
	radius: `${prefix}-radius`,
	showFeatures: `${prefix}-show-features`,
	statistics: `${prefix}-statistics`,
	threshold: `${prefix}-threshold`,
	thresholdHint: `${prefix}-threshold-hint`,
	title: `${prefix}-title`,
}

function formatNumber (value: number, maximumFractionDigits = 0): string {
	return new Intl.NumberFormat(coreStore.language, { maximumFractionDigits }).format(value)
}

const formattedRadius = computed(() => formatNumber(radius.value))
const radiusText = computed(() => `${formattedRadius.value} m`)

const opacityPercent = computed({
	get: () => Math.round(opacity.value * 100),
	set: (value: number) => {
		opacity.value = value / 100
	},
})
const opacityText = computed(() => `${formatNumber(opacityPercent.value)} %`)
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

	p {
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
</style>

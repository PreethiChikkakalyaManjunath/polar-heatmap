<template>
	<a
		class="skip-link"
		href="#map"
	>Skip to the map</a>

	<header class="site-header">
		<div class="site-header__inner">
			<p class="eyebrow">
				POLAR heatmap plugin · Demo
			</p>
			<h1>Where does Hamburg charge?</h1>
			<p class="lead">
				A custom heatmap plugin for the map client
				<a href="https://github.com/Dataport/polar">POLAR</a>
				shows the density of public charging stations for electric vehicles &ndash;
				<span class="few">blue</span> where there are few,
				<span class="many">red</span> where there are many.
			</p>
		</div>
	</header>

	<main
		id="main"
		class="layout"
	>
		<section
			id="map"
			class="map-section"
			aria-labelledby="map-title"
			tabindex="-1"
		>
			<h2
				id="map-title"
				class="visually-hidden"
			>
				Interactive map
			</h2>
			<div class="map-frame">
				<HeatmapMap />
			</div>
			<p class="map-hint">
				Open the <strong>Heatmap</strong> panel in the map menu (top right) to change
				the data layer, the thresholds for &bdquo;few&ldquo; and &bdquo;many&ldquo; and the radius.
				With the keyboard, move into the map with <kbd>Tab</kbd>, pan with the
				arrow keys and zoom with <kbd>+</kbd> and <kbd>&minus;</kbd>.
			</p>
		</section>

		<aside
			class="info"
			aria-labelledby="info-title"
		>
			<h2 id="info-title">
				How to read the heatmap
			</h2>
			<div
				class="legend"
				aria-hidden="true"
			>
				<div class="legend__ramp" />
				<div class="legend__labels">
					<span>few</span>
					<span>many</span>
				</div>
			</div>
			<p>
				Every feature spreads its weight over a circle with the configured radius
				(500&nbsp;m by default). The weight is 1 at the feature and falls smoothly
				to 0 at the edge of the circle (quartic kernel). Adding up all circles gives
				the density at each location &ndash; roughly the number of features within the radius.
			</p>
			<p>
				Two <strong>thresholds</strong> define what &bdquo;few&ldquo; and &bdquo;many&ldquo; mean:
				up to the first one (2 by default), a location is blue; from the second one
				(10 by default), it is red. Densities in between are coloured along the scale.
				The panel also names the number of features in the current view and the density
				of the densest spot, so the result is accessible without seeing the colours.
			</p>

			<h3>Data sources</h3>
			<dl class="sources">
				<div>
					<dt>Basemap (WMS)</dt>
					<dd>basemap.de Web Raster, &copy; BKG</dd>
				</div>
				<div>
					<dt>EV charging stations (WFS)</dt>
					<dd>HH_WFS_EMobility, &copy; Freie und Hansestadt Hamburg</dd>
				</div>
				<div>
					<dt>Citizen reports (GeoJSON)</dt>
					<dd>Melde-Michel, &copy; Freie und Hansestadt Hamburg</dd>
				</div>
				<div>
					<dt>Border of Hamburg (WFS)</dt>
					<dd>HH_WFS_Verwaltungsgrenzen, &copy; LGV Hamburg</dd>
				</div>
			</dl>
			<p class="small">
				Hamburg data are licensed under the
				<a href="https://www.govdata.de/dl-de/by-2-0">Data Licence Germany &ndash; Attribution &ndash; 2.0</a>.
			</p>
		</aside>
	</main>

	<footer class="site-footer">
		<p>
			&copy; 2026 Preethi Chikkakalya Manjunath &middot; Built with
			<a href="https://github.com/Dataport/polar">POLAR</a>,
			<a href="https://openlayers.org/">OpenLayers</a> and
			<a href="https://vuejs.org/">Vue.js</a>.
		</p>
	</footer>
</template>

<script setup lang="ts">
import { defineAsyncComponent, h } from 'vue'

import MapStatus from './components/MapStatus.vue'

/*
 * POLAR (incl. OpenLayers) is loaded as a separate chunk, so that the page's text is
 * rendered before the large map bundle has been downloaded and parsed.
 */
const HeatmapMap = defineAsyncComponent({
	loader: () => import('./components/HeatmapMap.vue'),
	loadingComponent: () => h(MapStatus, { state: 'loading' }),
	errorComponent: () => h(MapStatus, { state: 'error' }),
	delay: 0,
})
</script>

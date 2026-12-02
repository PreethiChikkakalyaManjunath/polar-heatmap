import type { MapConfiguration } from '@polar/polar'

import { ServiceIds } from './services'

const dataLicence = '<a href="https://www.govdata.de/dl-de/by-2-0">dl-de/by-2-0</a>'

/**
 * Configuration of the POLAR map client.
 * Plugin-specific options are passed to the plugin factories in `HeatmapMap.vue`.
 */
export const mapConfiguration: MapConfiguration = {
	language: 'en',
	layout: 'nineRegions',
	/*
	 * POLAR 3 (alpha) does not yet switch all KERN text colours in dark mode
	 * (labels stay dark on a dark background). The map UI therefore stays light,
	 * while the surrounding page follows the system colour scheme.
	 */
	colorScheme: 'light',
	epsg: 'EPSG:25832',
	// City centre of Hamburg (Binnenalster)
	startCenter: [565874, 5934140],
	// Zoom level 1, scale 1 : 100 000 – shows most of Hamburg
	startResolution: 26.458319045841044,
	extent: [520000, 5890000, 615000, 5980000],
	featureStyles: `${import.meta.env.BASE_URL}style.json`,
	layers: [
		{
			id: ServiceIds.basemapColour,
			name: 'basemap.de (colour)',
			type: 'background',
			visibility: true,
		},
		{
			id: ServiceIds.basemapGrey,
			name: 'basemap.de (grey)',
			type: 'background',
		},
		{
			id: ServiceIds.chargingStations,
			name: 'EV charging stations',
			type: 'mask',
			styleId: 'charging-station',
			visibility: true,
		},
		{
			id: ServiceIds.citizenReports,
			name: 'Citizen reports (Melde-Michel)',
			type: 'mask',
			styleId: 'citizen-report',
		},
		{
			id: ServiceIds.hamburgBorder,
			name: 'Border of Hamburg',
			type: 'mask',
			styleId: 'hamburg-border',
			visibility: true,
		},
	],
	attributions: {
		listenToChanges: [
			{ key: 'activeBackgroundId', plugin: 'layerChooser' },
			{ key: 'activeMaskIds', plugin: 'layerChooser' },
		],
		layerAttributions: [
			{
				id: ServiceIds.basemapColour,
				title: 'Basemap: © basemap.de / BKG <MONTH> <YEAR>',
			},
			{
				id: ServiceIds.basemapGrey,
				title: 'Basemap: © basemap.de / BKG <MONTH> <YEAR>',
			},
			{
				id: ServiceIds.chargingStations,
				title: `EV charging stations: © Freie und Hansestadt Hamburg, ${dataLicence}`,
			},
			{
				id: ServiceIds.citizenReports,
				title: `Citizen reports: © Freie und Hansestadt Hamburg, ${dataLicence}`,
			},
			{
				id: ServiceIds.hamburgBorder,
				title: `Border: © Freie und Hansestadt Hamburg, LGV, ${dataLicence}`,
			},
		],
	},
}

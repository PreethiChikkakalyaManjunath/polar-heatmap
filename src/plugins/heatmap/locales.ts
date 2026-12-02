import type { Locale } from '@polar/polar'

/**
 * English texts of the heatmap plugin.
 * Override them via `mapConfiguration.locales` using the namespace `external-heatmap`.
 */
export const resourcesEn = {
	title: 'Heatmap',
	toggle: 'Show heatmap',
	showFeatures: 'Also show individual features',
	layer: 'Data layer',
	layerNotConfigured: 'No data layer has been configured for the heatmap.',
	layerNotFound: 'The data layer "{{name}}" could not be found or contains no vector data.',
	layerHidden: 'The data layer "{{name}}" is currently switched off in the map.',
	showLayer: 'Switch on layer',
	threshold: 'Threshold for "many"',
	thresholdHint: 'Red from {{count}} features within {{radius}} m',
	radius: 'Radius',
	radiusValue: '{{radius}} m',
	opacity: 'Opacity',
	opacityValue: '{{percent}} %',
	legend: 'Legend',
	legendFew: 'few',
	legendMany: '≥ {{count}}',
	legendDescription: 'Blue means few features, red means {{count}} or more features within {{radius}} m.',
	statistics: 'Current map view',
	featuresInView: 'Features in view',
	densestSpot: 'Densest spot',
	densestSpotValue: '{{value}} within {{radius}} m ({{level}})',
	levels: {
		few: 'few',
		moderate: 'moderate',
		many: 'many',
		none: 'none',
	},
} as const

/**
 * German texts of the heatmap plugin.
 */
export const resourcesDe = {
	title: 'Heatmap',
	toggle: 'Heatmap anzeigen',
	showFeatures: 'Einzelne Objekte zusätzlich anzeigen',
	layer: 'Datenebene',
	layerNotConfigured: 'Für die Heatmap wurde keine Datenebene konfiguriert.',
	layerNotFound: 'Die Datenebene „{{name}}“ wurde nicht gefunden oder enthält keine Vektordaten.',
	layerHidden: 'Die Datenebene „{{name}}“ ist in der Karte derzeit ausgeschaltet.',
	showLayer: 'Ebene einschalten',
	threshold: 'Schwellenwert für „viele“',
	thresholdHint: 'Rot ab {{count}} Objekten im Umkreis von {{radius}} m',
	radius: 'Radius',
	radiusValue: '{{radius}} m',
	opacity: 'Deckkraft',
	opacityValue: '{{percent}} %',
	legend: 'Legende',
	legendFew: 'wenige',
	legendMany: '≥ {{count}}',
	legendDescription: 'Blau bedeutet wenige Objekte, Rot bedeutet {{count}} oder mehr Objekte im Umkreis von {{radius}} m.',
	statistics: 'Aktueller Kartenausschnitt',
	featuresInView: 'Objekte im Ausschnitt',
	densestSpot: 'Dichteste Stelle',
	densestSpotValue: '{{value}} im Umkreis von {{radius}} m ({{level}})',
	levels: {
		few: 'wenige',
		moderate: 'mittel',
		many: 'viele',
		none: 'keine',
	},
} as const

/**
 * Hint texts for the button of POLAR's icon menu. They are added to the
 * `iconMenu` namespace, unless the client already configured them.
 */
export const iconMenuHints: Record<string, string> = {
	de: 'Heatmap',
	en: 'Heatmap',
}

const locales: Locale[] = [
	{
		type: 'de',
		resources: resourcesDe,
	},
	{
		type: 'en',
		resources: resourcesEn,
	},
]

export default locales

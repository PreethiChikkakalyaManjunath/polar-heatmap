import type { Page, Route } from '@playwright/test'

/**
 * Clusters of synthetic charging stations in EPSG:25832, roughly at Hamburg's districts:
 * `[x, y, standard deviation in metres, share of all stations]`.
 */
const CLUSTERS: [number, number, number, number][] = [
	[565874, 5934140, 900, 0.4],
	[561200, 5933600, 1100, 0.14],
	[571800, 5936600, 1500, 0.12],
	[566300, 5938500, 1300, 0.08],
	[565600, 5924600, 1100, 0.07],
	[580300, 5926900, 1100, 0.05],
]

/**
 * Small deterministic pseudo random number generator (mulberry32),
 * so that every test run sees the same stations.
 *
 * @param seed - Start value.
 * @returns Function returning numbers in [0, 1).
 */
function createRandom (seed: number): () => number {
	let state = seed
	return () => {
		state = (state + 0x6d2b79f5) | 0
		let t = Math.imul(state ^ (state >>> 15), 1 | state)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

/**
 * Creates synthetic charging stations: dense in the city centre, sparse at the edges.
 *
 * @param count - Number of stations.
 * @param seed - Seed of the random number generator.
 * @returns Coordinates in EPSG:25832.
 */
export function createStations (count = 900, seed = 7): [number, number][] {
	const random = createRandom(seed)
	const gaussian = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
	const stations: [number, number][] = []
	for (let i = 0; i < count; i++) {
		let pick = random()
		const cluster = CLUSTERS.find(([, , , share]) => (pick -= share) < 0)
		stations.push(
			cluster
				? [cluster[0] + gaussian() * cluster[2], cluster[1] + gaussian() * cluster[2]]
				: [552000 + random() * 32000, 5921000 + random() * 26000],
		)
	}
	return stations
}

/**
 * Creates a WFS 1.1.0 GetFeature response (GML 3) for the charging station service.
 *
 * @param stations - Coordinates in EPSG:25832.
 * @returns XML document.
 */
export function createStationsGml (stations: [number, number][]): string {
	const members = stations
		.map(([x, y], i) =>
			`<gml:featureMember><app:stromnetz_emobility gml:id="s${String(i)}"><app:geom>` +
			`<gml:Point srsName="EPSG:25832"><gml:pos>${x.toFixed(1)} ${y.toFixed(1)}</gml:pos></gml:Point>` +
			'</app:geom></app:stromnetz_emobility></gml:featureMember>')
		.join('')
	return '<?xml version="1.0" encoding="UTF-8"?>' +
		'<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="http://www.opengis.net/gml" ' +
		`xmlns:app="http://www.deegree.org/app">${members}</wfs:FeatureCollection>`
}

const EMPTY_GML = '<?xml version="1.0" encoding="UTF-8"?>' +
	'<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="http://www.opengis.net/gml" />'

/** 1 × 1 transparent PNG, used for all basemap tiles. */
const TRANSPARENT_PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
	'base64',
)

const STATIONS_GML = createStationsGml(createStations())

/**
 * Answers all requests to external services with local test data, so that the
 * tests neither depend on the availability of the Hamburg services nor on their data.
 *
 * @param page - Playwright page.
 */
export async function mockServices (page: Page): Promise<void> {
	await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, async (route: Route) => {
		const url = route.request().url()
		if (url.includes('HH_WFS_EMobility')) {
			await route.fulfill({ contentType: 'text/xml', body: STATIONS_GML })
		} else if (url.includes('HH_WFS_Verwaltungsgrenzen')) {
			await route.fulfill({ contentType: 'text/xml', body: EMPTY_GML })
		} else if (url.includes('wms_basemapde')) {
			await route.fulfill({ contentType: 'image/png', body: TRANSPARENT_PNG })
		} else if (url.includes('anliegen_extern.json')) {
			await route.fulfill({ json: { type: 'FeatureCollection', features: [] } })
		} else {
			await route.abort()
		}
	})
}

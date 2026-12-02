import type { MasterportalApiServiceRegister } from '@polar/polar'

/**
 * IDs of all services used by the demo application.
 */
export const ServiceIds = {
	basemapColour: 'basemapde-colour',
	basemapGrey: 'basemapde-grey',
	chargingStations: 'hh-charging-stations',
	citizenReports: 'hh-citizen-reports',
	hamburgBorder: 'hh-border',
} as const

/**
 * Service register in the format of the MasterportalAPI.
 *
 * - WMS: basemap.de (Federal Agency for Cartography and Geodesy, BKG)
 * - WFS: EV charging stations and the state border of Hamburg (LGV Hamburg)
 * - GeoJSON: citizen reports "Melde-Michel" of the City of Hamburg
 */
export const serviceRegister: MasterportalApiServiceRegister = [
	{
		id: ServiceIds.basemapColour,
		name: 'basemap.de Web Raster Farbe',
		url: 'https://sgx.geodatenzentrum.de/wms_basemapde',
		typ: 'WMS',
		layers: 'de_basemapde_web_raster_farbe',
		format: 'image/png',
		version: '1.3.0',
		singleTile: false,
		transparent: true,
		tilesize: 512,
		gutter: 0,
		legendURL: 'ignore',
	},
	{
		id: ServiceIds.basemapGrey,
		name: 'basemap.de Web Raster Grau',
		url: 'https://sgx.geodatenzentrum.de/wms_basemapde',
		typ: 'WMS',
		layers: 'de_basemapde_web_raster_grau',
		format: 'image/png',
		version: '1.3.0',
		singleTile: false,
		transparent: true,
		tilesize: 512,
		gutter: 0,
		legendURL: 'ignore',
	},
	{
		id: ServiceIds.chargingStations,
		name: 'Elektro Ladestandorte Hamburg',
		url: 'https://geodienste.hamburg.de/HH_WFS_EMobility',
		typ: 'WFS',
		featureType: 'stromnetz_emobility',
		featureNS: 'http://www.deegree.org/app',
		featurePrefix: 'app',
		outputFormat: 'XML',
		version: '1.1.0',
		legendURL: 'ignore',
	},
	{
		id: ServiceIds.citizenReports,
		name: 'Melde-Michel Anliegen',
		url: 'https://geodienste.hamburg.de/lgv-config/anliegen_extern.json',
		typ: 'GeoJSON',
		version: '1.0',
		legendURL: 'ignore',
	},
	{
		id: ServiceIds.hamburgBorder,
		name: 'Landesgrenze Hamburg',
		url: 'https://geodienste.hamburg.de/HH_WFS_Verwaltungsgrenzen',
		typ: 'WFS',
		featureType: 'landesgrenze',
		featureNS: 'http://www.deegree.org/app',
		featurePrefix: 'app',
		outputFormat: 'XML',
		version: '1.1.0',
		legendURL: 'ignore',
	},
]

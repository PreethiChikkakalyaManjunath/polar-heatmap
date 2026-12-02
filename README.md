# POLAR Heatmap Plugin

A custom plugin for the map client [POLAR](https://github.com/Dataport/polar) (`@polar/polar`) that renders a
**coloured heatmap** of a configurable vector layer: **blue** where there are few features, **red** where there
are many. The threshold from which a location counts as "many" is configurable – in the code and by the user
at runtime.

The demo application "Where does Hamburg charge?" uses the plugin to show the density of public charging
stations for electric vehicles in Hamburg.

## Topic

Project for the course *Geo Web Applications*: write a custom plugin for POLAR that provides a coloured
heatmap (blue = few features, red = many features) for a configurable layer with a configurable threshold
for "few" and "many", and demonstrate it in a suitable application.

## Features

- Heatmap for **any vector layer** of the map (WFS, OGC API Features, GeoJSON) – chosen by its layer ID.
- **Threshold** for "many": from this density on, a location is red; lower densities are coloured along the
  gradient towards blue.
- **Radius** in metres, so that "many" has a fixed meaning independent of the zoom level
  ("10 charging stations within 500 m").
- Panel in POLAR's icon menu: switch the heatmap on and off, show the original features, choose the data
  layer, change threshold, radius and opacity, legend.
- **Accessible**: all controls are keyboard operable and labelled; the panel describes the current view in
  text (number of features, densest spot), so the result does not depend on seeing colours. The default
  colours (ColorBrewer *RdYlBu*) are safe for the most common colour vision deficiencies.
- Works together with POLAR: respects features hidden by POLAR's filter plugin, keeps the layer chooser in
  sync and shows its texts in German and English.

## How the heatmap works

For every rendered map frame, the plugin computes a density grid in screen space (`ol/source/ImageCanvas`):

1. Every feature adds a [quartic kernel](https://en.wikipedia.org/wiki/Kernel_(statistics)#Kernel_functions_in_common_use)
   (as in the QGIS heatmap renderer) to the grid. The kernel is 1 at the feature and falls to 0 at the radius.
   The density at a location is therefore roughly *the number of features within the radius*.
2. Each cell is coloured by `density / threshold` along the gradient – 0 is blue, ≥ 1 is red.
   Low densities fade out, so the heatmap blends into the map.
3. The grid is drawn onto the canvas with bilinear smoothing. Large radii use coarser cells, which keeps the
   effort per feature constant.

## Demo application

| Layer | Service type | Source |
| --- | --- | --- |
| basemap.de Web Raster (colour / grey) | **WMS** | BKG, `sgx.geodatenzentrum.de/wms_basemapde` |
| EV charging stations | **WFS** | Freie und Hansestadt Hamburg, `HH_WFS_EMobility` |
| Border of Hamburg | **WFS** | LGV Hamburg, `HH_WFS_Verwaltungsgrenzen` |
| Citizen reports "Melde-Michel" | GeoJSON | Freie und Hansestadt Hamburg |

Hamburg data are licensed under the [Data Licence Germany – Attribution – 2.0](https://www.govdata.de/dl-de/by-2-0).

## Build and run

Requirements: [Node.js](https://nodejs.org/) 22.12 or newer (POLAR itself is developed with Node.js 24) and npm.

```bash
npm install        # install dependencies
npm run dev        # start the development server at http://localhost:5173
npm run build      # type check and build into dist/
npm run preview    # serve the build at http://localhost:4173
```

Quality checks:

```bash
npm run lint       # ESLint with @dataport/eslint-config-geodev
npm run typecheck  # vue-tsc
npm run test       # unit tests (Vitest)
npm run check      # all of the above
```

The build uses relative paths, so `dist/` can be hosted in any (sub-)directory, e.g. on GitHub or GitLab Pages.

## Using the plugin

```ts
import { addPlugins } from '@polar/polar'
import pluginIconMenu from '@polar/polar/plugins/iconMenu'

import pluginHeatmap, { heatmapIcon } from './plugins/heatmap'

addPlugins(map, [
	pluginIconMenu({
		displayComponent: true,
		layoutTag: 'TOP_RIGHT',
		menus: [[
			{
				plugin: pluginHeatmap({ layerId: 'hh-charging-stations', threshold: 10, radius: 500 }),
				icon: heatmapIcon,
			},
		]],
	}),
])
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `layerId` | `string` | – (required) | ID of the vector layer in `mapConfiguration.layers`. |
| `threshold` | `number` | `10` | Features within the radius from which a location is red ("many"). |
| `radius` | `number` | `500` | Kernel radius in map units (metres for EPSG:25832). |
| `gradient` | `string[]` | blue → red | CSS colours from "few" to "many". |
| `opacity` | `number` | `0.8` | Opacity of the heatmap layer. |
| `active` | `boolean` | `true` | Whether the heatmap is shown initially. |
| `showFeatures` | `boolean` | `false` | Keep the original features visible below the heatmap. |
| `selectableLayerIds` | `string[]` | `[]` | Layers the user may choose from in the panel. |
| `thresholdRange` | `[number, number]` | `[1, 50]` | Range of the threshold slider. |
| `radiusRange` | `[number, number]` | `[100, 2000]` | Range of the radius slider. |

At runtime, the values can be read and changed with POLAR's store API, e.g.
`updateState(map, 'external-heatmap', 'threshold', 20)` or `subscribe(map, 'external-heatmap', 'maxDensityInView', callback)`.

## Project structure

```text
src/
├── App.vue                     page layout (header, map, explanation, sources)
├── components/HeatmapMap.vue   <polar-map> element and plugin setup
├── config/                     service register (WMS/WFS) and map configuration
├── plugins/heatmap/            the POLAR plugin
│   ├── index.ts                plugin factory (PluginContainer)
│   ├── store.ts                Pinia store: OpenLayers layer, state, statistics
│   ├── components/             panel in the icon menu
│   ├── locales.ts              German and English texts
│   └── utils/                  density grid, colour ramp, options (with unit tests)
└── styles/main.css             responsive page styles (light and dark)
```

The plugin's Vue components are compiled in *custom element mode* (see `vite.config.ts`), because POLAR
renders plugins inside the Shadow DOM of `<polar-map>`; this way their styles end up in that Shadow DOM.

## Requirements of the course

| Requirement | Implementation |
| --- | --- |
| Semantic HTML, tabs, consistent self-closing tags | `header`, `main`, `section`, `aside`, `figure`, `dl`, `footer`; enforced by ESLint (`vue/html-indent`, `vue/html-self-closing`, `@html-eslint`) and `.editorconfig` |
| Responsive design, CSS over JavaScript | CSS grid and media queries for phone portrait/landscape and desktop, `prefers-color-scheme`, `prefers-reduced-motion` |
| Typed TypeScript, no `any` | `strict` + `noUncheckedIndexedAccess`; `@typescript-eslint/no-explicit-any` and `strictTypeChecked` |
| Git, public repository | this repository |
| ESLint `@dataport/eslint-config-geodev` | `eslint.config.ts`, `npm run lint` passes without warnings |
| Vue.js | Vue 3 with `<script setup lang="ts">` |
| ≥ 1 WMS and ≥ 1 WFS | basemap.de (WMS), charging stations and border of Hamburg (WFS) |
| POLAR / OpenLayers | `@polar/polar` 3 (alpha), OpenLayers 10 |
| Accessibility (WCAG) | skip link, labelled controls, visible focus, text alternative for the heatmap, keyboard navigation of map and panel |
| Lighthouse accessibility 100 % | 100 on desktop and mobile (see below) |

### Accessibility testing

- **Lighthouse** (Chrome DevTools → Lighthouse → Accessibility): 100 for desktop (heatmap panel open) and
  mobile. Best practices and SEO are 100 as well.
- **Keyboard**: Tab order is skip link → map → zoom, fullscreen, layer chooser, heatmap → panel controls →
  attributions → page links. Inside the map, the arrow keys pan and `+` / `-` zoom.
- **Screen reader**: test with NVDA (Windows), VoiceOver (macOS: `Cmd` + `F5`) or Orca (Linux). The panel is
  announced as article "Heatmap"; sliders announce their value with unit (e.g. "500 m") and the statistics
  ("Features in view", "Densest spot") describe the heatmap in words.

## Known limitations

- POLAR 3 is still an alpha version (`3.0.0-alpha.9` is pinned). Its dark mode does not switch all KERN text
  colours yet, so the map UI stays light while the page follows the system colour scheme.
- The heatmap evaluates the features that are loaded in the browser. WFS layers of POLAR load features per
  map extent, so the heatmap always refers to the current view.
- When zoomed out very far, a minimum kernel size of 3 px keeps single features visible.

## Licences

POLAR is licensed under the EUPL-1.2, OpenLayers under the BSD-2-Clause licence. The data belong to the
providers listed above.

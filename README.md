# POLAR Heatmap Plugin

[![CI](https://github.com/PreethiChikkakalyaManjunath/polar-heatmap/actions/workflows/ci.yml/badge.svg)](https://github.com/PreethiChikkakalyaManjunath/polar-heatmap/actions/workflows/ci.yml)

A custom plugin for the map client [POLAR](https://github.com/Dataport/polar) (`@polar/polar`) that renders a
**coloured heatmap** of a configurable vector layer: **blue** where there are few features, **red** where there
are many. Both thresholds – up to which density a location counts as "few" and from which density it counts
as "many" – are configurable, in the code and by the user at runtime.

The demo application "Where does Hamburg charge?" uses the plugin to show the density of public charging
stations for electric vehicles in Hamburg.

**Live demo:** <https://PreethiChikkakalyaManjunath.github.io/polar-heatmap/> (deployed by the CI pipeline, see below)

![Live demo on a laptop: heatmap of the charging stations on the basemap.de WMS](docs/screenshot-desktop.png)

| Phone, portrait | Phone, landscape |
| --- | --- |
| ![Live demo on an iPhone in portrait orientation: heatmap of the charging stations](docs/screenshot-phone-portrait.png) | ![Live demo on an iPhone in landscape orientation, with the heatmap panel open](docs/screenshot-phone-landscape.png) |

<sub>Screenshots of the live demo with the real data of the City of Hamburg on top of basemap.de.</sub>

## Topic

Project by **Preethi Chikkakalya Manjunath** for the course *Geo Web Applications*: write a custom plugin for POLAR that provides a coloured
heatmap (blue = few features, red = many features) for a configurable layer, with configurable thresholds
for "few" and "many", and demonstrate it in a suitable application.

## Features

- Heatmap for **any vector layer** of the map (WFS, OGC API Features, GeoJSON) – chosen by its layer ID.
- **Two thresholds**: up to the "few" threshold, a location is blue; from the "many" threshold on, it is
  red; in between, the colour changes gradually. If one threshold is moved past the other, the other one is
  pushed along, so "few" always stays below "many".
- **Radius** in metres, so that "few" and "many" have a fixed meaning independent of the zoom level
  ("10 charging stations within 500 m").
- Panel in POLAR's icon menu: switch the heatmap on and off, choose the data layer, change both thresholds and
  the radius, legend, statistics; "More options" (native `<details>`) for opacity and the original features.
- **Accessible** (WCAG 2.2 AA): every control is keyboard operable and labelled; the panel describes the
  current view in words (number of features, densest spot), and screen readers announce the new result once
  the map and the settings have settled. The default colours (ColorBrewer *RdYlBu*) are safe for the most
  common colour vision deficiencies.
- **Responsive**: on phones in portrait orientation, the panel covers only about the upper half of the map, so
  that the effect of the sliders stays visible.
- Works together with POLAR: respects features hidden by POLAR's filter plugin, keeps the layer chooser in
  sync and shows its texts in German and English.

## How the heatmap works

For every rendered map frame, the plugin computes a density grid in screen space (`ol/source/ImageCanvas`):

1. Every feature adds a [quartic kernel](https://en.wikipedia.org/wiki/Kernel_(statistics)#Kernel_functions_in_common_use)
   (as in the QGIS heatmap renderer) to the grid. The kernel is 1 at the feature and falls to 0 at the radius.
   The density at a location is therefore roughly *the number of features within the radius*.
2. Each cell is coloured by `(density − few) / (many − few)` along the gradient: everything up to the "few"
   threshold is blue, everything from the "many" threshold on is red. Very low densities fade out, so the
   heatmap blends into the map.
3. The grid is drawn onto the canvas with bilinear smoothing. Large radii use coarser cells, which keeps the
   effort per feature constant (at most 25 × 25 cells).

| "Many" from 5 | "Many" from 25 |
| --- | --- |
| ![Heatmap with "many" from 5 features: large red areas](docs/thresholds-2-5.png) | ![Heatmap with "many" from 25 features: only the centre is orange](docs/thresholds-2-25.png) |

<sub>Generated test data without basemap, as used by the automated tests.</sub>

## Design decisions

- **Own kernel density estimation instead of `ol/layer/Heatmap`.** OpenLayers' heatmap layer defines radius
  and blur in *pixels* and colours the blurred, normalised intensity. "Many" would mean something different at
  every zoom level, and there is no way to say "red from 10 features". The plugin computes the density in
  *map units* (metres), so the thresholds are real feature counts.
- **Screen-space grid.** Only the visible extent (plus the radius) is computed, and only when the map,
  the data or the settings change. Cell size grows with the radius, so the cost per feature is bounded.
- **Text alternative.** Colours alone do not convey information (WCAG 1.4.1): the panel names the number of
  features and the densest spot, and a polite live region (`role="status"`) announces changes after one
  second without further changes, so panning does not flood screen readers with messages.
- **Custom element mode for the plugin's components** (`vite.config.ts`): POLAR renders plugins inside the
  Shadow DOM of `<polar-map>`; in this mode, Vue injects the component styles into that Shadow DOM.
- **Performance.** POLAR's `polar.css` inlines all ten Fira Sans font files (1.8 MB of render-blocking CSS).
  The demo loads only the Latin subset of the four weights in use from `@fontsource/fira-sans`, and loads POLAR
  itself lazily (`defineAsyncComponent`), while a frame reserves the map's space to avoid layout shifts.
- **One `!important`.** POLAR's icon menu sets the panel's `max-height` as an inline style; only `!important`
  can shorten the panel on phones in portrait orientation.
- **Spaces in YAML.** All files are indented with tabs, except the CI files: YAML does not allow tabs for
  indentation (see `.editorconfig`).

## Demo application

| Layer | Service type | Source |
| --- | --- | --- |
| basemap.de Web Raster (colour / grey) | **WMS** | BKG, `sgx.geodatenzentrum.de/wms_basemapde` |
| EV charging stations | **WFS** | Freie und Hansestadt Hamburg, `HH_WFS_EMobility` |
| Border of Hamburg | **WFS** | LGV Hamburg, `HH_WFS_Verwaltungsgrenzen` |
| Citizen reports "Melde-Michel" | GeoJSON | Freie und Hansestadt Hamburg |

Hamburg data are licensed under the [Data Licence Germany – Attribution – 2.0](https://www.govdata.de/dl-de/by-2-0).

## Build and run

Requirements: [Node.js](https://nodejs.org/) 24.22.1 or newer and npm 11.19.1 or newer (required by POLAR 3).
With [nvm](https://github.com/nvm-sh/nvm), `nvm use` picks the version from `.nvmrc`.

```bash
npm install        # install dependencies
npm run dev        # start the development server at http://localhost:5173
npm run build      # type check and build into dist/
npm run preview    # serve the build at http://localhost:4173
```

The build uses relative paths, so `dist/` can be hosted in any (sub-)directory, e.g. on GitHub or GitLab Pages.

## Quality checks

```bash
npm run lint       # ESLint with @dataport/eslint-config-geodev 2
npm run typecheck  # vue-tsc (strict, noUncheckedIndexedAccess)
npm run test       # unit and component tests (Vitest)
npm run check      # all of the above

npx playwright install chromium   # once
npm run test:e2e   # end-to-end and accessibility tests (Playwright + axe-core)
```

| Test suite | What is tested |
| --- | --- |
| Unit tests (`utils/*.spec.ts`) | kernel, density grid, colour ramp, both thresholds, option validation |
| Store tests (`store.spec.ts`) | layer handling, hiding/showing the original features, layer chooser sync, thresholds, teardown |
| Component tests (`HeatmapControl.spec.ts`) | headings, labels, texts for screen readers, slider behaviour, announcements |
| End-to-end tests (`e2e/`) | axe-core (WCAG 2.2 AA), landmarks and headings, colours on the canvas, keyboard operation, phone layout – each on desktop, phone portrait and phone landscape |

The end-to-end tests answer all requests to the Hamburg services with generated data (`e2e/fixtures.ts`),
so they neither depend on the availability nor on the content of the services.

## Continuous integration and deployment

Both `.github/workflows/ci.yml` (GitHub Actions) and `.gitlab-ci.yml` (GitLab CI) run the same pipeline:
lint → type check → unit tests → build → end-to-end tests → Lighthouse CI on mobile and desktop
(`lighthouserc.json`; the pipeline **fails if accessibility scores below 100**) → deployment of the demo.

- **GitHub:** *Settings → Pages → Source: GitHub Actions*. Every push to `main` deploys the demo.
- **GitLab:** the `pages` job publishes the demo on GitLab Pages, if Pages is enabled on the instance.

Test and Lighthouse reports are attached to every pipeline run as artifacts.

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
				plugin: pluginHeatmap({
					layerId: 'hh-charging-stations',
					fewThreshold: 2,
					manyThreshold: 10,
					radius: 500,
				}),
				icon: heatmapIcon,
			},
		]],
	}),
])
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `layerId` | `string` | – (required) | ID of the vector layer in `mapConfiguration.layers`. |
| `fewThreshold` | `number` | `2` | Features within the radius up to which a location is blue ("few"). |
| `manyThreshold` | `number` | `10` | Features within the radius from which a location is red ("many"). |
| `radius` | `number` | `500` | Kernel radius in map units (metres for EPSG:25832). |
| `gradient` | `string[]` | blue → red | CSS colours from "few" to "many". |
| `opacity` | `number` | `0.8` | Opacity of the heatmap layer. |
| `active` | `boolean` | `true` | Whether the heatmap is shown initially. |
| `showFeatures` | `boolean` | `false` | Keep the original features visible below the heatmap. |
| `selectableLayerIds` | `string[]` | `[]` | Layers the user may choose from in the panel. |
| `thresholdRange` | `[number, number]` | `[0, 50]` | Range of both threshold sliders. |
| `radiusRange` | `[number, number]` | `[100, 2000]` | Range of the radius slider. |

Invalid values are replaced by their defaults or clamped; if `fewThreshold` is not below `manyThreshold`,
"few" is lowered. At runtime, the values can be read and changed with POLAR's store API, e.g.
`updateState(map, 'external-heatmap', 'manyThreshold', 20)` or
`subscribe(map, 'external-heatmap', 'maxDensityInView', callback)`.

## Project structure

```text
├── .github/workflows/ci.yml       CI/CD for GitHub (checks, tests, Lighthouse, Pages)
├── .gitlab-ci.yml                 the same for GitLab
├── e2e/                           end-to-end and accessibility tests (Playwright, axe-core)
├── lighthouserc.json              Lighthouse CI: accessibility has to be 100
└── src/
    ├── App.vue                    page layout (header, map, explanation, sources)
    ├── components/
    │   ├── HeatmapMap.vue         <polar-map> element and plugin setup (loaded lazily)
    │   └── MapStatus.vue          loading and error message in the map frame
    ├── config/                    service register (WMS/WFS) and map configuration
    ├── plugins/heatmap/           the POLAR plugin
    │   ├── index.ts               plugin factory (PluginContainer)
    │   ├── store.ts               Pinia store: OpenLayers layer, state, statistics
    │   ├── components/            panel in the icon menu
    │   ├── locales.ts             German and English texts
    │   ├── test/                  test helpers (fake POLAR core store)
    │   └── utils/                 density grid, colour ramp, options
    └── styles/main.css            responsive page styles (light and dark)
```

## Requirements of the course

| Requirement | Implementation |
| --- | --- |
| Semantic HTML, tabs, consistent self-closing tags | `header`, `main`, `section`, `aside`, `figure`, `fieldset`/`legend`, `dl`, `details`, `footer`, nested headings (h1–h4); enforced by ESLint (`vue/html-indent`, `vue/html-self-closing`, `@html-eslint`) and `.editorconfig` |
| Responsive design, CSS over JavaScript | CSS grid and media queries for phone portrait/landscape and desktop, `<details>` instead of a scripted toggle, `prefers-color-scheme`, `prefers-reduced-motion`; tested automatically on three viewports |
| Typed TypeScript, no `any` | `strict` + `noUncheckedIndexedAccess`; `@typescript-eslint/no-explicit-any` and `strictTypeChecked`; typed translations |
| Git, public repository | this repository |
| ESLint `@dataport/eslint-config-geodev` | version 2, `npm run lint` passes without warnings, checked in CI |
| Vue.js | Vue 3 with `<script setup lang="ts">` |
| ≥ 1 WMS and ≥ 1 WFS | basemap.de (WMS), charging stations and border of Hamburg (WFS) |
| POLAR / OpenLayers | `@polar/polar` 3 (alpha), OpenLayers 10 |
| Accessibility (WCAG) | skip link, landmarks, headings, labelled controls, visible focus, text alternative and live announcements for the heatmap, keyboard navigation of map and panel; axe-core finds no WCAG 2.2 AA violations |
| Lighthouse accessibility 100 % | 100 on mobile and desktop, enforced by Lighthouse CI |

### Accessibility testing

- **Automated:** `npm run test:e2e` runs axe-core (WCAG 2.0–2.2, levels A and AA) on desktop, phone portrait and
  phone landscape with the panel and "More options" open. Lighthouse CI fails the pipeline below 100.
- **Lighthouse manually:** Chrome DevTools → Lighthouse → Accessibility, for "Mobile" and "Desktop".
- **Keyboard:** Tab order is skip link → map → zoom, fullscreen, layer chooser, heatmap → panel controls →
  "More options" → attributions → page links. Inside the map, the arrow keys pan and `+` / `-` zoom. Sliders
  change with the arrow keys, `Page Up` / `Page Down`, `Home` and `End`.
- **Screen reader** (NVDA on Windows, VoiceOver on macOS with `Cmd` + `F5`, Orca on Linux): the panel is
  announced as region "Heatmap" with a heading, both threshold sliders as group "Thresholds"; the sliders
  are read as e.g. "Red ("many") from, slider, 10 within 500 m"; after changing a slider or moving the map,
  the screen reader reads "Heatmap updated: … features in view, densest spot … within 500 m (many)".

### Manual test log

Tests carried out by hand on the live demo (<https://preethichikkakalyamanjunath.github.io/polar-heatmap/>).

| Date | Device | Browser | Assistive technology | What was tested | Result |
| --- | --- | --- | --- | --- | --- |
| YYYY-MM-DD | MacBook (macOS …) | Chrome … | – | Layout, all panel controls, switching the data layer and the basemap | … |
| YYYY-MM-DD | MacBook (macOS …) | Chrome … | Keyboard only | Skip link, panning and zooming the map, all panel controls, visible focus | … |
| YYYY-MM-DD | MacBook (macOS …) | Safari … | VoiceOver | Labels and values of all controls, group "Thresholds", "Heatmap updated" announcement | … |
| YYYY-MM-DD | iPhone … (iOS …) | Safari | – | Portrait and landscape layout, opening the panel, sliders by touch | … |
| YYYY-MM-DD | iPhone … (iOS …) | Safari | VoiceOver | Panel controls with swipe gestures, adjusting a slider, announcement | … |
| YYYY-MM-DD | MacBook (macOS …) | Chrome … (Lighthouse) | – | Accessibility score of the live demo, mode "Mobile" and "Desktop" | … |

## Performance

Measured with Lighthouse 13 (simulated throttling) before and after the optimisations described above:

| | Before | After |
| --- | --- | --- |
| Performance, mobile | 56 | 80 |
| Performance, desktop | 88 | 97 |
| Largest Contentful Paint, mobile | 10.2 s | 0.8 s |
| Transferred data | 1.8 MB | 0.5 MB |
| Accessibility | 100 | 100 |

The remaining blocking time on mobile is POLAR's (and OpenLayers') initialisation.

## Known limitations

- POLAR 3 is still an alpha version (`3.0.0-alpha.10` is pinned). Its dark mode does not switch all KERN text
  colours yet, so the map UI stays light while the page follows the system colour scheme.
- The heatmap evaluates the features that are loaded in the browser. WFS layers of POLAR load features per
  map extent, so the heatmap always refers to the current view.
- When zoomed out very far, a minimum kernel size of 3 px keeps single features visible.
- The citizen reports are a 3.4 MB GeoJSON file; it is only loaded when that layer is chosen.

## Author and licence

© 2026 Preethi Chikkakalya Manjunath. This project is licensed under the [MIT licence](LICENSE).

Libraries and data keep their own licences: POLAR (EUPL-1.2), OpenLayers (BSD-2-Clause) and Fira Sans
(SIL Open Font Licence). The map data belong to the providers listed under "Demo application"; their
licences require naming them as the source.

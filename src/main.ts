import { createApp } from 'vue'

import App from './App.vue'

/*
 * Font faces of POLAR's design system (Fira Sans); they have to live in the document scope.
 * Only the Latin subset of the weights in use is loaded, as separate files with
 * `font-display: swap`. POLAR's own `polar.css` inlines all ten font files, which
 * results in 1.8 MB of render-blocking CSS.
 */
import '@fontsource/fira-sans/latin-400.css'
import '@fontsource/fira-sans/latin-500.css'
import '@fontsource/fira-sans/latin-600.css'
import '@fontsource/fira-sans/latin-700.css'

import './styles/main.css'

createApp(App).mount('#app')

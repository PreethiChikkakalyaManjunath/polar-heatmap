import { register } from '@polar/polar'
import { createApp } from 'vue'

import App from './App.vue'

// Font faces of POLAR's design system (Fira Sans); they have to live in the document scope.
import '@polar/polar/polar.css'

import './styles/main.css'

// Defines the custom element <polar-map>. Must happen before the first map is rendered.
register()

createApp(App).mount('#app')

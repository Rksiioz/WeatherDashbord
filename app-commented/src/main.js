// Application entry point, referenced from index.html.
// It runs once when the page loads.

import { createApp } from 'vue'
// Importing a CSS file from JavaScript is a Vite feature: in dev it injects a
// <style> tag, in production it is extracted into dist/assets/index-<hash>.css.
import './style.css'
import App from './App.vue'

// Create the Vue application from the root component and render it into
// <div id="app"> from index.html.
createApp(App).mount('#app')

import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { carregarConfigSite } from './config/site'
import { router } from './router'
import '@fontsource/montserrat/latin-600.css'
import '@fontsource/montserrat/latin-700.css'
import '@fontsource/montserrat/latin-800.css'
import '@fontsource/open-sans/latin-400.css'
import '@fontsource/open-sans/latin-600.css'
import './style.css'

void carregarConfigSite()
createApp(App).use(createPinia()).use(router).mount('#app')

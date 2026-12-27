import { createApp } from 'vue'
import { inject } from '@vercel/analytics'
import '@/assets/css/main.css'
import App from './App.vue'
import router from './router'

createApp(App).use(router).mount('#app')

// Counts visits, in the project's Analytics tab on Vercel.
inject()

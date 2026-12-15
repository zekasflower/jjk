import { createRouter, createWebHistory } from 'vue-router'
import CharacterPage from '@/pages/CharacterPage.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: CharacterPage, props: { id: 'itadori' } },
    { path: '/gojo', component: CharacterPage, props: { id: 'gojo' } },
  ],
})

import { createRouter, createWebHistory } from 'vue-router'
import { characters } from '@/data/characters'
import CharacterPage from '@/pages/CharacterPage.vue'

// Each character has their own address. Itadori is first, so he gets the home page.
export default createRouter({
  history: createWebHistory(),
  routes: characters.map(({ id }, i) => ({ path: i ? `/${id}` : '/', component: CharacterPage, props: { id } })),
})

import { createRouter, createWebHistory } from 'vue-router'
import { characters } from '@/data/characters'
import CharacterPage from '@/pages/CharacterPage.vue'

export default createRouter({
  history: createWebHistory(),
  routes: characters.map(({ id, path }) => ({ path, component: CharacterPage, props: { id } })),
})

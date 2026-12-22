import { createRouter, createWebHistory } from 'vue-router'
import { characters } from '@/data/characters'
import CharacterPage from '@/pages/CharacterPage.vue'

const site = document.title

const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...characters.map(({ id, path, fullName }) => ({ path, component: CharacterPage, props: { id }, meta: { title: fullName } })),
    // An address that is not one of theirs opens Itadori. index.html knows the same names.
    { path: '/:other(.*)*', redirect: '/' },
  ],
})

// Each address gets the character's name in front of the site's title.
router.afterEach(to => {
  document.title = `${to.meta.title} · ${site}`
})

export default router

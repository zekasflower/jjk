import itadori from '@/assets/characters/itadori.png?w=800;1400;2076&format=webp&as=srcset'
import gojo from '@/assets/characters/gojo.png?w=800;1400;2076&format=webp&as=srcset'

const faces = import.meta.glob('@/assets/faces/*.webp', { eager: true, import: 'default' })

// In order: Itadori is 01, Megumi is 09. "big" is the giant word on the screen
// and "small" the one under it. Their positions are in characters.css.
// "sizes" is how wide the cut-out is drawn, so the browser picks the right file.
export const characters = [
  {
    name: 'Itadori',
    big: 'Itadori',
    small: 'Yuji',
    fullName: 'Itadori Yuji',
    kanji: '虎杖悠仁',
    themes: 8,
    figure: itadori,
    sizes: '(min-aspect-ratio: 3/2) 43vw, (min-aspect-ratio: 1/1) 48vw, (min-aspect-ratio: 3/5) 87vw, 153vw',
  },
  {
    name: 'Gojo',
    big: 'Satoru',
    small: 'Gojō',
    fullName: 'Gojō Satoru',
    kanji: '五条悟',
    themes: 7,
    figure: gojo,
    sizes: '(min-aspect-ratio: 1/1) 44vw, (min-aspect-ratio: 3/5) 93vw, 160vw',
  },
  { name: 'Inumaki' },
  { name: 'Nanami' },
  { name: 'Todo' },
  { name: 'Maki' },
  { name: 'Panda' },
  { name: 'Nobara' },
  { name: 'Megumi' },
].map((character, i) => {
  const id = character.name.toLowerCase()
  return { ...character, id, number: `0${i + 1}`, face: faces[`/src/assets/faces/${id}.webp`] }
})

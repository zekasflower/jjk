import itadori from '@/assets/characters/itadori.png?w=800;1400;2076&format=webp&as=srcset'
import gojo from '@/assets/characters/gojo.png?w=800;1400;2076&format=webp&as=srcset'
import inumaki from '@/assets/characters/inumaki.png?w=600;1000;1476&format=webp&as=srcset'
import nanami from '@/assets/characters/nanami.png?w=800;1400;2064&format=webp&as=srcset'
import todo from '@/assets/characters/todo.png?w=800;1400;2076&format=webp&as=srcset'
import maki from '@/assets/characters/maki.png?w=800;1400;2076&format=webp&as=srcset'
import panda from '@/assets/characters/panda.png?w=600;1000;1597&format=webp&as=srcset'
import nobara from '@/assets/characters/nobara.png?w=700;1300;1897&format=webp&as=srcset'
import megumi from '@/assets/characters/megumi.png?w=300;577&format=webp&as=srcset'

const faces = import.meta.glob('@/assets/faces/*.webp', { eager: true, import: 'default' })

// In order: Itadori is 01, Megumi is 09. "big" is the giant word on the screen
// and "small" the one under it. Their positions are in characters.css.
// "sizes" is how wide the cut-out is drawn, so the browser picks the right file.
// Each one has their own address. Itadori is first, so he gets the home page.
// Panda is the only one whose cut-out has no ink shadow in the design.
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
  {
    name: 'Inumaki',
    big: 'Inumaki',
    small: 'Toge',
    fullName: 'Inumaki Toge',
    kanji: '狗巻棘',
    themes: 6,
    figure: inumaki,
    sizes: '(min-aspect-ratio: 3/2) 31vw, (min-aspect-ratio: 1/1) 35vw, (min-aspect-ratio: 3/5) 64vw, 110vw',
  },
  {
    name: 'Nanami',
    big: 'Nanami',
    small: 'Kento',
    fullName: 'Nanami Kento',
    kanji: '七海建人',
    themes: 6,
    figure: nanami,
    sizes: '(min-aspect-ratio: 3/2) 41vw, (min-aspect-ratio: 1/1) 44vw, (min-aspect-ratio: 3/5) 83vw, 145vw',
  },
  {
    name: 'Todo',
    big: 'Todo',
    small: 'Aoi',
    fullName: 'Todo Aoi',
    kanji: '東堂葵',
    themes: 6,
    figure: todo,
    sizes: '(min-aspect-ratio: 3/2) 39vw, (min-aspect-ratio: 1/1) 41vw, (min-aspect-ratio: 3/5) 86vw, 119vw',
  },
  {
    name: 'Maki',
    big: 'Zenin',
    small: 'Maki',
    fullName: 'Zenin Maki',
    kanji: '禪院真希',
    themes: 6,
    figure: maki,
    sizes: '(min-aspect-ratio: 3/2) 44vw, (min-aspect-ratio: 1/1) 49vw, (min-aspect-ratio: 3/5) 109vw, 193vw',
  },
  {
    name: 'Panda',
    big: 'Panda',
    small: 'Senpai',
    fullName: 'Panda senpai',
    kanji: 'パンダ',
    themes: 4,
    figure: panda,
    sizes: '(min-aspect-ratio: 3/2) 34vw, (min-aspect-ratio: 1/1) 38vw, (min-aspect-ratio: 3/5) 69vw, 127vw',
    noShadow: true,
  },
  {
    name: 'Nobara',
    big: 'Kugisaki',
    small: 'Nobara',
    fullName: 'Kugisaki Nobara',
    kanji: '釘崎野薔薇',
    themes: 8,
    figure: nobara,
    sizes: '(min-aspect-ratio: 3/2) 37vw, (min-aspect-ratio: 1/1) 41vw, (min-aspect-ratio: 3/5) 74vw, 131vw',
  },
  {
    name: 'Megumi',
    big: 'Fushiguro',
    small: 'Megumi',
    fullName: 'Fushiguro Megumi',
    kanji: '伏黒恵',
    themes: 8,
    figure: megumi,
    sizes: '(min-aspect-ratio: 3/2) 18vw, (min-aspect-ratio: 1/1) 20vw, (min-aspect-ratio: 3/5) 37vw, 65vw',
  },
].map((character, i) => {
  const id = character.name.toLowerCase()
  return { ...character, id, path: i ? `/${id}` : '/', number: `0${i + 1}`, face: faces[`/src/assets/faces/${id}.webp`] }
})

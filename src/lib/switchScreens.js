import { characters } from '@/data/characters'
import { fitWord } from '@/lib/fitWord'
import { giantPieces, middle } from '@/lib/giantPieces'
import { gsap } from '@/lib/gsap'
import { kick } from '@/lib/kick'
import { measureBars, placeBars } from '@/lib/placeBars'
import { playSound } from '@/lib/sounds'
import { splitName } from '@/lib/splitName'

const { clamp } = gsap.utils
const brake = gsap.parseEase('power3.out')

const find = id => characters.findIndex(character => character.id === id)

// How high each character's hit sounds, in order, so no two in a row are the same.
const pitches = [0.89, 1, 1.06, 0.94, 1.12, 1, 1.06, 0.94, 1.12]

// How long the new screen is behind the card with the giant name.
const behind = 0.16

// Roll call, up and down, the way the list goes. Giant swatches shoot along the slant,
// first through the picked name and then to both sides: from below for a next character
// and from above for a previous one. They come twice. The first ones are quick, and carry
// a card with the new character's small name on it, as big as the screen. The second ones
// are right behind, with the new screen, and each pulls in its slice of the new
// character. Every piece kicks the letters it passes.
// What moves are copies, styled in switch.css. The new screen itself only shows its
// list on top of them, so every name and arrow can be clicked the whole time.
export function switchScreens(from, to) {
  // The shortest way around the list: 1 is the next character, -1 the previous one.
  const steps = (find(to.dataset.character) - find(from.dataset.character) + 13) % 9 - 4
  if (!steps) return

  // A list rolled by hand (useRoll.js) is already there, and may have gone the long way.
  const rolled = Number(from.dataset.rolled ?? 0)
  const way = rolled || Math.sign(steps)
  const list = rollList(from, to, rolled)
  const picked = from.querySelector(`.roster [data-theme="${to.dataset.character}-1"]`).getBoundingClientRect()

  const copies = to.cloneNode(false)
  copies.classList.add('switch')
  copies.inert = true
  const cardEdges = wrap('ink')
  const card = wrap('shouting bg-accent text-background', wrap('shout'))
  card.firstChild.textContent = characters[find(to.dataset.character)].small
  const edges = wrap('ink')
  const colors = wrap('', copy(to))
  const swatches = wrap('', to.querySelector('.picker').parentElement.cloneNode(true))
  swatches.querySelector('.roster').remove()
  copies.append(copy(from, 'old'), cardEdges, card, edges, colors, swatches)

  to.before(copies)
  to.dataset.switching = ''
  const pieces = { upright: true, way, through: picked, line: parseFloat(getComputedStyle(edges).paddingTop) }
  const quick = giantPieces({ ...pieces, spread: 0.08, time: 0.36 })
  const giants = giantPieces({ ...pieces, spread: 0.2, time: 0.42 })

  // The character is cut into the swatches they are in, ink shadow included.
  const figure = to.querySelector('.whole')
  const { left, right, top, bottom } = figure.getBoundingClientRect()
  const slices = giants.pieces
    .filter(piece => giants.crosses(piece, { left, top, right: right + 24, bottom: bottom + 24 }))
    .map(piece => {
      const slice = figure.parentElement.cloneNode(false)
      slice.append(figure.cloneNode())
      return { piece, slice: wrap('', slice) }
    })
  colors.after(...slices.map(({ slice }) => slice))

  const clock = { time: 0 }
  const draw = () => {
    const first = quick.cover(clock.time)
    const second = giants.cover(clock.time - behind)
    cardEdges.style.clipPath = first.ink
    card.style.clipPath = first.body
    edges.style.clipPath = second.ink
    colors.style.clipPath = swatches.style.clipPath = second.body
    slices.forEach(({ piece, slice }) => {
      const left = 1 - brake(clamp(0, 1, (clock.time - behind - giants.delay(piece) - 0.08) / 0.4))
      const away = innerHeight * 0.5 * left * way
      slice.style.clipPath = giants.one(piece, clock.time - behind)
      slice.firstChild.style.transform = `translate(${away * -0.1875}px, ${away}px)`
    })
  }
  draw()

  playSound('change', { rate: pitches[find(to.dataset.character)] })
  const length = behind + giants.length
  const tl = gsap.timeline({ onComplete: finish })
    .to(clock, { time: length, duration: length, ease: 'none', onUpdate: draw }, 0)

  // The giant name fills what the list leaves free, and runs off the left of the screen.
  // Where the picked name sticks far out of the list, as on a phone, it sits right above
  // that. It goes the same way as the pieces, and they kick its letters.
  const word = card.firstChild
  const room = to.querySelector('.roster').getBoundingClientRect().left
  const bar = to.querySelector('.roster [aria-current]').getBoundingClientRect()
  const { size } = fitWord(word, { room, over: 1.04 })
  const aside = (room - innerWidth) / 2 - room * 0.025
  const above = room - bar.left > innerWidth * 0.1 ? bar.top - innerHeight * 0.53 - size * 0.4 : 0
  const rise = innerHeight * 0.1 * way
  gsap.set(word, { x: aside, y: above })
  splitName(word).chars.forEach(letter => kick(tl, letter, quick.when(middle(letter)), '0.06em'))
  tl.fromTo(word, { x: aside - rise * 0.1875, y: above + rise }, { x: aside + rise * 0.0375, y: above - rise * 0.2, duration: 0.6, ease: 'power3.out' }, 0)

  // The same for the name on the new screen, and its swatches.
  colors.querySelectorAll('.big-name, .small-name').forEach(name => {
    splitName(name).chars.forEach(letter => kick(tl, letter, behind + giants.when(middle(letter)), '0.09em'))
  })
  swatches.querySelectorAll('.picker li').forEach(swatch => {
    kick(tl, swatch, behind + giants.when(middle(swatch)), swatch.offsetHeight * 0.25)
  })

  // The picked name snaps out at once and the last one back in, and the list rolls.
  list.sizes.forEach(({ inside, ...size }) => {
    tl.fromTo(inside, size, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.1, ease: 'power4.out' }, 0)
  })
  if (!rolled) {
    const measured = measureBars(list.bars)
    const moved = { places: -steps }
    const move = () => placeBars(list.bars, measured, moved.places)
    move()
    tl.to(moved, { places: 0, duration: 0.2 + 0.04 * Math.abs(steps), ease: 'power3.out', onUpdate: move }, 0)
  }

  function finish() {
    copies.remove()
    delete to.dataset.switching
    gsap.set([...list.bars, ...list.sizes.map(({ inside }) => inside)], { clearProps: 'all' })
  }

  return tl
}

function wrap(name, ...children) {
  const element = document.createElement('div')
  element.className = name
  element.append(...children)
  return element
}

// A screen without its list. The new one is also without its character and swatches,
// which come in front of it.
function copy(screen, kind) {
  const copy = screen.cloneNode(true)
  copy.querySelector('.roster').remove()
  if (kind !== 'old') copy.querySelectorAll('.cut-out, .picker').forEach(part => part.remove())
  return copy
}

// The names in the new list, and how each one looked in the old list compared to now.
// A list rolled by hand may also still be snapping into place.
function rollList(from, to, rolled) {
  const bars = [...to.querySelectorAll('.roster li')]
  const box = bar => bar.getBoundingClientRect()

  const sizes = bars.map(bar => {
    const inside = bar.querySelector('[data-theme]')
    const before = box(from.querySelector(`.roster [data-theme="${inside.dataset.theme}"]`))
    const now = box(inside)
    return {
      inside: bar.firstElementChild,
      x: before.left - now.left,
      y: rolled ? before.top - now.top : (now.height - before.height) / 2,
      scaleX: before.width / now.width,
      scaleY: before.height / now.height,
    }
  })
  return { bars, sizes }
}

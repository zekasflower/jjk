import { characters } from '@/data/characters'
import { giantPieces } from '@/lib/giantPieces'
import { gsap } from '@/lib/gsap'
import { measureBars, placeBars } from '@/lib/placeBars'

const { clamp } = gsap.utils
const brake = gsap.parseEase('power3.out')

const find = id => characters.findIndex(character => character.id === id)

// The same idea as a new color (sweepColors.js), but up and down, the way the list goes.
// Giant swatches shoot along the slant, first through the picked name and then to both
// sides: from below for a next character and from above for a previous one. Each one
// pulls in its slice of the new character. The new name hangs above its ink shadow, and
// slams down onto it at the end.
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
  const edges = wrap('ink')
  const colors = wrap('', copy(to))
  const blockEdges = wrap('ink')
  const block = wrap('', copy(to, 'reversed'))
  const swatches = wrap('', to.querySelector('.picker').parentElement.cloneNode(true))
  swatches.querySelector('.roster').remove()
  copies.append(copy(from, 'old'), edges, colors, swatches, blockEdges, block)

  to.before(copies)
  to.dataset.switching = ''
  const giants = giantPieces({
    upright: true,
    way,
    through: picked,
    line: parseFloat(getComputedStyle(edges).paddingTop),
  })

  // The character is cut into the swatches they are in, ink shadow included.
  const figure = to.querySelector('.whole')
  const { left, right, top, bottom } = figure.getBoundingClientRect()
  const slices = giants.pieces
    .filter(piece => giants.crosses(piece, { left, top, right: right + 24, bottom: bottom + 24 }))
    .map(piece => ({ piece, slice: wrap('', figure.parentElement.cloneNode(true)) }))
  colors.after(...slices.map(({ slice }) => slice))

  const clock = { time: 0 }
  const draw = () => {
    giants.draw({ edges, colors, blockEdges, block }, clock.time)
    swatches.style.clipPath = colors.style.clipPath
    slices.forEach(({ piece, slice }) => {
      const left = 1 - brake(clamp(0, 1, (clock.time - giants.delay(piece) - 0.08) / 0.4))
      const away = innerHeight * 0.5 * left * way
      slice.style.clipPath = giants.trail(piece, clock.time)
      slice.firstChild.style.transform = `translate(${away * -0.1875}px, ${away}px)`
    })
  }
  draw()

  const tl = gsap.timeline({ onComplete: finish })
    .to(clock, { time: 0.72, duration: 0.72, ease: 'none', onUpdate: draw }, 0)
    .fromTo(copies, { '--high': '0.08em' }, { '--high': '0em', duration: 0.08, ease: 'power3.in' }, 0.6)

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
  const layer = copy.querySelector('.layer')
  copy.querySelector('.roster').remove()
  if (kind === 'old') return copy

  copy.querySelectorAll('.cut-out, .picker').forEach(part => part.remove())
  layer.classList.add('opening')
  if (kind === 'reversed') {
    const colors = getComputedStyle(screen.querySelector('.layer'))
    layer.style.setProperty('--theme-background', colors.getPropertyValue('--theme-accent'))
    layer.style.setProperty('--theme-accent', colors.getPropertyValue('--theme-background'))
  }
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

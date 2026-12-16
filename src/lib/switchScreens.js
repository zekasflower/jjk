import { characters } from '@/data/characters'
import { gsap } from '@/lib/gsap'

// Switching cuts the old screen in two along the seam. The halves slip apart, then
// run off in opposite directions, and the new screen's halves follow and lock together.
// What moves are copies, styled in switch.css. The new screen itself only shows its
// list on top of them, so every name and arrow can be clicked the whole time.
export function switchScreens(from, to) {
  const place = screen => characters.findIndex(({ id }) => id === screen.dataset.character)

  // The shortest way around the list: 1 is the next character, -1 the previous one.
  const steps = (place(to) - place(from) + 13) % 9 - 4
  if (!steps || matchMedia('(prefers-reduced-motion: reduce)').matches) return

  // A list rolled by hand (useRoll.js) is already there, and may have gone the long way.
  const rolled = Number(from.dataset.rolled ?? 0)

  // The right half goes the same way as the list, and the left half the other way.
  const way = rolled || Math.sign(steps)
  const copies = to.cloneNode(false)
  copies.classList.add('switch')
  copies.inert = true
  copies.append(
    half('left', -way, [from, to], '.panel, .seam, .roster'),
    half('right', way, [from, to], '.left-of-seam, .seam, .picker, .roster'),
    to.querySelector('.seam').cloneNode(),
  )

  const bars = rollFrom(from, to, steps)
  const strips = copies.querySelectorAll('.strip')
  to.before(copies)
  to.dataset.switching = ''

  const tl = gsap.timeline({ onComplete: finish })
    // The cut: the halves slip, the seam opens, and everything holds for a moment.
    .fromTo(strips, { '--at': 0 }, { '--at': 0.07, duration: 0.1, ease: 'power4.out' }, 0)
    .fromTo(copies, { '--open': 1 }, { '--open': 4, duration: 0.1, ease: 'power4.out' }, 0)
    .addLabel('run', 0.17)
    .to(strips, { '--at': 0.95, duration: 0.36, ease: 'power2.inOut' }, 'run')
    .addLabel('lock', 0.58)
    .to(strips, { '--at': 1, duration: 0.08, ease: 'power3.in' }, 'lock')
    .to(copies, { '--open': 1, duration: 0.08, ease: 'power3.in' }, 'lock')

  bars.forEach(({ bar, x, y, scaleX, scaleY, around }, i) => {
    const size = { x, scaleX, scaleY }
    const inPlace = { x: 0, scaleX: 1, scaleY: 1, duration: 0.1 }
    if (rolled) {
      tl.fromTo(bar, { ...size, y }, { ...inPlace, y: 0, ease: 'power4.out' }, 0)
    } else if (around) {
      // It went off one end of the list, so it comes back in at the other.
      const away = innerWidth - bar.getBoundingClientRect().left
      tl.fromTo(bar, { x: 0, y }, { x: away, duration: 0.14, ease: 'power2.in' }, 0)
        .set(bar, { y: 0 }, 'run')
        .to(bar, { x: 0, duration: 0.25, ease: 'power4.out' }, `run+=${0.16 + 0.03 * (way > 0 ? 8 - i : i)}`)
    } else {
      tl.fromTo(bar, { y }, { y: 0, duration: 0.36, ease: 'power2.inOut' }, 'run')
        // The old selected bar goes back in at once, and the new one comes out last.
        .fromTo(bar, size, { ...inPlace, ease: i === 4 ? 'power3.in' : 'power4.out' }, i === 4 ? 'lock' : 0)
    }
  })

  function finish() {
    copies.remove()
    delete to.dataset.switching
    gsap.set(bars.map(({ bar }) => bar), { clearProps: 'all' })
  }

  return tl
}

// One side of the seam: the old screen with the new one waiting above or below it.
function half(side, way, screens, hidden) {
  const strip = document.createElement('div')
  strip.className = 'strip'
  strip.style.setProperty('--way', way)
  strip.append(...screens.map(screen => {
    const copy = screen.cloneNode(true)
    copy.querySelectorAll(hidden).forEach(part => part.remove())
    return copy
  }))

  const half = document.createElement('div')
  half.className = `half ${side}`
  half.append(strip)
  return half
}

// Where each bar of the new list was in the old one.
function rollFrom(from, to, steps) {
  const box = bar => bar.querySelector('[data-theme]').getBoundingClientRect()
  const old = from.querySelectorAll('.roster li')
  return [...to.querySelectorAll('.roster li')].map((bar, i) => {
    const slot = i + steps
    const before = box(old[(slot + 9) % 9])
    const now = box(bar)
    return {
      bar,
      x: before.left - now.left,
      y: before.top - now.top,
      scaleX: before.width / now.width,
      scaleY: before.height / now.height,
      around: slot < 0 || slot > 8,
    }
  })
}

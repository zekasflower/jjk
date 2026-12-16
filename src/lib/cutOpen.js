import { gsap } from '@/lib/gsap'

// Opens a layer of new colors from its swatch. A blade shoots up along the slant, then
// splits into two ink seams that run apart, and the new colors show between them.
// The name in the new colors hangs a little too high, and slams down into place at the end.
export function cutOpen(layer, swatch) {
  const { left, top, width, height } = swatch.getBoundingClientRect()
  const lean = innerHeight * 0.1875

  // Where the blade meets the bottom of the screen, and how far the seams have to run.
  const start = left + width / 2 - lean * (1 - (top + height / 2) / innerHeight)
  const end = Math.max(innerWidth - start, start + lean) + innerWidth * 0.02

  return gsap.timeline()
    .set(layer, { '--start': `${start}px` })
    .fromTo(layer, { '--rise': 0 }, { '--rise': 1, duration: 0.12, ease: 'power4.out' }, 0)
    .fromTo(layer, { '--apart': '0px' }, { '--apart': `${end}px`, duration: 0.4, ease: 'power2.in' }, 0.1)
    .fromTo(layer, { '--high': '0.08em' }, { '--high': '0em', duration: 0.08, ease: 'power3.in' }, 0.5)
}

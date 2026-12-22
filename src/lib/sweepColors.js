import { gsap } from '@/lib/gsap'
import { giantPieces } from '@/lib/giantPieces'

// Paints a layer of new colors over the old ones. Giant bars shoot across the screen,
// first past the swatches and then higher and lower: from the right for the next color
// and from the left for the last one (way is 1 or -1). The new name hangs above its ink
// shadow, and slams down onto it at the end.
export function sweepColors(layer, swatch, way) {
  const [edges, colors, blockEdges, block] = ['.edges', '.colors', '.reversed-edges', '.reversed'].map(part => layer.querySelector(part))
  const giants = giantPieces({
    way,
    through: swatch.getBoundingClientRect(),
    line: parseFloat(getComputedStyle(edges).paddingTop),
  })

  const clock = { time: 0 }
  const draw = () => giants.draw({ edges, colors, blockEdges, block }, clock.time)
  draw()

  return gsap.timeline()
    .to(clock, { time: 0.62, duration: 0.62, ease: 'none', onUpdate: draw }, 0)
    .fromTo(layer, { '--high': '0.08em' }, { '--high': '0em', duration: 0.08, ease: 'power3.in' }, 0.5)
}

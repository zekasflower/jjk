import { giantPieces, middle } from '@/lib/giantPieces'
import { gsap } from '@/lib/gsap'
import { kick } from '@/lib/kick'
import { playSound } from '@/lib/sounds'
import { splitName } from '@/lib/splitName'

// Paints a layer of new colors over the old ones. Giant bars shoot across the screen,
// first past the swatches and then higher and lower: from the right for the next color
// and from the left for the last one (way is 1 or -1). The front of each bar has the two
// colors the other way around. Every bar kicks what it passes: the letters of the name,
// and whatever is in "kicked", each with how high it goes and where its middle is.
export function sweepColors(layer, { swatch, way, kicked = [] }) {
  const [edges, colors, blockEdges, block] = ['.edges', '.colors', '.reversed-edges', '.reversed'].map(part => layer.querySelector(part))
  const giants = giantPieces({
    way,
    through: swatch.getBoundingClientRect(),
    line: parseFloat(getComputedStyle(edges).paddingTop),
  })

  const clock = { time: 0 }
  const draw = () => {
    const all = giants.cover(clock.time)
    const fronts = giants.fronts(clock.time)
    edges.style.clipPath = all.ink
    colors.style.clipPath = all.body
    blockEdges.style.clipPath = fronts.ink
    block.style.clipPath = fronts.body
  }
  draw()

  // The sound goes from right to left, or the other way, with the bars.
  playSound('color', { flip: way < 0 })

  const names = [...layer.querySelectorAll('.big-name, .small-name')].map(splitName)
  const tl = gsap.timeline({ onComplete: finish })
    .to(clock, { time: 0.62, duration: 0.62, ease: 'none', onUpdate: draw }, 0)

  names.forEach(({ chars }) => chars.forEach(letter => kick(tl, letter, giants.when(middle(letter)), '0.09em')))
  kicked.forEach(({ target, height, at = middle(target) }) => kick(tl, target, giants.when(at), height))
  return tl

  // The layer is whole again, and has to stay whole when the window changes size.
  function finish() {
    names.forEach(name => name.revert())
    edges.style.clipPath = colors.style.clipPath = ''
  }
}

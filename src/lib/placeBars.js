import { gsap } from '@/lib/gsap'

const { wrap } = gsap.utils

// How far apart the names in the list are, and how far it is to the edge of the screen.
export function measureBars(bars) {
  const middle = bar => bar.offsetTop + bar.offsetHeight / 2
  return {
    pitch: (middle(bars[8]) - middle(bars[0])) / 8,
    away: innerWidth - bars[0].offsetParent.getBoundingClientRect().left,
  }
}

// Moves the whole list by some places: at 1, the next name is in the middle. The list
// goes around, so a name that leaves one end slides out to the right and comes back in
// at the other.
export function placeBars(bars, { pitch, away }, places) {
  bars.forEach((bar, i) => {
    const slot = wrap(-0.5, 8.5, i - places)
    const over = Math.max(-slot, slot - 8, 0)
    gsap.set(bar, { x: over * 2 * away, y: (slot - i) * pitch })
  })
}

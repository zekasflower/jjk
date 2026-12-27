import { gsap } from '@/lib/gsap'

const { clamp } = gsap.utils
const ease = gsap.parseEase('power2.out')

// The giant pieces that a new character or a new color comes in with (switchScreens.js
// and sweepColors.js). Upright ones stand like the color swatches, and shoot up or down
// along the slant. The others lie like the bars in the list, and shoot sideways. The
// first one goes through the middle of the box "through", and the rest follow one by one
// on both sides of it.
// "way" is 1 to come from below or from the right, as the next one does, and -1 to come
// from above or from the left. "line" is the width of the ink line around them. The last
// one starts "spread" seconds after the first, and each takes "time" seconds.
export function giantPieces({ upright, way, through, line, spread = 0.24, time: takes = 0.44 }) {
  const lean = innerHeight * 0.1875
  const long = upright ? innerHeight : innerWidth
  const middle = { x: through.left + through.width / 2, y: through.top + through.height / 2 }

  // Upright ones are counted along the bottom of the screen. The others are cut at whole
  // pixels, so no line shows between two of them.
  const origin = upright ? middle.x - lean * (1 - middle.y / innerHeight) : Math.round(middle.y)
  const size = upright ? Math.max(innerWidth / 9, innerHeight / 8) : Math.round(Math.max(innerHeight / 14, innerWidth / 28)) * 2

  // Their numbers: 0 is the first one, and the others count away from it.
  const first = -Math.ceil((upright ? origin + lean : origin) / size - 0.5)
  const last = Math.ceil(((upright ? innerWidth : innerHeight) - origin) / size - 0.5)
  const far = Math.max(-first, last)
  const pieces = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const delay = piece => spread * Math.abs(piece) / far

  // How far a piece has got: 0 is the side of the screen it comes from and 1 the other.
  const reach = (piece, time) => 1.3 * ease(clamp(0, 1, (time - delay(piece)) / takes))
  const outside = -0.1

  // A point on the screen: "across" counts over the pieces, and "along" the way they go.
  function point(piece, across, along) {
    if (upright) {
      const up = way > 0 ? along / long : 1 - along / long
      return `${across + lean * up}px ${innerHeight * (1 - up)}px`
    }
    const x = way > 0 ? long - along : along
    return `${x + (origin + piece * size - across) * 0.1875}px ${across}px`
  }

  // The part of a piece from one reach to another. With ink, it is bigger all around by
  // that much.
  function part(piece, from, to, ink = 0) {
    const near = from * long - ink
    const end = Math.max(from, to) * long + ink
    const side = origin + (piece - 0.5) * size - ink
    const other = side + size + ink * 2
    // Each one starts and ends far outside the screen, so they don't connect on it. One
    // that has not started yet stays there.
    const corners = [[side, -long], [side, near], [side, end], [other, end], [other, near], [side, near], [side, -long]]
    return (to > 0 ? corners : [corners[0], corners[0]]).map(([across, along]) => point(piece, across, along)).join()
  }

  const shape = (from, to, ink) => `polygon(${pieces.map(piece => part(piece, from(piece), to(piece), ink)).join()})`
  const start = () => outside

  // Everything the pieces cover at some time, as a clip-path: "body" is the pieces, and
  // "ink" the same with the ink line around them.
  function cover(time) {
    const front = piece => reach(piece, time)
    return { body: shape(start, front), ink: shape(start, front, line) }
  }

  // Only the front of each piece, as far back as it was a moment ago.
  function fronts(time) {
    const back = piece => reach(piece, time - 0.1)
    const front = piece => Math.min(back(piece) + 0.2, reach(piece, time))
    return { body: shape(back, front), ink: shape(back, front, line) }
  }

  // What one piece covers, a pixel bigger so two of them overlap.
  const one = (piece, time) => `polygon(${part(piece, outside, reach(piece, time), 1)})`

  // When the front of a piece gets to a point on the screen.
  function when({ x, y }) {
    const up = 1 - y / innerHeight
    const across = upright ? x - lean * up : y
    const piece = clamp(first, last, Math.round((across - origin) / size))
    const along = upright ? (way > 0 ? up : 1 - up) * long : way > 0 ? long - x + (origin + piece * size - y) * 0.1875 : x - (origin + piece * size - y) * 0.1875
    const done = clamp(0, 0.99, along / long / 1.3)
    return delay(piece) + takes * (1 - Math.sqrt(1 - done))
  }

  // Whether an upright piece goes through a box.
  function crosses(piece, { left, right, top, bottom }) {
    const side = origin + (piece - 0.5) * size
    const [low, high] = [bottom, top].map(y => lean * (1 - y / innerHeight))
    return side + low < right && side + size + high > left
  }

  // The last of them has stopped by then.
  const length = spread + takes

  return { pieces, delay, cover, fronts, one, when, crosses, length }
}

// The middle of something on the screen.
export function middle(element) {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

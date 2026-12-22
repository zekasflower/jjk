import { gsap } from '@/lib/gsap'

const { clamp } = gsap.utils
const ease = gsap.parseEase('power2.out')

// The giant pieces that a new character or a new color comes in with (switchScreens.js
// and sweepColors.js). Upright ones stand like the color swatches, and shoot up or down
// along the slant. The others lie like the bars in the list, and shoot sideways. The
// first one goes through the middle of the box "through", and the rest follow one by one
// on both sides of it. A block with the two colors reversed follows a little behind.
// "way" is 1 to come from below or from the right, as the next one does, and -1 to come
// from above or from the left. "line" is the width of the ink line around them.
export function giantPieces({ upright, way, through, line }) {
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
  const delay = piece => 0.24 * Math.abs(piece) / far

  // How far a piece has got: 0 is the side of the screen it comes from and 1 the other.
  const reach = (piece, time) => 1.3 * ease(clamp(0, 1, (time - delay(piece)) / 0.44))
  const behind = (piece, time) => reach(piece, time - 0.1) // where the block ends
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

  // Cuts the layers to where the pieces are at some time: the new colors with ink around
  // them, and the same for the block.
  function draw({ edges, colors, blockEdges, block }, time) {
    const start = () => outside
    const body = piece => reach(piece, time)
    const under = piece => behind(piece, time)
    const over = piece => Math.min(under(piece) + 0.2, body(piece))
    edges.style.clipPath = shape(start, body, line)
    colors.style.clipPath = shape(start, body)
    blockEdges.style.clipPath = shape(under, over, line)
    block.style.clipPath = shape(under, over)
  }

  // What the block has left behind in one piece, a pixel bigger so they overlap.
  const trail = (piece, time) => `polygon(${part(piece, outside, behind(piece, time), 1)})`

  // Whether an upright piece goes through a box.
  function crosses(piece, { left, right, top, bottom }) {
    const side = origin + (piece - 0.5) * size
    const [low, high] = [bottom, top].map(y => lean * (1 - y / innerHeight))
    return side + low < right && side + size + high > left
  }

  return { pieces, delay, draw, trail, crosses }
}

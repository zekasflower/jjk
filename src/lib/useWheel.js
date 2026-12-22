import { useEventListener } from '@vueuse/core'

// How many pixels to scroll for the next name or color. A click of a mouse wheel is about
// 100, and a calm swipe on a trackpad about 500.
const step = 300

// These stay when the character changes: a trackpad keeps sending events for a while
// after the fingers have left it, and the next screen should ignore those too.
let last = 0
let sum = 0
let way // which way this scroll goes
let spent = 0 // when the scroll had done its job
let lowest = 0 // how slow it has got since

// The wheel and the trackpad step like a finger does (useSwipes.js). Scrolling up or down
// calls turn with -1 or 1, and scrolling sideways or over the swatches calls side.
export function useWheel({ turn, side }) {
  useEventListener('wheel', event => {
    // A pinch on a trackpad is a zoom, and a zoomed-in screen should still scroll.
    if (event.ctrlKey || event.metaKey || visualViewport.scale > 1.01) return
    event.preventDefault() // or a sideways swipe would go back a page

    const { timeStamp } = event
    const [deltaX, deltaY] = [event.deltaX, event.deltaY].map(delta => event.deltaMode ? delta * 33 : delta) // lines
    const strength = Math.max(Math.abs(deltaX), Math.abs(deltaY))
    if (!strength) return

    // After a pause it is a new scroll, and also when it speeds up again while fading out.
    const pause = timeStamp - last
    const faster = spent && timeStamp - spent > 150 && strength > lowest * 2 + 4
    const sideways = Math.abs(deltaX) > Math.abs(deltaY)
    if (pause > 400 || (spent && pause > 125) || faster) {
      way = null
      spent = sum = 0
    }
    last = timeStamp
    lowest = spent ? Math.min(lowest, strength) : strength
    if (spent) return

    const now = sideways ? 'x' : event.target.closest('.picker') ? 'swatches' : 'y'
    if (!way || (way !== now && Math.abs(sum) < 20)) {
      way = now
      sum = 0
    }
    const delta = way === 'x' ? deltaX : deltaY
    sum += delta
    if (Math.abs(sum) < step) return

    // One step per swipe, but a mouse wheel goes on. It sends steps of 120 as wheelDelta,
    // where a trackpad sends three times the pixels.
    const ticks = way === 'x' ? event.wheelDeltaX : event.wheelDeltaY
    const mouse = event.deltaMode || (ticks % 120 === 0 && Math.abs(ticks + delta * 3) > 1)
    const by = Math.sign(sum)
    sum = 0
    if (!mouse) spent = timeStamp
    if (way === 'y') turn(by)
    else side(by)
  }, { passive: false })
}

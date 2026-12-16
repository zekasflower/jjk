import { useEventListener } from '@vueuse/core'

// Follows one finger anywhere on the screen. Swiping up or down calls grab, then drag
// with how far it has moved, then drop, which also gets the direction of a quick flick.
// Swiping sideways calls side once: 1 is to the left, as a swipe pulls in what is on
// the right.
export function useSwipes({ grab, drag, drop, side }) {
  let start
  let upright // undefined until the finger has moved enough to tell
  let slack // the first 10 pixels, which tell a swipe from a tap
  let y = 0

  useEventListener('touchstart', ({ touches: [finger, second], timeStamp }) => {
    if (upright) drop(0)
    upright = undefined
    // Two fingers are a pinch, and a zoomed-in screen should stay where it is.
    start = second || visualViewport.scale > 1.01 ? null : { x: finger.clientX, y: finger.clientY, time: timeStamp }
  }, { passive: true })

  useEventListener('touchmove', ({ touches: [finger] }) => {
    if (!start) return
    const x = finger.clientX - start.x
    y = finger.clientY - start.y

    if (upright === undefined) {
      if (Math.hypot(x, y) < 10) return
      upright = Math.abs(y) > Math.abs(x)
      slack = Math.sign(y) * 10
      if (upright && !grab()) return start = upright = null
    }

    if (upright) drag(y - slack)
    else if (Math.abs(x) >= 40) {
      start = null // one color per swipe
      side(x < 0 ? 1 : -1)
    }
  }, { passive: true })

  useEventListener(['touchend', 'touchcancel'], ({ type, timeStamp }) => {
    if (upright && type === 'touchcancel') drop(0)
    else if (upright) {
      const quick = timeStamp - start.time < 250 && Math.abs(y) >= 10
      drop(y - slack, quick ? Math.sign(y) : 0)
    }
    start = upright = null
  }, { passive: true })
}

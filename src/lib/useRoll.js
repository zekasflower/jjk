import { ref } from 'vue'
import { gsap } from '@/lib/gsap'
import { measureBars, placeBars } from '@/lib/placeBars'

const { wrap } = gsap.utils

// Rolls the list of names with the finger. Letting go snaps it to the
// nearest name and calls choose with that one, and with 1 if the list went up or -1 if it
// went down.
export function useRoll(list, choose) {
  const rolling = ref(false)
  const picked = ref(4) // the one in the middle

  // How many places the list has moved: at 1, the next name is in the middle.
  const roll = { places: 0 }
  let from, bars, measured

  function grab() {
    gsap.killTweensOf(roll)
    from = roll.places
    bars = [...list.value.querySelectorAll('li')]
    measured = measureBars(bars)
    rolling.value = true
  }

  function drag(y) {
    roll.places = from - y / measured.pitch
    picked.value = wrap(0, 9, 4 + Math.round(roll.places))
    place()
  }

  function drop(y, flick = 0) {
    drag(y)
    // A quick flick always moves at least one, however short it is.
    const steps = Math.round(roll.places) || -flick
    const stays = steps % 9 === 0
    picked.value = wrap(0, 9, 4 + steps)
    gsap.to(roll, { places: steps, duration: 0.12, ease: 'power3.out', onUpdate: place, onComplete: stays ? reset : null })
    if (!stays) choose(picked.value, Math.sign(steps))
  }

  function place() {
    placeBars(bars, measured, roll.places)
  }

  function reset() {
    roll.places = 0
    rolling.value = false
    gsap.set(bars, { clearProps: 'all' })
  }

  return { rolling, picked, grab, drag, drop }
}

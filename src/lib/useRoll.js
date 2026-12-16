import { ref } from 'vue'
import { gsap } from '@/lib/gsap'

const { wrap } = gsap.utils

// Rolls the list of names with the finger. The list goes around: a name that leaves one
// end slides out to the right and comes back in at the other. Letting go snaps it to the
// nearest name and calls choose with that one, and with 1 for up or -1 for down.
export function useRoll(list, choose) {
  const rolling = ref(false)
  const picked = ref(4) // the one in the middle

  // How many places the list has moved: at 1, the next name is in the middle.
  const roll = { places: 0 }
  let from, bars, pitch, away

  function grab() {
    gsap.killTweensOf(roll)
    from = roll.places
    bars = [...list.value.querySelectorAll('li')]
    const middle = bar => bar.offsetTop + bar.offsetHeight / 2
    pitch = (middle(bars[8]) - middle(bars[0])) / 8
    away = innerWidth - list.value.getBoundingClientRect().left
    rolling.value = true
  }

  function drag(y) {
    roll.places = from - y / pitch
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
    bars.forEach((bar, i) => {
      const slot = wrap(-0.5, 8.5, i - roll.places)
      const over = Math.max(-slot, slot - 8, 0)
      gsap.set(bar, { x: over * 2 * away, y: (slot - i) * pitch })
    })
  }

  function reset() {
    roll.places = 0
    rolling.value = false
    gsap.set(bars, { clearProps: 'all' })
  }

  return { rolling, picked, grab, drag, drop }
}

import { onKeyStroke } from '@vueuse/core'

// Runs one of the moves, like { ArrowUp: …, 1: … }, when its key is pressed.
export function useKeys(moves) {
  onKeyStroke(event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return

    // Number keys also go by their place, as Arabic or French ones type other signs.
    const move = moves[event.key] ?? moves[event.code.replace(/Digit|Numpad/, '')]
    if (!move) return
    event.preventDefault()
    move()
  }, { dedupe: true })
}

import { useStorage } from '@vueuse/core'
import { watch } from 'vue'
import load from '@/assets/sounds/load.mp3'
import change from '@/assets/sounds/switch.mp3'
import color from '@/assets/sounds/color.mp3'

// The sounds of the three animations. Each file starts with its animation, so its hits
// fall on the hits on the screen.
const context = new AudioContext()
const loud = 0.7
const volume = new GainNode(context, { gain: loud })
volume.connect(context.destination)

// Set by the mute button, and kept in the browser for the next visit.
export const muted = useStorage('jjk-muted', false)
watch(muted, off => volume.gain.setTargetAtTime(off ? 0 : loud, context.currentTime, 0.015))

const files = Object.fromEntries(Object.entries({ load, change, color }).map(([name, url]) => [
  name,
  fetch(url).then(file => file.arrayBuffer()).then(data => context.decodeAudioData(data)).catch(() => {}),
]))

// Browsers keep a page silent until its visitor clicks, taps or presses a key.
const wake = () => context.state !== 'running' && context.resume().catch(() => {})
for (const event of ['keydown', 'pointerup', 'touchend', 'click']) {
  addEventListener(event, wake, { capture: true, passive: true })
}

const playing = {}

// Plays a sound, and fades out the last one of the same kind. "rate" makes it higher or
// lower, and "flip" swaps left and right. Returns a function that cuts it short.
export function playSound(name, { rate = 1, flip = false } = {}) {
  playing[name]?.()
  if (muted.value || document.hidden) return () => {}

  const asked = performance.now()
  const fade = new GainNode(context)
  let source
  let stopped = false
  start()

  return playing[name] = () => {
    if (stopped) return
    stopped = true
    fade.gain.setTargetAtTime(0, context.currentTime, 0.015)
    source?.stop(context.currentTime + 0.1)
  }

  async function start() {
    wake()
    const buffer = await files[name]
    if (context.state !== 'running') await new Promise(resolve => {
      context.addEventListener('statechange', resolve, { once: true })
      setTimeout(resolve, 200)
    })
    // The first sound may have to wait a moment, and then skips what it missed. One that
    // is too late, or not allowed yet, does not play at all.
    const late = (performance.now() - asked) / 1000
    if (stopped || !buffer || context.state !== 'running' || late > 0.25) return

    source = new AudioBufferSourceNode(context, { buffer, playbackRate: rate })
    source.connect(fade)
    if (flip) {
      const sides = new ChannelSplitterNode(context, { numberOfOutputs: 2 })
      const swapped = new ChannelMergerNode(context, { numberOfInputs: 2 })
      fade.connect(sides)
      sides.connect(swapped, 0, 1)
      sides.connect(swapped, 1, 0)
      swapped.connect(volume)
    } else {
      fade.connect(volume)
    }
    source.start(0, late < 0.03 ? 0 : late)
  }
}

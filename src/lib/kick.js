// A kick sends something up along the slant, and it lands hard. A letter (splitName.js)
// leaves its ink shadow on the ground, so its height is in em: '0.09em'. Anything else
// takes a number of pixels.
export function kick(timeline, targets, at, height) {
  const [up, down] = typeof height === 'string'
    ? [{ '--up': height }, { '--up': '0em' }]
    : [{ x: height * 0.1875, y: -height }, { x: 0, y: 0 }]

  return timeline
    .to(targets, { ...up, duration: 0.12, ease: 'power3.out' }, at)
    .to(targets, { ...down, duration: 0.18, ease: 'power3.in' }, at + 0.12)
}

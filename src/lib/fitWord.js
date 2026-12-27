// Makes a word giant: a little wider than the room it has ("over" times as wide), so it
// runs off the sides, but not taller than the screen. "least" keeps a long word big on a
// narrow screen, as a share of the screen's height; the word then has to pass by to be
// read.
export function fitWord(word, { least = 0, room = innerWidth, over = 1.08 } = {}) {
  word.style.fontSize = '100px'
  const width = word.getBoundingClientRect().width
  const size = Math.max(Math.min(100 * over * room / width, innerHeight), least * innerHeight)
  word.style.fontSize = `${size}px`
  return { size, width: width * size / 100 }
}

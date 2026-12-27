import { SplitText } from '@/lib/gsap'

// Cuts a name into letters that can be kicked (kick.js, kick.css). Splitting drops the
// font's kerning, so each letter is put back where it was.
export function splitName(element) {
  const text = element.firstChild
  const range = document.createRange()
  const lefts = [...text.data].map((_, i) => {
    range.setStart(text, i)
    range.setEnd(text, i + 1)
    return range.getBoundingClientRect().left
  })
  const split = SplitText.create(element, { type: 'chars', charsClass: 'letter', aria: 'none' })
  split.chars.forEach((letter, i) => {
    letter.style.marginLeft = `${lefts[i] - letter.getBoundingClientRect().left}px`
  })
  return split
}

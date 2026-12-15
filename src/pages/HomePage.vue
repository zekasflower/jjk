<script setup>
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { gsap, SplitText } from '@/lib/gsap'

const stage = useTemplateRef('stage')
const title = useTemplateRef('title')
const titleReversed = useTemplateRef('titleReversed')
const hello = useTemplateRef('hello')
const world = useTemplateRef('world')
const ready = ref(false)
const media = gsap.matchMedia()

onMounted(async () => {
  // The text stays hidden until Bangers has loaded, so no other font is ever seen.
  await document.fonts.load('1em Bangers').catch(() => {})
  if (!stage.value) return

  ready.value = true
  media.add('(prefers-reduced-motion: no-preference)', play)
})

onBeforeUnmount(() => media.revert())

// The slanted panel cuts across the screen four times, always left to right:
// HELLO, then WORLD, then both words reversed on the panel, then both at rest.
function play() {
  const cuts = stage.value.querySelectorAll('.cut')
  const letters = SplitText.create(title.value, { type: 'words, chars' }).chars
  const lettersReversed = SplitText.create(titleReversed.value, { type: 'words, chars' }).chars

  // --left and --right are the panel's two edges: 0 is the left of the screen, 1 the right.
  const before = -0.1
  const after = 1.1
  const closed = { '--left': before, '--right': before }
  const ease = 'power3.inOut'

  gsap.set(title.value, { visibility: 'hidden' })
  gsap.set(cuts, { visibility: 'visible' })

  const tl = gsap.timeline()

    .addLabel('hello')
    .set(hello.value, { visibility: 'visible' }, 'hello')
    .fromTo(stage.value, closed, { '--right': after, duration: 0.45, ease }, 'hello')
    .fromTo(hello.value, { xPercent: -14 }, { xPercent: 2, duration: 1.2, ease: 'power3.out' }, 'hello')

    .addLabel('world', 'hello+=0.7')
    .set(world.value, { visibility: 'visible' }, 'world')
    .to(stage.value, { '--left': after, duration: 0.45, ease }, 'world')
    .fromTo(world.value, { xPercent: 14 }, { xPercent: -2, duration: 1.2, ease: 'power3.out' }, 'world')

    .addLabel('both', 'world+=0.7')
    .set(hello.value, { visibility: 'hidden' }, 'both')
    .set(titleReversed.value, { visibility: 'visible' }, 'both')
    .set(stage.value, closed, 'both')
    .to(stage.value, { '--right': after, duration: 0.4, ease }, 'both')
    .fromTo(titleReversed.value, { xPercent: -8 }, { xPercent: 0, duration: 0.45, ease: 'power3.out' }, 'both')

    .addLabel('rest', 'both+=0.5')
    .set(world.value, { visibility: 'hidden' }, 'rest')
    .set(title.value, { visibility: 'visible' }, 'rest')
    .to(stage.value, { '--left': after, duration: 0.6, ease: 'none' }, 'rest')

  // As the seam reaches each letter, it kicks the letter up along the slant.
  // The letter lands hard, and its ink shadow lands with it.
  const size = parseFloat(getComputedStyle(title.value).fontSize)
  const ink = getComputedStyle(stage.value).getPropertyValue('--color-ink')
  const shadow = depth => `${depth * size}px ${depth * size}px 0px ${ink}`
  const slant = innerHeight * 0.1875

  letters.forEach((letter, i) => {
    const { left, width } = letter.getBoundingClientRect()
    const edge = (left + width / 2 + slant / 2) / (innerWidth + slant)
    const hit = 0.6 * (edge - before) / (after - before)
    const up = { duration: 0.12, ease: 'power3.out' }
    const down = { duration: 0.18, ease: 'power3.in' }

    tl.to([letter, lettersReversed[i]], { x: size * 0.034, y: size * -0.18, ...up }, `rest+=${hit - 0.04}`)
      .to([letter, lettersReversed[i]], { x: 0, y: 0, ...down }, `rest+=${hit + 0.08}`)
      .fromTo(letter, { textShadow: shadow(0) }, { textShadow: shadow(0.08), ...up }, `rest+=${hit - 0.04}`)
      .to(letter, { textShadow: shadow(0.03), ...down }, `rest+=${hit + 0.08}`)
  })

  tl.set(letters, { clearProps: 'transform,textShadow' })
    .set(cuts, { visibility: 'hidden' })
}
</script>

<template>
  <main ref="stage" class="relative h-dvh overflow-hidden whitespace-nowrap leading-none">
    <div class="layer">
      <p ref="world" aria-hidden="true" class="invisible text-[52vw]">World</p>
      <h1 ref="title" class="title" :class="{ invisible: !ready }">Hello World</h1>
    </div>

    <div aria-hidden="true" class="cut seam invisible absolute inset-0 bg-ink"></div>
    <div aria-hidden="true" class="cut layer invisible bg-accent text-background">
      <p ref="hello" class="invisible text-[52vw]">Hello</p>
      <p ref="titleReversed" class="title invisible">Hello World</p>
    </div>
  </main>
</template>

<style scoped>
.layer {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template: 100% / 100%; /* keeps words wider than the screen centered */
  place-items: center;
}

.layer > * {
  grid-area: 1 / 1;
}

.title {
  font-size: 21vw;
}

h1 {
  text-shadow: 0.03em 0.03em 0 var(--color-ink);
}

/* Cut along the slant of the Split screens: 12 across for every 64 down. */
.cut {
  --slant: 18.75dvh;
  --start: calc(var(--left, 0) * (100% + var(--slant)) - var(--edge, 0px));
  --end: calc(var(--right, 0) * (100% + var(--slant)) + var(--edge, 0px));
  clip-path: polygon(
    var(--start) 0,
    var(--end) 0,
    calc(var(--end) - var(--slant)) 100%,
    calc(var(--start) - var(--slant)) 100%
  );
}

/* The same shape, a little wider: the ink line along the panel's edges. */
.seam {
  --edge: 0.8vw;
}
</style>
